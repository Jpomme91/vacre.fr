-- VACRE 7.8 — La machine à pince (déjà en place sur le serveur).
create table public.vacre_78_pince(user_id uuid primary key references public.profiles(user_id) on delete cascade, bac jsonb not null, updated_at timestamptz not null default now());
create table public.vacre_78_pince_coups(id bigint generated always as identity primary key, user_id uuid not null references public.profiles(user_id) on delete cascade, request_id uuid not null, objet jsonb, fin text not null check (fin in ('vide','bas','haut','bord','gagne')), place integer, prix integer not null, created_at timestamptz not null default now(), unique(user_id,request_id));
create index on public.vacre_78_pince_coups(user_id,created_at desc);
alter table public.vacre_78_pince enable row level security; alter table public.vacre_78_pince_coups enable row level security;
revoke all on public.vacre_78_pince,public.vacre_78_pince_coups from anon,authenticated;
CREATE OR REPLACE FUNCTION public.vacre_78_pince_bac()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare b jsonb:='[]'; i integer; z integer:=floor(random()*9)::int;
begin for i in 0..8 loop b:=b||jsonb_build_array(public.vacre_78_pince_objet(i=z)); end loop; return b; end $function$
;
CREATE OR REPLACE FUNCTION public.vacre_78_pince_etat()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare u uuid:=auth.uid(); b jsonb;
begin
 if u is null then raise exception 'Connexion requise'; end if;
 select bac into b from public.vacre_78_pince where user_id=u;
 if b is null then insert into public.vacre_78_pince(user_id,bac) values(u,public.vacre_78_pince_bac()) on conflict(user_id) do update set updated_at=now() returning bac into b; end if;
 return jsonb_build_object('bac',b,'prix',100,'solde',coalesce((select uracoin from public.vacre_market_wallets where user_id=u),0),
  'joues',(select count(*) from public.vacre_78_pince_coups where user_id=u),'gagnes',(select count(*) from public.vacre_78_pince_coups where user_id=u and fin='gagne'));
end $function$
;
CREATE OR REPLACE FUNCTION public.vacre_78_pince_jouer(p_request_id uuid, p_x integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare u uuid:=auth.uid(); m public.vacre_78_pince_coups; b jsonb; o jsonb; p integer; e numeric; t numeric; r float8; f text; z integer;
begin
 if u is null then raise exception 'Connexion requise'; end if;
 if p_request_id is null or p_x is null or p_x not between 0 and 1000 then raise exception 'Coup invalide'; end if;
 perform 1 from public.profiles where user_id=u for update; if not found then raise exception 'Profil introuvable'; end if;
 select * into m from public.vacre_78_pince_coups where user_id=u and request_id=p_request_id;
 if not found then
  perform public.vacre_78_pince_etat();
  select bac into b from public.vacre_78_pince where user_id=u for update;
  perform public.vacre_50_bj_take(u,'ura',null,100);
  p:=round((p_x-270)/80.0)::int; if p between 0 and 8 then e:=abs(p_x-270-80*p); else p:=null; end if;
  if p is null or e>40 then p:=null; f:='vide';
  else
   o:=b->p; t:=public.vacre_78_pince_tenue(o)*(1-greatest(0,e-5)/40); r:=random();
   if r<t then f:='gagne'; else r:=random(); f:=case when e>24 or r<0.28 then 'bas' when r<0.6 then 'haut' else 'bord' end; end if;
   if f='gagne' then
    if o->>'g'='sac' then update public.vacre_market_wallets set uracoin=uracoin+(o->>'u')::int,updated_at=now() where user_id=u;
    elsif o->>'g'='booster' then update public.profiles set boosters=boosters+1,updated_at=now() where user_id=u;
    else
     insert into public.vacre_inventory(user_id,card_name,quantity) values(u,o->>'n',1) on conflict(user_id,card_name) do update set quantity=public.vacre_inventory.quantity+1,updated_at=now();
     update public.profiles set collection=case when coalesce(collection,'[]'::jsonb) ? (o->>'n') then collection else coalesce(collection,'[]'::jsonb)||to_jsonb(array[o->>'n']) end,updated_at=now() where user_id=u;
    end if;
    b:=jsonb_set(b,array[p::text],public.vacre_78_pince_objet(not exists(select 1 from jsonb_array_elements(b) with ordinality w(v,i) where i-1<>p and public.vacre_78_pince_tenue(v)<=0.05)));
   else
    -- il retombe ailleurs dans le tas
    z:=(p+1+floor(random()*8)::int)%9; b:=jsonb_set(jsonb_set(b,array[p::text],b->z),array[z::text],o);
   end if;
   update public.vacre_78_pince set bac=b,updated_at=now() where user_id=u;
  end if;
  insert into public.vacre_78_pince_coups(user_id,request_id,objet,fin,place,prix) values(u,p_request_id,o,f,p,100) returning * into m;
 end if;
 return public.vacre_78_pince_etat()||jsonb_build_object('fin',m.fin,'objet',m.objet,'place',m.place);
end $function$
;
CREATE OR REPLACE FUNCTION public.vacre_78_pince_objet(p_beau boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare r float8:=random(); q float8:=random(); k text; c record;
begin
 if p_beau then r:=case when r<0.35 then 0.41 else 0.9 end; q:=case when q<0.7 then 0.9 else 0.98 end; end if;
 if r<0.24 then return jsonb_build_object('g','sac','u',150); elsif r<0.38 then return jsonb_build_object('g','sac','u',400); elsif r<0.43 then return jsonb_build_object('g','sac','u',1500);
 elsif r<0.60 then return jsonb_build_object('g','booster'); end if;
 k:=case when q<0.40 then 'common' when q<0.68 then 'rare' when q<0.86 then 'epic' when q<0.96 then 'legendary' else 'mythic' end;
 select name,symbol into c from public.vacre_card_catalog where rarity=k order by random() limit 1;
 return jsonb_build_object('g','carte','n',c.name,'s',c.symbol,'r',k);
end $function$
;
CREATE OR REPLACE FUNCTION public.vacre_78_pince_tenue(o jsonb)
 RETURNS numeric
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
 select case o->>'g' when 'sac' then case (o->>'u')::int when 150 then 0.40 when 400 then 0.18 else 0.05 end when 'booster' then 0.12
  else case o->>'r' when 'common' then 0.40 when 'rare' then 0.25 when 'epic' then 0.12 when 'legendary' then 0.05 else 0.02 end end $function$
;
revoke all on function public.vacre_78_pince_objet(boolean),public.vacre_78_pince_bac(),public.vacre_78_pince_tenue(jsonb),public.vacre_78_pince_etat(),public.vacre_78_pince_jouer(uuid,integer) from public,anon,authenticated;
grant execute on function public.vacre_78_pince_etat(),public.vacre_78_pince_jouer(uuid,integer) to authenticated;
-- Le relevé de la banque (vacre_52_releve) connaît aussi « Machine à pince ».
