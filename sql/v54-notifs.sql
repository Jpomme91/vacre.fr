-- VACRE 5.4 — Notifications envoyées tout de suite, et « un booster est prêt » quand le stock était à zéro.
INSERT INTO public.vacre_53_messages(ordre,cle,nom,genre,rappel,page,titre,texte) VALUES(0,'booster_pret','Booster prêt après un stock vide','boosters',false,'accueil','Un booster est prêt','Tu n’en avais plus. Viens l’ouvrir.') ON CONFLICT DO NOTHING;

-- Dès qu'un message entre dans la file, on demande l'envoi, une seule fois par opération. La tournée de chaque minute reste le filet de sécurité.
CREATE OR REPLACE FUNCTION public.vacre_54_envoi_direct() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
BEGIN
 BEGIN
  IF coalesce(current_setting('vacre.envoi',true),'')<>'1' AND EXISTS(SELECT 1 FROM nouveaux n JOIN public.vacre_53_push_file f ON f.id=n.id WHERE public.vacre_53_a_envoyer(f)) THEN
   PERFORM net.http_post(url:='https://pzowkuzolstiwhdnzphp.supabase.co/functions/v1/vacre-push',body:='{}'::jsonb,headers:=jsonb_build_object('Content-Type','application/json','x-vacre-jeton',(SELECT jeton FROM public.vacre_53_push_cles)),timeout_milliseconds:=20000);
   PERFORM set_config('vacre.envoi','1',true);
  END IF;
 EXCEPTION WHEN OTHERS THEN RAISE WARNING 'vacre_54_envoi_direct : %',SQLERRM; END;
 RETURN NULL;
END $$;
DROP TRIGGER IF EXISTS vacre_54_envoi ON public.vacre_53_push_file;
CREATE TRIGGER vacre_54_envoi AFTER INSERT ON public.vacre_53_push_file REFERENCING NEW TABLE AS nouveaux FOR EACH STATEMENT EXECUTE FUNCTION public.vacre_54_envoi_direct();

-- Toutes les 15 secondes : premier booster revenu, ou stock plein.
CREATE OR REPLACE FUNCTION public.vacre_54_boosters() RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE p record; t timestamptz;
BEGIN
 FOR p IN SELECT f.user_id,f.boosters,f.booster_regen_at r FROM public.profiles f WHERE f.boosters<10 AND f.booster_regen_at IS NOT NULL AND EXISTS(SELECT 1 FROM public.vacre_53_push_appareils a WHERE a.user_id=f.user_id) LOOP
  t:=p.r+interval '11 minutes';
  IF p.boosters<=0 AND t BETWEEN now()-interval '15 minutes' AND now() THEN PERFORM public.vacre_53_prevenir(p.user_id,'booster_pret',extract(epoch FROM p.r)::bigint::text); END IF;
  t:=p.r+(10-p.boosters)*interval '11 minutes';
  IF t BETWEEN now()-interval '1 day' AND now() THEN PERFORM public.vacre_53_prevenir(p.user_id,'boosters_pleins',extract(epoch FROM p.r)::bigint::text); END IF;
 END LOOP;
END $$;

-- Un « booster prêt » resté bloqué par la nuit n'a plus d'intérêt le matin. Le journal des tâches garde deux jours.
CREATE OR REPLACE FUNCTION public.vacre_54_menage() RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
BEGIN
 DELETE FROM public.vacre_53_push_file WHERE sent_at IS NULL AND cle LIKE 'booster_pret:%' AND created_at<now()-interval '30 minutes';
 DELETE FROM cron.job_run_details WHERE start_time<now()-interval '2 days';
END $$;
REVOKE ALL ON FUNCTION public.vacre_54_envoi_direct(),public.vacre_54_boosters(),public.vacre_54_menage() FROM PUBLIC,anon,authenticated;
SELECT cron.schedule('vacre-54-boosters','15 seconds','SELECT public.vacre_54_boosters();');
SELECT cron.schedule('vacre-54-menage','*/10 * * * *','SELECT public.vacre_54_menage();');
