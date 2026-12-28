// VACRE 6.0 — envoie les notifications en attente. Appelée par la base chaque minute s'il y a du courrier.
import webpush from "npm:web-push@3.6.7";

const base = Deno.env.get("SUPABASE_URL")!, cle = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
async function rpc(nom: string, corps: unknown) {
  const r = await fetch(`${base}/rest/v1/rpc/${nom}`, { method: "POST", headers: { apikey: cle, Authorization: `Bearer ${cle}`, "Content-Type": "application/json" }, body: JSON.stringify(corps) });
  if (!r.ok) throw new Error(`${nom} : ${r.status} ${await r.text()}`);
  const t = await r.text();
  return t ? JSON.parse(t) : null;
}

Deno.serve(async (req: Request) => {
  const jeton = req.headers.get("x-vacre-jeton");
  if (req.method !== "POST" || !jeton) return new Response("non", { status: 401 });
  try {
    let d = await rpc("vacre_60_push_ouvrir", { p_jeton: jeton });
    if (!d) return new Response("non", { status: 401 });
    if (!d.cles) {
      const k = webpush.generateVAPIDKeys();
      d = await rpc("vacre_60_push_ouvrir", { p_jeton: jeton, p_publique: k.publicKey, p_privee: k.privateKey });
    }
    const morts: string[] = [], etat = new Map<number, boolean>();
    await Promise.all(d.messages.map(async (m: any) => {
      let ok = false;
      try {
        const q = webpush.generateRequestDetails({ endpoint: m.endpoint, keys: { p256dh: m.p256dh, auth: m.auth } }, JSON.stringify({ titre: m.titre, texte: m.texte, page: m.page, genre: m.genre, id: m.id }), { vapidDetails: { subject: "https://vacre.fr", publicKey: d.publique, privateKey: d.privee }, TTL: 43200 });
        const r = await fetch(q.endpoint, { method: "POST", headers: q.headers as Record<string, string>, body: q.body, redirect: "error", signal: AbortSignal.timeout(10000) });
        await r.body?.cancel();
        ok = r.ok;
        if (r.status === 404 || r.status === 410) { morts.push(m.endpoint); ok = true; }
        else if (!r.ok) console.error("refus", new URL(m.endpoint).host, r.status);
      } catch (e) { console.error("envoi", (e as Error).message); }
      etat.set(m.id, (etat.get(m.id) ?? false) || ok);
    }));
    const rates = [...etat].filter(([, ok]) => !ok).map(([id]) => id);
    if (morts.length || rates.length) await rpc("vacre_60_push_bilan", { p_jeton: jeton, p_morts: morts, p_rates: rates });
    return Response.json({ envoyes: etat.size - rates.length, rates: rates.length });
  } catch (e) {
    console.error((e as Error).message);
    return new Response("erreur", { status: 500 });
  }
});
