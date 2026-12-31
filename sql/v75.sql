-- 7.5 : la fraude tire un jeu au sort — combat, shifumi (3 manches gagnantes) ou course (sauter par-dessus les huissiers).
alter table public.vacre_39_battles add column if not exists jeu text not null default 'combat' check (jeu in ('combat','shifumi','course')), add column if not exists partie jsonb not null default '{}'::jsonb;

-- Sans deck prêt, le combat ne peut pas sortir : on peut frauder quand même.
create or replace function public.vacre_75_tirer(p_user uuid) returns text language sql volatile security definer set search_path to '' as $f$
 select (case when exists(select 1 from public.vacre_41_deck d join public.vacre_inventory i on i.user_id=d.user_id and i.card_name=d.card_name where d.user_id=p_user and d.amount>0 and i.quantity>0)
  then array['shifumi','course','combat'] else array['shifumi','course'] end)[1+floor(random()*(case when exists(select 1 from public.vacre_41_deck d join public.vacre_inventory i on i.user_id=d.user_id and i.card_name=d.card_name where d.user_id=p_user and d.amount>0 and i.quantity>0) then 3 else 2 end))::int] $f$;

-- Fin d'un mini-jeu : gagné = impôt annulé, perdu = impôt doublé ; l'achat est livré dans les deux cas.
create or replace function public.vacre_75_finir(p_id bigint,p_gagne boolean) returns void language plpgsql security definer set search_path to '' as $f$
declare b public.vacre_39_battles%rowtype;
begin
 update public.vacre_39_battles set status=case when p_gagne then 'won' else 'lost' end,finished_at=now() where id=p_id and status='active' returning * into b;
 if not found then raise exception 'Partie déjà terminée'; end if;
 if p_gagne then update public.vacre_market_wallets set uracoin=uracoin+2*b.base_tax,updated_at=now() where user_id=b.user_id;
 else perform public.vacre_39_deposit(2*b.base_tax,'taxe_fraude_echouee'); end if;
 if b.card_name is not null then
  insert into public.vacre_28_shop_purchases(user_id,rotation_day,card_name) values(b.user_id,b.shop_day,b.card_name);
  insert into public.vacre_inventory(user_id,card_name,quantity) values(b.user_id,b.card_name,1+b.shop_bonus) on conflict(user_id,card_name) do update set quantity=public.vacre_inventory.quantity+excluded.quantity;
  update public.profiles set collection=case when coalesce(collection,'[]'::jsonb) ? b.card_name then collection else coalesce(collection,'[]'::jsonb)||to_jsonb(array[b.card_name]) end,updated_at=now() where user_id=b.user_id;
 else
  update public.profiles set boosters=boosters+b.quantity,updated_at=now() where user_id=b.user_id;
  insert into public.vacre_361_pack_purchases(user_id,quantity,price) values(b.user_id,b.quantity,b.price);
 end if;
end $f$;

-- 0 pierre, 1 feuille, 2 ciseaux. Résultat : 1 gagné, 2 perdu, 0 égalité.
create or replace function public.vacre_75_shifumi(p_coup integer) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare u uuid:=auth.uid(); b public.vacre_39_battles%rowtype; l integer; r integer; m integer; h integer; st text:='active';
begin
 if u is null then raise exception 'Connexion requise'; end if;
 if p_coup is null or p_coup not between 0 and 2 then raise exception 'Coup invalide'; end if;
 perform 1 from public.profiles where user_id=u for update;
 select * into b from public.vacre_39_battles where user_id=u and status='active' and jeu='shifumi' for update;
 if not found then raise exception 'Aucune partie en cours'; end if;
 l:=floor(random()*3)::int; r:=(p_coup-l+3)%3;
 m:=coalesce((b.partie->>'moi')::int,0)+(r=1)::int; h:=coalesce((b.partie->>'lui')::int,0)+(r=2)::int;
 update public.vacre_39_battles set partie=jsonb_build_object('moi',m,'lui',h),turns=turns+1 where id=b.id;
 if m>=3 or h>=3 then st:=case when m>=3 then 'won' else 'lost' end; perform public.vacre_75_finir(b.id,m>=3); end if;
 return jsonb_build_object('lui_coup',l,'resultat',r,'moi',m,'lui',h,'status',st,'tax',b.base_tax);
