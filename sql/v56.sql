-- VACRE 5.6 — Parrainage. Un God Pack de 15 cartes pour le parrain et pour le filleul, une fois que le filleul a vraiment joué : 20 boosters ouverts, sur 3 jours différents.
CREATE TABLE public.vacre_56_codes(user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,code text NOT NULL UNIQUE CHECK (code ~ '^[A-Z2-9]{6}$'));
CREATE TABLE public.vacre_56_parrainages(
 user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE, -- le filleul : un seul parrain, pour toujours
 parrain uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 cree timestamptz NOT NULL DEFAULT now(),boosters integer NOT NULL DEFAULT 0,jours date[] NOT NULL DEFAULT '{}',
 valide timestamptz,parrain_ouvert timestamptz,filleul_ouvert timestamptz,CHECK (user_id<>parrain));
CREATE INDEX vacre_56_parrainages_parrain ON public.vacre_56_parrainages(parrain,cree DESC);
ALTER TABLE public.vacre_56_codes ENABLE ROW LEVEL SECURITY;ALTER TABLE public.vacre_56_parrainages ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.vacre_56_codes,public.vacre_56_parrainages FROM PUBLIC,anon,authenticated;

CREATE FUNCTION public.vacre_56_etat() RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE u uuid:=auth.uid(); c text; i integer;
BEGIN
 IF u IS NULL THEN RETURN NULL; END IF;
 SELECT code INTO c FROM public.vacre_56_codes WHERE user_id=u;
 IF c IS NULL AND EXISTS(SELECT 1 FROM public.profiles WHERE user_id=u) THEN
  FOR i IN 1..12 LOOP -- sans O, 0, I, 1 : on doit pouvoir le dicter
   SELECT string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789',1+floor(random()*32)::integer,1),'') INTO c FROM generate_series(1,6);
   INSERT INTO public.vacre_56_codes VALUES(u,c) ON CONFLICT DO NOTHING;
   SELECT code INTO c FROM public.vacre_56_codes WHERE user_id=u; EXIT WHEN c IS NOT NULL;
  END LOOP;
 END IF;
 RETURN jsonb_build_object('code',c,
  'filleuls',(SELECT coalesce(jsonb_agg(jsonb_build_object('id',p.user_id,'nom',coalesce(nullif(btrim(f.username),''),'Joueur'),'boosters',least(p.boosters,20),'jours',least(cardinality(p.jours),3),'valide',p.valide IS NOT NULL,'ouvert',p.parrain_ouvert IS NOT NULL) ORDER BY p.cree DESC),'[]') FROM public.vacre_56_parrainages p JOIN public.profiles f ON f.user_id=p.user_id WHERE p.parrain=u),
  'parrain',(SELECT jsonb_build_object('id',p.parrain,'nom',coalesce(nullif(btrim(f.username),''),'Joueur'),'boosters',least(p.boosters,20),'jours',least(cardinality(p.jours),3),'valide',p.valide IS NOT NULL,'ouvert',p.filleul_ouvert IS NOT NULL) FROM public.vacre_56_parrainages p JOIN public.profiles f ON f.user_id=p.parrain WHERE p.user_id=u),
  'peut_rejoindre',NOT EXISTS(SELECT 1 FROM public.vacre_56_parrainages WHERE user_id=u) AND EXISTS(SELECT 1 FROM public.profiles WHERE user_id=u AND created_at>now()-interval '7 days'));
END $$;

