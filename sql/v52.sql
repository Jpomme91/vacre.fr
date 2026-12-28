-- VACRE 5.2 — roulette, photos de profil, vie privée, relevé de compte, suppression de compte.

-- ---------- Vie privée ----------
ALTER TABLE public.vacre_profile_settings ADD COLUMN show_last_seen boolean NOT NULL DEFAULT true;

CREATE OR REPLACE FUNCTION public.vacre_361_profile_activity(p_user uuid) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO '' AS $$
DECLARE v_seen timestamptz; v_show boolean;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Connexion requise'; END IF;
 SELECT coalesce((SELECT show_last_seen FROM public.vacre_profile_settings WHERE user_id=p_user),true) INTO v_show;
 IF NOT v_show AND p_user IS DISTINCT FROM auth.uid() THEN RETURN jsonb_build_object('last_seen_at',null,'is_online',false,'hidden',true); END IF;
 SELECT last_seen_at INTO v_seen FROM public.vacre_36_presence WHERE user_id=p_user;
 RETURN jsonb_build_object('last_seen_at',v_seen,'is_online',coalesce(v_seen>now()-interval '3 minutes',false),'hidden',false);
END $$;

CREATE OR REPLACE FUNCTION public.vacre_36_presence_list() RETURNS TABLE(user_id uuid,last_seen_at timestamptz,is_online boolean) LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $$
 SELECT p.user_id,p.last_seen_at,p.last_seen_at>now()-interval '3 minutes' FROM public.vacre_36_presence p
 LEFT JOIN public.vacre_profile_settings s ON s.user_id=p.user_id
 WHERE auth.uid() IS NOT NULL AND (coalesce(s.show_last_seen,true) OR p.user_id=auth.uid()) $$;

-- ---------- Modération ----------
CREATE TABLE public.vacre_52_admins(user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE);
ALTER TABLE public.vacre_52_admins ENABLE ROW LEVEL SECURITY;

-- ---------- Photos de profil (JPEG recadré, sans données de position) ----------
CREATE TABLE public.vacre_52_photos(
 user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
 image text CHECK (length(image)<=90000),
 updated_at timestamptz NOT NULL DEFAULT now(),
 blocked_until timestamptz
);
CREATE TABLE public.vacre_52_photo_reports(
 reporter_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(reporter_id,user_id)
);
CREATE INDEX vacre_52_photo_reports_user ON public.vacre_52_photo_reports(user_id);
ALTER TABLE public.vacre_52_photos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vacre_52_photo_reports ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.vacre_52_admins,public.vacre_52_photos,public.vacre_52_photo_reports FROM PUBLIC,anon,authenticated;

CREATE FUNCTION public.vacre_52_photo_set(p_image text) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE u uuid:=auth.uid(); b bytea; n date; bl timestamptz;
BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'Connexion requise'; END IF;
 IF p_image IS NULL THEN UPDATE public.vacre_52_photos SET image=NULL,updated_at=now() WHERE user_id=u; RETURN true; END IF;
 IF length(p_image)>90000 THEN RAISE EXCEPTION 'Photo trop lourde'; END IF;
 SELECT birthday INTO n FROM public.vacre_43_birthdays WHERE user_id=u;
 IF n IS NULL THEN RAISE EXCEPTION 'Ajoute d’abord ta date de naissance dans ton profil'; END IF;
 IF n>(now() AT TIME ZONE 'Europe/Paris')::date-interval '15 years' THEN RAISE EXCEPTION 'Les photos sont réservées aux joueurs de 15 ans et plus'; END IF;
 SELECT blocked_until INTO bl FROM public.vacre_52_photos WHERE user_id=u;
 IF bl>now() THEN RAISE EXCEPTION 'Ta dernière photo a été retirée. Tu pourras en remettre une le %',to_char(bl AT TIME ZONE 'Europe/Paris','DD/MM/YYYY'); END IF;
 BEGIN b:=decode(p_image,'base64'); EXCEPTION WHEN OTHERS THEN RAISE EXCEPTION 'Photo illisible'; END;
 IF length(b)<500 OR substring(b from 1 for 3)<>'\xffd8ff'::bytea OR position('\x45786966'::bytea in b)>0 THEN RAISE EXCEPTION 'Photo illisible'; END IF;
 INSERT INTO public.vacre_52_photos(user_id,image) VALUES(u,p_image) ON CONFLICT(user_id) DO UPDATE SET image=excluded.image,updated_at=now();
 RETURN true;
