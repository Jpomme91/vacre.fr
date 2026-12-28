-- VACRE 5.8 — Machine à sous : 100 urabucks le coup, trois images pareilles = 1 booster.
CREATE TABLE public.vacre_58_machine(id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,request_id uuid NOT NULL,images smallint[] NOT NULL,gagne boolean NOT NULL,prix integer NOT NULL,created_at timestamptz NOT NULL DEFAULT now(),UNIQUE(user_id,request_id));
CREATE INDEX vacre_58_machine_date ON public.vacre_58_machine(user_id,created_at DESC);
ALTER TABLE public.vacre_58_machine ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.vacre_58_machine FROM anon,authenticated;
CREATE FUNCTION public.vacre_58_etat() RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE u uuid:=auth.uid();
BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'Connexion requise'; END IF;
 RETURN jsonb_build_object('solde',coalesce((SELECT uracoin FROM public.vacre_market_wallets WHERE user_id=u),0),'boosters',(public.vacre_booster_status()->>'stock')::integer,
  'prix',100,'chance',10,'joues',(SELECT count(*) FROM public.vacre_58_machine WHERE user_id=u),'gagnes',(SELECT count(*) FROM public.vacre_58_machine WHERE user_id=u AND gagne));
END $$;
CREATE FUNCTION public.vacre_58_tirer(p_request_id uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE u uuid:=auth.uid(); m public.vacre_58_machine; h text; n integer; ok boolean; i smallint[]; s integer; k integer:=0;
BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'Connexion requise'; END IF;
 IF p_request_id IS NULL THEN RAISE EXCEPTION 'Coup invalide'; END IF;
 PERFORM 1 FROM public.profiles WHERE user_id=u FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Profil introuvable'; END IF;
 -- même coup renvoyé après une coupure : on rend le même résultat, sans repayer
 SELECT * INTO m FROM public.vacre_58_machine WHERE user_id=u AND request_id=p_request_id;
 IF NOT FOUND THEN
  s:=(public.vacre_booster_status()->>'stock')::integer;
  IF s>=10 THEN RAISE EXCEPTION 'Tu as déjà 10 boosters. Ouvres-en un avant de rejouer.'; END IF;
  PERFORM public.vacre_50_bj_take(u,'ura',NULL,100);
  h:=replace(gen_random_uuid()::text,'-','')||replace(gen_random_uuid()::text,'-','');
  ok:=('x'||substr(h,1,7))::bit(28)::integer%10=0;
  IF ok THEN n:=('x'||substr(h,33,7))::bit(28)::integer%8; i:=ARRAY[n,n,n]::smallint[];
  ELSE
   i:=ARRAY[('x'||substr(h,33,4))::bit(16)::integer%8,('x'||substr(h,37,4))::bit(16)::integer%8,('x'||substr(h,41,4))::bit(16)::integer%8]::smallint[];
   IF i[1]=i[2] AND i[2]=i[3] THEN i[3]:=(i[3]+1+('x'||substr(h,53,4))::bit(16)::integer%7)%8; END IF;
  END IF;
  INSERT INTO public.vacre_58_machine(user_id,request_id,images,gagne,prix) VALUES(u,p_request_id,i,ok,100) RETURNING * INTO m;
  IF ok THEN UPDATE public.profiles SET boosters=s+1,booster_regen_at=CASE WHEN s+1>=10 THEN now() ELSE booster_regen_at END,updated_at=now() WHERE user_id=u; END IF;
 END IF;
 RETURN public.vacre_58_etat()||jsonb_build_object('images',to_jsonb(m.images),'gagne',m.gagne);
END $$;
REVOKE ALL ON FUNCTION public.vacre_58_etat(),public.vacre_58_tirer(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.vacre_58_etat(),public.vacre_58_tirer(uuid) TO authenticated;
-- le relevé de la banque nomme ces mouvements
DO $do$ DECLARE d text:=pg_get_functiondef('public.vacre_52_releve()'::regprocedure); a text:='  UNION ALL SELECT e.created_at,''Impôts'','; BEGIN
 IF (length(d)-length(replace(d,a,'')))/length(a)<>1 THEN RAISE EXCEPTION 'Relevé : morceau introuvable'; END IF;
 EXECUTE replace(d,a,'  UNION ALL SELECT g.created_at,''Machine à sous'',NULL,1 FROM public.vacre_58_machine g,b WHERE g.user_id=auth.uid() AND g.created_at>=b.lo'||chr(10)||a);
END $do$;
