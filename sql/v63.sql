-- 6.3.1 : notifications du Market sur les vrais mouvements du cours, limite quotidienne revue.
CREATE OR REPLACE FUNCTION public.vacre_53_prevenir(p_user uuid, p_msg text, p_id text, p_mots jsonb DEFAULT '{}'::jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE m public.vacre_53_messages; t text; x text; k text; v text;
BEGIN
 IF p_user IS NULL OR NOT EXISTS(SELECT 1 FROM public.vacre_53_push_appareils WHERE user_id=p_user) THEN RETURN; END IF;
 SELECT * INTO m FROM public.vacre_53_messages WHERE cle=p_msg AND actif;
 IF NOT FOUND OR EXISTS(SELECT 1 FROM public.vacre_53_push_reglages WHERE user_id=p_user AND (m.genre=ANY(coupes) OR m.cle=ANY(coupes))) THEN RETURN; END IF;
 IF EXISTS(SELECT 1 FROM public.vacre_53_push_file WHERE user_id=p_user AND cle=p_msg||':'||p_id) THEN RETURN; END IF;
 -- Le Market a sa propre limite (3 h) ; les « booster prêt » et les essais ne prennent pas la place des autres messages.
 IF m.genre<>'market' AND (SELECT count(*) FROM public.vacre_53_push_file WHERE user_id=p_user AND created_at>now()-interval '1 day' AND (rappel OR NOT m.rappel) AND (p_msg IN ('booster_pret','essai') OR split_part(cle,':',1) NOT IN ('booster_pret','essai')))>=(CASE WHEN m.rappel THEN 3 ELSE 20 END) THEN RETURN; END IF;
 t:=m.titre; x:=m.texte;
 FOR k,v IN SELECT * FROM jsonb_each_text(p_mots) LOOP t:=replace(t,'{'||k||'}',coalesce(v,'')); x:=replace(x,'{'||k||'}',coalesce(v,'')); END LOOP;
 INSERT INTO public.vacre_53_push_file(user_id,genre,rappel,cle,titre,texte,page) VALUES(p_user,m.genre,m.rappel,p_msg||':'||p_id,left(t,80),left(x,180),CASE WHEN p_msg='annonce' THEN coalesce(p_mots->>'page',m.page) ELSE m.page END) ON CONFLICT DO NOTHING;
EXCEPTION WHEN OTHERS THEN RAISE WARNING 'vacre_53_prevenir % : %',p_msg,SQLERRM;
END $function$;

CREATE OR REPLACE FUNCTION public.vacre_53_rappels()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE p record; h integer:=extract(hour FROM now() AT TIME ZONE 'Europe/Paris'); d date:=(now() AT TIME ZONE 'Europe/Paris')::date; t timestamptz; k integer; x record; o jsonb; pris jsonb; e record; q numeric; sens text; px numeric; avant numeric;
BEGIN
 SELECT * INTO e FROM public.vacre_market_engine WHERE id=1;
 -- Market : un sursaut du moteur, ou 10 % de mouvement réel en une heure, quelle qu'en soit la cause (joueurs, cartes, sortilèges).
 SELECT price INTO px FROM public.vacre_market_state WHERE id=1;
 SELECT price INTO avant FROM public.vacre_market_history WHERE recorded_at<=now()-interval '1 hour' ORDER BY recorded_at DESC LIMIT 1;
 sens:=CASE WHEN px>=avant*1.10 THEN 'market_envol' WHEN px<=avant*0.90 THEN 'market_chute' WHEN e.event_until>now() AND e.event_kind='surge' THEN 'market_envol' WHEN e.event_until>now() AND e.event_kind='crash' THEN 'market_chute' END;
 FOR p IN SELECT f.user_id,f.boosters,f.booster_regen_at,v.last_seen_at FROM public.profiles f LEFT JOIN public.vacre_36_presence v USING(user_id) WHERE EXISTS(SELECT 1 FROM public.vacre_53_push_appareils a WHERE a.user_id=f.user_id) LOOP
  BEGIN
   t:=p.booster_regen_at+(10-p.boosters)*interval '11 minutes';
   IF p.boosters<10 AND t BETWEEN now()-interval '1 day' AND now() THEN PERFORM public.vacre_53_prevenir(p.user_id,'boosters_pleins',extract(epoch FROM p.booster_regen_at)::bigint::text); END IF;
   -- L'œuf et le compagnon : mêmes règles que le jeu (3 points de faim par heure, 24 h pour soigner).
   SELECT * INTO x FROM public.vacre_pet WHERE user_id=p.user_id;
   IF FOUND THEN
    IF x.stage='egg' AND x.hatch_at BETWEEN now()-interval '2 days' AND now() THEN PERFORM public.vacre_53_prevenir(p.user_id,'oeuf_eclos',extract(epoch FROM x.hatch_at)::bigint::text);
    ELSIF x.stage='alive' AND x.disease IS NOT NULL THEN
     k:=floor(24-extract(epoch FROM now()-x.sick_since)/3600);
     IF k BETWEEN 1 AND 12 THEN PERFORM public.vacre_53_prevenir(p.user_id,'pet_malade',extract(epoch FROM x.sick_since)::bigint::text,jsonb_build_object('nom',x.name,'nombre',k)); END IF;
     IF now()-x.sick_since BETWEEN interval '24 hours' AND interval '3 days' THEN PERFORM public.vacre_53_prevenir(p.user_id,'pet_mort',extract(epoch FROM x.sick_since)::bigint::text,jsonb_build_object('nom',x.name)); END IF;
    ELSIF x.stage='alive' AND x.hunger-floor(least(72,extract(epoch FROM now()-x.last_tick)/3600)*3)<25 THEN PERFORM public.vacre_53_prevenir(p.user_id,'pet_faim',extract(epoch FROM x.last_action_at)::bigint::text,jsonb_build_object('nom',x.name)); END IF;
   END IF;
   SELECT * INTO x FROM public.vacre_34_loans WHERE user_id=p.user_id AND closed_at IS NULL ORDER BY id DESC LIMIT 1;
   IF FOUND THEN
    t:=x.started_at+interval '48 hours';
    IF now() BETWEEN t-interval '6 hours' AND t THEN PERFORM public.vacre_53_prevenir(p.user_id,'credit_bientot',x.id::text,jsonb_build_object('heure',to_char(t AT TIME ZONE 'Europe/Paris','HH24"h"MI')));
    ELSIF now() BETWEEN t AND t+interval '2 days' THEN PERFORM public.vacre_53_prevenir(p.user_id,'credit_retard',x.id::text);
    ELSIF now() BETWEEN x.started_at+interval '7 days' AND x.started_at+interval '9 days' THEN PERFORM public.vacre_53_prevenir(p.user_id,'credit_saisie',x.id::text); END IF;
   END IF;
   -- la hausse prévient ceux qui ont des Vacres à vendre, la baisse prévient tout le monde ; une fois toutes les 3 heures au plus dans chaque sens
   IF sens IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.vacre_53_push_file z WHERE z.user_id=p.user_id AND z.cle LIKE sens||'%' AND z.created_at>now()-interval '3 hours') THEN
    SELECT floor(owned_vacre) INTO q FROM public.vacre_market_wallets WHERE user_id=p.user_id;
    IF q>=1 OR sens='market_chute' THEN PERFORM public.vacre_53_prevenir(p.user_id,sens,floor(extract(epoch FROM now()))::bigint::text,jsonb_build_object('nombre',translate(to_char(coalesce(q,0),'FM999,999,999,990'),',',' '))); END IF;
   END IF;
   IF h>=8 AND EXISTS(SELECT 1 FROM public.vacre_43_birthdays b WHERE b.user_id=p.user_id AND to_char(b.birthday,'MMDD')=to_char(d,'MMDD') AND coalesce(b.last_claim_year,0)<>extract(year FROM d)) THEN PERFORM public.vacre_53_prevenir(p.user_id,'anniversaire',to_char(d,'YYYY')); END IF;
   IF h>=17 AND p.last_seen_at<now()-interval '7 days' THEN PERFORM public.vacre_53_prevenir(p.user_id,'retour',extract(epoch FROM p.last_seen_at)::bigint::text); END IF;
   -- Rappels du jour : seulement pour qui est passé dans les 3 derniers jours, et pas pendant qu'il joue.
   CONTINUE WHEN h<9 OR h>21 OR p.last_seen_at IS NULL OR p.last_seen_at NOT BETWEEN now()-interval '3 days' AND now()-interval '20 minutes';
   SELECT max(created_at) dernier,count(*) FILTER(WHERE day_fr=d) nb INTO x FROM public.vacre_wheel_spins WHERE user_id=p.user_id;
   IF x.dernier+public.vacre_61_attente(p.user_id)<=now() AND x.nb<2 THEN PERFORM public.vacre_53_prevenir(p.user_id,'roue_prete',extract(epoch FROM x.dernier)::bigint::text); END IF;
   IF h>=17 THEN
    SELECT * INTO x FROM public.vacre_43_trees WHERE user_id=p.user_id;
    IF FOUND AND x.fruit_ready THEN PERFORM public.vacre_53_prevenir(p.user_id,'arbre_fruit',extract(epoch FROM x.updated_at)::bigint::text,jsonb_build_object('carte',x.fruit_card));
    ELSIF FOUND AND x.last_watered<d THEN PERFORM public.vacre_53_prevenir(p.user_id,'arbre_soif',x.last_watered::text); END IF;
    PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',p.user_id,'role','authenticated')::text,true);
    o:=public.vacre_38_overview(); PERFORM set_config('request.jwt.claims','',true);
    SELECT jsonb_agg(m->>'key') INTO pris FROM jsonb_array_elements(o->'missions') m WHERE (m->>'progress')::numeric>=(m->>'target')::numeric AND NOT (m->>'claimed')::boolean;
    IF pris IS NOT NULL THEN PERFORM public.vacre_53_prevenir(p.user_id,'quetes_pretes',md5(pris::text||date_trunc('week',d)::text),jsonb_build_object('nombre',jsonb_array_length(pris))); END IF;
    IF extract(isodow FROM d)=7 THEN
     IF EXISTS(SELECT 1 FROM jsonb_array_elements(o->'missions') m WHERE m->>'kind'='weekly' AND (m->>'progress')::numeric BETWEEN 1 AND (m->>'target')::numeric-1) THEN PERFORM public.vacre_53_prevenir(p.user_id,'quetes_semaine',d::text); END IF;
     IF EXISTS(SELECT 1 FROM public.vacre_45_tax_state s WHERE s.user_id=p.user_id AND s.last_assessed>0) THEN PERFORM public.vacre_53_prevenir(p.user_id,'isv_demain',d::text); END IF;
    END IF;
   END IF;
   SELECT max(rotation_day) dernier INTO x FROM public.vacre_vx_crafts WHERE user_id=p.user_id AND used_free;
   IF h>=11 AND x.dernier<d THEN PERFORM public.vacre_53_prevenir(p.user_id,'vacrerie_gratuite',x.dernier::text); END IF;
   -- La boutique change tous les jours : on le rappelle à qui y a acheté dans la semaine, une fois après chaque achat.
   SELECT max(q2.j) dernier INTO x FROM (SELECT max(rotation_day) j FROM public.vacre_28_shop_purchases WHERE user_id=p.user_id UNION ALL SELECT max(purchase_day) FROM public.vacre_464_daily_pack_purchases WHERE user_id=p.user_id) q2;
   IF h>=10 AND x.dernier BETWEEN d-7 AND d-1 THEN PERFORM public.vacre_53_prevenir(p.user_id,'boutique_jour',x.dernier::text); END IF;
  EXCEPTION WHEN OTHERS THEN PERFORM set_config('request.jwt.claims','',true); RAISE WARNING 'vacre_53_rappels : %',SQLERRM; END;
 END LOOP;
END $function$;