END $$;

-- Une photo signalée par 3 joueurs disparaît en attendant qu'un modérateur regarde.
CREATE FUNCTION public.vacre_52_photos_get(p_users uuid[]) RETURNS TABLE(user_id uuid,image text) LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $$
 SELECT p.user_id,p.image FROM public.vacre_52_photos p LEFT JOIN public.vacre_profile_settings s ON s.user_id=p.user_id
 WHERE auth.uid() IS NOT NULL AND cardinality(p_users)<=60 AND p.user_id=ANY(p_users) AND p.image IS NOT NULL
  AND (p.user_id=auth.uid() OR (coalesce(s.is_public,true) AND (SELECT count(*) FROM public.vacre_52_photo_reports r WHERE r.user_id=p.user_id)<3)) $$;

CREATE FUNCTION public.vacre_52_photo_report(p_user uuid) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Connexion requise'; END IF;
 IF p_user=auth.uid() THEN RAISE EXCEPTION 'C’est ta propre photo'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.vacre_52_photos WHERE user_id=p_user AND image IS NOT NULL) THEN RAISE EXCEPTION 'Photo introuvable'; END IF;
 INSERT INTO public.vacre_52_photo_reports(reporter_id,user_id) VALUES(auth.uid(),p_user) ON CONFLICT DO NOTHING;
 RETURN true;
END $$;

CREATE FUNCTION public.vacre_52_moderation() RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO '' AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM public.vacre_52_admins WHERE user_id=auth.uid()) THEN RETURN jsonb_build_object('admin',false); END IF;
 RETURN jsonb_build_object('admin',true,
  'photos',coalesce((SELECT jsonb_agg(jsonb_build_object('id',p.user_id,'username',f.username,'image',p.image,'reports',r.n) ORDER BY r.n DESC) FROM public.vacre_52_photos p JOIN public.profiles f ON f.user_id=p.user_id JOIN (SELECT user_id,count(*) n FROM public.vacre_52_photo_reports GROUP BY 1) r ON r.user_id=p.user_id WHERE p.image IS NOT NULL),'[]'::jsonb),
  'posts',coalesce((SELECT jsonb_agg(jsonb_build_object('id',p.id,'username',f.username,'body',p.body,'reports',r.n) ORDER BY r.n DESC) FROM public.vacre_community_posts p LEFT JOIN public.profiles f ON f.user_id=p.author_id JOIN (SELECT post_id,count(*) n FROM public.vacre_community_reports GROUP BY 1) r ON r.post_id=p.id),'[]'::jsonb));
END $$;

CREATE FUNCTION public.vacre_52_moderate(p_kind text,p_id text,p_remove boolean) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM public.vacre_52_admins WHERE user_id=auth.uid()) THEN RAISE EXCEPTION 'Réservé aux modérateurs'; END IF;
 IF p_kind='photo' THEN
  IF p_remove THEN UPDATE public.vacre_52_photos SET image=NULL,updated_at=now(),blocked_until=now()+interval '30 days' WHERE user_id=p_id::uuid; END IF;
  DELETE FROM public.vacre_52_photo_reports WHERE user_id=p_id::uuid;
 ELSIF p_kind='post' THEN
  IF p_remove THEN DELETE FROM public.vacre_community_posts WHERE id=p_id::bigint; ELSE DELETE FROM public.vacre_community_reports WHERE post_id=p_id::bigint; END IF;
 ELSE RAISE EXCEPTION 'Action inconnue'; END IF;
 RETURN true;
