-- VACRE 5.3 — application installable et notifications.
CREATE EXTENSION IF NOT EXISTS pg_net;

CREATE TABLE public.vacre_53_push_cles(
 seul boolean PRIMARY KEY DEFAULT true CHECK (seul),
 jeton text NOT NULL DEFAULT encode(extensions.gen_random_bytes(32),'hex'), -- partagé entre la base et la fonction d'envoi
 publique text, privee text -- créées par la fonction d'envoi à son premier appel
);
INSERT INTO public.vacre_53_push_cles DEFAULT VALUES;

CREATE TABLE public.vacre_53_push_appareils(
 endpoint text PRIMARY KEY CHECK (length(endpoint)<=1000 AND endpoint ~ '^https://(fcm\.googleapis\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com|([a-z0-9-]+\.)*notify\.windows\.com)/'),
 user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 p256dh text NOT NULL CHECK (length(p256dh)<=200), auth text NOT NULL CHECK (length(auth)<=100),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX vacre_53_push_appareils_user ON public.vacre_53_push_appareils(user_id);

-- Ce que chaque joueur a coupé : un genre entier (amis, pet…) ou un message précis (pet_faim…).
CREATE TABLE public.vacre_53_push_reglages(user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE, coupes text[] NOT NULL DEFAULT '{}');

-- Tous les textes sont ici : on les change sans toucher au code. rappel = pas urgent, 3 par jour au plus.
CREATE TABLE public.vacre_53_messages(ordre integer NOT NULL, cle text PRIMARY KEY, nom text NOT NULL, genre text NOT NULL, rappel boolean NOT NULL, page text NOT NULL, titre text NOT NULL, texte text NOT NULL, actif boolean NOT NULL DEFAULT true);
INSERT INTO public.vacre_53_messages(ordre,cle,nom,genre,rappel,page,titre,texte) VALUES
 (1,'boosters_pleins','Stock de boosters plein','boosters',true,'accueil','Tes 10 boosters t’attendent','Le stock est plein : ouvre-en pour relancer la recharge.'),
 (2,'roue_prete','Tour de roue disponible','quotidien',true,'roue','La roue est prête','Un tour gratuit t’attend.'),
 (3,'vacrerie_gratuite','Mélange gratuit à la Vacrerie','quotidien',true,'vacrerie','Le chaudron est chaud','Ton mélange gratuit du jour est disponible.'),
 (4,'arbre_soif','Arbre à arroser','quotidien',true,'arbre','Ton arbre a soif','Arrose-le avant minuit.'),
 (5,'arbre_fruit','Vacre à cueillir','quotidien',true,'arbre','Un Vacre a poussé','{carte} est mûr. Viens le cueillir.'),
 (6,'boutique_jour','Nouvelle boutique du jour','quotidien',true,'boutique','La boutique a changé','Nouvelles cartes et nouveaux packs, jusqu’à minuit.'),
 (7,'promo','Promotions','quotidien',false,'boutique','Promo à la boutique','{detail}'),
 (8,'quetes_pretes','Récompenses de quêtes','quotidien',true,'journal','Quêtes finies : {nombre}','Passe récupérer tes récompenses.'),
 (9,'quetes_semaine','Fin des quêtes de la semaine','quotidien',true,'journal','Dernier soir pour tes quêtes','Les quêtes de la semaine repartent à zéro à minuit.'),
 (10,'ami_demande','Demandes d’amis','amis',false,'amis','{joueur} veut être ton ami','Accepte ou refuse sa demande.'),
 (11,'ami_accepte','Demandes acceptées','amis',false,'amis','{joueur} a accepté ta demande','Vous pouvez vous offrir des cartes et des boosters.'),
 (12,'cadeau_boosters','Boosters offerts','amis',false,'amis','{joueur} t’a offert des boosters','Viens les ouvrir.'),
 (13,'cadeau_carte','Cartes offertes','amis',false,'amis','Tu as reçu un cadeau de {joueur}','Il y a une carte dedans. Laquelle ?'),
 (14,'echange_recu','Échanges proposés','amis',false,'amis','{joueur} te propose un échange','{carte} contre ton {demande}.'),
 (15,'echange_accepte','Échanges acceptés','amis',false,'collection','Échange conclu avec {joueur}','{demande} est dans ta collection.'),
 (16,'echange_refuse','Échanges refusés','amis',false,'amis','{joueur} a refusé ton échange','{carte} revient dans ta collection.'),
 (17,'vente','Cartes vendues','ventes',false,'v34-bank','Vendu : {carte}','{joueur} t’en a acheté {nombre} pour {prix}.'),
 (18,'offre_recue','Offres reçues','ventes',false,'profil','Nouvelle offre de {joueur}','{prix} pour {carte}.'),
 (19,'offre_acceptee','Offres acceptées','ventes',false,'collection','Offre acceptée','{joueur} t’a vendu {carte}.'),
 (20,'offre_refusee','Offres refusées','ventes',false,'boutique','Offre refusée','{joueur} garde {carte}. Tente un autre prix.'),
 (21,'reponse','Réponses à tes messages','communaute',false,'suggestions','{joueur} t’a répondu','{message}'),
 (22,'votes_message','Votes sur tes messages','communaute',false,'suggestions','Ton message fait réagir','{votants} dessus.'),
 (23,'votes_idee','Votes sur tes idées','communaute',false,'suggestions','Ton idée plaît','{votants} pour « {carte} ».'),
 (24,'carte_recue','Carte demandée reçue','communaute',false,'collection','{joueur} t’a donné {carte}','Ta demande de carte est exaucée.'),
 (25,'ami_cherche','Un ami cherche une carte que tu as','communaute',false,'assemblee','{joueur} cherche {carte}','Tu en as {nombre}. Tu peux lui en donner une.'),
 (26,'credit_bientot','Crédit à rembourser bientôt','argent',false,'v34-bank','Ton crédit se termine bientôt','Rembourse avant {heure}, sinon la dette grossit.'),
 (27,'credit_retard','Crédit en retard','argent',false,'v34-bank','Ton crédit est en retard','La dette grossit de 5 points par jour. Passe à la banque.'),
 (28,'credit_saisie','Interdit bancaire','argent',false,'v34-bank','Tu es interdit bancaire','Tes gains remboursent la dette en premier.'),
 (29,'isv_demain','Veille de l’impôt','argent',true,'v34-bank','Attention, le fisc passe cette nuit !','L’ISV est prélevé à minuit.'),
 (30,'isv_preleve','Impôt prélevé','argent',false,'v34-bank','Le fisc est passé…','Aïe ! Tu t’es fait prélever {prix}.'),
 (31,'market_envol','Le cours s’envole','market',false,'market','Le Market s’envole','Le cours du Vacre monte vite. Tu en as {nombre}, ça te dirait pas d’en revendre ?'),
 (32,'market_chute','Le cours s’effondre','market',false,'market','Le Market s’effondre','Le cours du Vacre baisse, ça te tenterait pas d’en acheter ?'),
 (33,'oeuf_eclos','Œuf éclos','pet',false,'vacre-pet','Ton œuf a éclos','Quelqu’un veut te rencontrer.'),
 (34,'pet_faim','Il a faim','pet',true,'vacre-pet','{nom} a faim','Un petit repas avant qu’il tombe malade ?'),
 (35,'pet_malade','Il est malade','pet',false,'vacre-pet','{nom} est malade','Soigne-le vite : il lui reste environ {nombre} h.'),
 (36,'pet_mort','Il est mort','pet',false,'vacre-pet','{nom} est mort','Il t’aimait bien. Tu peux adopter un nouvel œuf.'),
 (37,'anniversaire','Ton anniversaire','quotidien',false,'profil','Joyeux anniversaire !','Ton God Pack t’attend dans ton profil, seulement aujourd’hui.'),
 (38,'retour','Après une semaine d’absence','quotidien',true,'accueil','Le Vacre te cherche','Ça fait une semaine. Tes boosters prennent la poussière.'),
 (39,'photo_retiree','Photo retirée','compte',false,'mentions','Ta photo a été retirée','Elle ne respectait pas les règles. Tu pourras en remettre une dans 30 jours.'),
 (40,'signalement','Signalements','compte',false,'parametres','Un contenu a été signalé','Va voir dans les paramètres.'),
 (41,'essai','Essai','compte',false,'accueil','Ça marche !','Trouve le Vacre, et le Vacre viendra à toi.'),
 (42,'annonce','Annonces','annonces',false,'accueil','{titre}','{texte}');

CREATE TABLE public.vacre_53_push_file(
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 genre text NOT NULL, rappel boolean NOT NULL DEFAULT false, cle text NOT NULL, titre text NOT NULL, texte text NOT NULL, page text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(), sent_at timestamptz, essais integer NOT NULL DEFAULT 0,
 UNIQUE(user_id,cle)
);
CREATE INDEX vacre_53_push_file_attente ON public.vacre_53_push_file(created_at) WHERE sent_at IS NULL;

ALTER TABLE public.vacre_53_push_cles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vacre_53_push_appareils ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vacre_53_push_reglages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vacre_53_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vacre_53_push_file ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.vacre_53_messages,public.vacre_53_push_cles,public.vacre_53_push_appareils,public.vacre_53_push_reglages,public.vacre_53_push_file FROM PUBLIC,anon,authenticated;

-- Met un message en attente si le joueur a un appareil abonné et n'a pas coupé ce genre. p_id évite de prévenir deux fois pour la même chose.
CREATE FUNCTION public.vacre_53_prevenir(p_user uuid,p_msg text,p_id text,p_mots jsonb DEFAULT '{}') RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE m public.vacre_53_messages; t text; x text; k text; v text;
BEGIN
 IF p_user IS NULL OR NOT EXISTS(SELECT 1 FROM public.vacre_53_push_appareils WHERE user_id=p_user) THEN RETURN; END IF;
 SELECT * INTO m FROM public.vacre_53_messages WHERE cle=p_msg AND actif;
 IF NOT FOUND OR EXISTS(SELECT 1 FROM public.vacre_53_push_reglages WHERE user_id=p_user AND (m.genre=ANY(coupes) OR m.cle=ANY(coupes))) THEN RETURN; END IF;
 IF EXISTS(SELECT 1 FROM public.vacre_53_push_file WHERE user_id=p_user AND cle=p_msg||':'||p_id) THEN RETURN; END IF;
 IF (SELECT count(*) FROM public.vacre_53_push_file WHERE user_id=p_user AND created_at>now()-interval '1 day' AND (rappel OR NOT m.rappel))>=(CASE WHEN m.rappel THEN 3 ELSE 20 END) THEN RETURN; END IF;
 t:=m.titre; x:=m.texte;
 FOR k,v IN SELECT * FROM jsonb_each_text(p_mots) LOOP t:=replace(t,'{'||k||'}',coalesce(v,'')); x:=replace(x,'{'||k||'}',coalesce(v,'')); END LOOP;
 INSERT INTO public.vacre_53_push_file(user_id,genre,rappel,cle,titre,texte,page) VALUES(p_user,m.genre,m.rappel,p_msg||':'||p_id,left(t,80),left(x,180),CASE WHEN p_msg='annonce' THEN coalesce(p_mots->>'page',m.page) ELSE m.page END) ON CONFLICT DO NOTHING;
EXCEPTION WHEN OTHERS THEN RAISE WARNING 'vacre_53_prevenir % : %',p_msg,SQLERRM;
END $$;

CREATE FUNCTION public.vacre_53_u(n numeric) RETURNS text LANGUAGE sql IMMUTABLE SET search_path TO '' AS $$ SELECT translate(to_char(coalesce(n,0),'FM999,999,999,990'),',',' ')||' U' $$;

-- Ce qui arrive sur le moment : amis, cadeaux, ventes, réponses… Une erreur ici ne bloque jamais l'action du joueur.
CREATE FUNCTION public.vacre_53_evenement() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE n jsonb:=to_jsonb(NEW); a jsonb:=CASE WHEN TG_OP='UPDATE' THEN to_jsonb(OLD) END; c text; m jsonb; nb integer; w uuid; i text; r record;
BEGIN
 BEGIN
  i:=n->>'id';
  CASE TG_TABLE_NAME
  WHEN 'vacre_friendships' THEN
   IF n->>'status'='pending' AND (a IS NULL OR a->>'status'<>'pending') THEN PERFORM public.vacre_53_prevenir((n->>'addressee_id')::uuid,'ami_demande',i,public.vacre_53_qui(n->>'requester_id'));
   ELSIF n->>'status'='accepted' AND a->>'status'='pending' THEN PERFORM public.vacre_53_prevenir((n->>'requester_id')::uuid,'ami_accepte',i,public.vacre_53_qui(n->>'addressee_id')); END IF;
  WHEN 'vacre_28_gift_packs' THEN -- une ligne par booster offert : un seul message par envoi
   PERFORM public.vacre_53_prevenir((n->>'recipient')::uuid,'cadeau_boosters',(n->>'sender')||extract(epoch FROM now())::bigint,public.vacre_53_qui(n->>'sender'));
  WHEN 'vacre_transfers' THEN
   m:=jsonb_build_object('carte',n->>'offer_card','demande',n->>'request_card');
   IF a IS NULL THEN PERFORM public.vacre_53_prevenir((n->>'receiver_id')::uuid,CASE n->>'kind' WHEN 'gift' THEN 'cadeau_carte' ELSE 'echange_recu' END,i,m||public.vacre_53_qui(n->>'sender_id'));
   ELSIF n->>'kind'='trade' AND a->>'status'='pending' AND n->>'status'<>'pending' THEN PERFORM public.vacre_53_prevenir((n->>'sender_id')::uuid,CASE n->>'status' WHEN 'accepted' THEN 'echange_accepte' ELSE 'echange_refuse' END,i,m||public.vacre_53_qui(n->>'receiver_id')); END IF;
  WHEN 'vacre_33_sales' THEN
   IF n->>'offer_id' IS NULL THEN PERFORM public.vacre_53_prevenir((n->>'seller_id')::uuid,'vente',i,jsonb_build_object('carte',n->>'card_name','nombre',n->>'quantity','prix',public.vacre_53_u((n->>'total')::numeric))||public.vacre_53_qui(n->>'buyer_id')); END IF;
  WHEN 'vacre_33_offers' THEN
   SELECT card_name INTO c FROM public.vacre_33_listings WHERE id=(n->>'listing_id')::bigint; m:=jsonb_build_object('carte',coalesce(c,'la carte'),'prix',public.vacre_53_u((n->>'unit_price')::numeric*(n->>'quantity')::numeric));
   IF a IS NULL THEN PERFORM public.vacre_53_prevenir((n->>'seller_id')::uuid,'offre_recue',i,m||public.vacre_53_qui(n->>'buyer_id'));
   ELSIF a->>'status'='pending' AND n->>'status' IN ('accepted','rejected') THEN PERFORM public.vacre_53_prevenir((n->>'buyer_id')::uuid,CASE n->>'status' WHEN 'accepted' THEN 'offre_acceptee' ELSE 'offre_refusee' END,i,m||public.vacre_53_qui(n->>'seller_id')); END IF;
  WHEN 'vacre_471_post_replies' THEN
   SELECT author_id INTO w FROM public.vacre_community_posts WHERE id=(n->>'post_id')::bigint;
   IF w::text<>n->>'author_id' THEN PERFORM public.vacre_53_prevenir(w,'reponse',i,jsonb_build_object('message',left(n->>'body',140))||public.vacre_53_qui(n->>'author_id')); END IF;
  WHEN 'vacre_471_post_votes' THEN
   SELECT author_id INTO w FROM public.vacre_community_posts WHERE id=(n->>'post_id')::bigint; SELECT count(*) INTO nb FROM public.vacre_471_post_votes v WHERE v.post_id=(n->>'post_id')::bigint AND v.user_id<>w;
   IF nb IN (1,2,3) THEN PERFORM public.vacre_53_prevenir(w,'votes_message',(n->>'post_id')||'-'||nb,jsonb_build_object('votants',nb||CASE WHEN nb>1 THEN ' joueurs ont voté' ELSE ' joueur a voté' END)); END IF;
  WHEN 'vacre_suggestion_votes' THEN
   SELECT author_id,title INTO w,c FROM public.vacre_suggestions WHERE id=(n->>'suggestion_id')::bigint; SELECT count(*) INTO nb FROM public.vacre_suggestion_votes v WHERE v.suggestion_id=(n->>'suggestion_id')::bigint AND v.user_id<>w AND v.choice>0;
   IF nb IN (1,2,3) THEN PERFORM public.vacre_53_prevenir(w,'votes_idee',(n->>'suggestion_id')||'-'||nb,jsonb_build_object('votants',nb||CASE WHEN nb>1 THEN ' joueurs ont voté' ELSE ' joueur a voté' END,'carte',c)); END IF;
  WHEN 'vacre_community_requests' THEN
   IF a IS NULL THEN -- on prévient les amis qui ont la carte en au moins 3 exemplaires, une fois par jour chacun
    FOR r IN SELECT v.user_id,v.quantity FROM public.vacre_inventory v JOIN public.vacre_friendships f ON f.status='accepted' AND ((f.requester_id=v.user_id AND f.addressee_id::text=n->>'requester_id') OR (f.addressee_id=v.user_id AND f.requester_id::text=n->>'requester_id')) WHERE v.card_name=n->>'card_name' AND v.quantity>=3 LOOP
     PERFORM public.vacre_53_prevenir(r.user_id,'ami_cherche',(n->>'requester_id')||current_date,jsonb_build_object('carte',n->>'card_name','nombre',r.quantity)||public.vacre_53_qui(n->>'requester_id')); END LOOP;
   ELSIF n->>'fulfilled_by' IS NOT NULL AND a->>'fulfilled_by' IS NULL THEN PERFORM public.vacre_53_prevenir((n->>'requester_id')::uuid,'carte_recue',i,jsonb_build_object('carte',n->>'card_name')||public.vacre_53_qui(n->>'fulfilled_by')); END IF;
  WHEN 'vacre_45_tax_events' THEN
   IF n->>'kind'='isv' AND (n->>'amount')::numeric>0 THEN PERFORM public.vacre_53_prevenir((n->>'user_id')::uuid,'isv_preleve',i,jsonb_build_object('prix',public.vacre_53_u((n->>'amount')::numeric))); END IF;
  WHEN 'vacre_52_photos' THEN
   IF n->>'blocked_until' IS DISTINCT FROM a->>'blocked_until' AND n->>'image' IS NULL THEN PERFORM public.vacre_53_prevenir((n->>'user_id')::uuid,'photo_retiree',n->>'blocked_until'); END IF;
  WHEN 'vacre_36_promotions' THEN
   IF (n->>'enabled')::boolean AND (n->>'ends_at')::timestamptz>now() THEN PERFORM public.vacre_53_prevenir(x.user_id,'promo',i,jsonb_build_object('detail',n->>'label')) FROM (SELECT DISTINCT user_id FROM public.vacre_53_push_appareils) x; END IF;
  ELSE -- signalements : pour les modérateurs, au plus un par heure
   PERFORM public.vacre_53_prevenir(x.user_id,'signalement',to_char(now(),'YYYYMMDDHH24')) FROM public.vacre_52_admins x;
  END CASE;
 EXCEPTION WHEN OTHERS THEN RAISE WARNING 'vacre_53_evenement % : %',TG_TABLE_NAME,SQLERRM; END;
 RETURN NULL;
END $$;
CREATE FUNCTION public.vacre_53_qui(p text) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $$ SELECT jsonb_build_object('joueur',coalesce((SELECT username FROM public.profiles WHERE user_id::text=p),'Un joueur')) $$;
DO $d$ DECLARE t text; BEGIN
 FOREACH t IN ARRAY ARRAY['vacre_friendships','vacre_transfers','vacre_33_offers','vacre_community_requests','vacre_52_photos','vacre_36_promotions'] LOOP EXECUTE format('CREATE TRIGGER vacre_53_notif AFTER INSERT OR UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.vacre_53_evenement()',t); END LOOP;
 FOREACH t IN ARRAY ARRAY['vacre_28_gift_packs','vacre_33_sales','vacre_471_post_replies','vacre_471_post_votes','vacre_suggestion_votes','vacre_45_tax_events','vacre_52_photo_reports','vacre_community_reports'] LOOP EXECUTE format('CREATE TRIGGER vacre_53_notif AFTER INSERT ON public.%I FOR EACH ROW EXECUTE FUNCTION public.vacre_53_evenement()',t); END LOOP;
END $d$;

-- Silence de 22 h à 8 h : les messages attendent le matin. Un essai part toujours.
CREATE FUNCTION public.vacre_53_a_envoyer(p public.vacre_53_push_file) RETURNS boolean LANGUAGE sql STABLE SET search_path TO '' AS $$
 SELECT p.sent_at IS NULL AND p.essais<3 AND (p.cle LIKE 'essai:%' OR extract(hour FROM now() AT TIME ZONE 'Europe/Paris') BETWEEN 8 AND 21) $$;

-- Tout ce qui dépend de l'heure. Chaque rappel est lié à la dernière action du joueur : s'il l'ignore, on n'insiste pas.
CREATE FUNCTION public.vacre_53_rappels() RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE p record; h integer:=extract(hour FROM now() AT TIME ZONE 'Europe/Paris'); d date:=(now() AT TIME ZONE 'Europe/Paris')::date; t timestamptz; k integer; x record; o jsonb; pris jsonb; e record; q numeric;
BEGIN
 SELECT * INTO e FROM public.vacre_market_engine WHERE id=1;
 FOR p IN SELECT f.user_id,f.boosters,f.booster_regen_at,v.last_seen_at FROM public.profiles f LEFT JOIN public.vacre_36_presence v USING(user_id) WHERE EXISTS(SELECT 1 FROM public.vacre_53_push_appareils a WHERE a.user_id=f.user_id) LOOP
  BEGIN
   t:=p.booster_regen_at+(10-p.boosters)*interval '11 minutes';
   IF p.boosters<10 AND t BETWEEN now()-interval '1 day' AND now() THEN PERFORM public.vacre_53_prevenir(p.user_id,'boosters_pleins',extract(epoch FROM p.booster_regen_at)::bigint::text); END IF;
   -- L'œuf et le compagnon : mêmes règles que le jeu (3 points de faim par heure, 24 h pour soigner).
   SELECT * INTO x FROM public.vacre_pet WHERE user_id=p.user_id;
   IF FOUND THEN
    IF x.stage='egg' AND x.hatch_at BETWEEN now()-interval '2 days' AND now() THEN PERFORM public.vacre_53_prevenir(p.user_id,'oeuf_eclos',extract(epoch FROM x.hatch_at)::bigint::text);
    ELSIF x.stage='alive' AND x.disease IS NOT NULL THEN
     k:=floor(24-extract(epoch FROM now()-x.sick_since)/3600);
     IF k BETWEEN 1 AND 12 THEN PERFORM public.vacre_53_prevenir(p.user_id,'pet_malade',extract(epoch FROM x.sick_since)::bigint::text,jsonb_build_object('nom',x.name,'nombre',k)); END IF;
     IF now()-x.sick_since BETWEEN interval '24 hours' AND interval '3 days' THEN PERFORM public.vacre_53_prevenir(p.user_id,'pet_mort',extract(epoch FROM x.sick_since)::bigint::text,jsonb_build_object('nom',x.name)); END IF;
    ELSIF x.stage='alive' AND x.hunger-floor(least(72,extract(epoch FROM now()-x.last_tick)/3600)*3)<25 THEN PERFORM public.vacre_53_prevenir(p.user_id,'pet_faim',extract(epoch FROM x.last_action_at)::bigint::text,jsonb_build_object('nom',x.name)); END IF;
   END IF;
   SELECT * INTO x FROM public.vacre_34_loans WHERE user_id=p.user_id AND closed_at IS NULL ORDER BY id DESC LIMIT 1;
   IF FOUND THEN
    t:=x.started_at+interval '48 hours';
    IF now() BETWEEN t-interval '6 hours' AND t THEN PERFORM public.vacre_53_prevenir(p.user_id,'credit_bientot',x.id::text,jsonb_build_object('heure',to_char(t AT TIME ZONE 'Europe/Paris','HH24"h"MI')));
    ELSIF now() BETWEEN t AND t+interval '2 days' THEN PERFORM public.vacre_53_prevenir(p.user_id,'credit_retard',x.id::text);
    ELSIF now() BETWEEN x.started_at+interval '7 days' AND x.started_at+interval '9 days' THEN PERFORM public.vacre_53_prevenir(p.user_id,'credit_saisie',x.id::text); END IF;
   END IF;
   IF e.event_kind IN ('surge','crash') AND e.event_until>now() THEN
    SELECT floor(owned_vacre) INTO q FROM public.vacre_market_wallets WHERE user_id=p.user_id;
    IF q>=1 THEN PERFORM public.vacre_53_prevenir(p.user_id,CASE e.event_kind WHEN 'surge' THEN 'market_envol' ELSE 'market_chute' END,extract(epoch FROM e.event_until)::bigint::text,jsonb_build_object('nombre',translate(to_char(q,'FM999,999,999,990'),',',' '))); END IF;
   END IF;
   IF h>=8 AND EXISTS(SELECT 1 FROM public.vacre_43_birthdays b WHERE b.user_id=p.user_id AND to_char(b.birthday,'MMDD')=to_char(d,'MMDD') AND coalesce(b.last_claim_year,0)<>extract(year FROM d)) THEN PERFORM public.vacre_53_prevenir(p.user_id,'anniversaire',to_char(d,'YYYY')); END IF;
   IF h>=17 AND p.last_seen_at<now()-interval '7 days' THEN PERFORM public.vacre_53_prevenir(p.user_id,'retour',extract(epoch FROM p.last_seen_at)::bigint::text); END IF;
   -- Rappels du jour : seulement pour qui est passé dans les 3 derniers jours, et pas pendant qu'il joue.
   CONTINUE WHEN h<9 OR h>21 OR p.last_seen_at IS NULL OR p.last_seen_at NOT BETWEEN now()-interval '3 days' AND now()-interval '20 minutes';
   SELECT max(created_at) dernier,count(*) FILTER(WHERE day_fr=d) nb INTO x FROM public.vacre_wheel_spins WHERE user_id=p.user_id;
   IF x.dernier+interval '12 hours'<=now() AND x.nb<2 THEN PERFORM public.vacre_53_prevenir(p.user_id,'roue_prete',extract(epoch FROM x.dernier)::bigint::text); END IF;
   IF h>=17 THEN
    SELECT * INTO x FROM public.vacre_43_trees WHERE user_id=p.user_id;
    IF FOUND AND x.fruit_ready THEN PERFORM public.vacre_53_prevenir(p.user_id,'arbre_fruit',extract(epoch FROM x.updated_at)::bigint::text,jsonb_build_object('carte',x.fruit_card));
    ELSIF FOUND AND x.last_watered<d THEN PERFORM public.vacre_53_prevenir(p.user_id,'arbre_soif',x.last_watered::text); END IF;
    PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',p.user_id,'role','authenticated')::text,true);
    o:=public.vacre_38_overview(); PERFORM set_config('request.jwt.claims','',true);
    SELECT jsonb_agg(m->>'key') INTO pris FROM jsonb_array_elements(o->'missions') m WHERE (m->>'progress')::numeric>=(m->>'target')::numeric AND NOT (m->>'claimed')::boolean;
    IF pris IS NOT NULL THEN PERFORM public.vacre_53_prevenir(p.user_id,'quetes_pretes',md5(pris::text||date_trunc('week',d)::text),jsonb_build_object('nombre',jsonb_array_length(pris))); END IF;
    IF extract(isodow FROM d)=7 THEN
     IF EXISTS(SELECT 1 FROM jsonb_array_elements(o->'missions') m WHERE m->>'kind'='weekly' AND (m->>'progress')::numeric BETWEEN 1 AND (m->>'target')::numeric-1) THEN PERFORM public.vacre_53_prevenir(p.user_id,'quetes_semaine',d::text); END IF;
     IF EXISTS(SELECT 1 FROM public.vacre_45_tax_state s WHERE s.user_id=p.user_id AND s.last_assessed>0) THEN PERFORM public.vacre_53_prevenir(p.user_id,'isv_demain',d::text); END IF;
    END IF;
   END IF;
   SELECT max(rotation_day) dernier INTO x FROM public.vacre_vx_crafts WHERE user_id=p.user_id AND used_free;
   IF h>=11 AND x.dernier<d THEN PERFORM public.vacre_53_prevenir(p.user_id,'vacrerie_gratuite',x.dernier::text); END IF;
   -- La boutique change tous les jours : on le rappelle à qui y a acheté dans la semaine, une fois après chaque achat.
   SELECT max(q2.j) dernier INTO x FROM (SELECT max(rotation_day) j FROM public.vacre_28_shop_purchases WHERE user_id=p.user_id UNION ALL SELECT max(purchase_day) FROM public.vacre_464_daily_pack_purchases WHERE user_id=p.user_id) q2;
   IF h>=10 AND x.dernier BETWEEN d-7 AND d-1 THEN PERFORM public.vacre_53_prevenir(p.user_id,'boutique_jour',x.dernier::text); END IF;
  EXCEPTION WHEN OTHERS THEN PERFORM set_config('request.jwt.claims','',true); RAISE WARNING 'vacre_53_rappels : %',SQLERRM; END;
 END LOOP;
END $$;

-- Chaque minute : réveille la fonction d'envoi s'il y a du courrier. Les rappels sont calculés toutes les 5 minutes.
CREATE FUNCTION public.vacre_53_tournee() RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM public.vacre_53_push_appareils) THEN RETURN; END IF;
 IF extract(minute FROM now())::integer%5=0 THEN PERFORM public.vacre_53_rappels(); END IF;
 -- Inutile d'annoncer ce que le joueur a déjà vu, ou un sursaut du Market déjà passé.
 DELETE FROM public.vacre_53_push_file f USING public.vacre_36_presence v WHERE f.sent_at IS NULL AND f.rappel AND v.user_id=f.user_id AND v.last_seen_at>f.created_at+interval '1 minute';
 DELETE FROM public.vacre_53_push_file WHERE sent_at IS NULL AND genre='market' AND created_at<now()-interval '30 minutes';
 DELETE FROM public.vacre_53_push_file WHERE created_at<now()-interval '30 days';
 IF EXISTS(SELECT 1 FROM public.vacre_53_push_file f WHERE f.sent_at IS NULL AND public.vacre_53_a_envoyer(f)) THEN
  PERFORM net.http_post(url:='https://pzowkuzolstiwhdnzphp.supabase.co/functions/v1/vacre-push',body:='{}'::jsonb,headers:=jsonb_build_object('Content-Type','application/json','x-vacre-jeton',(SELECT jeton FROM public.vacre_53_push_cles)),timeout_milliseconds:=20000);
 END IF;
