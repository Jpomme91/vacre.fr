-- VACRE 5.4 — Onglet social : un seul appel pour tout charger, demandes annulables, amis retirables, échanges reprenables.
BEGIN;

-- Tout ce que l'onglet affiche, en une fois.
CREATE OR REPLACE FUNCTION public.vacre_54_social() RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 WITH moi AS (SELECT auth.uid() AS u),
 liens AS (
  SELECT f.id,f.status,f.created_at,f.requester_id=m.u AS envoyee,CASE WHEN f.requester_id=m.u THEN f.addressee_id ELSE f.requester_id END AS qui
  FROM public.vacre_friendships f,moi m WHERE m.u IN (f.requester_id,f.addressee_id) AND f.status IN ('pending','accepted')
 ), gens AS (
  SELECT l.*,coalesce(nullif(btrim(p.username),''),'Joueur') AS nom,coalesce(s.show_last_seen,true) AS montre,pr.last_seen_at
  FROM liens l JOIN public.profiles p ON p.user_id=l.qui
  LEFT JOIN public.vacre_profile_settings s ON s.user_id=l.qui LEFT JOIN public.vacre_36_presence pr ON pr.user_id=l.qui
 )
 SELECT CASE WHEN (SELECT u FROM moi) IS NULL THEN NULL ELSE jsonb_build_object(
  'amis',(SELECT coalesce(jsonb_agg(jsonb_build_object('id',qui,'nom',nom,'cache',NOT montre,'vu',CASE WHEN montre THEN last_seen_at END,'la',montre AND coalesce(last_seen_at>now()-interval '3 minutes',false)) ORDER BY lower(nom)),'[]') FROM gens WHERE status='accepted'),
  'recues',(SELECT coalesce(jsonb_agg(jsonb_build_object('id',qui,'nom',nom,'date',created_at) ORDER BY created_at DESC),'[]') FROM gens WHERE status='pending' AND NOT envoyee),
  'envoyees',(SELECT coalesce(jsonb_agg(jsonb_build_object('id',qui,'nom',nom,'date',created_at) ORDER BY created_at DESC),'[]') FROM gens WHERE status='pending' AND envoyee),
  'boosters',(SELECT coalesce(jsonb_agg(jsonb_build_object('id',g.id,'qui',g.sender,'nom',coalesce(p.username,'Joueur')) ORDER BY g.id),'[]') FROM public.vacre_28_gift_packs g LEFT JOIN public.profiles p ON p.user_id=g.sender,moi WHERE g.recipient=moi.u AND g.status='pending'),
  -- le contenu d'un cadeau reste secret tant qu'il n'est pas ouvert
  'transferts',(SELECT coalesce(jsonb_agg(jsonb_build_object('id',t.id,'genre',t.kind,'mien',t.sender_id=moi.u,'qui',o.user_id,'nom',coalesce(o.username,'Joueur'),'couleur',t.gift_color,'date',t.created_at,
     'donne',CASE WHEN t.kind='trade' OR t.sender_id=moi.u THEN t.offer_card END,'n1',CASE WHEN t.kind='trade' OR t.sender_id=moi.u THEN t.offer_quantity END,'veut',t.request_card,'n2',t.request_quantity) ORDER BY t.id DESC),'[]')
    FROM public.vacre_transfers t CROSS JOIN moi LEFT JOIN public.profiles o ON o.user_id=CASE WHEN t.sender_id=moi.u THEN t.receiver_id ELSE t.sender_id END
    WHERE t.status='pending' AND moi.u IN (t.sender_id,t.receiver_id))
 ) END;
$$;

