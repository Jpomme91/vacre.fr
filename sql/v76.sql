-- 7.6 : partager une paire au blackjack (une fois par partie). La deuxième main a sa propre mise.
alter table public.vacre_50_blackjack add column if not exists player2 integer[], add column if not exists stake2 bigint not null default 0, add column if not exists doubled2 boolean not null default false, add column if not exists main smallint not null default 1, add column if not exists issue1 text, add column if not exists issue2 text;

create or replace function public.vacre_76_bj_vu(g public.vacre_50_blackjack) returns integer language sql immutable set search_path to '' as $f$
 select case when g.player2 is null then cardinality(g.player) else 100*g.main+cardinality(g.player)+cardinality(g.player2) end $f$;
create or replace function public.vacre_76_bj_paire(g public.vacre_50_blackjack) returns boolean language sql immutable set search_path to '' as $f$
 select g.status='playing' and g.player2 is null and cardinality(g.player)=2 and least(g.player[1]%13,9)=least(g.player[2]%13,9) $f$;

create or replace function public.vacre_50_bj_view(g public.vacre_50_blackjack) returns jsonb language sql stable set search_path to '' as $f$
 select jsonb_build_object('id',g.id,'kind',g.kind,'card',g.card_name,'stake',g.stake,'doubled',g.doubled,'status',g.status,'payout',g.payout,
  'player',to_jsonb(g.player),'dealer',case when g.status='playing' then jsonb_build_array(g.dealer[1]) else to_jsonb(g.dealer) end,
  'player2',to_jsonb(g.player2),'stake2',g.stake2,'main',g.main,'issue1',g.issue1,'issue2',g.issue2,'vu',public.vacre_76_bj_vu(g),'paire',public.vacre_76_bj_paire(g),
  'balance',(select uracoin from public.vacre_market_wallets where user_id=g.user_id),
  'owned',(select quantity from public.vacre_inventory where user_id=g.user_id and card_name=g.card_name)) $f$;

create or replace function public.vacre_50_bj_finish(p_game uuid,p_status text) returns public.vacre_50_blackjack language plpgsql security definer set search_path to '' as $f$
declare g public.vacre_50_blackjack; v_pay bigint; v_back bigint; v_mise bigint; v_old text;
begin
 select * into g from public.vacre_50_blackjack where id=p_game for update;
 if g.status<>'playing' then return g; end if;
 v_mise:=g.stake+g.stake2;
 if g.player2 is null then v_pay:=case p_status when 'won' then g.stake*2 when 'blackjack' then g.stake*2+g.stake/2 when 'push' then g.stake else 0 end;
 else
  v_pay:=g.stake*(case g.issue1 when 'won' then 2 when 'push' then 1 else 0 end)+g.stake2*(case g.issue2 when 'won' then 2 when 'push' then 1 else 0 end);
  p_status:=case when v_pay>v_mise then 'won' when v_pay=v_mise then 'push' else 'lost' end;
 end if;
 v_back:=least(v_pay,v_mise);
 if v_pay>0 and g.kind='ura' then
  -- La mise rendue n'est pas un gain : elle ne sert pas à rembourser une dette fiscale. Le bénéfice, si.
  v_old:=coalesce(nullif(current_setting('vacre.no_repay_45',true),''),'off');
  perform set_config('vacre.no_repay_45','on',true);
  update public.vacre_market_wallets set uracoin=uracoin+v_back,updated_at=now() where user_id=g.user_id;
  perform set_config('vacre.no_repay_45',v_old,true);
  if v_pay>v_back then update public.vacre_market_wallets set uracoin=uracoin+(v_pay-v_back),updated_at=now() where user_id=g.user_id; end if;
 elsif v_pay>0 then
  update public.vacre_inventory set quantity=quantity+v_pay,updated_at=now() where user_id=g.user_id and card_name=g.card_name;
 end if;
 update public.vacre_50_blackjack set status=p_status,payout=v_pay,ended_at=now() where id=p_game returning * into g;
 return g;