END $$;

-- ---------- Appels de la fonction d'envoi (clé de service seulement) ----------
CREATE FUNCTION public.vacre_53_push_ouvrir(p_jeton text,p_publique text DEFAULT NULL,p_privee text DEFAULT NULL) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE k public.vacre_53_push_cles; m jsonb;
BEGIN
 SELECT * INTO k FROM public.vacre_53_push_cles FOR UPDATE;
 IF p_jeton IS NULL OR p_jeton<>k.jeton THEN RETURN NULL; END IF;
 IF k.publique IS NULL AND p_publique IS NOT NULL THEN UPDATE public.vacre_53_push_cles SET publique=p_publique,privee=p_privee WHERE seul RETURNING * INTO k; END IF;
 IF k.publique IS NULL THEN RETURN jsonb_build_object('cles',false); END IF;
 WITH x AS (UPDATE public.vacre_53_push_file f SET sent_at=now(),essais=essais+1 WHERE f.id IN (SELECT g.id FROM public.vacre_53_push_file g WHERE public.vacre_53_a_envoyer(g) ORDER BY g.created_at LIMIT 100 FOR UPDATE SKIP LOCKED) RETURNING f.*)
 SELECT jsonb_agg(jsonb_build_object('id',x.id,'titre',x.titre,'texte',x.texte,'page',x.page,'genre',x.genre,'endpoint',a.endpoint,'p256dh',a.p256dh,'auth',a.auth)) INTO m FROM x JOIN public.vacre_53_push_appareils a ON a.user_id=x.user_id;
 RETURN jsonb_build_object('cles',true,'publique',k.publique,'privee',k.privee,'messages',coalesce(m,'[]'::jsonb));
