-- VACRE 5.0 — Casino : blackjack en urabucks ou en cartes (monnaie fictive uniquement).
-- Le sabot, les tirages et les paiements restent côté serveur. Ajouts seulement : rien d'existant n'est modifié.
CREATE TABLE public.vacre_50_blackjack(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 request_id uuid NOT NULL,
 kind text NOT NULL CHECK (kind IN ('ura','card')),
 card_name text REFERENCES public.vacre_card_catalog(name),
 stake integer NOT NULL CHECK (stake>0),
 doubled boolean NOT NULL DEFAULT false,
 deck integer[] NOT NULL,
 next_card integer NOT NULL DEFAULT 5,
 player integer[] NOT NULL,
 dealer integer[] NOT NULL,
 status text NOT NULL DEFAULT 'playing' CHECK (status IN ('playing','blackjack','won','push','lost')),
 payout integer NOT NULL DEFAULT 0,
 created_at timestamptz NOT NULL DEFAULT now(),
 ended_at timestamptz,
 CHECK ((kind='card')=(card_name IS NOT NULL)),
 UNIQUE(user_id,request_id)
);
CREATE UNIQUE INDEX vacre_50_blackjack_one_game ON public.vacre_50_blackjack(user_id) WHERE status='playing';
CREATE INDEX vacre_50_blackjack_card ON public.vacre_50_blackjack(card_name);
ALTER TABLE public.vacre_50_blackjack ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.vacre_50_blackjack FROM PUBLIC,anon,authenticated;

-- Carte = 0..51 : rang = c % 13 (0 = as, 9..12 = 10, V, D, R), couleur = c / 13.
CREATE FUNCTION public.vacre_50_bj_total(p_cards integer[]) RETURNS integer LANGUAGE sql IMMUTABLE SET search_path TO '' AS $$
 SELECT CASE WHEN bool_or(c%13=0) AND sum(least(c%13+1,10))<=11 THEN sum(least(c%13+1,10))+10 ELSE sum(least(c%13+1,10)) END::integer FROM unnest(p_cards) c $$;

CREATE FUNCTION public.vacre_50_bj_view(g public.vacre_50_blackjack) RETURNS jsonb LANGUAGE sql STABLE SET search_path TO '' AS $$
 SELECT jsonb_build_object('id',g.id,'kind',g.kind,'card',g.card_name,'stake',g.stake,'doubled',g.doubled,'status',g.status,'payout',g.payout,
  'player',to_jsonb(g.player),'dealer',CASE WHEN g.status='playing' THEN jsonb_build_array(g.dealer[1]) ELSE to_jsonb(g.dealer) END,
  'balance',(SELECT uracoin FROM public.vacre_market_wallets WHERE user_id=g.user_id),
  'owned',(SELECT quantity FROM public.vacre_inventory WHERE user_id=g.user_id AND card_name=g.card_name)) $$;

CREATE FUNCTION public.vacre_50_bj_take(p_user uuid,p_kind text,p_card text,p_amount integer) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
BEGIN
 IF p_kind='ura' THEN
  UPDATE public.vacre_market_wallets SET uracoin=uracoin-p_amount,updated_at=now() WHERE user_id=p_user AND uracoin>=p_amount;
  IF NOT FOUND THEN RAISE EXCEPTION 'Tu n’as pas assez d’urabucks'; END IF;
 ELSE
  UPDATE public.vacre_inventory SET quantity=quantity-p_amount,updated_at=now() WHERE user_id=p_user AND card_name=p_card AND quantity>=p_amount;
  IF NOT FOUND THEN RAISE EXCEPTION 'Tu n’as pas assez d’exemplaires de cette carte'; END IF;
 END IF;
END $$;

