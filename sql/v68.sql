-- 6.8 : date de première obtention pour trier la collection (à défaut, date de création de la ligne).
CREATE OR REPLACE FUNCTION public.vacre_inventory_status_v24() RETURNS jsonb LANGUAGE sql SECURITY DEFINER SET search_path TO '' AS $$
 SELECT jsonb_build_object('items',COALESCE((
  SELECT jsonb_agg(jsonb_build_object('name',card_name,'quantity',quantity,
    'last_obtained_at',last_obtained_at,'first_obtained_at',first_obtained_at,'depuis',coalesce(first_obtained_at,created_at)))
  FROM public.vacre_inventory WHERE user_id=auth.uid() AND quantity>0
 ),'[]'::jsonb));
$$;