end $f$;

-- Départ de la course : le serveur place les huissiers. Quitter en pleine course coûte un essai.
-- Un huissier = [instant de passage en ms, genre (0 seul, 1 à deux, 2 grand), demi-durée du passage en ms].
create or replace function public.vacre_75_depart() returns jsonb language plpgsql security definer set search_path to '' as $f$
declare u uuid:=auth.uid(); b public.vacre_39_battles%rowtype; n integer; t numeric:=2200; k integer; g integer; o jsonb:='[]'; d integer; x float8;
begin
 if u is null then raise exception 'Connexion requise'; end if;
 perform 1 from public.profiles where user_id=u for update;
 select * into b from public.vacre_39_battles where user_id=u and status='active' and jeu='course' for update;
 if not found then raise exception 'Aucune course en cours'; end if;
 d:=coalesce((b.partie->>'departs')::int,0)+1;
 if d>2 then perform public.vacre_75_finir(b.id,false); return jsonb_build_object('status','lost','tax',b.base_tax); end if;
 n:=case when b.base_tax<100 then 15 when b.base_tax<500 then 20 else 25 end;
 for k in 1..n loop
  x:=random(); g:=case when k<=3 or x<0.5 then 0 when x<0.75 then 1 else 2 end;
  o:=o||jsonb_build_array(jsonb_build_array(round(t)::int,g,round((case g when 1 then 40 else 26 end)*1000/(300+8*t/1000))::int));
  t:=t+greatest(760,900-10*k+(random()*800)::numeric);
 end loop;
 update public.vacre_39_battles set partie=jsonb_build_object('departs',d,'depart',round(extract(epoch from clock_timestamp())*1000),'o',o) where id=b.id;
 return jsonb_build_object('status','active','o',o,'vies',3-d,'tax',b.base_tax);
end $f$;

-- Arrivée : le navigateur envoie l'instant de chaque saut, le serveur rejoue la course.
create or replace function public.vacre_75_arrivee(p_sauts integer[]) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare u uuid:=auth.uid(); b public.vacre_39_battles%rowtype; q jsonb; a integer; z integer; touches integer:=0; fin integer; s integer; avant integer:=-100000; ok boolean;
begin
 if u is null then raise exception 'Connexion requise'; end if;
 perform 1 from public.profiles where user_id=u for update;
 select * into b from public.vacre_39_battles where user_id=u and status='active' and jeu='course' for update;
 if not found or not b.partie ? 'o' then raise exception 'Aucune course en cours'; end if;
 p_sauts:=coalesce(p_sauts,'{}'::integer[]); if cardinality(p_sauts)>300 then raise exception 'Course invalide'; end if;
 foreach s in array p_sauts loop if s is null or s<avant+640 then raise exception 'Course invalide'; end if; avant:=s; end loop;
 for q in select * from jsonb_array_elements(b.partie->'o') loop
  a:=case when (q->>1)::int=2 then 133 else 83 end; z:=640-a; fin:=(q->>0)::int;
  if not exists(select 1 from unnest(p_sauts) j where j+a<=fin-(q->>2)::int and j+z>=fin+(q->>2)::int) then touches:=touches+1; end if;
 end loop;
 ok:=touches<3-(b.partie->>'departs')::int;
 if ok and extract(epoch from clock_timestamp())*1000-(b.partie->>'depart')::numeric<fin-300 then raise exception 'Course invalide'; end if;
 perform public.vacre_75_finir(b.id,ok);
 return jsonb_build_object('status',case when ok then 'won' else 'lost' end,'tax',b.base_tax,'touches',touches);
