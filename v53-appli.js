/* VACRE 5.3 — installation sur l'écran d'accueil et notifications. */
(function(){
'use strict';
const $=id=>document.getElementById(id),el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const bouton=(x,f,c)=>{const b=el('button',c,x);b.type='button';b.onclick=f;return b};
const moi=()=>{try{return currentUser}catch(e){return null}},rpc=async(n,a={})=>{const {data,error}=await supabaseClient.rpc(n,a);if(error)throw error;return data};
const appli=matchMedia('(display-mode:standalone)').matches||navigator.standalone===true;
/* iOS n'a pas de fenêtre d'installation : on montre le chemin. Un iPad se présente comme un Mac tactile. */
const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const push='serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
const CSS=`.a53-carte{position:relative;display:flex;align-items:center;gap:18px;margin:14px 0;padding:18px 20px;border:1px solid var(--trait);border-radius:18px;background:var(--fond-carte);color:var(--texte)}.a53-carte[hidden]{display:none}.a53-carte>img{width:56px;height:56px;border-radius:13px;flex:none}.a53-carte div{flex:1;min-width:0}.a53-carte strong{display:block;font-size:20px;font-weight:900;letter-spacing:-.02em;line-height:1.2}.a53-carte p{margin:4px 0 0;color:var(--doux);font-size:16px;line-height:1.4}
.a53-carte button,#a53-notifs button,.a53-aide button{min-height:44px;padding:8px 18px;border-radius:12px;font:800 16px Nunito,system-ui,sans-serif;cursor:pointer;touch-action:manipulation;border:0;background:var(--fond-encre);color:var(--jaune)}body.vacre-dark :is(.a53-carte,#a53-notifs,.a53-aide) button{background:var(--fond-jaune);color:var(--encre)}
:is(.a53-carte,#a53-notifs) button.a53-non{background:none!important;color:var(--doux)!important;text-decoration:underline;padding:8px}
.a53-ligne{display:flex;align-items:center;gap:16px;padding:13px 0;border-top:1px solid var(--trait);cursor:pointer}.a53-ligne span{flex:1}.a53-ligne strong{display:block;font-size:16px;font-weight:800}.a53-ligne small{display:block;color:var(--doux);font-size:14px}
:is(.a53-ligne input,#parametres .v31-switch){appearance:none;-webkit-appearance:none;flex:none;width:52px;height:30px;margin:0;border-radius:30px;background:var(--trait);position:relative;cursor:pointer;transition:background .15s;border:0;padding:0;min-height:0}:is(.a53-ligne input,#parametres .v31-switch):before{content:"";position:absolute;left:3px;top:3px;width:24px;height:24px;border-radius:50%;background:#fff;box-shadow:0 1px 3px #0005;transition:transform .15s}:is(.a53-ligne input,#parametres .v31-switch):checked{background:#2c7a4b}:is(.a53-ligne input,#parametres .v31-switch):checked:before{transform:translateX(22px)}.a53-ligne input:focus-visible{outline:3px solid #f3da63;outline-offset:2px}
#parametres[data-onglet=notifs]>*:not(h2,.a53-onglets,#a53-notifs){display:none}#parametres:not([data-onglet=notifs]) #a53-notifs{display:none}
.a53-onglets{display:flex;gap:26px;border-bottom:1px solid var(--trait);margin:16px 0 22px}#parametres .a53-onglets button{background:none;border:0;border-bottom:4px solid transparent;border-radius:0;padding:10px 0;margin:0;min-height:44px;color:var(--doux);font:800 16px Nunito,system-ui,sans-serif;cursor:pointer}#parametres .a53-onglets [aria-selected=true]{color:var(--texte);border-bottom-color:var(--jaune)}
#a53-notifs{max-width:640px}#a53-notifs p{font-size:16px;line-height:1.45;margin:0 0 14px;color:var(--texte)}#a53-notifs p:empty{display:none}#a53-notifs .a53-etat{font-weight:800;margin:12px 0}#a53-notifs h3{font-size:20px;font-weight:900;margin:0 0 12px;color:var(--texte)}#a53-notifs [hidden]{display:none}
.a53-bloc{margin:0 0 22px;padding:0 0 22px;border-bottom:1px solid var(--trait)}.a53-genre{border-top:1px solid var(--trait);padding:6px 0 10px;margin:0;background:none}.a53-genre>.a53-ligne{border:0;padding:12px 0 4px}.a53-genre>.a53-ligne strong{font-size:20px;font-weight:900;letter-spacing:-.02em}#a53-notifs button.a53-detail{padding:4px 0;min-height:36px;font-size:14px;margin:0}.a53-liste{padding:2px 0 6px 18px;border-left:4px solid #f3da63;margin:6px 0}.a53-liste .a53-ligne:first-child{border-top:0}.a53-liste .a53-ligne{padding:9px 0}.a53-genre.coupe :is(.a53-liste,.a53-detail){opacity:.45}
#a53-annonce{border-bottom:0;margin-top:34px}#a53-annonce form{display:grid;gap:10px;max-width:520px;margin:0;padding:0;border:0;background:none}#a53-annonce :is(input,textarea,select){width:100%;font-size:16px;box-sizing:border-box;margin:0}
.a53-aide{margin:auto;border:0;border-radius:24px;padding:26px;width:min(92vw,400px);box-sizing:border-box;background:var(--fond-carte);color:var(--texte)}.a53-aide::backdrop{background:#101314cc}.a53-aide>img{display:block;border-radius:15px;margin:0 0 14px}.a53-aide h3{margin:0 0 6px;font-size:28px;font-weight:900;letter-spacing:-.03em;line-height:1.1}.a53-aide>p{font-size:16px;line-height:1.45;margin:8px 0 20px}.a53-aide button.a53-non{background:none!important;color:var(--doux)!important;margin-top:6px}@media(max-width:600px){.a53-aide{margin:auto auto 0;width:100%;max-width:100%;border-radius:24px 24px 0 0;padding-bottom:calc(26px + env(safe-area-inset-bottom,0px))}}.a53-aide ol{list-style:none;margin:14px 0 8px;padding:0}.a53-aide li{display:flex;align-items:center;gap:16px;padding:13px 0;border-top:1px solid var(--trait);font-size:16px;line-height:1.4}.a53-aide li svg{flex:none;width:34px;height:34px;stroke:var(--texte);fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}.a53-aide button{width:100%}
.a53-coupe{position:fixed;left:50%;translate:-50% 0;bottom:calc(84px + env(safe-area-inset-bottom,0px));z-index:200;padding:10px 18px;border-radius:12px;background:var(--fond-encre);color:#fbf8ee;font-weight:800;font-size:16px;white-space:nowrap}.a53-coupe[hidden]{display:none}
@media(max-width:600px){.a53-carte{flex-wrap:wrap}.a53-carte div{flex-basis:60%}.a53-carte>button:not(.a53-non){flex:1}}`;
const st=el('style');st.textContent='@layer v53{'+CSS.replace(/([^{};!]+:[^{};]+?)(?=[;}])/g,m=>m.includes('!important')||/^\s*(@|content)/.test(m)?m:m+'!important')+'}';
/* La première couche déclarée gagne avec !important : on passe avant les styles du site. */
document.head.prepend(st);

/* ---------- Couleur de la barre du téléphone ---------- */
const barre=document.querySelector('meta[name="theme-color"]'),teinte=()=>{if(barre)barre.content=document.body.dataset.theme==='aero'?'#d9effb':getComputedStyle(document.body).getPropertyValue('--papier').trim()||'#fbf8ee'};
teinte();new MutationObserver(teinte).observe(document.body,{attributes:true,attributeFilter:['class','data-theme']});

/* ---------- Page demandée par une notification, site déjà ouvert ---------- */
const PAGES=new Set(['accueil','boutique','collection','journal','amis','market','roue','vacrerie','suggestions','assemblee','arbre','vacre-pet','mentions','profil','parametres','v34-bank','casino','distributeur','moderation']);
const ouvrir=p=>{if(PAGES.has(p)){window.v2Navigate(p);scrollTo(0,0)}};

/* ---------- Hors connexion ---------- */
const coupe=el('div','a53-coupe','Pas de connexion');coupe.setAttribute('role','status');document.body.append(coupe);
const reseau=()=>{coupe.hidden=navigator.onLine};reseau();addEventListener('online',reseau);addEventListener('offline',reseau);

/* ---------- Service worker ---------- */
let sw=null;
if('serviceWorker' in navigator){
 sw=navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'}).then(()=>navigator.serviceWorker.ready).catch(e=>{console.warn('Appli :',e.message);return null});
 navigator.serviceWorker.addEventListener('message',e=>{if(e.data?.page)ouvrir(e.data.page)});
}
const vu=()=>{if(!document.hidden)navigator.clearAppBadge?.().catch(()=>{})};vu();document.addEventListener('visibilitychange',vu);

/* ---------- Installation ---------- */
let invite=null;const peut=()=>!appli&&(!!invite||ios);
const PAS=[['M12 3V15M7 8 12 3 17 8M8 11H5V21H19V11H16','Touche le bouton Partager. Sur les iPhone récents, il est caché derrière les trois points ••• en bas.'],['M5 3H19Q21 3 21 5V19Q21 21 19 21H5Q3 21 3 19V5Q3 3 5 3ZM12 8V16M8 12H16','Descends et choisis « Sur l’écran d’accueil ».'],['M4 12 10 18 20 6','Touche « Ajouter ». VACRE est à côté de tes autres applis.']];
/* Dans Instagram, TikTok… l'ajout à l'écran d'accueil n'existe pas : il faut d'abord passer par Safari. */
const cage=/Instagram|FBA[NV]|TikTok|musical_ly|BytedanceWebview|Snapchat/i.test(navigator.userAgent);
let ferme=0,deja=false;const plusTard=()=>{ferme=Date.now()};
/* Un iPhone ne dit pas au navigateur que l'appli est installée. On le note sur le compte à la première ouverture depuis l'icône. */
async function installee(){
 try{const {data}=await supabaseClient.auth.getUser(),u=data?.user;if(!u)return false;
  if(appli&&!u.user_metadata?.appli)await supabaseClient.auth.updateUser({data:{appli:true}});
  return appli||!!u.user_metadata?.appli}catch(e){return false}
}
function aide(){
 if(document.querySelector('.a53-aide'))return;const d=el('dialog','a53-aide'),i=el('img');i.src='icones/192.png';i.alt='';i.width=i.height=64;d.append(i,el('h3',null,'Ajoute VACRE à ton écran d’accueil'));
 if(ios&&cage)d.append(el('p',null,'Tu es dans le navigateur d’une autre appli. Ouvre vacre.fr dans Safari, et tu pourras l’ajouter.'));
 else if(ios){const ol=el('ol');for(const [p,t] of PAS){const li=el('li');li.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${p}"/></svg>`;li.append(el('span',null,t));ol.append(li)}d.append(ol,el('p',null,'La première fois que tu ouvres VACRE depuis l’icône, reconnecte-toi. Juste cette fois-là, après c’est bon.'))}
 else d.append(el('p',null,'Il s’ouvre en grand, comme une appli, et te prévient quand tes boosters sont prêts.'),bouton('installer',()=>{d.close();installer()}));
 d.append(bouton(ios?'compris':'plus tard',()=>d.close(),ios?'':'a53-non'));d.onclick=e=>{if(e.target===d)d.close()};d.onclose=()=>{plusTard();d.remove();carte()};document.body.append(d);d.showModal();
}
/* La fenêtre revient à chaque ouverture du site sur téléphone, tant que l'appli n'est pas installée. */
let essais=0;const proposer=()=>{if(!proposable()||++essais>60)return;const occupe=document.hidden||[...document.querySelectorAll('dialog[open],[aria-modal=true]:not([hidden])')].some(x=>x.getClientRects().length)||/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName||'');if(occupe)setTimeout(proposer,2500);else aide()};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&ferme&&Date.now()-ferme>30*6e4){ferme=0;essais=0;setTimeout(proposer,1500)}});
async function installer(){if(invite){const i=invite;invite=null;i.prompt();const r=await i.userChoice.catch(()=>null);if(r?.outcome!=='accepted')invite=null;carte();reglages()}else if(ios)aide()}
const c=el('section','a53-carte');c.hidden=true;c.setAttribute('aria-label','Installer VACRE');
{const i=el('img');i.src='icones/192.png';i.alt='';i.width=i.height=56;const t=el('div');t.append(el('strong',null,'VACRE sur ton écran d’accueil'),el('p',null,'S’ouvre en grand, et te prévient quand tes boosters sont prêts.'));c.append(i,t,bouton('plus tard',()=>{plusTard();carte()},'a53-non'),bouton('installer',installer))}
function proposable(){return peut()&&!deja&&!ferme&&matchMedia('(pointer:coarse)').matches}
function carte(){c.hidden=!proposable()}
setTimeout(async()=>{deja=await installee();carte();proposer()},3000);
const nouv=document.querySelector('.v23-news-summary')?.closest('.v23-news')||document.querySelector('.v23-news-summary')?.parentElement;nouv?.before(c);
addEventListener('beforeinstallprompt',e=>{e.preventDefault();invite=e;carte();reglages()});addEventListener('appinstalled',()=>{invite=null;c.hidden=true;reglages()});carte();

