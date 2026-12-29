-- 6.6 : Vacre Pet. Accessoires payés avec le vrai solde et gardés d'un compagnon à l'autre, souvenirs, nouveau départ après un décès ou une séparation.
-- Tables vacre_66_pet_achats(user_id,item,prix,created_at) et vacre_66_pet_souvenirs(user_id,nom,apparence,niveau,ne_le,fini_le,fin), lisibles par leur seul propriétaire.
CREATE OR REPLACE FUNCTION public.vacre_66_pet_ranger(p_user uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE p public.vacre_pet;
BEGIN
 DELETE FROM public.vacre_pet WHERE user_id=p_user AND stage IN('dead','abandoned') RETURNING * INTO p;
 IF NOT FOUND THEN RETURN false; END IF;
 INSERT INTO public.vacre_66_pet_souvenirs(user_id,nom,apparence,niveau,ne_le,fini_le,fin) VALUES(p_user,p.name,
  jsonb_build_object('shape',p.shape,'color',p.color,'eyes',p.eyes,'mustache',p.mustache,'beard',p.beard,'hair',p.hair,'equipped',p.equipped),
  p.level,p.hatch_at,CASE WHEN p.stage='dead' THEN coalesce(p.sick_since+interval '24 hours',p.last_tick) ELSE coalesce((SELECT a.abandoned_at FROM public.vacre_pet_archive a WHERE a.user_id=p_user AND a.abandoned_name=p.name),p.last_tick) END,p.stage);
 RETURN true;
END $function$
;
CREATE OR REPLACE FUNCTION public.vacre_pet_action(p_action text, p_data jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_user uuid := auth.uid(); v_pet public.vacre_pet%rowtype; v_now timestamptz := clock_timestamp();
 v_elapsed numeric; v_gain int; v_need int; v_cost int; v_item text; v_message text := ''; v_roll numeric; v_pas timestamptz;
 v_shapes text[] := array['rond','ovale','carre','rectangle','triangle','losange'];
 v_colors text[] := array['#f6c453','#a8d5ff','#ffabb8','#b7edbb','#c5b5ff','#ffa96b'];
 v_eyes text[] := array['ronds','endormis','joyeux','etoiles'];
 v_mustaches text[] := array['aucune','fine','bouclee'];
 v_beards text[] := array['aucune','bouc','courte'];
 v_hairs text[] := array['aucun','houppette','boucle','epi'];
begin
 if v_user is null then raise exception 'Connexion requise'; end if;
 if p_action='restart' then
   PERFORM 1 FROM public.profiles WHERE user_id=v_user FOR UPDATE;
   SELECT * INTO v_pet FROM public.vacre_pet WHERE user_id=v_user FOR UPDATE;
   IF NOT FOUND OR v_pet.stage NOT IN ('dead','abandoned') THEN RAISE EXCEPTION 'Ton compagnon est encore là';END IF;
   PERFORM public.vacre_66_pet_ranger(v_user);
   RETURN jsonb_build_object('reset',true);
 END IF;
 if p_action = 'adopt' then
  perform 1 from public.profiles where user_id=v_user for update;
  if exists(select 1 from public.vacre_pet where user_id=v_user and stage not in ('dead','abandoned')) then raise exception 'Tu possèdes déjà un compagnon';end if;
  if coalesce(length(trim(p_data->>'name')),0) not between 1 and 24 then raise exception 'Nom invalide'; end if;
  if not ((p_data->>'shape')=any(v_shapes) and (p_data->>'color')=any(v_colors) and (p_data->>'eyes')=any(v_eyes) and (p_data->>'mustache')=any(v_mustaches) and (p_data->>'beard')=any(v_beards) and (p_data->>'hair')=any(v_hairs)) then raise exception 'Apparence invalide'; end if;
  -- le compagnon précédent part dans les souvenirs, et sa garde-robe reste au joueur
  perform public.vacre_66_pet_ranger(v_user);
  insert into public.vacre_pet(user_id,name,shape,color,eyes,mustache,beard,hair,owned,temperament)
  values(v_user,trim(p_data->>'name'),p_data->>'shape',p_data->>'color',p_data->>'eyes',p_data->>'mustache',p_data->>'beard',p_data->>'hair',coalesce((select array_agg(a.item order by a.created_at) from public.vacre_66_pet_achats a where a.user_id=v_user),'{}'),(array['curieux','calme','joueur','timide','tetu','affectueux'])[1+floor(random()*6)::int]);
 end if;
 select * into v_pet from public.vacre_pet where user_id=v_user for update;
 if not found then raise exception 'Adopte un Vacre';end if;
 if v_pet.stage='egg' and v_now>=v_pet.hatch_at then
  update public.vacre_pet set stage='alive',event_message='Ton Vacre vient de sortir de son œuf !' where user_id=v_user;
  v_pet.stage := 'alive';
 end if;
 if v_pet.stage='alive' then
  -- par tranches de 2 heures : les baisses tombent juste, même si le jeu se met à jour toutes les minutes
  v_elapsed := 2*floor(greatest(0,extract(epoch from (v_now-v_pet.last_tick))/3600)/2);
  v_pas := v_pet.last_tick+v_elapsed*interval '1 hour'; v_elapsed := least(72,v_elapsed);
  update public.vacre_pet set hunger=greatest(0,hunger-floor(v_elapsed*3)::int),energy=greatest(0,energy-floor(v_elapsed*2)::int),hygiene=greatest(0,hygiene-floor(v_elapsed*2)::int),fun=greatest(0,fun-floor(v_elapsed*2.5)::int),affection=greatest(0,affection-floor(v_elapsed*1.5)::int),last_tick=v_pas where user_id=v_user;
  select * into v_pet from public.vacre_pet where user_id=v_user;
  if v_pet.disease is not null and v_now-v_pet.sick_since>=interval '24 hours' then
    update public.vacre_pet set stage='dead',event_message='Ton Vacre est décédé à la suite de sa maladie.' where user_id=v_user;
    v_pet.stage:='dead';
  elsif v_pet.disease is null and v_elapsed>0 and (v_pet.hunger<25 or v_pet.hygiene<25 or v_pet.energy<20) and random()<least(.4,v_elapsed*.025) then
    update public.vacre_pet set disease=(array['rhume','fievre','fatigue','allergie'])[1+floor(random()*4)::int],sick_since=v_now,event_message='Ton Vacre ne se sent pas bien : consulte les soins.' where user_id=v_user;
  end if;
  if v_pet.next_event_at<=v_now then
    v_roll:=random();
    v_message:=case when v_roll<.25 then 'Ton Vacre a trouvé une jolie pierre !' when v_roll<.5 then 'Une luciole est venue lui rendre visite.' when v_roll<.75 then 'Il a fait un drôle de rêve.' else 'Il a découvert un nouveau jeu !' end;
    update public.vacre_pet set event_message=v_message,next_event_at=v_now+(1+random()*4)*interval '1 hour',fun=least(100,fun+5) where user_id=v_user;
  end if;
 end if;
 select * into v_pet from public.vacre_pet where user_id=v_user;
 if p_action='abandon' then
   if v_pet.abandoned_once or v_pet.stage <> 'alive' then raise exception 'Abandon impossible';end if;
   insert into public.vacre_pet_archive(user_id,abandoned_name) values(v_user,v_pet.name) on conflict(user_id) do nothing;
   update public.vacre_pet set stage='abandoned',abandoned_once=true where user_id=v_user;
 elsif p_action in ('feed','sleep','wash','play','cuddle','heal') then
   if v_pet.stage<>'alive' then raise exception 'Ton Vacre n’est pas disponible';end if;
   if v_now-v_pet.last_action_at < interval '20 seconds' then raise exception 'Attends quelques secondes avant une nouvelle action';end if;
   if p_action='heal' then
     if v_pet.disease is null then raise exception 'Ton Vacre est en bonne santé';end if;
     update public.vacre_pet set disease=null,sick_since=null,energy=least(100,energy+15),event_message='Le traitement a fonctionné !' where user_id=v_user;
     v_gain:=12;
   else
     v_gain:=case p_action when 'play' then 18 when 'feed' then 12 when 'sleep' then 10 when 'wash' then 12 else 10 end;
     update public.vacre_pet set
       hunger=least(100,hunger+case when p_action='feed' then 28 else 0 end),
       energy=least(100,energy+case when p_action='sleep' then 32 else 0 end),
       hygiene=least(100,hygiene+case when p_action='wash' then 30 else 0 end),
       fun=least(100,fun+case when p_action='play' then 30 else 0 end),
       affection=least(100,affection+case when p_action='cuddle' then 27 else 0 end)
     where user_id=v_user;
   end if;
   update public.vacre_pet set xp=xp+v_gain,last_action_at=v_now where user_id=v_user;
   loop
    select * into v_pet from public.vacre_pet where user_id=v_user;
    v_need:=50+v_pet.level*25;
    exit when v_pet.level>=50 or v_pet.xp<v_need;
    update public.vacre_pet set level=level+1,xp=xp-v_need,event_message='Niveau supérieur !' where user_id=v_user;
   end loop;
 elsif p_action='buy' then
   if v_pet.stage<>'alive' then raise exception 'Le compagnon doit avoir éclos';end if;
   v_item:=p_data->>'item';
   v_cost:=case v_item when 'casquette' then 1200 when 'echarpe' then 1500 when 'gants' then 1700 when 'lunettes' then 2200 when 'bonnet' then 1400 else null end;
   if v_cost is null then raise exception 'Article inconnu';end if;
   if v_item=any(v_pet.owned) then raise exception 'Tu possèdes déjà cet accessoire';end if;
   perform public.vacre_50_bj_take(v_user,'ura',null,v_cost);
   insert into public.vacre_66_pet_achats(user_id,item,prix) values(v_user,v_item,v_cost) on conflict do nothing;
   update public.vacre_pet set owned=array_append(owned,v_item),equipped=array_append(case when v_item in ('casquette','bonnet') then array_remove(array_remove(equipped,'casquette'),'bonnet') else equipped end,v_item) where user_id=v_user;
 elsif p_action='equip' then
   v_item:=p_data->>'item';
   if not(v_item=any(v_pet.owned)) then raise exception 'Accessoire non possédé';end if;
   update public.vacre_pet set equipped=case when v_item=any(equipped) then array_remove(equipped,v_item) when v_item in ('casquette','bonnet') then array_append(array_remove(array_remove(equipped,'casquette'),'bonnet'),v_item) else array_append(equipped,v_item) end where user_id=v_user;
 elsif p_action not in ('sync','adopt') then raise exception 'Action inconnue';
 end if;
 return (select to_jsonb(t) from public.vacre_pet t where t.user_id=v_user);
end;
$function$
;
