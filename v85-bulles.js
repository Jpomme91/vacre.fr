/* Les deux bulles de l'en-tête : le solde (avec un accès à la banque) et le profil. Et, après un booster, toucher une carte ouvre sa fiche. */
(function(){
'use strict';
const $=id=>document.getElementById(id),el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e},moi=()=>{try{return currentUser}catch(e){return null}},fmt=(n,d=0)=>Number(n||0).toLocaleString('fr-FR',{minimumFractionDigits:d,maximumFractionDigits:d});
const rpc=async(n,a={})=>{const {data,error}=await supabaseClient.rpc(n,a);if(error)throw error;return data};
const pieces=$('v311-header-coins'),compte=$('account-button'),entete=document.querySelector('.v2-header');if(!pieces||!compte||!entete)return;
const bulle=el('div','v85-bulle');bulle.id='v85-bulle';bulle.hidden=true;bulle.tabIndex=-1;bulle.setAttribute('role','dialog');document.body.append(bulle);
let source=null,tour=0;
pieces.setAttribute('role','button');pieces.tabIndex=0;pieces.title='Mes urabucks';
for(const b of [pieces,compte]){b.setAttribute('aria-haspopup','dialog');b.setAttribute('aria-expanded','false')}
function fermer(rendre){if(bulle.hidden)return;bulle.hidden=true;source?.setAttribute('aria-expanded','false');if(rendre)source?.focus({preventScroll:true});source=null;tour++}
function placer(){if(!source)return;const r=source.getBoundingClientRect(),l=bulle.offsetWidth,W=document.documentElement.clientWidth,g=Math.max(10,Math.min(W-l-10,r.right-l+(r.width<l?6:0)));bulle.style.left=g+'px';bulle.style.top=entete.getBoundingClientRect().bottom+6+'px';bulle.style.setProperty('--p',Math.max(22,Math.min(l-22,r.left+r.width/2-g))+'px')}
function ouvrir(b,nom,remplir){if(source===b){fermer(true);return}fermer();source=b;tour++;bulle.setAttribute('aria-label',nom);bulle.replaceChildren();remplir(tour);b.setAttribute('aria-expanded','true');bulle.hidden=false;placer();bulle.focus({preventScroll:true})}
const aller=(t,p)=>{const b=el('button','v85-aller',t);b.type='button';b.onclick=()=>{fermer();v2Navigate(p)};return b};

function argent(t){
 const s=Number(uracoin||0),n=el('strong','v85-solde',fmt(s,Number.isInteger(s)?0:2)+' U'),sem=el('p','v85-doux','Sur 7 jours : …'),du=el('p','v85-du');n.classList.toggle('neg',s<0);du.hidden=true;
 bulle.append(el('small',null,'mes urabucks'),n,sem,du,aller('voir le détail à la banque','v34-bank'));
 rpc('vacre_52_releve').then(l=>{if(t!==tour)return;const lim=Date.now()-6048e5,d=(l||[]).filter(o=>new Date(o.created_at)>lim).map(o=>Number(o.delta)),plus=d.reduce((a,x)=>a+Math.max(0,x),0),moins=d.reduce((a,x)=>a-Math.min(0,x),0);sem.replaceChildren('Sur 7 jours : ',el('b','plus','+'+fmt(plus)),' et ',el('b',null,'−'+fmt(moins)))}).catch(()=>{if(t===tour)sem.textContent='Le relevé est à la banque.'});
 rpc('vacre_34_status').then(d=>{if(t!==tour||!d?.loan)return;du.textContent='Crédit à rendre : '+fmt(Math.ceil(d.loan.remaining))+' U';du.hidden=false}).catch(()=>{});
}
function profil(t){
 const u=moi(),h=el('div','v85-tete'),q=el('div'),photo=el('span','v85-photo'),niv=el('p','v85-doux','niveau …'),xp=el('div','v85-xp'),barre=el('i');xp.append(barre);
 const poser=()=>{if(window.v52Avatar)photo.replaceChildren(window.v52Avatar(u.id))};poser();
 q.append(el('strong',null,currentProfile?.username||'Vacre'),niv);h.append(photo,q);
 const noms=new Set(cards.map(c=>c.name)),n=Object.keys(v23Inventory||{}).filter(k=>v23Inventory[k]>0&&noms.has(k)).length,sortir=el('button','v85-sortir','se déconnecter');sortir.type='button';sortir.onclick=()=>{fermer();logoutAccount()};
 const col=el('p','v85-ligne');col.append(el('span',null,'Collection'),el('b',null,fmt(n)+' sur '+fmt(noms.size)));
 bulle.append(h,xp,col,aller('voir le profil','profil'),sortir);
 const niveau=d=>{const l=d?.level;if(!l||t!==tour)return;niv.textContent='niveau '+(l.level||1);barre.style.transform='scaleX('+(l.xp_next?Math.min(1,Number(l.xp_in_level||0)/l.xp_next):1)+')'};
 let d=null;try{d=v38State.data}catch(e){}if(d)niveau(d);else rpc('vacre_38_overview').then(niveau).catch(()=>{if(t===tour)niv.textContent=''});
 window.v52Photos?.([u.id]).then(()=>{if(t===tour)poser()});
}
pieces.onclick=()=>ouvrir(pieces,'Mes urabucks',argent);
pieces.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pieces.click()}};
/* Sans compte, le bouton garde la fenêtre de connexion. */
const ancien=window.toggleAccount;window.toggleAccount=function(force){if(moi()&&typeof force!=='boolean'){ouvrir(compte,'Mon profil',profil);return}return ancien.call(this,force)};
document.addEventListener('pointerdown',e=>{if(source&&!bulle.contains(e.target)&&!source.contains(e.target))fermer()},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&source){e.stopPropagation();fermer(true)}},true);
addEventListener('resize',placer);const nav=window.v2Navigate;window.v2Navigate=function(...a){fermer();return nav.apply(this,a)};
supabaseClient.auth.onAuthStateChange(()=>fermer());

/* ---------- Dans les boutiques : toucher un Vacre ouvre sa fiche ---------- */
window.v87Fiche=(n,nom,simple)=>{n.dataset.fiche=nom;if(simple)return n;n.tabIndex=0;n.setAttribute('role','button');n.setAttribute('aria-label',(typeof vacreBotDisplayName==='function'?vacreBotDisplayName(nom):nom)+', voir sa fiche');return n};
document.addEventListener('click',e=>{const n=e.target.closest?.('[data-fiche]');if(n)fiche(n.dataset.fiche)});
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches?.('[data-fiche][role=button]')){e.preventDefault();fiche(e.target.dataset.fiche)}});

/* ---------- Après un booster ---------- */
const scene=$('reveal-stage'),fiche=n=>{const c=n&&cards.find(x=>x.name===n);if(c)v42ShowCardInfo(c)};
let x0=0,y0=0;
document.addEventListener('pointerdown',e=>{x0=e.clientX;y0=e.clientY},true);
document.addEventListener('click',e=>{
 const r=e.target.closest?.('#pack-results .result-card[data-carte]');if(r){fiche(r.dataset.carte);return}
 const s=e.target.closest?.('#reveal-stage .v49-slot.revealed[data-carte]');if(s&&Math.hypot(e.clientX-x0,e.clientY-y0)<12)fiche(s.dataset.carte)});
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches?.('#pack-results .result-card[data-carte]')){e.preventDefault();fiche(e.target.dataset.carte)}});
})();
