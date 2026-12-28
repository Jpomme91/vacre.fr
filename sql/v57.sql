-- VACRE 5.7 — Casino sans plafond de mise en urabucks, notifications à toute heure, onglet communauté.
-- ---------- Casino : les montants passent en bigint ----------
ALTER TABLE public.vacre_52_roulette ALTER COLUMN stake TYPE bigint,ALTER COLUMN payout TYPE bigint;
ALTER TABLE public.vacre_50_blackjack ALTER COLUMN stake TYPE bigint,ALTER COLUMN payout TYPE bigint;
DO $do$
DECLARE d text; r record;
BEGIN
 FOR r IN SELECT * FROM (VALUES
  (1,'public.vacre_50_bj_take(uuid,text,text,integer)','p_amount integer','p_amount bigint'),
  (2,'public.vacre_50_bj_deal(text,integer,uuid,text)','p_amount integer','p_amount bigint'),
  (2,'','p_amount NOT BETWEEN 10 AND 10000 THEN RAISE EXCEPTION ''Mise entre 10 et 10 000 urabucks''','p_amount NOT BETWEEN 10 AND 2000000000000 THEN RAISE EXCEPTION ''Mise minimum : 10 urabucks'''),
  (3,'public.vacre_50_bj_finish(uuid,text)','v_pay integer; v_back integer;','v_pay bigint; v_back bigint;'),
  (4,'public.vacre_52_roulette_play(text,jsonb,uuid,text)','tot integer:=0; pay integer:=0; back integer;','tot bigint:=0; pay bigint:=0; back bigint;'),
  (4,'','a NOT BETWEEN 10 AND 10000 THEN RAISE EXCEPTION ''Mise entre 10 et 10 000 urabucks''','a NOT BETWEEN 10 AND 2000000000000 THEN RAISE EXCEPTION ''Mise minimum : 10 urabucks'''),
  (4,'','tot:=tot+a::integer;','tot:=tot+a::bigint;'),(4,'','pay:=pay+a::integer*CASE','pay:=pay+a::bigint*CASE'),
  (4,'',' IF p_kind=''ura'' AND tot>10000 THEN RAISE EXCEPTION ''Mise totale maximum : 10 000 urabucks''; END IF;',' IF p_kind=''ura'' AND tot>2000000000000 THEN RAISE EXCEPTION ''Cette mise dépasse ce que la banque sait compter''; END IF;')
 ) v(n,f,a,b) ORDER BY n,f DESC LOOP
  IF r.f<>'' THEN IF d IS NOT NULL THEN EXECUTE d; END IF; d:=pg_get_functiondef(r.f::regprocedure); IF r.n<=2 THEN EXECUTE 'DROP FUNCTION '||r.f; END IF; END IF;
  IF (length(d)-length(replace(d,r.a,'')))/length(r.a)<>1 THEN RAISE EXCEPTION 'Morceau introuvable : %',r.a; END IF;
  d:=replace(d,r.a,r.b);
 END LOOP; EXECUTE d;