END $$;

-- ---------- Roulette : 0 à 36, un seul zéro. Tirage et paiement côté serveur. ----------
CREATE TABLE public.vacre_52_roulette(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 request_id uuid NOT NULL,
 kind text NOT NULL CHECK (kind IN ('ura','card')),
 card_name text REFERENCES public.vacre_card_catalog(name),
 bets jsonb NOT NULL,
 stake integer NOT NULL CHECK (stake>0),
 number integer NOT NULL CHECK (number BETWEEN 0 AND 36),
 payout integer NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(user_id,request_id)
);
CREATE INDEX vacre_52_roulette_recent ON public.vacre_52_roulette(user_id,created_at DESC);
CREATE INDEX vacre_52_roulette_card ON public.vacre_52_roulette(card_name);
ALTER TABLE public.vacre_52_roulette ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.vacre_52_roulette FROM PUBLIC,anon,authenticated;

CREATE FUNCTION public.vacre_52_couleur(n integer) RETURNS text LANGUAGE sql IMMUTABLE SET search_path TO '' AS $$
 SELECT CASE WHEN n=0 THEN 'vert' WHEN n=ANY(ARRAY[1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]) THEN 'rouge' ELSE 'noir' END $$;

CREATE FUNCTION public.vacre_52_roulette_view(g public.vacre_52_roulette) RETURNS jsonb LANGUAGE sql STABLE SET search_path TO '' AS $$
 SELECT jsonb_build_object('id',g.id,'kind',g.kind,'card',g.card_name,'bets',g.bets,'stake',g.stake,'number',g.number,'color',public.vacre_52_couleur(g.number),'payout',g.payout,
  'balance',(SELECT uracoin FROM public.vacre_market_wallets WHERE user_id=g.user_id),
  'owned',(SELECT quantity FROM public.vacre_inventory WHERE user_id=g.user_id AND card_name=g.card_name)) $$;