/* ---------- Date de naissance donnée à l'inscription : enregistrée dès la première connexion ---------- */
supabaseClient.auth.onAuthStateChange((ev,ses)=>{const n=ses?.user?.user_metadata?.birthday;if(n&&(ev==='INITIAL_SESSION'||ev==='SIGNED_IN'))setTimeout(async()=>{try{const e=await rpc('vacre_43_birthday_status');if(!e.configured)await rpc('vacre_43_birthday_set',{p_birthday:n})}catch(e){console.warn('Anniversaire :',e.message)}},2500)});

/* ---------- Notifications ---------- */
const octets=s=>Uint8Array.from(atob((s+'='.repeat((4-s.length%4)%4)).replace(/-/g,'+').replace(/_/g,'/')),x=>x.charCodeAt(0));
const abonne=async()=>push&&sw?(await sw)?.pushManager.getSubscription()||null:null;
const envoyer=s=>{const j=s.toJSON();return rpc('vacre_53_push_abonner',{p_endpoint:j.endpoint,p_p256dh:j.keys.p256dh,p_auth:j.keys.auth})};
async function activer(){
 if(await Notification.requestPermission()!=='granted')throw new Error('Les notifications sont bloquées. Autorise-les pour VACRE dans les réglages de ton téléphone ou de ton navigateur.');
 const r=await sw;if(!r)throw new Error('Impossible de démarrer les notifications. Recharge la page.');
 const cle=await rpc('vacre_53_push_cle');if(!cle)throw new Error('Les notifications se préparent, réessaie dans une minute.');
 let s=await r.pushManager.getSubscription();const k=octets(cle);
 if(s&&String(new Uint8Array(s.options.applicationServerKey||[]))!==String(k)){await s.unsubscribe();s=null}
 s||=await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:k});await envoyer(s);
}
async function couper(){const s=await abonne();if(!s)return;await rpc('vacre_53_push_desabonner',{p_endpoint:s.endpoint}).catch(()=>{});await s.unsubscribe().catch(()=>{})}
/* À la déconnexion, cet appareil ne doit plus recevoir les messages du compte. */
const sortir=supabaseClient.auth.signOut.bind(supabaseClient.auth);supabaseClient.auth.signOut=async(...a)=>{await Promise.race([couper(),new Promise(r=>setTimeout(r,2500))]).catch(()=>{});return sortir(...a)};
supabaseClient.auth.onAuthStateChange((ev,ses)=>{if(ses?.user&&(ev==='INITIAL_SESSION'||ev==='SIGNED_IN'))setTimeout(async()=>{try{const s=await abonne();if(s&&Notification.permission==='granted')await envoyer(s)}catch(e){console.warn('Notifications :',e.message)}},1500)});