END $do$;
REVOKE ALL ON FUNCTION public.vacre_50_bj_take(uuid,text,text,bigint) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.vacre_50_bj_deal(text,bigint,uuid,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.vacre_50_bj_deal(text,bigint,uuid,text) TO authenticated;

-- ---------- Notifications : plus de silence la nuit ----------
CREATE OR REPLACE FUNCTION public.vacre_53_a_envoyer(p public.vacre_53_push_file) RETURNS boolean LANGUAGE sql STABLE SET search_path TO '' AS $$ SELECT p.sent_at IS NULL AND p.essais<3 $$;

-- ---------- Communauté : tout l'onglet en un appel ----------
CREATE FUNCTION public.vacre_57_communaute() RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $$
 SELECT CASE WHEN auth.uid() IS NULL THEN NULL ELSE jsonb_build_object(
  'mur',(SELECT coalesce(jsonb_agg(to_jsonb(t) ORDER BY t.date DESC),'[]') FROM (
   SELECT p.id,p.author_id qui,coalesce(nullif(btrim(f.username),''),'Joueur') nom,p.body texte,p.created_at date,
    (SELECT coalesce(sum(v.choice),0) FROM public.vacre_471_post_votes v WHERE v.post_id=p.id) score,
    coalesce((SELECT v.choice FROM public.vacre_471_post_votes v WHERE v.post_id=p.id AND v.user_id=auth.uid()),0) mon_vote,
    (SELECT coalesce(jsonb_agg(jsonb_build_object('id',r.id,'qui',r.author_id,'nom',coalesce(nullif(btrim(r.username),''),'Joueur'),'texte',r.body,'date',r.created_at) ORDER BY r.created_at),'[]') FROM (SELECT x.*,g.username FROM public.vacre_471_post_replies x LEFT JOIN public.profiles g ON g.user_id=x.author_id WHERE x.post_id=p.id ORDER BY x.created_at DESC LIMIT 40) r) reponses
   FROM public.vacre_community_posts p LEFT JOIN public.profiles f ON f.user_id=p.author_id ORDER BY p.created_at DESC LIMIT 60) t),
  'demandes',(SELECT coalesce(jsonb_agg(to_jsonb(t) ORDER BY t.date DESC),'[]') FROM (
   SELECT r.id,r.requester_id qui,coalesce(nullif(btrim(f.username),''),'Joueur') nom,r.card_name carte,r.quantity nombre,r.created_at date
   FROM public.vacre_community_requests r LEFT JOIN public.profiles f ON f.user_id=r.requester_id WHERE r.fulfilled_at IS NULL ORDER BY r.created_at DESC LIMIT 60) t),
  'vacres',(SELECT coalesce(jsonb_agg(to_jsonb(t) ORDER BY t.score DESC,t.id DESC),'[]') FROM (
   SELECT s.id,s.author_id qui,coalesce(nullif(btrim(f.username),''),'Joueur') nom,s.title titre,s.rarity rarete,s.created_at date,
    (SELECT coalesce(sum(v.choice),0) FROM public.vacre_suggestion_votes v WHERE v.suggestion_id=s.id) score,
    coalesce((SELECT v.choice FROM public.vacre_suggestion_votes v WHERE v.suggestion_id=s.id AND v.user_id=auth.uid()),0) mon_vote
   FROM public.vacre_suggestions s LEFT JOIN public.profiles f ON f.user_id=s.author_id WHERE s.created_at>=public.vacre_week_start_paris() ORDER BY s.created_at DESC LIMIT 200) t),
  'idees',(SELECT coalesce(jsonb_agg(to_jsonb(t) ORDER BY t.score DESC,t.date DESC),'[]') FROM (
   SELECT p.id,p.author_id qui,coalesce(nullif(btrim(f.username),''),'Joueur') nom,p.title titre,p.description texte,p.created_at date,
    (SELECT count(*) FROM public.vacre_36_votes v WHERE v.proposal_id=p.id) score,
    CASE WHEN EXISTS(SELECT 1 FROM public.vacre_36_votes v WHERE v.proposal_id=p.id AND v.voter_id=auth.uid()) THEN 1 ELSE 0 END mon_vote
   FROM public.vacre_36_proposals p LEFT JOIN public.profiles f ON f.user_id=p.author_id WHERE p.status='open' ORDER BY p.created_at DESC LIMIT 200) t)
 ) END $$;

-- retirer quelque chose qu'on a publié soi-même (messages et réponses avaient déjà leur fonction)
CREATE FUNCTION public.vacre_57_retirer(p_genre text,p_id bigint) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE u uuid:=auth.uid();
BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'Connecte-toi d’abord.'; END IF;
 CASE p_genre
 WHEN 'demande' THEN DELETE FROM public.vacre_community_requests WHERE id=p_id AND requester_id=u AND fulfilled_at IS NULL;
 WHEN 'vacre' THEN DELETE FROM public.vacre_suggestions WHERE id=p_id AND author_id=u;
 WHEN 'idee' THEN UPDATE public.vacre_36_proposals SET status='closed' WHERE id=p_id AND author_id=u AND status='open';
 ELSE RAISE EXCEPTION 'Action inconnue.'; END CASE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Déjà retiré.'; END IF; RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.vacre_57_communaute(),public.vacre_57_retirer(text,bigint) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.vacre_57_communaute(),public.vacre_57_retirer(text,bigint) TO authenticated;
