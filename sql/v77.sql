-- VACRE 7.7 — Vacre favori, visite du Vacre Pet, tirelire à centimes, « envahisseurs » contre le fisc.

/* ---------- 2. Le Vacre favori ---------- */
alter table public.vacre_profile_settings add column if not exists favori text references public.vacre_card_catalog(name) on update cascade on delete set null;
create function public.vacre_77_favori(p_card text) returns text language plpgsql security definer set search_path to '' as $f$
declare u uuid:=auth.uid();
begin
 if u is null then raise exception 'Connexion requise'; end if;
 if p_card is not null and not exists(select 1 from public.vacre_inventory where user_id=u and card_name=p_card and quantity>0) then raise exception 'Tu n’as pas ce Vacre'; end if;
 insert into public.vacre_profile_settings(user_id,favori) values(u,p_card) on conflict(user_id) do update set favori=excluded.favori,updated_at=now();
 return p_card;
end $f$;
revoke all on function public.vacre_77_favori(text) from public,anon; grant execute on function public.vacre_77_favori(text) to authenticated;
create or replace function public.vacre_profile_view_v28(p_user uuid) returns jsonb language sql stable security definer set search_path to '' as $f$
  select jsonb_build_object('user_id',p.user_id,'username',p.username,'avatar',coalesce(s.avatar,'✦'),'bio',coalesce(s.bio,''),
    'featured_cards',coalesce(s.featured_cards,'{}'::text[]),'favori',s.favori,'joined_at',p.created_at)
  from public.profiles p left join public.vacre_profile_settings s on s.user_id=p.user_id
  where p.user_id=p_user and auth.uid() is not null and (coalesce(s.is_public,true) or p.user_id=auth.uid()) limit 1 $f$;

/* ---------- 3. Visiter le Vacre Pet d'un autre (lecture seule : rien ne change chez lui) ---------- */
create function public.vacre_77_pet(p_user uuid) returns jsonb language plpgsql stable security definer set search_path to '' as $f$
declare u uuid:=auth.uid(); p public.vacre_pet; h numeric; st text;
begin
 if u is null then raise exception 'Connexion requise'; end if;
 if p_user<>u and not coalesce((select is_public from public.vacre_profile_settings where user_id=p_user),true)
  and not exists(select 1 from public.vacre_friendships where status='accepted' and ((requester_id=u and addressee_id=p_user) or (requester_id=p_user and addressee_id=u))) then return null; end if;
 select * into p from public.vacre_pet where user_id=p_user; if not found then return null; end if;
 st:=case when p.stage='egg' and now()>=p.hatch_at then 'alive' when p.stage='alive' and p.disease is not null and now()-p.sick_since>=interval '24 hours' then 'dead' else p.stage end;
 h:=least(72,2*floor(greatest(0,extract(epoch from now()-p.last_tick)/3600)/2)); if p.stage<>'alive' then h:=0; end if;
 return jsonb_build_object('name',p.name,'shape',p.shape,'color',p.color,'eyes',p.eyes,'mustache',p.mustache,'beard',p.beard,'hair',p.hair,'equipped',p.equipped,
  'stage',st,'hatch_at',p.hatch_at,'level',p.level,'temperament',p.temperament,'disease',p.disease,
  'hunger',greatest(0,p.hunger-floor(h*3)),'energy',greatest(0,p.energy-floor(h*2)),'hygiene',greatest(0,p.hygiene-floor(h*2)),'fun',greatest(0,p.fun-floor(h*2.5)),'affection',greatest(0,p.affection-floor(h*1.5)));
end $f$;
revoke all on function public.vacre_77_pet(uuid) from public,anon; grant execute on function public.vacre_77_pet(uuid) to authenticated;

