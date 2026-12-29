-- 6.7 : chaque doublon tiré d'un booster ou d'un pack fait baisser le cours de 0,3 U (au plus 10 % du cours à la fois, 100 U par jour).
-- Table vacre_67_baisses(id,montant,cree), colonne vacre_54_hausses_jour.baisse, raison 'doublon' dans vacre_market_history.
-- vacre_67_doublons est appelée à la fin de vacre_open_boosters, vacre_open_wheel_boosters, vacre_464_buy_daily_pack et vacre_56_ouvrir.
CREATE OR REPLACE FUNCTION public.vacre_54_monter()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE p numeric; h numeric; b numeric; j date:=(now() AT TIME ZONE 'Europe/Paris')::date; t public.vacre_54_hausses_jour;
BEGIN
 IF NOT EXISTS(SELECT 1 FROM public.vacre_54_hausses) AND NOT EXISTS(SELECT 1 FROM public.vacre_67_baisses) THEN RETURN; END IF;
 SELECT price INTO p FROM public.vacre_market_state WHERE id=1 FOR UPDATE SKIP LOCKED;
 IF NOT FOUND THEN RETURN; END IF;
 WITH d AS (DELETE FROM public.vacre_54_hausses WHERE id>0 RETURNING montant) SELECT coalesce(sum(montant),0) INTO h FROM d;
 WITH d AS (DELETE FROM public.vacre_67_baisses WHERE id>0 RETURNING montant) SELECT coalesce(sum(montant),0) INTO b FROM d;
 SELECT * INTO t FROM public.vacre_54_hausses_jour WHERE jour=j;
 -- Dans chaque sens : au plus 10 % du cours à la fois et 100 U par jour pour tout le serveur.
 h:=greatest(0,round(least(h,p*0.10,100-coalesce(t.total,0)),6));
 b:=greatest(0,round(least(b,p*0.10,100-coalesce(t.baisse,0)),6));
 IF h=0 AND b=0 THEN RETURN; END IF;
 INSERT INTO public.vacre_54_hausses_jour(jour,total,baisse) VALUES(j,h,b) ON CONFLICT(jour) DO UPDATE SET total=public.vacre_54_hausses_jour.total+EXCLUDED.total,baisse=public.vacre_54_hausses_jour.baisse+EXCLUDED.baisse;
 p:=greatest(0.01,least(p+h-b,999999999999));
 UPDATE public.vacre_market_state SET price=p,updated_at=clock_timestamp() WHERE id=1;
 INSERT INTO public.vacre_market_history(recorded_at,price,reason) VALUES(clock_timestamp(),p,CASE WHEN h>=b THEN 'carte' ELSE 'doublon' END);
END $function$
;

CREATE OR REPLACE FUNCTION public.vacre_67_doublons(p_user uuid, p_cartes jsonb)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE n integer;
BEGIN
 SELECT coalesce(sum(d.n-CASE WHEN i.quantity>d.n THEN 0 ELSE 1 END),0) INTO n
 FROM (SELECT c->>'name' nom,count(*)::integer n FROM jsonb_array_elements(p_cartes) c WHERE NOT coalesce((c->>'is_urabucks')::boolean,false) GROUP BY 1) d
 JOIN public.vacre_inventory i ON i.user_id=p_user AND i.card_name=d.nom;
 IF n>0 THEN INSERT INTO public.vacre_67_baisses(montant) VALUES(n*0.3); END IF;
 RETURN n;
EXCEPTION WHEN OTHERS THEN RAISE WARNING 'vacre_67_doublons : %',SQLERRM; RETURN 0;
END $function$
;