-- p_bets : [{"on":"rouge"|"noir"|"0".."36","amount":n}, …]
CREATE FUNCTION public.vacre_52_roulette_play(p_kind text,p_bets jsonb,p_request_id uuid,p_card text DEFAULT NULL) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE u uuid:=auth.uid(); g public.vacre_52_roulette; e jsonb; o text; a numeric; tot integer:=0; pay integer:=0; back integer; r text; n integer; hit boolean; v_old text;
BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'Connexion requise'; END IF;
 IF p_request_id IS NULL OR p_kind IS NULL OR p_kind NOT IN ('ura','card') OR jsonb_typeof(p_bets) IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'Mise invalide'; END IF;
 PERFORM 1 FROM public.profiles WHERE user_id=u FOR UPDATE;
 SELECT * INTO g FROM public.vacre_52_roulette WHERE user_id=u AND request_id=p_request_id;
 IF FOUND THEN RETURN public.vacre_52_roulette_view(g); END IF;
 IF jsonb_array_length(p_bets) NOT BETWEEN 1 AND 39 THEN RAISE EXCEPTION 'Pose au moins une mise'; END IF;
 IF p_kind='card' THEN
  IF jsonb_array_length(p_bets)<>1 THEN RAISE EXCEPTION 'Une seule case à la fois avec une carte'; END IF;
  SELECT rarity INTO r FROM public.vacre_card_catalog WHERE name=p_card;
  IF r IS NULL OR r NOT IN ('common','rare','epic','legendary','mythic') THEN RAISE EXCEPTION 'Cette carte ne peut pas être misée'; END IF;
 ELSE p_card:=NULL; END IF;
 n:=(('x'||substr(replace(gen_random_uuid()::text,'-',''),1,7))::bit(28)::integer)%37;
 FOR e IN SELECT value FROM jsonb_array_elements(p_bets) LOOP
  o:=e->>'on';
  IF o IS NULL OR NOT (o IN ('rouge','noir') OR o ~ '^([0-9]|[12][0-9]|3[0-6])$') OR jsonb_typeof(e->'amount') IS DISTINCT FROM 'number' THEN RAISE EXCEPTION 'Mise invalide'; END IF;
  a:=(e->>'amount')::numeric;
  IF a<>trunc(a) THEN RAISE EXCEPTION 'Mise invalide'; END IF;
  IF p_kind='ura' AND a NOT BETWEEN 10 AND 10000 THEN RAISE EXCEPTION 'Mise entre 10 et 10 000 urabucks'; END IF;
  IF p_kind='card' AND a NOT BETWEEN 1 AND (CASE WHEN o IN ('rouge','noir') THEN 10 ELSE 1 END) THEN RAISE EXCEPTION 'De 1 à 10 exemplaires sur une couleur, 1 seul sur un numéro'; END IF;
  tot:=tot+a::integer;
  hit:=CASE WHEN o IN ('rouge','noir') THEN public.vacre_52_couleur(n)=o ELSE o::integer=n END;
  IF hit THEN pay:=pay+a::integer*CASE WHEN o IN ('rouge','noir') THEN 2 WHEN p_kind='ura' THEN 36 ELSE CASE r WHEN 'common' THEN 36 WHEN 'rare' THEN 20 WHEN 'epic' THEN 10 WHEN 'legendary' THEN 5 ELSE 3 END END; END IF;
 END LOOP;
 IF p_kind='ura' AND tot>10000 THEN RAISE EXCEPTION 'Mise totale maximum : 10 000 urabucks'; END IF;
 PERFORM public.vacre_50_bj_take(u,p_kind,p_card,tot);
 back:=least(pay,tot);
 IF pay>0 AND p_kind='ura' THEN
  v_old:=coalesce(nullif(current_setting('vacre.no_repay_45',true),''),'off');
  PERFORM set_config('vacre.no_repay_45','on',true);
  UPDATE public.vacre_market_wallets SET uracoin=uracoin+back,updated_at=now() WHERE user_id=u;
  PERFORM set_config('vacre.no_repay_45',v_old,true);
  IF pay>back THEN UPDATE public.vacre_market_wallets SET uracoin=uracoin+(pay-back),updated_at=now() WHERE user_id=u; END IF;
 ELSIF pay>0 THEN
  UPDATE public.vacre_inventory SET quantity=quantity+pay,updated_at=now() WHERE user_id=u AND card_name=p_card;
 END IF;
 INSERT INTO public.vacre_52_roulette(user_id,request_id,kind,card_name,bets,stake,number,payout) VALUES(u,p_request_id,p_kind,p_card,p_bets,tot,n,pay) RETURNING * INTO g;
 RETURN public.vacre_52_roulette_view(g);
END $$;

CREATE FUNCTION public.vacre_52_roulette_state() RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO '' AS $$
DECLARE u uuid:=auth.uid();
BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'Connexion requise'; END IF;
 RETURN jsonb_build_object('balance',coalesce((SELECT uracoin FROM public.vacre_market_wallets WHERE user_id=u),0),
  'last',coalesce((SELECT jsonb_agg(x.number) FROM (SELECT number FROM public.vacre_52_roulette WHERE user_id=u ORDER BY created_at DESC LIMIT 12) x),'[]'::jsonb),
  'cards',coalesce((SELECT jsonb_agg(jsonb_build_object('name',i.card_name,'quantity',i.quantity,'rarity',c.rarity,'symbol',c.symbol) ORDER BY array_position(ARRAY['mythic','legendary','epic','rare','common'],c.rarity),i.quantity DESC,i.card_name)
   FROM public.vacre_inventory i JOIN public.vacre_card_catalog c ON c.name=i.card_name WHERE i.user_id=u AND i.quantity>0 AND c.rarity<>'special'),'[]'::jsonb));
