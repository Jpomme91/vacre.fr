-- VACRE 5.4 — Virements d'urabucks entre joueurs, instantanés et sans acceptation.
BEGIN;

CREATE TABLE public.vacre_54_virements(
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 request_id uuid NOT NULL,
 sender_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE, -- effacé avec le compte, repris dans « mes données »
 receiver_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 amount bigint NOT NULL CHECK (amount>=1),
 fee bigint NOT NULL DEFAULT 0 CHECK (fee>=0),
 mot text CHECK (length(mot)<=80),
 created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 CHECK (sender_id<>receiver_id),
 UNIQUE(sender_id,request_id)
);
CREATE INDEX vacre_54_virements_envoyes ON public.vacre_54_virements(sender_id,created_at DESC);
CREATE INDEX vacre_54_virements_recus ON public.vacre_54_virements(receiver_id,created_at DESC);
ALTER TABLE public.vacre_54_virements ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.vacre_54_virements FROM PUBLIC,anon,authenticated;

-- Pourquoi ce joueur ne peut pas envoyer d'argent maintenant (vide = il peut).
CREATE FUNCTION public.vacre_54_virement_frein(p_user uuid) RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $$
 SELECT CASE
  WHEN EXISTS(SELECT 1 FROM public.vacre_34_loans WHERE user_id=p_user AND closed_at IS NULL) THEN 'Rembourse d’abord ton crédit pour pouvoir envoyer de l’argent.'
  WHEN EXISTS(SELECT 1 FROM public.vacre_45_tax_state WHERE user_id=p_user AND debt>0) THEN 'Tu dois encore de l’argent au fisc. Les virements reviendront quand ce sera réglé.'
  WHEN EXISTS(SELECT 1 FROM public.profiles WHERE user_id=p_user AND created_at>now()-interval '7 days') THEN 'Les virements s’ouvrent une semaine après la création du compte.' -- sinon on crée des comptes pour leurs 10 000 U de départ
 END $$;

-- Au-dessus du seuil de l'ISV, 2 % partent à la banque : se vider avant lundi ne fait rien gagner.
CREATE FUNCTION public.vacre_54_virement_impose(p_user uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $$
 SELECT coalesce((SELECT w.uracoin+w.owned_vacre*0.5*(SELECT price FROM public.vacre_market_state WHERE id=1)>1500000 FROM public.vacre_market_wallets w WHERE w.user_id=p_user),false) $$;

CREATE FUNCTION public.vacre_54_virement_etat() RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $$
 SELECT CASE WHEN auth.uid() IS NULL THEN NULL ELSE jsonb_build_object(
  'solde',(SELECT uracoin FROM public.vacre_market_wallets WHERE user_id=auth.uid()),
  'frein',public.vacre_54_virement_frein(auth.uid()),'impose',public.vacre_54_virement_impose(auth.uid()),
  'amis',(SELECT coalesce(jsonb_agg(jsonb_build_object('id',a.user_id,'nom',a.nom) ORDER BY a.dernier DESC NULLS LAST,lower(a.nom)),'[]') FROM (
    SELECT p.user_id,coalesce(nullif(btrim(p.username),''),'Joueur') nom,(SELECT max(v.created_at) FROM public.vacre_54_virements v WHERE v.sender_id=auth.uid() AND v.receiver_id=p.user_id) dernier
    FROM public.vacre_friendships f JOIN public.profiles p ON p.user_id=CASE WHEN f.requester_id=auth.uid() THEN f.addressee_id ELSE f.requester_id END
    WHERE f.status='accepted' AND auth.uid() IN (f.requester_id,f.addressee_id)) a)) END $$;

CREATE FUNCTION public.vacre_54_virer(p_to uuid,p_amount bigint,p_request uuid,p_mot text DEFAULT NULL) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' SET lock_timeout TO '800ms' AS $$
DECLARE u uuid:=auth.uid(); v public.vacre_54_virements%ROWTYPE; f text; m text:=nullif(btrim(regexp_replace(coalesce(p_mot,''),'\s+',' ','g')),''); c bigint:=0; s numeric; n text;
BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'Connecte-toi d’abord.'; END IF;
 IF p_request IS NULL OR p_to IS NULL THEN RAISE EXCEPTION 'Virement incomplet.'; END IF;
 IF p_to=u THEN RAISE EXCEPTION 'Tu ne peux pas t’envoyer de l’argent à toi-même.'; END IF;
 IF p_amount IS NULL OR p_amount<1 THEN RAISE EXCEPTION 'Envoie au moins 1 U.'; END IF;
 IF length(m)>80 THEN RAISE EXCEPTION 'Ton mot est trop long : 80 caractères au plus.'; END IF;
 -- toujours dans le même ordre : deux virements croisés ne peuvent pas se bloquer
 PERFORM 1 FROM public.profiles WHERE user_id IN (u,p_to) ORDER BY user_id FOR UPDATE;
 SELECT username INTO n FROM public.profiles WHERE user_id=p_to;
 IF NOT FOUND THEN RAISE EXCEPTION 'Joueur introuvable.'; END IF;
 -- même demande reçue deux fois : l'argent n'est parti qu'une fois
 SELECT * INTO v FROM public.vacre_54_virements WHERE sender_id=u AND request_id=p_request;
 IF FOUND THEN RETURN jsonb_build_object('montant',v.amount,'frais',v.fee,'solde',(SELECT uracoin FROM public.vacre_market_wallets WHERE user_id=u)); END IF;
 PERFORM 1 FROM public.vacre_market_wallets WHERE user_id IN (u,p_to) ORDER BY user_id FOR UPDATE;
 f:=public.vacre_54_virement_frein(u); IF f IS NOT NULL THEN RAISE EXCEPTION '%',f; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.vacre_market_wallets WHERE user_id=p_to) THEN RAISE EXCEPTION 'Ce joueur n’a pas encore ouvert de compte à la banque.'; END IF;
 -- le mot n'est transmis qu'entre amis : pas de message d'un inconnu
 IF NOT EXISTS(SELECT 1 FROM public.vacre_friendships WHERE status='accepted' AND ((requester_id=u AND addressee_id=p_to) OR (requester_id=p_to AND addressee_id=u))) THEN m:=NULL; END IF;
 IF public.vacre_54_virement_impose(u) THEN c:=ceil(p_amount*0.02); END IF;
 UPDATE public.vacre_market_wallets SET uracoin=uracoin-p_amount-c,updated_at=now() WHERE user_id=u AND uracoin>=p_amount::numeric+c RETURNING uracoin INTO s;
 IF NOT FOUND THEN RAISE EXCEPTION 'Tu n’as pas assez d’urabucks.'; END IF;
 INSERT INTO public.vacre_54_virements(request_id,sender_id,receiver_id,amount,fee,mot) VALUES(p_request,u,p_to,p_amount,c,m) RETURNING * INTO v;
 PERFORM public.vacre_34_credit(p_to,p_amount,'virement'); -- interdit bancaire et dette fiscale se servent d'abord, comme sur tous les gains
 IF c>0 THEN UPDATE public.vacre_34_bank SET reserve=reserve+c,taxes=taxes+c WHERE id=1; INSERT INTO public.vacre_34_ledger(kind,amount) VALUES('impot_virement',c); END IF;
 -- au plus une notification par expéditeur toutes les 10 minutes
 PERFORM public.vacre_53_prevenir(p_to,'virement_recu',u||':'||floor(extract(epoch FROM now())/600),jsonb_build_object('prix',public.vacre_53_u(p_amount),'detail',coalesce('« '||m||' »','C’est déjà sur ton compte.'))||public.vacre_53_qui(u::text));
 RETURN jsonb_build_object('montant',p_amount,'frais',c,'solde',s);
