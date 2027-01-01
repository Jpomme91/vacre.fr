-- VACRE 7.7 — Blackjack à la française ou à l'américaine, avec assurance.
-- À coller en entier dans Supabase > SQL Editor, puis « Run ». Tout passe, ou rien ne change.
begin;
/* ---------- 1. Blackjack ---------- */
alter table public.vacre_50_blackjack add column if not exists regle text not null default 'us', add column if not exists offre boolean not null default false,
 add column if not exists assurance bigint not null default 0, add column if not exists assure_le timestamptz;
alter table public.vacre_50_blackjack add constraint vacre_77_bj_regle check (regle in ('us','fr')), add constraint vacre_77_bj_assurance check (assurance>=0);

create or replace function public.vacre_76_bj_vu(g public.vacre_50_blackjack) returns integer language sql immutable set search_path to '' as $f$
 select (case when g.offre then 1000 else 0 end)+case when g.player2 is null then cardinality(g.player) else 100*g.main+cardinality(g.player)+cardinality(g.player2) end $f$;

create or replace function public.vacre_50_bj_view(g public.vacre_50_blackjack) returns jsonb language sql stable set search_path to '' as $f$
 select jsonb_build_object('id',g.id,'kind',g.kind,'card',g.card_name,'stake',g.stake,'doubled',g.doubled,'status',g.status,'payout',g.payout,
  'player',to_jsonb(g.player),'dealer',case when g.status='playing' then jsonb_build_array(g.dealer[1]) else to_jsonb(g.dealer) end,
  'player2',to_jsonb(g.player2),'stake2',g.stake2,'main',g.main,'issue1',g.issue1,'issue2',g.issue2,'vu',public.vacre_76_bj_vu(g),'paire',public.vacre_76_bj_paire(g) and not g.offre,
  'regle',g.regle,'offre',g.offre,'assurance',g.assurance,
  'balance',(select uracoin from public.vacre_market_wallets where user_id=g.user_id),
  'owned',(select quantity from public.vacre_inventory where user_id=g.user_id and card_name=g.card_name)) $f$;

create or replace function public.vacre_50_bj_finish(p_game uuid, p_status text) returns public.vacre_50_blackjack language plpgsql security definer set search_path to '' as $f$
declare g public.vacre_50_blackjack; v_pay bigint; v_back bigint; v_mise bigint; v_old text;
begin
 select * into g from public.vacre_50_blackjack where id=p_game for update;
 if g.status<>'playing' then return g; end if;
 v_mise:=g.stake+g.stake2+g.assurance;
 if g.player2 is null then v_pay:=case p_status when 'won' then g.stake*2 when 'blackjack' then g.stake*2+g.stake/2 when 'push' then g.stake else 0 end;
 else v_pay:=g.stake*(case g.issue1 when 'won' then 2 when 'push' then 1 else 0 end)+g.stake2*(case g.issue2 when 'won' then 2 when 'push' then 1 else 0 end); end if;
 -- l'assurance paie 2 pour 1 quand le croupier a 21 en deux cartes
 if g.assurance>0 and cardinality(g.dealer)=2 and public.vacre_50_bj_total(g.dealer)=21 then v_pay:=v_pay+3*g.assurance; end if;
 if g.player2 is not null then p_status:=case when v_pay>v_mise then 'won' when v_pay=v_mise then 'push' else 'lost' end; end if;
 v_back:=least(v_pay,v_mise);
 if v_pay>0 and g.kind='ura' then
  v_old:=coalesce(nullif(current_setting('vacre.no_repay_45',true),''),'off');
  perform set_config('vacre.no_repay_45','on',true);
  update public.vacre_market_wallets set uracoin=uracoin+v_back,updated_at=now() where user_id=g.user_id;
  perform set_config('vacre.no_repay_45',v_old,true);
  if v_pay>v_back then update public.vacre_market_wallets set uracoin=uracoin+(v_pay-v_back),updated_at=now() where user_id=g.user_id; end if;
 elsif v_pay>0 then
  update public.vacre_inventory set quantity=quantity+v_pay,updated_at=now() where user_id=g.user_id and card_name=g.card_name;
 end if;
 update public.vacre_50_blackjack set status=p_status,payout=v_pay,offre=false,ended_at=now() where id=p_game returning * into g;
 return g;