END $$;

CREATE FUNCTION public.vacre_53_push_bilan(p_jeton text,p_morts text[],p_rates bigint[]) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM public.vacre_53_push_cles WHERE jeton=p_jeton) THEN RETURN; END IF;
 DELETE FROM public.vacre_53_push_appareils WHERE endpoint=ANY(p_morts);
 UPDATE public.vacre_53_push_file SET sent_at=NULL WHERE id=ANY(p_rates) AND essais<3;
END $$;

-- ---------- Appels des joueurs ----------
CREATE FUNCTION public.vacre_53_push_cle() RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $$ SELECT publique FROM public.vacre_53_push_cles $$;

CREATE FUNCTION public.vacre_53_push_abonner(p_endpoint text,p_p256dh text,p_auth text) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE u uuid:=auth.uid();
BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'Connexion requise'; END IF;
 INSERT INTO public.vacre_53_push_appareils(endpoint,user_id,p256dh,auth) VALUES(p_endpoint,u,p_p256dh,p_auth) ON CONFLICT(endpoint) DO UPDATE SET user_id=u,p256dh=excluded.p256dh,auth=excluded.auth,created_at=now();
 DELETE FROM public.vacre_53_push_appareils WHERE endpoint IN (SELECT endpoint FROM public.vacre_53_push_appareils WHERE user_id=u ORDER BY created_at DESC OFFSET 6);
 RETURN true;