END $$;

-- ---------- Relevé de compte : chaque mouvement avec sa vraie origine ----------
-- Le journal ne note pas la raison d'un mouvement ; on la retrouve par l'heure, à une seconde près.
CREATE FUNCTION public.vacre_52_releve() RETURNS TABLE(created_at timestamptz,label text,detail text,delta numeric,balance numeric) LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $$
 WITH j AS MATERIALIZED (SELECT * FROM public.vacre_36_wallet_journal WHERE user_id=auth.uid() ORDER BY created_at DESC,id DESC LIMIT 400),
 b AS (SELECT min(created_at)-interval '2 seconds' lo FROM j),
 s AS MATERIALIZED (
  SELECT w.created_at t,'Roue du Vacre' l,NULL::text d,1 p FROM public.vacre_wheel_spins w,b WHERE w.user_id=auth.uid() AND w.created_at>=b.lo
  UNION ALL SELECT c.claimed_at,'Récompense de quête',NULL,1 FROM public.vacre_38_claims c,b WHERE c.user_id=auth.uid() AND c.claimed_at>=b.lo
  UNION ALL SELECT k.created_at,'Boutique',k.quantity||CASE WHEN k.quantity>1 THEN ' boosters' ELSE ' booster' END,1 FROM public.vacre_361_pack_purchases k,b WHERE k.user_id=auth.uid() AND k.created_at>=b.lo
  UNION ALL SELECT k.purchased_at,'Boutique',k.card_name,1 FROM public.vacre_28_shop_purchases k,b WHERE k.user_id=auth.uid() AND k.purchased_at>=b.lo
  UNION ALL SELECT k.purchased_at,'Boutique',CASE k.rarity WHEN 'common' THEN 'pack commun' WHEN 'rare' THEN 'pack rare' ELSE 'pack épique' END,1 FROM public.vacre_464_daily_pack_purchases k,b WHERE k.user_id=auth.uid() AND k.purchased_at>=b.lo
  UNION ALL SELECT x.created_at,'Vacrerie',x.result_card,1 FROM public.vacre_vx_crafts x,b WHERE x.user_id=auth.uid() AND x.created_at>=b.lo
  UNION ALL SELECT g.created_at,'Blackjack','mise',1 FROM public.vacre_50_blackjack g,b WHERE g.user_id=auth.uid() AND g.kind='ura' AND g.created_at>=b.lo
  UNION ALL SELECT g.ended_at,'Blackjack',CASE WHEN g.payout>0 THEN 'gain' ELSE 'mise' END,1 FROM public.vacre_50_blackjack g,b WHERE g.user_id=auth.uid() AND g.kind='ura' AND g.ended_at>=b.lo
  UNION ALL SELECT g.created_at,'Roulette','numéro '||g.number,1 FROM public.vacre_52_roulette g,b WHERE g.user_id=auth.uid() AND g.kind='ura' AND g.created_at>=b.lo
  UNION ALL SELECT e.created_at,'Impôts',CASE e.kind WHEN 'isv' THEN 'ISV du lundi' ELSE 'dette fiscale' END,1 FROM public.vacre_45_tax_events e,b WHERE e.user_id=auth.uid() AND e.created_at>=b.lo
  UNION ALL SELECT l.created_at,CASE l.kind WHEN 'pret' THEN 'Crédit reçu' ELSE 'Remboursement de crédit' END,NULL,1 FROM public.vacre_34_ledger l JOIN public.vacre_34_loans n ON n.id=l.loan_id,b WHERE n.user_id=auth.uid() AND l.created_at>=b.lo
  UNION ALL SELECT v.created_at,CASE WHEN v.buyer_id=auth.uid() THEN 'Achat à un joueur' ELSE 'Vente à un joueur' END,v.quantity||' × '||v.card_name,1 FROM public.vacre_33_sales v,b WHERE auth.uid() IN (v.buyer_id,v.seller_id) AND v.created_at>=b.lo
  UNION ALL SELECT i.updated_at,'Évolution',i.card_name||', niveau '||i.level,2 FROM public.vacre_card_levels i,b WHERE i.user_id=auth.uid() AND i.updated_at>=b.lo
  UNION ALL SELECT h.recorded_at,'Market',CASE h.reason WHEN 'buy' THEN 'achat' ELSE 'vente' END,3 FROM public.vacre_market_history h,b WHERE h.reason IN ('buy','sell') AND h.recorded_at>=b.lo)
 SELECT j.created_at,coalesce(x.l,CASE WHEN j.delta>=0 THEN 'Crédit divers' ELSE 'Débit divers' END),x.d,j.delta,j.balance_after
 FROM j LEFT JOIN LATERAL (SELECT s.l,s.d FROM s WHERE s.t BETWEEN j.created_at-interval '1 second' AND j.created_at+interval '20 milliseconds'
   AND (s.l<>'Market' OR (s.d='achat')=(j.delta<0)) ORDER BY s.p,abs(extract(epoch FROM j.created_at-s.t)) LIMIT 1) x ON true
 ORDER BY j.created_at DESC,j.id DESC $$;