/* ---------- 4. La tirelire : elle mange les centimes du solde ---------- */
create table public.vacre_77_tirelire(user_id uuid primary key references public.profiles(user_id) on delete cascade, centimes integer not null default 0 check (centimes between 0 and 500), cassees integer not null default 0, jour date, repas integer not null default 0);
create table public.vacre_77_tirelire_repas(id bigint generated always as identity primary key, user_id uuid not null references public.profiles(user_id) on delete cascade, centimes integer not null, created_at timestamptz not null default now());
create index on public.vacre_77_tirelire_repas(user_id,created_at desc);
alter table public.vacre_77_tirelire enable row level security; alter table public.vacre_77_tirelire_repas enable row level security;
revoke all on public.vacre_77_tirelire,public.vacre_77_tirelire_repas from anon,authenticated;
create function public.vacre_77_tirelire(p_action text default 'voir') returns jsonb language plpgsql security definer set search_path to '' as $f$
declare u uuid:=auth.uid(); t public.vacre_77_tirelire; j date:=(now() at time zone 'Europe/Paris')::date; s numeric; c integer; r float8; n integer; k text; lot jsonb; mange integer:=0;
begin
 if u is null then raise exception 'Connexion requise'; end if;
 if p_action is null or p_action not in ('voir','nourrir','casser') then raise exception 'Action inconnue'; end if;
 if p_action<>'voir' then
  perform 1 from public.profiles where user_id=u for update; if not found then raise exception 'Profil introuvable'; end if;
  insert into public.vacre_77_tirelire(user_id) values(u) on conflict do nothing;
 end if;
 select * into t from public.vacre_77_tirelire where user_id=u;
 if t.user_id is null then t.centimes:=0; t.cassees:=0; t.repas:=0; end if;
 if t.jour is distinct from j then t.repas:=0; end if;
 select uracoin into s from public.vacre_market_wallets where user_id=u for update;
 c:=case when coalesce(s,0)>0 then floor((s-floor(s))*100)::integer else 0 end;
 if p_action='nourrir' then
  if t.centimes>=500 then raise exception 'Ta tirelire est pleine : casse-la !'; end if;
  if t.repas>=3 then raise exception 'Le cochon a assez mangé pour aujourd’hui'; end if;
  if c<1 then raise exception 'Tu n’as pas de centimes'; end if;
  update public.vacre_market_wallets set uracoin=floor(uracoin),updated_at=now() where user_id=u;
  insert into public.vacre_77_tirelire_repas(user_id,centimes) values(u,c);
  mange:=c; t.centimes:=least(500,t.centimes+c); t.repas:=t.repas+1; c:=0;
  update public.vacre_77_tirelire set centimes=t.centimes,jour=j,repas=t.repas where user_id=u;
 elsif p_action='casser' then
  if t.centimes<500 then raise exception 'Ta tirelire n’est pas encore pleine'; end if;
  r:=random();
  if r<0.15 then
   select name into k from public.vacre_card_catalog where rarity='legendary' order by random() limit 1;
   insert into public.vacre_inventory(user_id,card_name,quantity) values(u,k,1) on conflict(user_id,card_name) do update set quantity=public.vacre_inventory.quantity+1,updated_at=now();
   update public.profiles set collection=case when coalesce(collection,'[]'::jsonb) ? k then collection else coalesce(collection,'[]'::jsonb)||to_jsonb(array[k]) end,updated_at=now() where user_id=u;
   lot:=jsonb_build_object('carte',k);
  else n:=case when r<0.45 then 5 else 3 end; update public.profiles set boosters=boosters+n,updated_at=now() where user_id=u; lot:=jsonb_build_object('boosters',n); end if;
  t.centimes:=0; t.cassees:=t.cassees+1; update public.vacre_77_tirelire set centimes=0,cassees=t.cassees where user_id=u;
 end if;
 return jsonb_build_object('centimes',t.centimes,'plein',500,'poche',c,'repas',t.repas,'repas_max',3,'cassees',t.cassees,'mange',mange,'lot',lot);
end $f$;
revoke all on function public.vacre_77_tirelire(text) from public,anon; grant execute on function public.vacre_77_tirelire(text) to authenticated;