END $$;

CREATE FUNCTION public.vacre_53_push_desabonner(p_endpoint text) RETURNS boolean LANGUAGE sql SECURITY DEFINER SET search_path TO '' AS $$
 WITH d AS (DELETE FROM public.vacre_53_push_appareils WHERE endpoint=p_endpoint AND user_id=auth.uid() RETURNING 1) SELECT EXISTS(SELECT 1 FROM d) $$;

-- p : {"pet":false} coupe un genre, {"pet_faim":false} un seul message ; true remet.
CREATE FUNCTION public.vacre_53_push_reglages(p jsonb DEFAULT NULL) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE u uuid:=auth.uid(); c text[];
BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'Connexion requise'; END IF;
 INSERT INTO public.vacre_53_push_reglages(user_id) VALUES(u) ON CONFLICT DO NOTHING;
 UPDATE public.vacre_53_push_reglages r SET coupes=ARRAY(SELECT x FROM (SELECT cle x FROM public.vacre_53_messages WHERE genre<>'compte' UNION SELECT genre FROM public.vacre_53_messages WHERE genre<>'compte') g WHERE CASE WHEN p ? x THEN NOT (p->>x)::boolean ELSE x=ANY(r.coupes) END ORDER BY x) WHERE user_id=u RETURNING coupes INTO c;
 RETURN jsonb_build_object('coupes',to_jsonb(c),'admin',EXISTS(SELECT 1 FROM public.vacre_52_admins WHERE user_id=u),
  'messages',(SELECT jsonb_agg(jsonb_build_object('cle',cle,'nom',nom,'genre',genre) ORDER BY ordre) FROM public.vacre_53_messages WHERE actif AND genre<>'compte'));