CREATE FUNCTION public.vacre_56_rejoindre(p_code text) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE u uuid:=auth.uid(); q uuid; moi timestamptz; lui timestamptz; n text;
BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'Connecte-toi d’abord.'; END IF;
 SELECT user_id INTO q FROM public.vacre_56_codes WHERE code=upper(btrim(coalesce(p_code,'')));
 IF q IS NULL THEN RAISE EXCEPTION 'Ce code n’existe pas. Vérifie les 6 caractères.'; END IF;
 IF q=u THEN RAISE EXCEPTION 'C’est ton propre code.'; END IF;
 SELECT created_at INTO moi FROM public.profiles WHERE user_id=u; SELECT created_at,username INTO lui,n FROM public.profiles WHERE user_id=q FOR UPDATE;
 IF EXISTS(SELECT 1 FROM public.vacre_56_parrainages WHERE user_id=u) THEN RAISE EXCEPTION 'Tu as déjà un parrain.'; END IF;
 IF moi IS NULL OR moi<now()-interval '7 days' THEN RAISE EXCEPTION 'Un code s’utilise pendant la première semaine du compte.'; END IF;
 IF lui IS NULL OR lui>=moi THEN RAISE EXCEPTION 'Ton parrain doit être inscrit avant toi.'; END IF;
 IF (SELECT count(*) FROM public.vacre_56_parrainages WHERE parrain=q AND cree>now()-interval '30 days')>=5 THEN RAISE EXCEPTION 'Ce joueur a déjà parrainé 5 personnes ce mois-ci.'; END IF;
 INSERT INTO public.vacre_56_parrainages(user_id,parrain) VALUES(u,q) ON CONFLICT DO NOTHING;
 PERFORM public.vacre_53_prevenir(q,'filleul_arrive',u::text,public.vacre_53_qui(u::text));
 RETURN coalesce(n,'Joueur');
END $$;

-- appelée à chaque ouverture de boosters ; ne peut jamais la faire échouer
CREATE FUNCTION public.vacre_56_compter(p_user uuid,p_nombre integer) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE j date:=(now() AT TIME ZONE 'Europe/Paris')::date; p public.vacre_56_parrainages%ROWTYPE;
BEGIN
 BEGIN
  UPDATE public.vacre_56_parrainages SET boosters=least(boosters+greatest(p_nombre,0),100000),jours=CASE WHEN j=ANY(jours) THEN jours ELSE jours||j END WHERE user_id=p_user AND valide IS NULL RETURNING * INTO p;
  IF FOUND AND p.boosters>=20 AND cardinality(p.jours)>=3 THEN
   UPDATE public.vacre_56_parrainages SET valide=now() WHERE user_id=p_user;
   PERFORM public.vacre_53_prevenir(p.parrain,'parrainage_gagne',p_user::text,public.vacre_53_qui(p_user::text));
   PERFORM public.vacre_53_prevenir(p_user,'filleul_gagne',p.parrain::text,public.vacre_53_qui(p.parrain::text));
  END IF;
 EXCEPTION WHEN OTHERS THEN RAISE WARNING 'vacre_56_compter : %',SQLERRM; END;
END $$;

