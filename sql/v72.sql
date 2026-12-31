-- 7.2 : quatrième niveau d'évolution. Le passage 3 -> 4 coûte et rapporte le double des autres.
alter table public.vacre_card_levels drop constraint vacre_card_levels_level_check, add constraint vacre_card_levels_level_check check (level between 1 and 4);
do $c$ declare n text; begin select conname into strict n from pg_constraint where conrelid='public.vacre_33_listings'::regclass and pg_get_constraintdef(oid) ilike '%level_at_listing%'; execute format('alter table public.vacre_33_listings drop constraint %I, add constraint %I check (level_at_listing between 1 and 4)',n,n); end $c$;
do $p$
declare r record; d text; k integer;
begin
 for r in select * from (values
  ('vacre_card_evolve','lvl>=3','lvl>=4'),
  ('vacre_card_evolve',E' IF lvl>=4 THEN RAISE EXCEPTION ''Niveau maximum atteint''; END IF;',E' IF lvl>=4 THEN RAISE EXCEPTION ''Niveau maximum atteint''; END IF;\n IF lvl=3 THEN cost:=cost*2; bonus:=bonus*2; END IF;'),
  ('vacre_463_daily_packs','l.level>=3','l.level>=4'),
  ('vacre_461_pack_card','l.level>=3','l.level>=4'),
  ('vacre_38_mission_progress','AND level=3;','AND level>=3;'),
  ('vacre_33_store','least(3,coalesce(level,1))','least(4,coalesce(level,1))'),
  ('vacre_33_store','WHEN 3 THEN 2 ELSE 1 END','WHEN 3 THEN 2 WHEN 4 THEN 2.5 ELSE 1 END'),
  ('vacre_39_fight_turn','CASE WHEN v_level>=3 THEN 8','CASE WHEN v_level>=4 THEN 15 WHEN v_level=3 THEN 8'),
  ('vacre_61_evoluer_rarete','i.quantity>cout AND coalesce(v.level,1)<3','i.quantity>cout*(CASE WHEN coalesce(v.level,1)=3 THEN 2 ELSE 1 END) AND coalesce(v.level,1)<4'),
  ('vacre_61_evoluer_rarete','WHILE n<3 AND q>cout LOOP','WHILE n<4 AND q>cout*(CASE WHEN n=3 THEN 2 ELSE 1 END) LOOP'),
  ('vacre_61_evoluer_rarete','dep:=dep+cout;','dep:=dep+(j->>''spent'')::integer;')
 ) v(f,a,b) loop
  select replace(pg_get_functiondef(p.oid),chr(13),'') into strict d from pg_proc p where p.pronamespace='public'::regnamespace and p.proname=r.f;
  k:=(length(d)-length(replace(d,r.a,'')))/length(r.a);
  if k<>1 then raise exception '% : % trouvé % fois',r.f,r.a,k; end if;
  if r.a<>r.b then execute replace(d,r.a,r.b); end if;
 end loop;
end $p$;
-- 7.2.1 : finalement, le passage 3 -> 4 coûte et rapporte comme les autres (migration vacre_721 : retrait des trois « * 2 »).
