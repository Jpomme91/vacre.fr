-- 6.9 : rythme des boosters gratuits selon la collection : 11 min, 13 (communes), 15 (+ rares), 17 (+ épiques, plafond).
-- Table vacre_69_rythme(user_id,minutes,depuis) : un palier atteint reste acquis. vacre_54_boosters et vacre_53_rappels utilisent vacre_69_minutes(user_id).
CREATE OR REPLACE FUNCTION public.vacre_69_minutes(p_user uuid) RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE a integer; n integer:=11; c boolean; r boolean; e boolean;
BEGIN
 SELECT minutes INTO a FROM public.vacre_69_rythme WHERE user_id=p_user;
 IF a>=17 THEN RETURN a; END IF;
 SELECT bool_and(i.user_id IS NOT NULL) FILTER(WHERE t.rarity='common'),bool_and(i.user_id IS NOT NULL) FILTER(WHERE t.rarity='rare'),bool_and(i.user_id IS NOT NULL) FILTER(WHERE t.rarity='epic') INTO c,r,e
 FROM public.vacre_card_catalog t LEFT JOIN public.vacre_inventory i ON i.user_id=p_user AND i.card_name=t.name WHERE t.rarity IN('common','rare','epic');
 IF c THEN n:=13; IF r THEN n:=15; IF e THEN n:=17; END IF; END IF; END IF;
 IF n>coalesce(a,11) THEN INSERT INTO public.vacre_69_rythme(user_id,minutes) VALUES(p_user,n) ON CONFLICT(user_id) DO UPDATE SET minutes=EXCLUDED.minutes,depuis=now(); END IF;
 RETURN greatest(n,coalesce(a,11));
END $$;
-- vacre_booster_status : mêmes règles qu'avant, avec v_min:=vacre_69_minutes(v_uid) à la place de 11, et 'minutes' dans la réponse.