const GENRES=[['boosters','Boosters'],['quotidien','Chaque jour'],['amis','Amis'],['ventes','Ventes et offres'],['communaute','Communauté'],['pet','Vacre Pet'],['argent','Banque'],['market','Market'],['annonces','Nouveautés du site']];
/* Paramètres : un onglet « général » et un onglet « notifications ». */
const page=$('parametres'),corps=$('vp-settings-body');let onglet='general',ouverts=new Set(),tour=0;
const nav=el('div','a53-onglets'),zone=el('div');zone.id='a53-notifs';nav.setAttribute('role','tablist');
for(const [k,n] of [['general','général'],['notifs','notifications']]){const b=bouton(n,()=>choisir(k));b.setAttribute('role','tab');b.dataset.k=k;nav.append(b)}
if(corps){(corps.parentElement===page?corps:[...page.children].find(x=>x.contains(corps))||corps).before(nav,zone)}
function choisir(k){onglet=k;page.dataset.onglet=k;for(const b of nav.children)b.setAttribute('aria-selected',String(b.dataset.k===k));if(k==='notifs')reglages()}
function ligne(nom,d,on,f){const x=el('label','a53-ligne'),q=el('span'),i=el('input');i.type='checkbox';i.setAttribute('role','switch');i.checked=on;q.append(el('strong',null,nom));if(d)q.append(el('small',null,d));x.append(q,i);i.onchange=()=>f(i);return x}
async function reglages(){
 if(!corps||onglet!=='notifs')return;const t=++tour;
 if(!moi()){zone.replaceChildren(el('p',null,'Connecte-toi pour régler tes notifications.'));return}
 const s=await abonne().catch(()=>null);let r=null,err='';if(s)try{r=await rpc('vacre_53_push_reglages')}catch(e){err=e.message}if(t!==tour)return;
 const etat=el('p','a53-etat',err);etat.setAttribute('role','status');const out=[];
 if(peut()){const c=el('div','a53-bloc');c.append(el('p',null,ios&&!push?'Sur iPhone et iPad, ajoute d’abord VACRE à ton écran d’accueil. Tu activeras ensuite les notifications depuis l’appli.':'Ajoute VACRE à ton écran d’accueil pour l’ouvrir comme une appli.'),bouton('installer VACRE',installer));out.push(c)}
 if(push){
  out.push(ligne('Notifications sur cet appareil','Tu les reçois à toute heure.',!!s,async i=>{i.disabled=true;etat.textContent='';try{if(i.checked)await activer();else await couper()}catch(e){i.checked=!i.checked;etat.textContent=e.message;i.disabled=false;return}reglages()}),etat);
  if(r){
   const coupes=new Set(r.coupes),regler=async(k,i,apres)=>{try{await rpc('vacre_53_push_reglages',{p:{[k]:i.checked}});i.checked?coupes.delete(k):coupes.add(k);apres()}catch(e){i.checked=!i.checked;etat.textContent=e.message}};
   for(const [g,nom] of GENRES){
    const l=r.messages.filter(m=>m.genre===g);if(!l.length)continue;const b=el('section','a53-genre'),liste=el('div','a53-liste'),detail=el('small');
    const compte=()=>{const n=l.filter(m=>!coupes.has(m.cle)).length;detail.textContent=coupes.has(g)?'Tout est coupé.':l.length===1?l[0].nom+'.':n===l.length?'Les '+n+' sont activées.':n+' activée'+(n>1?'s':'')+' sur '+l.length+'.';b.classList.toggle('coupe',coupes.has(g))};
    const tete=ligne(nom,'',!coupes.has(g),i=>regler(g,i,compte));tete.querySelector('span').append(detail);b.append(tete);
    if(l.length>1){for(const m of l)liste.append(ligne(m.nom,'',!coupes.has(m.cle),i=>regler(m.cle,i,compte)));liste.hidden=!ouverts.has(g);const o=bouton(ouverts.has(g)?'fermer':'choisir une par une',()=>{liste.hidden=!liste.hidden;liste.hidden?ouverts.delete(g):ouverts.add(g);o.textContent=liste.hidden?'choisir une par une':'fermer';o.setAttribute('aria-expanded',String(!liste.hidden))},'a53-non a53-detail');o.setAttribute('aria-expanded',String(!liste.hidden));b.append(o,liste)}
    compte();out.push(b);
   }
   const e2=el('p','a53-etat');e2.setAttribute('role','status');out.push(bouton('m’envoyer un essai',async()=>{try{await rpc('vacre_53_push_essai');e2.textContent='C’est parti. Elle arrive dans la minute.'}catch(e){e2.textContent=e.message}}),e2);
  }
 }else if(!peut())out.push(el('p',null,'Ce navigateur ne gère pas les notifications.'));
 zone.replaceChildren(...out);
}
/* affiché en haut de l'onglet modération (v54-moderation.js) */
window.v53Annonce=()=>annonce();
function annonce(){
 const p=el('div','a53-bloc'),f=el('form'),t=el('input'),x=el('textarea'),g=el('select'),b=el('button',null,'envoyer à tout le monde'),m=el('p');p.id='a53-annonce';let sur=false;
 t.maxLength=60;t.required=true;t.placeholder='Titre';t.setAttribute('aria-label','Titre');x.maxLength=160;x.required=true;x.rows=3;x.placeholder='Message';x.setAttribute('aria-label','Message');g.setAttribute('aria-label','Page ouverte');for(const [v,n] of [['accueil','ouvre l’accueil'],['boutique','ouvre la boutique'],['casino','ouvre le casino'],['collection','ouvre la collection'],['suggestions','ouvre la communauté']])g.append(new Option(n,v));m.setAttribute('role','status');
 t.oninput=x.oninput=()=>{sur=false;b.textContent='envoyer à tout le monde'};
 f.onsubmit=async e=>{e.preventDefault();if(!sur){sur=true;b.textContent='sûr ? touche encore pour envoyer';return}b.disabled=true;try{const n=await rpc('vacre_53_annoncer',{p_titre:t.value,p_texte:x.value,p_page:g.value});m.textContent=n?'Envoyé à '+n+' joueur'+(n>1?'s':'')+'.':'Personne n’a encore activé les notifications.';f.reset()}catch(er){m.textContent=er.message}sur=false;b.textContent='envoyer à tout le monde';b.disabled=false};
 f.append(t,x,g,b,m);p.append(el('h3',null,'Prévenir tous les joueurs'),f);return p;
}
choisir('general');
const vieux=window.vpRenderSettings;window.vpRenderSettings=function(...a){const r=vieux.apply(this,a);reglages();return r};
})();