-- 7 légendaires, 7 mythiques, et une quinzième : 1 chance sur 10 d'être une carte spéciale, sinon une mythique
CREATE FUNCTION public.vacre_56_ouvrir(p_filleul uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE u uuid:=auth.uid(); p public.vacre_56_parrainages%ROWTYPE; c record; l jsonb:='[]'; i integer;
BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'Connecte-toi d’abord.'; END IF;
 PERFORM 1 FROM public.profiles WHERE user_id=u FOR UPDATE;
 SELECT * INTO p FROM public.vacre_56_parrainages WHERE user_id=p_filleul FOR UPDATE;
 IF NOT FOUND OR u NOT IN (p.user_id,p.parrain) THEN RAISE EXCEPTION 'Parrainage introuvable.'; END IF;
 IF p.valide IS NULL THEN RAISE EXCEPTION 'Encore un peu de patience : il faut 20 boosters ouverts, sur 3 jours différents.'; END IF;
 IF (CASE WHEN u=p.parrain THEN p.parrain_ouvert ELSE p.filleul_ouvert END) IS NOT NULL THEN RAISE EXCEPTION 'Tu as déjà ouvert ce God Pack.'; END IF;
 FOR i IN 1..15 LOOP
  c:=NULL;
  IF i=15 AND random()<0.10 THEN SELECT name,rarity,symbol INTO c FROM public.vacre_card_catalog WHERE rarity='special' ORDER BY random() LIMIT 1;
  END IF;
  IF c IS NULL THEN SELECT * INTO c FROM public.vacre_461_pack_card(u,CASE WHEN i<=7 THEN 'legendary' ELSE 'mythic' END); END IF;
  IF c.name IS NULL THEN RAISE EXCEPTION 'Catalogue incomplet'; END IF;
  INSERT INTO public.vacre_inventory(user_id,card_name,quantity) VALUES(u,c.name,1) ON CONFLICT(user_id,card_name) DO UPDATE SET quantity=public.vacre_inventory.quantity+1;
  UPDATE public.profiles SET collection=CASE WHEN coalesce(to_jsonb(collection),'[]'::jsonb) ? c.name THEN collection ELSE coalesce(to_jsonb(collection),'[]'::jsonb)||to_jsonb(ARRAY[c.name]) END WHERE user_id=u;
  l:=l||jsonb_build_array(jsonb_build_object('name',c.name,'rarity',c.rarity,'symbol',c.symbol));
 END LOOP;
 UPDATE public.vacre_56_parrainages SET parrain_ouvert=CASE WHEN u=parrain THEN now() ELSE parrain_ouvert END,filleul_ouvert=CASE WHEN u=user_id THEN now() ELSE filleul_ouvert END WHERE user_id=p_filleul;
 RETURN jsonb_build_object('cards',l,'collection',(SELECT collection FROM public.profiles WHERE user_id=u));
END $$;

INSERT INTO public.vacre_53_messages(ordre,cle,nom,genre,rappel,page,titre,texte) VALUES
 (43,'filleul_arrive','Nouveau filleul','amis',false,'amis','{joueur} s’est inscrit avec ton code','Un God Pack t’attend quand il aura ouvert 20 boosters sur 3 jours.'),
 (44,'parrainage_gagne','God Pack de parrainage','amis',false,'amis','Ton God Pack est prêt','{joueur} a assez joué. Viens l’ouvrir dans l’onglet social.'),
 (45,'filleul_gagne','God Pack de bienvenue','amis',false,'amis','Ton God Pack est prêt','Tu as bien joué, et {joueur} gagne le sien aussi.');

DO $do$
DECLARE d text:=pg_get_functiondef('public.vacre_open_boosters(integer)'::regprocedure); a text:='return jsonb_build_object(''packs'',v_packs';
BEGIN
 IF (length(d)-length(replace(d,a,'')))/length(a)<>1 THEN RAISE EXCEPTION 'vacre_open_boosters a changé'; END IF;
 EXECUTE replace(d,a,'perform public.vacre_56_compter(v_uid,p_count);'||chr(10)||' '||a);
END $do$;

-- la pastille du menu compte aussi les God Packs de parrainage à ouvrir
CREATE OR REPLACE FUNCTION public.vacre_social_unread() RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT jsonb_build_object(
 'transfers',(SELECT count(*) FROM public.vacre_transfers WHERE receiver_id=auth.uid() AND status='pending'),
 'friends',(SELECT count(*) FROM public.vacre_friendships WHERE addressee_id=auth.uid() AND status='pending'),
 'packs',(SELECT count(*) FROM public.vacre_28_gift_packs WHERE recipient=auth.uid() AND status='pending')+(SELECT count(*) FROM public.vacre_56_parrainages WHERE valide IS NOT NULL AND ((parrain=auth.uid() AND parrain_ouvert IS NULL) OR (user_id=auth.uid() AND filleul_ouvert IS NULL))));
$$;

REVOKE ALL ON FUNCTION public.vacre_56_compter(uuid,integer) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.vacre_56_etat(),public.vacre_56_rejoindre(text),public.vacre_56_ouvrir(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.vacre_56_etat(),public.vacre_56_rejoindre(text),public.vacre_56_ouvrir(uuid) TO authenticated;