end $f$;

/* p_regle : 'us' = le croupier a une carte cachée et propose l'assurance sur un as ; 'fr' = il n'a qu'une carte, la deuxième vient à son tour.
   Sans p_regle (page pas encore rechargée) : américain, sans proposition d'assurance. */
drop function public.vacre_50_bj_deal(text,bigint,uuid,text);
create function public.vacre_50_bj_deal(p_kind text, p_amount bigint, p_request_id uuid, p_card text, p_regle text default null) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare u uuid:=auth.uid(); g public.vacre_50_blackjack; d integer[]; r text; p21 boolean; d21 boolean; fr boolean:=p_regle is not distinct from 'fr';
begin
 if u is null then raise exception 'Connexion requise'; end if;
 if p_request_id is null then raise exception 'Demande invalide'; end if;
 if p_regle is not null and p_regle not in ('us','fr') then raise exception 'Règle inconnue'; end if;
 perform 1 from public.profiles where user_id=u for update;
 select * into g from public.vacre_50_blackjack where user_id=u and (status='playing' or request_id=p_request_id) order by (status='playing') desc limit 1;
 if found then return public.vacre_50_bj_view(g); end if;
 if p_kind='ura' then
  if p_amount is null or p_amount not between 10 and 2000000000000 then raise exception 'Mise minimum : 10 urabucks'; end if;
  p_card:=null;
 elsif p_kind='card' then
  if p_amount is null or p_amount not between 1 and 10 then raise exception 'Mise entre 1 et 10 exemplaires'; end if;
  select rarity into r from public.vacre_card_catalog where name=p_card;
  if r is null then raise exception 'Carte inconnue'; end if;
  if r not in ('common','rare','epic') then raise exception 'Seules les communes, rares et épiques peuvent être misées'; end if;
 else raise exception 'Mise invalide'; end if;
 perform public.vacre_50_bj_take(u,p_kind,p_card,p_amount);
 select array_agg(c order by gen_random_uuid()) into d from generate_series(0,51) c;
 insert into public.vacre_50_blackjack(user_id,request_id,kind,card_name,stake,deck,player,dealer,next_card,regle)
 values(u,p_request_id,p_kind,p_card,p_amount,d,array[d[1],d[3]],case when fr then array[d[2]] else array[d[2],d[4]] end,case when fr then 4 else 5 end,case when fr then 'fr' else 'us' end) returning * into g;
 p21:=public.vacre_50_bj_total(g.player)=21;
 if fr then
  if p21 then
   update public.vacre_50_blackjack set dealer=dealer||deck[4],next_card=5 where id=g.id returning * into g;
   g:=public.vacre_50_bj_finish(g.id,case when public.vacre_50_bj_total(g.dealer)=21 then 'push' else 'blackjack' end);
  end if;
 elsif p_regle='us' and g.dealer[1]%13=0 and p_amount>=2 then
  update public.vacre_50_blackjack set offre=true where id=g.id returning * into g;
 else
  d21:=public.vacre_50_bj_total(g.dealer)=21;
  if p21 or d21 then g:=public.vacre_50_bj_finish(g.id,case when p21 and d21 then 'push' when p21 then 'blackjack' else 'lost' end); end if;
 end if;
 return public.vacre_50_bj_view(g);
end $f$;
revoke all on function public.vacre_50_bj_deal(text,bigint,uuid,text,text) from public,anon; grant execute on function public.vacre_50_bj_deal(text,bigint,uuid,text,text) to authenticated;