end $f$;

create or replace function public.vacre_50_bj_play(p_game uuid,p_action text,p_seen integer) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare u uuid:=auth.uid(); g public.vacre_50_blackjack; m integer[]; pt integer; dt integer; t1 integer; t2 integer; fini boolean;
begin
 if u is null then raise exception 'Connexion requise'; end if;
 perform 1 from public.profiles where user_id=u for update;
 select * into g from public.vacre_50_blackjack where id=p_game and user_id=u for update;
 if not found then raise exception 'Partie introuvable'; end if;
 if g.status<>'playing' or p_seen is distinct from public.vacre_76_bj_vu(g) then return public.vacre_50_bj_view(g); end if;
 if p_action is null or p_action not in ('hit','stand','double','split') then raise exception 'Action invalide'; end if;
 if p_action='split' then
  if not public.vacre_76_bj_paire(g) then raise exception 'On ne partage que deux cartes de même valeur'; end if;
  perform public.vacre_50_bj_take(u,g.kind,g.card_name,g.stake);
  g.stake2:=g.stake; g.player2:=array[g.player[2],g.deck[g.next_card+1]]; g.player:=array[g.player[1],g.deck[g.next_card]]; g.next_card:=g.next_card+2;
  -- Deux as : une seule carte chacun, comme dans un vrai casino.
  if g.player[1]%13=0 then g.main:=3; elsif public.vacre_50_bj_total(g.player)=21 then g.main:=case when public.vacre_50_bj_total(g.player2)=21 then 3 else 2 end; end if;
 else
  m:=case when g.main=2 then g.player2 else g.player end;
  if p_action='double' then
   if cardinality(m)<>2 then raise exception 'On ne double que sur ses deux premières cartes'; end if;
   perform public.vacre_50_bj_take(u,g.kind,g.card_name,case when g.main=2 then g.stake2 else g.stake end);
   if g.main=2 then g.stake2:=g.stake2*2; g.doubled2:=true; else g.stake:=g.stake*2; g.doubled:=true; end if;
  end if;
  if p_action<>'stand' then m:=m||g.deck[g.next_card]; g.next_card:=g.next_card+1; end if;
  if g.main=2 then g.player2:=m; else g.player:=m; end if;
  pt:=public.vacre_50_bj_total(m); fini:=p_action<>'hit' or pt>=21;
  if fini then g.main:=case when g.main=1 and g.player2 is not null and public.vacre_50_bj_total(g.player2)<21 then 2 else 3 end; end if;
 end if;
 t1:=public.vacre_50_bj_total(g.player); t2:=case when g.player2 is not null then public.vacre_50_bj_total(g.player2) end;
 if g.main=3 then
  if t1<=21 or coalesce(t2,99)<=21 then
   while public.vacre_50_bj_total(g.dealer)<17 loop g.dealer:=g.dealer||g.deck[g.next_card]; g.next_card:=g.next_card+1; end loop;
  end if;
  dt:=public.vacre_50_bj_total(g.dealer);
  g.issue1:=case when t1>21 then 'lost' when dt>21 or t1>dt then 'won' when t1=dt then 'push' else 'lost' end;
  if t2 is not null then g.issue2:=case when t2>21 then 'lost' when dt>21 or t2>dt then 'won' when t2=dt then 'push' else 'lost' end; end if;
 end if;
 update public.vacre_50_blackjack set player=g.player,player2=g.player2,dealer=g.dealer,next_card=g.next_card,stake=g.stake,stake2=g.stake2,doubled=g.doubled,doubled2=g.doubled2,main=g.main,issue1=g.issue1,issue2=g.issue2 where id=g.id;
 if g.main=3 then g:=public.vacre_50_bj_finish(g.id,g.issue1); end if;
 return public.vacre_50_bj_view(g);
end $f$;
revoke all on function public.vacre_76_bj_vu(public.vacre_50_blackjack),public.vacre_76_bj_paire(public.vacre_50_blackjack) from public,anon,authenticated;