-- ---------- Historique d'achat ----------
-- Depuis mi-octobre 2026, vacre_market_trade ne note plus qui achète quoi. Les ordres sont de nouveau enregistrés ici.
CREATE TABLE public.vacre_52_ordres(
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 side text NOT NULL CHECK (side IN ('buy','sell')),
 quantity integer, -- vide quand elle n'a pas pu être retrouvée
 total numeric NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX vacre_52_ordres_recent ON public.vacre_52_ordres(user_id,created_at DESC);
ALTER TABLE public.vacre_52_ordres ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.vacre_52_ordres FROM PUBLIC,anon,authenticated;

DO $do$
DECLARE d text:=pg_get_functiondef('public.vacre_market_trade(text,integer)'::regprocedure); a text:=' RETURN jsonb_build_object(''success'',true,''side'',p_side';
BEGIN
 IF (length(d)-length(replace(d,a,'')))/length(a)<>1 THEN RAISE EXCEPTION 'vacre_market_trade a changé'; END IF;
 EXECUTE replace(d,a,' INSERT INTO public.vacre_52_ordres(user_id,side,quantity,total) VALUES(u,p_side,p_quantity,total);'||chr(10)||a);
END $do$;

-- Rattrapage : l'heure du cours et celle du porte-monnaie désignent le joueur, le cours donne la quantité.
INSERT INTO public.vacre_52_ordres(user_id,side,quantity,total,created_at)
SELECT x.u,x.reason,CASE WHEN x.q>=0.9 AND x.q<1000000 AND abs(x.q-round(x.q))<0.02 THEN round(x.q)::integer END,x.d,x.t FROM (
 SELECT h.recorded_at t,h.reason,j.u,j.d,CASE WHEN h.reason='sell' THEN ln((h.price+j.d/0.993*0.00025)/h.price)/0.00025 WHEN h.price>j.d/1.007*0.00025 THEN ln(h.price/(h.price-j.d/1.007*0.00025))/0.00025 END q
 FROM public.vacre_market_history h JOIN LATERAL (SELECT (array_agg(w.user_id))[1] u,sum(abs(w.delta)) d FROM public.vacre_36_wallet_journal w
  WHERE (w.delta<0)=(h.reason='buy') AND w.delta<>0 AND w.created_at BETWEEN h.recorded_at AND h.recorded_at+interval '500 milliseconds' HAVING count(*)=1) j ON true
 WHERE h.reason IN ('buy','sell') AND h.price>0) x ORDER BY x.t;

-- Tout ce que le joueur a acheté. Le prix payé (taxe comprise) vient du journal ; il est vide s'il n'a pas été noté.
CREATE FUNCTION public.vacre_52_achats() RETURNS TABLE(created_at timestamptz,lieu text,objet text,prix numeric) LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $$
 WITH a AS (
  SELECT k.created_at t,'Boutique' l,k.quantity||CASE WHEN k.quantity>1 THEN ' boosters' ELSE ' booster' END o,k.price::numeric p,true j FROM public.vacre_361_pack_purchases k WHERE k.user_id=auth.uid()
  UNION ALL SELECT k.purchased_at,'Boutique',k.card_name,NULL,true FROM public.vacre_28_shop_purchases k WHERE k.user_id=auth.uid()
  UNION ALL SELECT k.purchased_at,'Boutique',CASE k.rarity WHEN 'common' THEN 'Pack commun' WHEN 'rare' THEN 'Pack rare' ELSE 'Pack épique' END,k.price,true FROM public.vacre_464_daily_pack_purchases k WHERE k.user_id=auth.uid()
  UNION ALL SELECT v.created_at,'À un joueur',v.quantity||' × '||v.card_name,v.total,false FROM public.vacre_33_sales v WHERE v.buyer_id=auth.uid()
  UNION ALL SELECT m.created_at,'Market',m.quantity||' Vacre'||CASE WHEN m.quantity>1 THEN 's' ELSE '' END,m.total,false FROM public.vacre_market_transactions m WHERE m.user_id=auth.uid() AND m.side='buy'
  UNION ALL SELECT m.created_at,'Market',coalesce(m.quantity||' Vacre'||CASE WHEN m.quantity>1 THEN 's' ELSE '' END,'Des Vacres'),m.total,false FROM public.vacre_52_ordres m WHERE m.user_id=auth.uid() AND m.side='buy')
 SELECT a.t,a.l,a.o,CASE WHEN a.j THEN coalesce((SELECT -sum(w.delta) FROM public.vacre_36_wallet_journal w WHERE w.user_id=auth.uid() AND w.delta<0 AND w.created_at BETWEEN a.t AND a.t+interval '500 milliseconds'),a.p) ELSE a.p END
 FROM a ORDER BY a.t DESC LIMIT 1000 $$;

-- Achats et ventes sur le Market, pour l'historique du profil.
CREATE FUNCTION public.vacre_52_market_historique() RETURNS TABLE(created_at timestamptz,side text,quantity integer,total numeric) LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $$
 SELECT x.created_at,x.side,x.quantity,x.total FROM (SELECT m.created_at,m.side,m.quantity,m.total FROM public.vacre_market_transactions m WHERE m.user_id=auth.uid() UNION ALL SELECT o.created_at,o.side,o.quantity,o.total FROM public.vacre_52_ordres o WHERE o.user_id=auth.uid()) x ORDER BY x.created_at DESC LIMIT 100 $$;

-- ---------- Droits sur ses données ----------
CREATE FUNCTION public.vacre_52_effacer(p_user uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
BEGIN
 DELETE FROM public.vacre_28_gift_packs WHERE sender=p_user OR recipient=p_user;
 UPDATE public.vacre_28_requests SET fulfilled_by=NULL WHERE fulfilled_by=p_user;
 UPDATE public.vacre_community_requests SET fulfilled_by=NULL WHERE fulfilled_by=p_user;
 DELETE FROM public.vacre_35_events WHERE user_id=p_user;
 DELETE FROM public.vacre_35_rewards WHERE user_id=p_user;
 DELETE FROM auth.users WHERE id=p_user;
END $$;

CREATE FUNCTION public.vacre_52_supprimer_compte(p_pseudo text) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE u uuid:=auth.uid(); n text;
BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'Connexion requise'; END IF;
 SELECT username INTO n FROM public.profiles WHERE user_id=u;
 IF n IS NULL OR trim(p_pseudo) IS DISTINCT FROM trim(n) THEN RAISE EXCEPTION 'Le pseudo ne correspond pas'; END IF;
 PERFORM public.vacre_52_effacer(u);
 RETURN true;
END $$;

-- Copie de toutes les lignes rattachées au joueur, table par table.
CREATE FUNCTION public.vacre_52_mes_donnees() RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO '' AS $$
DECLARE u uuid:=auth.uid(); o jsonb; t record; v jsonb;
BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'Connexion requise'; END IF;
 SELECT jsonb_build_object('compte',jsonb_build_object('email',email,'cree_le',created_at,'derniere_connexion',last_sign_in_at,'informations',raw_user_meta_data)) INTO o FROM auth.users WHERE id=u;
 FOR t IN SELECT table_name,string_agg(format('%I=$1',column_name),' OR ') cond FROM information_schema.columns
  WHERE table_schema='public' AND data_type='uuid' AND column_name IN ('user_id','author_id','author','requester_id','addressee_id','sender_id','receiver_id','sender','recipient','voter_id','buyer_id','seller_id','reporter_id')
  AND table_name NOT IN ('vacre_52_admins') GROUP BY table_name ORDER BY table_name LOOP
  EXECUTE format('SELECT jsonb_agg(to_jsonb(x)) FROM public.%I x WHERE %s',t.table_name,t.cond) INTO v USING u;
  -- Le sabot d'une partie de blackjack en cours et les signalements reçus ne sont pas communiqués.
  IF t.table_name='vacre_50_blackjack' THEN SELECT jsonb_agg(e-'deck'-'dealer') INTO v FROM jsonb_array_elements(v) e;
  ELSIF t.table_name='vacre_52_photo_reports' THEN SELECT jsonb_agg(e) INTO v FROM jsonb_array_elements(v) e WHERE e->>'reporter_id'=u::text; END IF;
  IF v IS NOT NULL THEN o:=o||jsonb_build_object(t.table_name,v); END IF;
 END LOOP;
 RETURN o;
END $$;

-- Comptes sans aucune connexion depuis 3 ans : effacés le 1er de chaque mois.
CREATE FUNCTION public.vacre_52_purge() RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE r record; n integer:=0;
BEGIN
 FOR r IN SELECT a.id FROM auth.users a LEFT JOIN public.vacre_36_presence p ON p.user_id=a.id
  WHERE greatest(a.created_at,coalesce(a.last_sign_in_at,a.created_at),coalesce(p.last_seen_at,a.created_at))<now()-interval '3 years' LOOP
  PERFORM public.vacre_52_effacer(r.id); n:=n+1;
 END LOOP;
 RETURN n;
END $$;

-- ---------- Droits d'appel ----------
REVOKE ALL ON FUNCTION public.vacre_52_effacer(uuid),public.vacre_52_purge(),public.vacre_52_couleur(integer),public.vacre_52_roulette_view(public.vacre_52_roulette) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.vacre_52_photo_set(text),public.vacre_52_photos_get(uuid[]),public.vacre_52_photo_report(uuid),public.vacre_52_moderation(),public.vacre_52_moderate(text,text,boolean),public.vacre_52_roulette_play(text,jsonb,uuid,text),public.vacre_52_roulette_state(),public.vacre_52_releve(),public.vacre_52_achats(),public.vacre_52_market_historique(),public.vacre_52_supprimer_compte(text),public.vacre_52_mes_donnees() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.vacre_52_photo_set(text),public.vacre_52_photos_get(uuid[]),public.vacre_52_photo_report(uuid),public.vacre_52_moderation(),public.vacre_52_moderate(text,text,boolean),public.vacre_52_roulette_play(text,jsonb,uuid,text),public.vacre_52_roulette_state(),public.vacre_52_releve(),public.vacre_52_achats(),public.vacre_52_market_historique(),public.vacre_52_supprimer_compte(text),public.vacre_52_mes_donnees() TO authenticated;
SELECT cron.schedule('vacre-52-comptes-inactifs','17 4 1 * *','SELECT public.vacre_52_purge();');
