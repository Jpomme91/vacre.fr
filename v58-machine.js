/* VACRE 5.8 — Machine à sous : le joueur tire la tirette, trois images pareilles donnent un booster. Le tirage est fait par le serveur. */
(function(){
'use strict';
const root=document.getElementById('casino'),avant=root?.querySelector('.r52');if(!avant)return;
/* l'ordre compte : le serveur renvoie des numéros de 0 à 7 */
const IMAGES=[['visage.webp','le visage fondu'],['tom.webp','le chat qui chante'],['chaton.webp','le chaton qui crie'],['chien.webp','le chien frisé'],['chauve.webp','le chien chauve'],['biche.webp','la biche en état de choc'],['balle.webp','la balle qui dort'],['zombie.webp','le zombie']].map(([f,n])=>({src:'machine-'+f+'?v=581',nom:n}));
const calme=matchMedia('(prefers-reduced-motion:reduce)'),fmt=n=>Number(n).toLocaleString('fr-FR',{maximumFractionDigits:0}),dodo=ms=>new Promise(f=>setTimeout(f,ms));
const user=()=>{try{return currentUser}catch(e){return null}},rpc=async(n,a={})=>{const {data,error}=await supabaseClient.rpc(n,a);if(error)throw error;return data};
const page=document.createElement('div');page.className='m58';
page.innerHTML=`<div class="m58-table"><div class="m58-meuble"><div class="m58-fronton"><b>trois pareils</b><span>un booster</span></div>
<div class="m58-vitre" role="img" aria-label="Les trois rouleaux">${'<div class="m58-rouleau"><div class="m58-bande"></div></div>'.repeat(3)}<i class="m58-ligne"></i></div>
<p class="m58-dit" role="status">Attrape la boule et tire vers le bas.</p>
<button type="button" class="m58-levier" aria-label="Tirer la tirette, 50 urabucks"><svg viewBox="0 0 90 300" aria-hidden="true"><path d="M0 128h26a10 10 0 0 1 10 10v44a10 10 0 0 1-10 10H0Z" fill="#c9942a" stroke="#25282a" stroke-width="5"/><g class="m58-bras"><line x1="24" y1="160" x2="56" y2="42" stroke="#25282a" stroke-width="19" stroke-linecap="round"/><line x1="24" y1="160" x2="56" y2="42" stroke="#d6d9d3" stroke-width="9" stroke-linecap="round"/></g><circle cx="24" cy="160" r="13" fill="#f3da63" stroke="#25282a" stroke-width="5"/><g class="m58-boule"><circle r="26" fill="#d1434d" stroke="#25282a" stroke-width="5"/><path d="M-13-6a15 15 0 0 1 10-9" fill="none" stroke="#fffdf6" stroke-width="5" stroke-linecap="round"/></g></svg></button></div></div>
<div class="m58-bas"><p class="m58-solde"></p><button type="button" class="v50-or" id="m58-co" hidden>se connecter</button><button type="button" class="v50-or" id="m58-ouvrir" hidden>ouvrir mon booster</button></div>
<div class="v50-bas"><details><summary>Les règles</summary><p>Un coup coûte 50 urabucks. Si les trois images du milieu sont les mêmes, tu gagnes un booster, quelle que soit l’image. Ça arrive en moyenne une fois sur dix. Il faut avoir moins de 10 boosters en réserve pour jouer.</p></details><p>Monnaie fictive : les urabucks ne s’achètent pas et ne valent pas d’argent réel.</p></div>`;
avant.after(page);
const $=s=>page.querySelector(s),bandes=[...page.querySelectorAll('.m58-bande')],levier=$('.m58-levier'),lignes=[...page.querySelectorAll('.m58-bras line')],boule=$('.m58-boule');
let etat=null,occupe=false,demande=null,charge=null,pos=[0,2,5],p=0,anim=0;
const dire=t=>{$('.m58-dit').textContent=t};
const vignette=n=>{const d=document.createElement('div'),i=new Image();i.src=IMAGES[n].src;i.alt='';i.draggable=false;d.append(i);return d};
/* au repos : l'image du milieu, avec ses voisines qui dépassent en haut et en bas */
function poser(k,n){const b=bandes[k];b.getAnimations().forEach(a=>a.cancel());b.classList.remove('vite');b.replaceChildren(...[(n+7)%8,n,(n+1)%8].map(vignette));b.style.transform='translateY(calc(var(--h)*-.75))';pos[k]=n}

/* ---------- La tirette ---------- */
function bras(v){p=v;const y=42+v*216,x=56-Math.abs(v-.5)*8+4;boule.setAttribute('transform',`translate(${x} ${y}) scale(${1+.14*Math.sin(v*Math.PI)})`);for(const l of lignes){l.setAttribute('x2',x);l.setAttribute('y2',y)}}
function aller(but,ms,rebond){cancelAnimationFrame(anim);if(calme.matches){bras(but);return Promise.resolve()}const de=p;let t0=0;return new Promise(f=>{const pas=t=>{t0||=t;const q=Math.min(1,(t-t0)/ms),e=rebond?1-Math.pow(1-q,3)*Math.cos(q*9):1-Math.pow(1-q,2);bras(Math.max(0,de+(but-de)*e));if(q<1)anim=requestAnimationFrame(pas);else f()};anim=requestAnimationFrame(pas)})}
let prise=null,tire=0;
levier.addEventListener('pointerdown',e=>{if(e.button||occupe||prise)return;cancelAnimationFrame(anim);const h=levier.getBoundingClientRect().height*.72;prise={id:e.pointerId,y:e.clientY,p0:p,h,loin:0};levier.setPointerCapture(e.pointerId);levier.classList.add('tenu')});
levier.addEventListener('pointermove',e=>{if(prise?.id!==e.pointerId)return;const d=e.clientY-prise.y;prise.loin=Math.max(prise.loin,Math.abs(d));bras(Math.max(0,Math.min(1,prise.p0+d/prise.h)));if(p>.97&&!prise.bas){prise.bas=true;dire('Lâche !');navigator.vibrate?.(12)}});
const lacher=e=>{if(prise?.id!==e.pointerId)return;const v=prise;prise=null;levier.classList.remove('tenu');if(v.loin<6)return;/* simple appui : le clic s'en charge */tire=Date.now();if(e.type==='pointerup'&&p>.6)jouer();else{aller(0,420,true);if(p>.12)dire('Plus bas ! Tire jusqu’en bas.')}};
levier.addEventListener('pointerup',lacher);levier.addEventListener('pointercancel',lacher);
levier.addEventListener('click',async()=>{if(occupe||Date.now()-tire<350)return;await aller(1,230);jouer()});

/* ---------- Un coup ---------- */
function lancer(k){const b=bandes[k];if(calme.matches)return;b.replaceChildren(...[...Array(18)].map((_,i)=>vignette((pos[k]+7-i%8+8)%8)));b.classList.add('vite');b.animate([{transform:'translateY(calc(var(--h)*-10.75))'},{transform:'translateY(calc(var(--h)*-2.75))'}],{duration:520+k*40,iterations:Infinity})}
async function arreter(k,n){
 const b=bandes[k];if(calme.matches){poser(k,n);return}
 b.getAnimations().forEach(a=>a.cancel());b.replaceChildren(...[(n+7)%8,n,(n+1)%8,...[...Array(9)].map((_,i)=>(n+2+i)%8)].map(vignette));
 const a=b.animate([{transform:'translateY(calc(var(--h)*-8.75))',easing:'cubic-bezier(.2,.6,.35,1)'},{transform:'translateY(calc(var(--h)*-.62))',offset:.82,easing:'ease-out'},{transform:'translateY(calc(var(--h)*-.75))'}],{duration:760,fill:'forwards'});
 setTimeout(()=>b.classList.remove('vite'),330);await a.finished.catch(()=>{});poser(k,n);navigator.vibrate?.(8);
}
async function jouer(){
 if(occupe)return;const u=user();
 const non=!u?'Connecte-toi pour jouer.':!etat?'La machine s’allume, réessaie.':etat.boosters>=10?'Tu as déjà 10 boosters. Ouvres-en un avant de rejouer.':Number(etat.solde)<etat.prix?'Il te faut '+etat.prix+' urabucks pour tirer.':'';
 aller(0,520,true);if(non){dire(non);if(u&&!etat)ouvrir();return}
 occupe=true;page.classList.remove('gagne');page.classList.add('tourne');dire('Ça tourne…');peindre();const gardes=[...pos];[0,1,2].forEach(lancer);
 try{
  const [r]=await Promise.all([rpc('vacre_58_tirer',{p_request_id:demande||(demande=crypto.randomUUID())}),dodo(calme.matches?0:650)]);demande=null;
  const presque=r.images[0]===r.images[1];
  await arreter(0,r.images[0]);await arreter(1,r.images[1]);if(presque&&!calme.matches){dire('Attends, attends…');await dodo(650)}await arreter(2,r.images[2]);
  if(user()?.id!==u.id)return;etat=r;$('.m58-vitre').setAttribute('aria-label',r.images.map(i=>IMAGES[i].nom).join(', '));
  if(r.gagne){page.classList.add('gagne');dire('Trois fois '+IMAGES[r.images[0]].nom+' : un booster pour toi !')}
  else dire(presque||r.images[1]===r.images[2]||r.images[0]===r.images[2]?'Deux sur trois. C’était tout près.':['Rien cette fois.','Pas un seul pareil.','La machine garde ses boosters.'][Math.floor(Math.random()*3)]);
  Promise.allSettled([window.loadMarketWallet?.(),typeof refreshServerBoosters==='function'&&refreshServerBoosters()]).then(()=>window.v311Coins?.());
 }catch(e){gardes.forEach((n,k)=>poser(k,n));if(e.code==='P0001'){demande=null;dire(e.message);occupe=false;await ouvrir()}else dire('Connexion perdue. Tire encore : ce coup ne sera payé qu’une fois.')}
 finally{occupe=false;page.classList.remove('tourne');peindre()}
}
function peindre(){
 const u=user();$('#m58-co').hidden=!!u;levier.setAttribute('aria-disabled',String(occupe));
 $('#m58-ouvrir').hidden=!u||occupe||!(page.classList.contains('gagne')||etat?.boosters>=10);
 $('.m58-solde').textContent=!u?'Connecte-toi pour jouer.':etat?etat.prix+' U le coup. Tu as '+fmt(Math.floor(etat.solde))+' U et '+etat.boosters+(etat.boosters>1?' boosters.':' booster.'):'';
}
async function ouvrir(){const id=user()?.id||null;if(occupe)return;if(id!==charge){charge=id;etat=null;demande=null;page.classList.remove('gagne')}peindre();if(id)try{const r=await rpc('vacre_58_etat');if(user()?.id===id)etat=r}catch(e){dire('La machine est en panne. Réessaie dans un instant.')}peindre()}
window.v58Ouvrir=ouvrir;
$('#m58-co').onclick=()=>document.getElementById('account-button')?.click();$('#m58-ouvrir').onclick=()=>v2Navigate('accueil');
bras(0);pos.forEach((n,k)=>poser(k,n));peindre();if(root.dataset.table==='machine')ouvrir();
})();
