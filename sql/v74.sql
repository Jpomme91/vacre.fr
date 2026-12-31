-- 7.4 : le rythme des boosters suit la collection du moment (plus de palier gardé à vie ; la table vacre_69_rythme ne sert plus).
create or replace function public.vacre_69_minutes(p_user uuid) returns integer language plpgsql stable security definer set search_path to '' as $function$
DECLARE c boolean; r boolean; e boolean;
BEGIN
 SELECT bool_and(i.user_id IS NOT NULL) FILTER(WHERE t.rarity='common'),bool_and(i.user_id IS NOT NULL) FILTER(WHERE t.rarity='rare'),bool_and(i.user_id IS NOT NULL) FILTER(WHERE t.rarity='epic') INTO c,r,e
 FROM public.vacre_card_catalog t LEFT JOIN public.vacre_inventory i ON i.user_id=p_user AND i.card_name=t.name WHERE t.rarity IN('common','rare','epic');
 RETURN CASE WHEN c AND r AND e THEN 17 WHEN c AND r THEN 15 WHEN c THEN 13 ELSE 11 END;
END $function$;

-- 7.4.1 : urabucks trouvés dans les boosters divisés par deux (vacre_open_boosters) : 100 / 250 / 500 / 1500 / 5000.