-- demander, accepter, refuser, annuler sa demande, retirer un ami
CREATE OR REPLACE FUNCTION public.vacre_54_ami(p_user uuid,p_action text) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE u uuid:=auth.uid(); f public.vacre_friendships%ROWTYPE;
BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'Connecte-toi d’abord.'; END IF;
 IF p_user IS NULL OR p_user=u OR NOT EXISTS(SELECT 1 FROM public.profiles WHERE user_id=p_user) THEN RAISE EXCEPTION 'Joueur introuvable.'; END IF;
 PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(least(u,p_user)::text||greatest(u,p_user)::text,54));
 SELECT * INTO f FROM public.vacre_friendships WHERE (requester_id=u AND addressee_id=p_user) OR (requester_id=p_user AND addressee_id=u) FOR UPDATE;
 CASE p_action
 WHEN 'demander' THEN
  IF f.id IS NULL THEN INSERT INTO public.vacre_friendships(requester_id,addressee_id) VALUES(u,p_user); RETURN 'envoyee'; END IF;
  IF f.status='accepted' THEN RETURN 'ami'; END IF;
  IF f.status='pending' AND f.requester_id=u THEN RETURN 'envoyee'; END IF;
  IF f.status='pending' THEN UPDATE public.vacre_friendships SET status='accepted' WHERE id=f.id; RETURN 'ami'; END IF;
  -- demande refusée : celui qui a refusé peut redemander tout de suite, l'autre attend une semaine
  IF f.requester_id=u AND f.created_at>now()-interval '7 days' THEN RAISE EXCEPTION 'Ta dernière demande a été refusée. Tu pourras réessayer dans quelques jours.'; END IF;
  UPDATE public.vacre_friendships SET requester_id=u,addressee_id=p_user,status='pending',created_at=now() WHERE id=f.id; RETURN 'envoyee';
 WHEN 'accepter' THEN UPDATE public.vacre_friendships SET status='accepted' WHERE id=f.id AND addressee_id=u AND status='pending'; IF NOT FOUND THEN RAISE EXCEPTION 'Cette demande n’existe plus.'; END IF; RETURN 'ami';
 WHEN 'refuser' THEN UPDATE public.vacre_friendships SET status='declined' WHERE id=f.id AND addressee_id=u AND status='pending'; RETURN 'rien';
 WHEN 'annuler' THEN DELETE FROM public.vacre_friendships WHERE id=f.id AND requester_id=u AND status='pending'; RETURN 'rien';
 WHEN 'retirer' THEN DELETE FROM public.vacre_friendships WHERE id=f.id AND status='accepted'; RETURN 'rien';
 ELSE RAISE EXCEPTION 'Action inconnue.'; END CASE;
END $$;

-- reprendre la carte d'un échange resté sans réponse (un cadeau envoyé, lui, est donné)
CREATE OR REPLACE FUNCTION public.vacre_54_echange_annuler(p_id bigint) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE u uuid:=auth.uid(); t public.vacre_transfers%ROWTYPE;
BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'Connecte-toi d’abord.'; END IF;
 PERFORM 1 FROM public.profiles WHERE user_id=u FOR UPDATE;
 DELETE FROM public.vacre_transfers WHERE id=p_id AND sender_id=u AND kind='trade' AND status='pending' RETURNING * INTO t;
 IF NOT FOUND THEN RAISE EXCEPTION 'Cet échange a déjà reçu une réponse.'; END IF;
 INSERT INTO public.vacre_inventory(user_id,card_name,quantity) VALUES(u,t.offer_card,t.offer_quantity)
 ON CONFLICT(user_id,card_name) DO UPDATE SET quantity=public.vacre_inventory.quantity+EXCLUDED.quantity;
END $$;

-- la pastille du menu compte aussi les boosters reçus
CREATE OR REPLACE FUNCTION public.vacre_social_unread() RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT jsonb_build_object(
 'transfers',(SELECT count(*) FROM public.vacre_transfers WHERE receiver_id=auth.uid() AND status='pending'),
 'friends',(SELECT count(*) FROM public.vacre_friendships WHERE addressee_id=auth.uid() AND status='pending'),
 'packs',(SELECT count(*) FROM public.vacre_28_gift_packs WHERE recipient=auth.uid() AND status='pending'));
$$;

-- onglet modération : rien n'est renvoyé à quelqu'un qui n'est pas modérateur
CREATE OR REPLACE FUNCTION public.vacre_54_moderation() RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT jsonb_build_object(
  'moderateurs',(SELECT coalesce(jsonb_agg(jsonb_build_object('id',a.user_id,'nom',coalesce(p.username,'Joueur')) ORDER BY lower(p.username)),'[]') FROM public.vacre_52_admins a LEFT JOIN public.profiles p ON p.user_id=a.user_id),
  'joueurs',(SELECT coalesce(jsonb_agg(jsonb_build_object('id',p.user_id,'nom',coalesce(nullif(btrim(p.username),''),'Joueur'),'appareils',coalesce(n.n,0),'depuis',n.d) ORDER BY n.d DESC NULLS LAST,lower(p.username)),'[]')
    FROM public.profiles p LEFT JOIN (SELECT user_id,count(*) n,min(created_at) d FROM public.vacre_53_push_appareils GROUP BY 1) n ON n.user_id=p.user_id))
 WHERE EXISTS(SELECT 1 FROM public.vacre_52_admins WHERE user_id=auth.uid());
$$;

REVOKE ALL ON FUNCTION public.vacre_54_moderation(),public.vacre_54_social(),public.vacre_54_ami(uuid,text),public.vacre_54_echange_annuler(bigint) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.vacre_54_moderation(),public.vacre_54_social(),public.vacre_54_ami(uuid,text),public.vacre_54_echange_annuler(bigint) TO authenticated;
COMMIT;