/* ---------- 5. Les envahisseurs : le serveur donne les feuilles d'impôt, puis rejoue toute la partie image par image (1 image = 20 ms) ---------- */
alter table public.vacre_39_battles drop constraint vacre_39_battles_jeu_check;
alter table public.vacre_39_battles add constraint vacre_39_battles_jeu_check check (jeu in ('combat','shifumi','course','invasion'));
create function public.vacre_77_invasion_depart() returns jsonb language plpgsql security definer set search_path to '' as $f$
declare u uuid:=auth.uid(); b public.vacre_39_battles%rowtype; d integer; t integer:=70; o jsonb:='[]'; k integer;
begin
 if u is null then raise exception 'Connexion requise'; end if;
 perform 1 from public.profiles where user_id=u for update;
 select * into b from public.vacre_39_battles where user_id=u and status='active' and jeu='invasion' for update;
 if not found then raise exception 'Aucune invasion en cours'; end if;
 d:=coalesce((b.partie->>'departs')::int,0)+1;
 if d>2 then perform public.vacre_75_finir(b.id,false); return jsonb_build_object('status','lost','tax',b.base_tax); end if;
 for k in 1..110 loop o:=o||jsonb_build_array(jsonb_build_array(t,floor(random()*6)::int)); t:=t+greatest(20,44-k/2+floor(random()*16)::int); end loop;
 update public.vacre_39_battles set partie=jsonb_build_object('departs',d,'depart',round(extract(epoch from clock_timestamp())*1000),'f',o) where id=b.id;
 return jsonb_build_object('status','active','f',o,'vies',case when d=1 then 3 else 1 end,'tax',b.base_tax);
end $f$;
create function public.vacre_77_invasion_rejouer(p_f jsonb, p_vies integer, p_x integer[], p_t integer[]) returns jsonb language plpgsql immutable set search_path to '' as $f$
declare fx integer:=20; fy integer:=26; s integer:=1; pas integer:=0; suivant integer:=16; viv boolean[]:=array_fill(true,array[24]); reste integer:=24; bas integer:=3;
 cx integer[]:='{}'; cy integer[]:='{}'; gx integer[]:='{}'; gy integer[]:='{}'; nx integer[]; ny integer[]; fc integer[]; ft integer[]; fi integer:=1; ti integer:=1; der integer:=-99; px integer; av integer:=184; inv integer:=0; touches integer:=0; c integer; r integer; q integer; z integer;
begin
 select array_agg((w.e->>0)::int order by w.o),array_agg((w.e->>1)::int order by w.o) into ft,fc from jsonb_array_elements(p_f) with ordinality w(e,o);
 for n in 1..cardinality(p_x) loop
  px:=p_x[n]; if px is null or px<0 or px>368 or abs(px-av)>9 then return jsonb_build_object('invalide',true); end if; av:=px;
  if n>=suivant then
   if (s=1 and fx+6>140) or (s=-1 and fx-6<8) then s:=-s; fy:=fy+14; else fx:=fx+6*s; end if;
   pas:=pas+1; suivant:=n+greatest(4,16-pas/12);
   if fy+bas*46+42>=394 then return jsonb_build_object('gagne',false,'n',n,'touches',touches,'reste',reste); end if;
  end if;
  if ti<=cardinality(p_t) and p_t[ti]<=n then
   if p_t[ti]<>n or n-der<20 then return jsonb_build_object('invalide',true); end if;
   ti:=ti+1; der:=n; cx:=cx||(px+16); cy:=cy||396;
  end if;
  nx:='{}'; ny:='{}';
  for i in 1..cardinality(cx) loop
   z:=cy[i]-10; if z<0 then continue; end if; q:=-1;
   if cx[i]-fx+3>=0 and z-fy>=0 then c:=(cx[i]-fx+3)/44; r:=(z-fy)/46; if c<6 and r<4 and (cx[i]-fx+3)%44<38 and (z-fy)%46<42 then if viv[r*6+c+1] then q:=r*6+c+1; end if; end if; end if;
   if q>0 then viv[q]:=false; reste:=reste-1; if reste=0 then return jsonb_build_object('gagne',true,'n',n,'touches',touches,'reste',0); end if;
    while not(viv[bas*6+1] or viv[bas*6+2] or viv[bas*6+3] or viv[bas*6+4] or viv[bas*6+5] or viv[bas*6+6]) loop bas:=bas-1; end loop;
   else nx:=nx||cx[i]; ny:=ny||z; end if;
  end loop; cx:=nx; cy:=ny;
  if fi<=cardinality(ft) and ft[fi]=n then
   for i in 0..5 loop c:=(fc[fi]+i)%6; r:=3; while r>=0 and not viv[greatest(r,0)*6+c+1] loop r:=r-1; end loop;
    if r>=0 then gx:=gx||(fx+c*44+16); gy:=gy||(fy+r*46+30); exit; end if; end loop;
   fi:=fi+1;
  end if;
  nx:='{}'; ny:='{}';
  for i in 1..cardinality(gx) loop
   z:=gy[i]+4; if z>420 then continue; end if;
   if z>=378 and n>=inv and abs(gx[i]-px-16)<22 then touches:=touches+1; inv:=n+50; if touches>=p_vies then return jsonb_build_object('gagne',false,'n',n,'touches',touches,'reste',reste); end if; continue; end if;
   nx:=nx||gx[i]; ny:=ny||z;
  end loop; gx:=nx; gy:=ny;
 end loop;
 return jsonb_build_object('gagne',false,'n',cardinality(p_x),'touches',touches,'reste',reste,'inacheve',true);
