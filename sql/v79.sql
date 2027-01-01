-- VACRE 6.6 — Pince : le joueur ramène l'objet lui-même (vacre_79_pince_serrer, vacre_79_pince_retour), et une fois sur onze elle casse. Déjà en place sur le serveur (migration vacre_79_pince_retour).
-- Taxes de la boutique relevées.
create or replace function public.vacre_39_rate(p_balance numeric) returns integer language sql immutable set search_path to '' as $f$
 select case when p_balance<3000 then 4 when p_balance<5000 then 8 when p_balance<10000 then 15 when p_balance<25000 then 25 when p_balance<50000 then 35 else 50 end $f$;