CREATE FUNCTION public.vacre_50_bj_finish(p_game uuid,p_status text) RETURNS public.vacre_50_blackjack LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE g public.vacre_50_blackjack; v_pay integer; v_back integer; v_old text;
BEGIN
 SELECT * INTO g FROM public.vacre_50_blackjack WHERE id=p_game FOR UPDATE;
 IF g.status<>'playing' THEN RETURN g; END IF;
 v_pay:=CASE p_status WHEN 'won' THEN g.stake*2 WHEN 'blackjack' THEN g.stake*2+g.stake/2 WHEN 'push' THEN g.stake ELSE 0 END;
 v_back:=least(v_pay,g.stake);
 IF v_pay>0 AND g.kind='ura' THEN
  -- La mise rendue n'est pas un gain : elle ne sert pas à rembourser une dette fiscale. Le bénéfice, si.
  v_old:=coalesce(nullif(current_setting('vacre.no_repay_45',true),''),'off');
  PERFORM set_config('vacre.no_repay_45','on',true);
  UPDATE public.vacre_market_wallets SET uracoin=uracoin+v_back,updated_at=now() WHERE user_id=g.user_id;
  PERFORM set_config('vacre.no_repay_45',v_old,true);
  IF v_pay>v_back THEN UPDATE public.vacre_market_wallets SET uracoin=uracoin+(v_pay-v_back),updated_at=now() WHERE user_id=g.user_id; END IF;
 ELSIF v_pay>0 THEN
  UPDATE public.vacre_inventory SET quantity=quantity+v_pay,updated_at=now() WHERE user_id=g.user_id AND card_name=g.card_name;
 END IF;
 UPDATE public.vacre_50_blackjack SET status=p_status,payout=v_pay,ended_at=now() WHERE id=p_game RETURNING * INTO g;
 RETURN g;
END $$;

CREATE FUNCTION public.vacre_50_bj_deal(p_kind text,p_amount integer,p_request_id uuid,p_card text DEFAULT NULL) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE u uuid:=auth.uid(); g public.vacre_50_blackjack; d integer[]; r text; p21 boolean; d21 boolean;
BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'Connexion requise'; END IF;
 IF p_request_id IS NULL THEN RAISE EXCEPTION 'Demande invalide'; END IF;
 PERFORM 1 FROM public.profiles WHERE user_id=u FOR UPDATE;
 SELECT * INTO g FROM public.vacre_50_blackjack WHERE user_id=u AND (status='playing' OR request_id=p_request_id) ORDER BY (status='playing') DESC LIMIT 1;
 IF FOUND THEN RETURN public.vacre_50_bj_view(g); END IF;
 IF p_kind='ura' THEN
  IF p_amount IS NULL OR p_amount NOT BETWEEN 10 AND 10000 THEN RAISE EXCEPTION 'Mise entre 10 et 10 000 urabucks'; END IF;
  p_card:=NULL;
 ELSIF p_kind='card' THEN
  IF p_amount IS NULL OR p_amount NOT BETWEEN 1 AND 10 THEN RAISE EXCEPTION 'Mise entre 1 et 10 exemplaires'; END IF;
  SELECT rarity INTO r FROM public.vacre_card_catalog WHERE name=p_card;
  IF r IS NULL THEN RAISE EXCEPTION 'Carte inconnue'; END IF;
  IF r NOT IN ('common','rare','epic') THEN RAISE EXCEPTION 'Seules les communes, rares et épiques peuvent être misées'; END IF;
 ELSE RAISE EXCEPTION 'Mise invalide'; END IF;
 PERFORM public.vacre_50_bj_take(u,p_kind,p_card,p_amount);
 SELECT array_agg(c ORDER BY gen_random_uuid()) INTO d FROM generate_series(0,51) c;
 INSERT INTO public.vacre_50_blackjack(user_id,request_id,kind,card_name,stake,deck,player,dealer)
 VALUES(u,p_request_id,p_kind,p_card,p_amount,d,ARRAY[d[1],d[3]],ARRAY[d[2],d[4]]) RETURNING * INTO g;
 p21:=public.vacre_50_bj_total(g.player)=21; d21:=public.vacre_50_bj_total(g.dealer)=21;
 IF p21 OR d21 THEN g:=public.vacre_50_bj_finish(g.id,CASE WHEN p21 AND d21 THEN 'push' WHEN p21 THEN 'blackjack' ELSE 'lost' END); END IF;
 RETURN public.vacre_50_bj_view(g);
END $$;