end $f$;
create function public.vacre_77_invasion_fin(p_x integer[], p_t integer[]) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare u uuid:=auth.uid(); b public.vacre_39_battles%rowtype; r jsonb; ok boolean;
begin
 if u is null then raise exception 'Connexion requise'; end if;
 perform 1 from public.profiles where user_id=u for update;
 select * into b from public.vacre_39_battles where user_id=u and status='active' and jeu='invasion' for update;
 if not found or not b.partie ? 'f' then raise exception 'Aucune invasion en cours'; end if;
 p_x:=coalesce(p_x,'{}'::integer[]); p_t:=coalesce(p_t,'{}'::integer[]); if cardinality(p_x) not between 1 and 6000 or cardinality(p_t)>400 then raise exception 'Partie invalide'; end if;
 r:=public.vacre_77_invasion_rejouer(b.partie->'f',case when (b.partie->>'departs')::int=1 then 3 else 1 end,p_x,p_t);
 if r ? 'invalide' then raise exception 'Partie invalide'; end if;
 ok:=(r->>'gagne')::boolean;
 if ok and extract(epoch from clock_timestamp())*1000-(b.partie->>'depart')::numeric<(r->>'n')::int*20-1500 then raise exception 'Partie invalide'; end if;
 perform public.vacre_75_finir(b.id,ok);
 return jsonb_build_object('status',case when ok then 'won' else 'lost' end,'tax',b.base_tax,'touches',r->'touches','reste',r->'reste');
end $f$;
revoke all on function public.vacre_77_invasion_depart(),public.vacre_77_invasion_fin(integer[],integer[]),public.vacre_77_invasion_rejouer(jsonb,integer,integer[],integer[]) from public,anon,authenticated;
grant execute on function public.vacre_77_invasion_depart(),public.vacre_77_invasion_fin(integer[],integer[]) to authenticated;

/* ---------- 6. Le relevé de la banque connaît la tirelire ---------- */
do $p$ declare d text; a text:=E'  UNION ALL SELECT g.created_at,''Roulette''';
begin
 select replace(pg_get_functiondef(oid),chr(13),'') into d from pg_proc where oid='public.vacre_52_releve()'::regprocedure;
 if (length(d)-length(replace(d,a,'')))/length(a)<>1 then raise exception 'relevé : repère introuvable'; end if;
 execute replace(d,a,E'  UNION ALL SELECT r.created_at,''Tirelire'',''centimes'',1 FROM public.vacre_77_tirelire_repas r,b WHERE r.user_id=auth.uid() AND r.created_at>=b.lo\n'||a);
end $p$;

/* ---------- 7. Le fisc tire aussi l'invasion au sort (lancé une fois la page en ligne) ---------- */
create or replace function public.vacre_75_tirer(p_user uuid) returns text language sql security definer set search_path to '' as $f$
 with j as (select array['shifumi','course','invasion']||case when exists(select 1 from public.vacre_41_deck d join public.vacre_inventory i on i.user_id=d.user_id and i.card_name=d.card_name where d.user_id=p_user and d.amount>0 and i.quantity>0) then array['combat'] else '{}'::text[] end l)
 select l[1+floor(random()*cardinality(l))::int] from j $f$;