END $$;

CREATE FUNCTION public.vacre_53_push_essai() RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Connexion requise'; END IF;
 PERFORM public.vacre_53_prevenir(auth.uid(),'essai',to_char(now(),'YYYYMMDDHH24MI')); RETURN true;
END $$;

-- Message écrit par un modérateur, à tous les joueurs abonnés. Au plus 3 par jour.
CREATE FUNCTION public.vacre_53_annoncer(p_titre text,p_texte text,p_page text DEFAULT 'accueil') RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE k text:=gen_random_uuid()::text; n integer;
BEGIN
 IF NOT EXISTS(SELECT 1 FROM public.vacre_52_admins WHERE user_id=auth.uid()) THEN RAISE EXCEPTION 'Réservé aux modérateurs'; END IF;
 IF length(trim(coalesce(p_titre,''))) NOT BETWEEN 3 AND 60 OR length(trim(coalesce(p_texte,''))) NOT BETWEEN 3 AND 160 THEN RAISE EXCEPTION 'Titre de 3 à 60 caractères, texte de 3 à 160'; END IF;
 IF (SELECT count(DISTINCT cle) FROM public.vacre_53_push_file WHERE genre='annonces' AND created_at>now()-interval '1 day')>=3 THEN RAISE EXCEPTION 'Déjà 3 annonces aujourd’hui'; END IF;
 PERFORM public.vacre_53_prevenir(x.user_id,'annonce',k,jsonb_build_object('titre',trim(p_titre),'texte',trim(p_texte),'page',p_page)) FROM (SELECT DISTINCT user_id FROM public.vacre_53_push_appareils) x;
 SELECT count(*) INTO n FROM public.vacre_53_push_file WHERE cle='annonce:'||k; RETURN n;