create or replace function public.vacre_50_bj_play(p_game uuid, p_action text, p_seen integer) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare u uuid:=auth.uid(); g public.vacre_50_blackjack; m integer[]; pt integer; dt integer; t1 integer; t2 integer; fini boolean; p21 boolean; d21 boolean;
begin
 if u is null then raise exception 'Connexion requise'; end if;
 perform 1 from public.profiles where user_id=u for update;
 select * into g from public.vacre_50_blackjack where id=p_game and user_id=u for update;
 if not found then raise exception 'Partie introuvable'; end if;
 if g.status<>'playing' or p_seen is distinct from public.vacre_76_bj_vu(g) then return public.vacre_50_bj_view(g); end if;
 if p_action is null or p_action not in ('hit','stand','double','split','assure','refuse') then raise exception 'Action invalide'; end if;
 if g.offre<>(p_action in ('assure','refuse')) then raise exception '%',case when g.offre then 'Réponds d’abord pour l’assurance. Recharge la page si tu ne vois pas la question.' else 'L’assurance n’est plus proposée' end; end if;
 if g.offre then
  if p_action='assure' then
   perform public.vacre_50_bj_take(u,g.kind,g.card_name,g.stake/2);
   update public.vacre_50_blackjack set offre=false,assurance=stake/2,assure_le=now() where id=g.id returning * into g;
  else update public.vacre_50_blackjack set offre=false where id=g.id returning * into g; end if;
  p21:=public.vacre_50_bj_total(g.player)=21; d21:=public.vacre_50_bj_total(g.dealer)=21;
  if p21 or d21 then g:=public.vacre_50_bj_finish(g.id,case when p21 and d21 then 'push' when p21 then 'blackjack' else 'lost' end); end if;
  return public.vacre_50_bj_view(g);
 end if;
 if p_action='split' then
  if not public.vacre_76_bj_paire(g) then raise exception 'On ne partage que deux cartes de même valeur'; end if;
  perform public.vacre_50_bj_take(u,g.kind,g.card_name,g.stake);
  g.stake2:=g.stake; g.player2:=array[g.player[2],g.deck[g.next_card+1]]; g.player:=array[g.player[1],g.deck[g.next_card]]; g.next_card:=g.next_card+2;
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
  -- à la française, le blackjack du croupier se découvre à la fin : il bat même un 21 en trois cartes
  d21:=dt=21 and cardinality(g.dealer)=2;
  g.issue1:=case when t1>21 or d21 then 'lost' when dt>21 or t1>dt then 'won' when t1=dt then 'push' else 'lost' end;
  if t2 is not null then g.issue2:=case when t2>21 or d21 then 'lost' when dt>21 or t2>dt then 'won' when t2=dt then 'push' else 'lost' end; end if;
 end if;
 update public.vacre_50_blackjack set player=g.player,player2=g.player2,dealer=g.dealer,next_card=g.next_card,stake=g.stake,stake2=g.stake2,doubled=g.doubled,doubled2=g.doubled2,main=g.main,issue1=g.issue1,issue2=g.issue2 where id=g.id;
 if g.main=3 then g:=public.vacre_50_bj_finish(g.id,g.issue1); end if;
 return public.vacre_50_bj_view(g);
end $f$;


/* Le relevé de la banque connaît l'assurance, et la page sait que les deux règles existent. */
do $p$ declare d text; a text:=E'  UNION ALL SELECT g.created_at,''Roulette'''; z text:=E' RETURN jsonb_build_object(''game'',v,';
begin
 select replace(pg_get_functiondef(oid),chr(13),'') into d from pg_proc where oid='public.vacre_52_releve()'::regprocedure;
 if (length(d)-length(replace(d,a,'')))/length(a)<>1 then raise exception 'relevé : repère introuvable'; end if;
 execute replace(d,a,E'  UNION ALL SELECT g.assure_le,''Blackjack'',''assurance'',1 FROM public.vacre_50_blackjack g,b WHERE g.user_id=auth.uid() AND g.kind=''ura'' AND g.assure_le>=b.lo\n'||a);
 select replace(pg_get_functiondef(oid),chr(13),'') into d from pg_proc where oid='public.vacre_50_casino_state()'::regprocedure;
 if (length(d)-length(replace(d,z,'')))/length(z)<>1 then raise exception 'casino : repère introuvable'; end if;
 execute replace(d,z,E' RETURN jsonb_build_object(''regles'',true,''game'',v,');
end $p$;
commit;
