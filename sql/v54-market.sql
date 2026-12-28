-- VACRE 5.4 — Le cours monte quand un joueur découvre une carte : épique +10, légendaire +20, mythique +30 (en urabucks).
-- Une carte ne compte qu'une fois par joueur : sa ligne d'inventaire reste à 0 quand elle est vendue ou donnée, donc la reprendre n'insère rien.
-- Une carte reçue d'un autre joueur (échange, cadeau de carte, achat à un joueur) ne compte pas : sinon un deuxième compte suffirait à faire monter le cours.
ALTER TABLE public.vacre_market_history DROP CONSTRAINT IF EXISTS vacre_market_history_reason_check;
ALTER TABLE public.vacre_market_history ADD CONSTRAINT vacre_market_history_reason_check CHECK (reason = ANY (ARRAY['initial','minute','buy','sell','carte']));

CREATE TABLE IF NOT EXISTS public.vacre_54_hausses(id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,montant numeric NOT NULL CHECK(montant>0),cree timestamptz NOT NULL DEFAULT now());
ALTER TABLE public.vacre_54_hausses ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.vacre_54_hausses FROM PUBLIC,anon,authenticated;

-- Applique en une fois les hausses en attente. Si le cours est occupé, on n'attend pas : la tâche de la minute suivante s'en charge.
CREATE OR REPLACE FUNCTION public.vacre_54_monter() RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE p numeric; m numeric;
BEGIN
 IF NOT EXISTS(SELECT 1 FROM public.vacre_54_hausses) THEN RETURN; END IF;
 SELECT price INTO p FROM public.vacre_market_state WHERE id=1 FOR UPDATE SKIP LOCKED;
 IF NOT FOUND THEN RETURN; END IF;
 WITH d AS (DELETE FROM public.vacre_54_hausses WHERE id>0 RETURNING montant) SELECT sum(montant) INTO m FROM d;
 IF m IS NULL THEN RETURN; END IF;
 p:=least(p+m,999999999999);
 UPDATE public.vacre_market_state SET price=p,updated_at=clock_timestamp() WHERE id=1;
 INSERT INTO public.vacre_market_history(recorded_at,price,reason) VALUES(clock_timestamp(),p,'carte');
END $$;

CREATE OR REPLACE FUNCTION public.vacre_54_carte() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE m int; appel text;
BEGIN
 BEGIN
  IF NEW.quantity>0 THEN
   SELECT CASE rarity WHEN 'epic' THEN 10 WHEN 'legendary' THEN 20 WHEN 'mythic' THEN 30 END INTO m FROM public.vacre_card_catalog WHERE name=NEW.card_name;
   IF m IS NOT NULL THEN
    GET DIAGNOSTICS appel = PG_CONTEXT;
    IF appel !~ '(vacre_answer_transfer|vacre_33_store|vacre_28_fulfill_request|vacre_community_gift)\(' THEN INSERT INTO public.vacre_54_hausses(montant) VALUES(m); END IF;
   END IF;
  END IF;
 EXCEPTION WHEN OTHERS THEN RAISE WARNING 'vacre_54_carte : %',SQLERRM; END;
 RETURN NULL;
END $$;

CREATE OR REPLACE FUNCTION public.vacre_54_fin() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
BEGIN
 BEGIN PERFORM public.vacre_54_monter(); EXCEPTION WHEN OTHERS THEN RAISE WARNING 'vacre_54_fin : %',SQLERRM; END;
 RETURN NULL;
END $$;

DROP TRIGGER IF EXISTS vacre_54_nouvelle_carte ON public.vacre_inventory;
CREATE TRIGGER vacre_54_nouvelle_carte AFTER INSERT ON public.vacre_inventory FOR EACH ROW EXECUTE FUNCTION public.vacre_54_carte();
-- À la toute fin de l'opération : un seul point sur la courbe, et le cours n'est verrouillé qu'un instant.
DROP TRIGGER IF EXISTS vacre_54_appliquer ON public.vacre_54_hausses;
CREATE CONSTRAINT TRIGGER vacre_54_appliquer AFTER INSERT ON public.vacre_54_hausses DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION public.vacre_54_fin();

REVOKE ALL ON FUNCTION public.vacre_54_monter(),public.vacre_54_carte(),public.vacre_54_fin() FROM PUBLIC,anon,authenticated;
SELECT cron.schedule('vacre-54-hausses','* * * * *','SELECT public.vacre_54_monter();');