END $$;

REVOKE ALL ON FUNCTION public.vacre_53_prevenir(uuid,text,text,jsonb),public.vacre_53_u(numeric),public.vacre_53_qui(text),public.vacre_53_rappels(),public.vacre_53_annoncer(text,text,text),public.vacre_53_evenement(),public.vacre_53_a_envoyer(public.vacre_53_push_file),public.vacre_53_tournee(),public.vacre_53_push_ouvrir(text,text,text),public.vacre_53_push_bilan(text,text[],bigint[]),public.vacre_53_push_cle(),public.vacre_53_push_abonner(text,text,text),public.vacre_53_push_desabonner(text),public.vacre_53_push_reglages(jsonb),public.vacre_53_push_essai() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.vacre_53_push_ouvrir(text,text,text),public.vacre_53_push_bilan(text,text[],bigint[]) TO service_role;
GRANT EXECUTE ON FUNCTION public.vacre_53_push_cle(),public.vacre_53_push_abonner(text,text,text),public.vacre_53_push_desabonner(text),public.vacre_53_push_reglages(jsonb),public.vacre_53_push_essai(),public.vacre_53_annoncer(text,text,text) TO authenticated;
SELECT cron.schedule('vacre-53-notifications','* * * * *','SELECT public.vacre_53_tournee();');