end $f$;
revoke all on function public.vacre_75_tirer(uuid),public.vacre_75_finir(bigint,boolean) from public,anon,authenticated;
revoke all on function public.vacre_75_shifumi(integer),public.vacre_75_depart(),public.vacre_75_arrivee(integer[]) from public,anon;
grant execute on function public.vacre_75_shifumi(integer),public.vacre_75_depart(),public.vacre_75_arrivee(integer[]) to authenticated;

do $p$
declare r record; d text; k integer; garde text:=E' IF NOT EXISTS(SELECT 1 FROM public.vacre_41_deck d JOIN public.vacre_inventory i ON i.user_id=d.user_id AND i.card_name=d.card_name WHERE d.user_id=u AND d.amount>0 AND i.quantity>0) THEN RAISE EXCEPTION ''Prépare au moins une case de ton deck dans ton PROFIL avant de frauder'';END IF;\n';
begin
 for r in select * from (values
  ('vacre_39_fight_start',garde,''),('vacre_39_card_start',garde,''),
  ('vacre_39_fight_start','enemy_hp,enemy_max_hp) VALUES(u,p_quantity,v_price,v_tax,v_price+2*v_tax,v_hp,v_hp)','enemy_hp,enemy_max_hp,jeu) VALUES(u,p_quantity,v_price,v_tax,v_price+2*v_tax,v_hp,v_hp,public.vacre_75_tirer(u))'),
  ('vacre_39_card_start','card_name,shop_bonus,shop_day)','card_name,shop_bonus,shop_day,jeu)'),
  ('vacre_39_card_start','p_card,v_bonus,v_day);','p_card,v_bonus,v_day,public.vacre_75_tirer(u));'),
  ('vacre_39_battle_state','''active'',true,','''active'',true,''jeu'',v_row.jeu,''partie'',v_row.partie,'),
  ('vacre_39_fight_turn','status=''active'' FOR UPDATE','status=''active'' AND jeu=''combat'' FOR UPDATE'),
  ('vacre_39_fight_abandon','IF NOT FOUND THEN RAISE EXCEPTION ''Aucun combat actif'';END IF;',E'IF NOT FOUND THEN RAISE EXCEPTION ''Aucun combat actif'';END IF;\n IF b.jeu<>''combat'' AND b.partie<>''{}''::jsonb THEN RAISE EXCEPTION ''La partie est lancée : il faut aller au bout'';END IF;')
 ) v(f,a,b) loop
  select replace(pg_get_functiondef(p.oid),chr(13),'') into strict d from pg_proc p where p.pronamespace='public'::regnamespace and p.proname=r.f;
  k:=(length(d)-length(replace(d,r.a,'')))/length(r.a);
  if k<>1 then raise exception '% : % trouvé % fois',r.f,left(r.a,60),k; end if;
  execute replace(d,r.a,r.b);
 end loop;
end $p$;

-- Deck enregistré d'un coup : [{slot,name,amount}], 5 au plus.
create or replace function public.vacre_75_deck(p_deck jsonb) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare u uuid:=auth.uid(); q jsonb; s integer; a integer; n integer; r text;
begin
 if u is null then raise exception 'Connexion requise'; end if;
 if p_deck is null or jsonb_typeof(p_deck)<>'array' or jsonb_array_length(p_deck)>5 then raise exception 'Deck invalide'; end if;
 perform 1 from public.profiles where user_id=u for update;
 delete from public.vacre_41_deck where user_id=u;
 for q in select * from jsonb_array_elements(p_deck) loop
  s:=(q->>'slot')::integer; a:=(q->>'amount')::integer;
  if s is null or s not between 1 and 5 or a is null or a not between 1 and 10 then raise exception 'Deck invalide'; end if;
  select c.rarity into r from public.vacre_card_catalog c where c.name=q->>'name';
  if r is null or r='special' then raise exception 'Cette carte ne peut pas combattre'; end if;
  select i.quantity into n from public.vacre_inventory i where i.user_id=u and i.card_name=q->>'name';
  if coalesce(n,0)<1 then continue; end if;
  insert into public.vacre_41_deck(user_id,slot,card_name,amount) values(u,s,q->>'name',least(a,n));
 end loop;
 return public.vacre_41_get_deck();
end $f$;