-- p_seen = nombre de cartes que le joueur a sous les yeux : un double clic ne tire pas deux cartes.
CREATE FUNCTION public.vacre_50_bj_play(p_game uuid,p_action text,p_seen integer) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE u uuid:=auth.uid(); g public.vacre_50_blackjack; pt integer; dt integer;
BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'Connexion requise'; END IF;
 PERFORM 1 FROM public.profiles WHERE user_id=u FOR UPDATE;
 SELECT * INTO g FROM public.vacre_50_blackjack WHERE id=p_game AND user_id=u FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Partie introuvable'; END IF;
 IF g.status<>'playing' OR p_seen IS DISTINCT FROM cardinality(g.player) THEN RETURN public.vacre_50_bj_view(g); END IF;
 IF p_action IS NULL OR p_action NOT IN ('hit','stand','double') THEN RAISE EXCEPTION 'Action invalide'; END IF;
 IF p_action='double' THEN
  IF cardinality(g.player)<>2 THEN RAISE EXCEPTION 'On ne double que sur ses deux premières cartes'; END IF;
  PERFORM public.vacre_50_bj_take(u,g.kind,g.card_name,g.stake);
  g.stake:=g.stake*2; g.doubled:=true;
 END IF;
 IF p_action<>'stand' THEN g.player:=g.player||g.deck[g.next_card]; g.next_card:=g.next_card+1; END IF;
 pt:=public.vacre_50_bj_total(g.player);
 IF pt<=21 AND (p_action<>'hit' OR pt=21) THEN
  WHILE public.vacre_50_bj_total(g.dealer)<17 LOOP g.dealer:=g.dealer||g.deck[g.next_card]; g.next_card:=g.next_card+1; END LOOP;
 END IF;
 UPDATE public.vacre_50_blackjack SET player=g.player,dealer=g.dealer,next_card=g.next_card,stake=g.stake,doubled=g.doubled WHERE id=g.id;
 dt:=public.vacre_50_bj_total(g.dealer);
 IF pt>21 THEN g:=public.vacre_50_bj_finish(g.id,'lost');
 ELSIF p_action<>'hit' OR pt=21 THEN g:=public.vacre_50_bj_finish(g.id,CASE WHEN dt>21 OR pt>dt THEN 'won' WHEN pt=dt THEN 'push' ELSE 'lost' END); END IF;
 RETURN public.vacre_50_bj_view(g);
END $$;

CREATE FUNCTION public.vacre_50_casino_state() RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO '' AS $$
DECLARE u uuid:=auth.uid(); g public.vacre_50_blackjack; v jsonb;
BEGIN
 IF u IS NULL THEN RAISE EXCEPTION 'Connexion requise'; END IF;
 SELECT * INTO g FROM public.vacre_50_blackjack WHERE user_id=u AND status='playing';
 IF FOUND THEN v:=public.vacre_50_bj_view(g); END IF;
 RETURN jsonb_build_object('game',v,'balance',coalesce((SELECT uracoin FROM public.vacre_market_wallets WHERE user_id=u),0),
  'cards',coalesce((SELECT jsonb_agg(jsonb_build_object('name',i.card_name,'quantity',i.quantity,'rarity',c.rarity,'symbol',c.symbol) ORDER BY array_position(ARRAY['epic','rare','common'],c.rarity),i.quantity DESC,i.card_name)
   FROM public.vacre_inventory i JOIN public.vacre_card_catalog c ON c.name=i.card_name WHERE i.user_id=u AND i.quantity>0 AND c.rarity IN ('common','rare','epic')),'[]'::jsonb),
  'played',(SELECT count(*) FROM public.vacre_50_blackjack WHERE user_id=u AND status<>'playing'),
  'won',(SELECT count(*) FROM public.vacre_50_blackjack WHERE user_id=u AND status IN ('won','blackjack')));
END $$;

REVOKE ALL ON FUNCTION public.vacre_50_bj_total(integer[]),public.vacre_50_bj_view(public.vacre_50_blackjack),public.vacre_50_bj_take(uuid,text,text,integer),public.vacre_50_bj_finish(uuid,text) FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.vacre_50_bj_deal(text,integer,uuid,text),public.vacre_50_bj_play(uuid,text,integer),public.vacre_50_casino_state() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.vacre_50_bj_deal(text,integer,uuid,text),public.vacre_50_bj_play(uuid,text,integer),public.vacre_50_casino_state() TO authenticated;