EXCEPTION WHEN lock_not_available THEN RAISE EXCEPTION 'La banque est occupée. Réessaie dans un instant, rien n’est parti.';
END $$;

INSERT INTO public.vacre_53_messages(ordre,cle,nom,genre,rappel,page,titre,texte) VALUES(30,'virement_recu','Virements reçus','argent',false,'v34-bank','{joueur} t’a envoyé {prix}','{detail}');

-- Les virements apparaissent dans le relevé, avec le nom de l'autre joueur.
DO $do$
DECLARE d text:=pg_get_functiondef('public.vacre_52_releve()'::regprocedure);
 a text:='  UNION ALL SELECT i.updated_at,''Évolution'''; b text:='AND (s.l<>''Market'' OR (s.d=''achat'')=(j.delta<0))';
BEGIN
 IF (length(d)-length(replace(d,a,'')))/length(a)<>1 OR (length(d)-length(replace(d,b,'')))/length(b)<>1 THEN RAISE EXCEPTION 'vacre_52_releve a changé'; END IF;
 d:=replace(d,a,$x$  UNION ALL SELECT v.created_at,CASE WHEN v.sender_id=auth.uid() THEN 'Virement envoyé' ELSE 'Virement reçu' END,coalesce(q.username,'Joueur')||CASE WHEN v.mot IS NULL THEN '' ELSE ', « '||v.mot||' »' END||CASE WHEN v.fee>0 AND v.sender_id=auth.uid() THEN ' (dont '||public.vacre_53_u(v.fee)||' d’impôt)' ELSE '' END,0 FROM public.vacre_54_virements v JOIN public.profiles q ON q.user_id=CASE WHEN v.sender_id=auth.uid() THEN v.receiver_id ELSE v.sender_id END,b WHERE auth.uid() IN (v.sender_id,v.receiver_id) AND v.created_at>=b.lo
$x$||a);
 d:=replace(d,b,b||$x$ AND (s.l NOT LIKE 'Virement%' OR ((s.l='Virement reçu')=(j.delta>0) AND abs(extract(epoch FROM j.created_at-s.t))<0.1))$x$);
 EXECUTE d;
END $do$;

REVOKE ALL ON FUNCTION public.vacre_54_virement_frein(uuid),public.vacre_54_virement_impose(uuid) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.vacre_54_virement_etat(),public.vacre_54_virer(uuid,bigint,uuid,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.vacre_54_virement_etat(),public.vacre_54_virer(uuid,bigint,uuid,text) TO authenticated;
COMMIT;
