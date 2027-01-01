/* VACRE 7.8 — La machine à pince. Le joueur vise, le serveur décide si la pince tient (vacre_78_pince_jouer). Elle ne tient pas souvent. */
(function(){
'use strict';
const root=document.getElementById('casino'),avant=root?.querySelector('.m58');if(!avant)return;
const calme=matchMedia('(prefers-reduced-motion:reduce)'),fmt=n=>Number(n).toLocaleString('fr-FR',{maximumFractionDigits:0}),dodo=ms=>new Promise(f=>setTimeout(f,ms)),alea=l=>l[Math.floor(Math.random()*l.length)],nb=t=>t.replace(/ ([!?:])/g,'\u00a0$1');
const user=()=>{try{return currentUser}catch(e){return null}},rpc=async(n,a={})=>{const {data,error}=await supabaseClient.rpc(n,a);if(error)throw error;return data};
const COUL={common:'#9aa5ad',rare:'#4a9ce8',epic:'#ac70f0',legendary:'#efb92f',mythic:'#e4505c'},RAR={common:'une commune',rare:'une rare',epic:'une épique',legendary:'une légendaire',mythic:'une mythique'};
const page=document.createElement('div');page.className='p78';
page.innerHTML=`<div class="m58-table"><div class="p78-meuble"><div class="p78-fronton"><b>la pince</b><span>100 U le coup</span></div>
<canvas class="p78-vitre" role="img" aria-label="La machine à pince"></canvas><p class="p78-dit" role="status">Vise bien. Elle se balance.</p>
<div class="p78-bord"><div class="p78-manche" tabindex="0" role="slider" aria-label="Déplacer la pince" aria-valuemin="0" aria-valuemax="100" aria-valuenow="50"><i></i></div><button type="button" class="p78-go"><span>lâcher</span></button></div></div></div>
<div class="m58-bas"><p class="p78-solde"></p><button type="button" class="v50-or p78-co" hidden>se connecter</button></div>
<div class="v50-bas"><details><summary>Les règles</summary><p>Un coup coûte 100 urabucks. Tire le manche pour déplacer la pince, attends qu’elle arrête de se balancer, puis lâche. Plus tu tombes au milieu d’un objet, mieux elle le tient. Mais même pile au milieu, elle le garde rarement : 4 fois sur 10 pour une commune ou un sac de 150 U, 1 sur 4 pour une rare, environ 1 sur 6 pour un sac de 400 U, 1 sur 8 pour un booster ou une épique, 1 sur 20 pour une légendaire ou un sac de 1 500 U, et 1 sur 50 pour une mythique. Ce qui tombe se remélange dans le tas.</p></details><p>Monnaie fictive : les urabucks ne s’achètent pas et ne valent pas d’argent réel.</p></div>`;
avant.after(page);
const $=s=>page.querySelector(s),cv=$('canvas'),x=cv.getContext('2d'),manche=$('.p78-manche'),boule=manche.firstChild,go=$('.p78-go'),L=400,H=430,SOL=412,RAIL=34,INK='#25282a';
const dire=t=>{$('.p78-dit').textContent=nb(t)};
/* positions du serveur (0 à 1000) → dessin */
const X=v=>16+v*.368,V=p=>Math.round((p-16)/.368);
let etat=null,bac=[],occupe=false,demande=null,charge=null,ech=1,raf=0,avantT=0,t=0,axe=0,cle=new Set();
const P={x:L/2,v:0,a:0,w:0,l:46,ouv:1,tient:null}; // chariot, vitesse, angle du câble, vitesse d'angle, longueur, ouverture
let chute=null,gain=null,secoue=0;
const placeX=i=>X(270+80*i),placeY=i=>i%2?SOL-62:SOL-28;
const pointe=()=>[P.x+Math.sin(P.a)*P.l,RAIL+Math.cos(P.a)*P.l];

/* ---------- Dessins ---------- */
const toiles=new Map();let paquet=null;
function rr(g,a,b,l,h,r,f,s,w=3){g.beginPath();g.roundRect(a,b,l,h,r);if(f){g.fillStyle=f;g.fill()}if(s){g.strokeStyle=s;g.lineWidth=w;g.stroke()}}
function objet(o){
 const k=JSON.stringify(o)+(o.g==='booster'&&paquet?'p':'');let c=toiles.get(k);if(c)return c;c=document.createElement('canvas');c.width=240;c.height=240;const g=c.getContext('2d');g.scale(3,3);g.translate(40,40);g.lineJoin='round';
 if(o.g==='sac'){const s=o.u>=1500?1.16:o.u>=400?.95:.78;g.scale(s,s);g.fillStyle=o.u>=1500?'#e5b936':'#b98a58';g.strokeStyle=INK;g.lineWidth=3/s;g.beginPath();g.moveTo(-9,-15);g.bezierCurveTo(-34,0,-32,28,-18,29);g.lineTo(18,29);g.bezierCurveTo(32,28,34,0,9,-15);g.closePath();g.fill();g.stroke();
  g.beginPath();g.moveTo(-9,-16);g.lineTo(-15,-28);g.lineTo(-5,-24);g.lineTo(0,-30);g.lineTo(6,-24);g.lineTo(15,-28);g.lineTo(9,-16);g.closePath();g.fill();g.stroke();rr(g,-11,-19,22,6,3,'#d1434d',INK,2.4/s);
  g.fillStyle='#fff6dc';g.font='900 '+(o.u>=1000?15:17)+'px Nunito,system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineWidth=4/s;g.strokeText(o.u,0,9);g.fillText(o.u,0,9)}
 else if(o.g==='booster'){if(!paquet&&window.v49Paquet)paquet=window.v49Paquet(132,213);if(paquet)g.drawImage(paquet,-22,-35,44,71);else rr(g,-22,-34,44,68,4,'#f3da63',INK)}
 else{rr(g,-23,-31,46,62,6,'#fbf8ee',COUL[o.r]||'#999',6);rr(g,-15,-23,30,35,3,COUL[o.r]||'#999');g.fillStyle='#fffdf6';g.font='900 19px Nunito,system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(o.s||'✦',0,-5,27);rr(g,-15,17,30,4,2,'#25282a44');rr(g,-10,23,20,3,1.5,'#25282a30')}
 toiles.set(k,c);if(toiles.size>60)toiles.delete(toiles.keys().next().value);return c}
const poser=(o,a,b,r)=>{x.save();x.translate(a,b);x.rotate(r);x.drawImage(objet(o),-40,-40,80,80);x.restore()};
const pente=i=>[-.22,.16,-.08,.26,.1,-.2,.07,-.14,.2][i]||0;
function dessin(){
 x.setTransform(ech,0,0,ech,0,0);const s=secoue>0&&!calme.matches?Math.sin(t*70)*secoue:0;x.translate(s,0);
 const f=x.createLinearGradient(0,0,0,H);f.addColorStop(0,'#3a8f86');f.addColorStop(1,'#1f5b5a');x.fillStyle=f;x.fillRect(-8,0,L+16,H);
 x.fillStyle='#ffffff10';for(let i=0;i<9;i++){x.save();x.translate(28+i*46,118+i%2*46);x.rotate(.78);x.fillRect(-9,-9,18,18);x.restore()}
 // goulotte
 x.fillStyle='#14302f';x.fillRect(0,SOL-92,82,H);x.fillStyle='#0b1b1b';x.fillRect(8,SOL-84,66,H);if(gain)poser(gain.o,41,gain.y,gain.r);rr(x,78,SOL-96,9,120,3,'#f3da63',INK,2.5);x.fillStyle='#f3da63';x.font='900 15px Nunito,system-ui,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('sortie',41,SOL-104);
 x.fillStyle='#163f3f';x.fillRect(87,SOL+4,L,30);
 // le tas
 for(const pair of [1,0])for(let i=0;i<bac.length;i++)if(i%2===pair&&bac[i]&&!(P.cache===i))poser(bac[i],placeX(i),placeY(i),pente(i));
 if(chute)poser(chute.o,chute.x,chute.y,chute.r);
 // rail, chariot, câble, pince
 rr(x,-10,10,L+20,13,2,'#c9ced0',INK,3);rr(x,P.x-25,5,50,25,5,'#d1434d',INK,3);x.fillStyle=INK;for(const a of [-14,14]){x.beginPath();x.arc(P.x+a,30,5,0,7);x.fill()}
 const [a,b]=pointe();x.strokeStyle=INK;x.lineWidth=5;x.beginPath();x.moveTo(P.x,RAIL-4);x.lineTo(a,b);x.stroke();x.strokeStyle='#c9ced0';x.lineWidth=2;x.stroke();
 x.save();x.translate(a,b);x.rotate(-P.a*.8);if(P.tient)poser(P.tient,0,43,(P.pente||0)+Math.sin(t*21)*.05);
 const o=P.ouv;for(const q of [-1,1]){x.save();x.scale(q,1);x.translate(8,8);x.rotate(-o*.55);x.lineCap=x.lineJoin='round';for(const [w,c] of [[10,INK],[5,'#d9dee0']]){x.strokeStyle=c;x.lineWidth=w;x.beginPath();x.moveTo(0,0);x.lineTo(15,17);x.lineTo(5,40);x.stroke()}x.restore()}
 rr(x,-15,-9,30,20,7,'#eef1f2',INK,3);x.fillStyle='#d1434d';x.beginPath();x.arc(0,1,4,0,7);x.fill();x.restore();
 // reflets de la vitre
 x.fillStyle='#ffffff12';x.beginPath();x.moveTo(250,0);x.lineTo(310,0);x.lineTo(150,H);x.lineTo(90,H);x.fill();x.beginPath();x.moveTo(330,0);x.lineTo(345,0);x.lineTo(185,H);x.lineTo(170,H);x.fill();
}

/* ---------- Mouvement : le câble balance, et ça se voit surtout en bas ---------- */
function physique(dt){
 const voulu=occupe?P.auto||0:(cle.has('g')?-1:0)+(cle.has('d')?1:0)||axe,vm=voulu*135,a0=P.v;P.v+=(vm-P.v)*(1-Math.exp(-dt*9));const acc=(P.v-a0)/Math.max(dt,.001);
 P.x+=P.v*dt;if(P.x<41){P.x=41;P.v=0}if(P.x>L-26){P.x=L-26;P.v=0}
 const k=980/(P.l+90),am=calme.matches?6:.85;P.w+=(-k*Math.sin(P.a)-am*P.w-acc*.0052*(120/(P.l+70)))*dt;P.a=Math.max(-.5,Math.min(.5,P.a+P.w*dt));
 if(secoue>0)secoue=Math.max(0,secoue-dt*9);
}
function boucle(m){raf=0;if(document.body.dataset.v2Page!=='casino'||root.dataset.table!=='pince'||document.hidden){avantT=0;return}
 const dt=avantT?Math.min(.04,(m-avantT)/1000):0;avantT=m;for(let i=0;i<2;i++){physique(dt/2)}t+=dt;for(const f of [...anims])if(f(dt))anims.delete(f);dessin();raf=requestAnimationFrame(boucle)}
const anims=new Set(),vers=(ms,f,e=q=>q)=>new Promise(ok=>{let q=0;if(calme.matches)ms=Math.min(ms,160);anims.add(dt=>{q=Math.min(1,q+dt*1000/ms);f(e(q));if(q>=1){ok();return true}})});
const lancer=()=>{if(!raf)raf=requestAnimationFrame(boucle)},doux=q=>q*q*(3-2*q);
function taille(){const l=cv.clientWidth;if(!l)return;const r=Math.min(3,devicePixelRatio||1);cv.width=Math.round(l*r);cv.height=Math.round(l*H/L*r);ech=cv.width/L;dessin()}
new ResizeObserver(taille).observe(cv);

/* ---------- Commandes ---------- */
let prise=null;const pencher=v=>{axe=v;boule.style.transform='translateX('+v*100+'%) rotate('+v*16+'deg)'};
manche.addEventListener('pointerdown',e=>{if(e.button)return;e.preventDefault();prise=e.pointerId;try{manche.setPointerCapture(prise)}catch(_){}bouge(e)});
const bouge=e=>{if(prise!==e.pointerId)return;const r=manche.getBoundingClientRect();pencher(Math.max(-1,Math.min(1,(e.clientX-r.left-r.width/2)/(r.width*.34))))};
manche.addEventListener('pointermove',bouge);for(const k of ['pointerup','pointercancel'])manche.addEventListener(k,e=>{if(prise===e.pointerId){prise=null;pencher(0)}});
page.addEventListener('keydown',e=>{const k=e.key==='ArrowLeft'?'g':e.key==='ArrowRight'?'d':'';if(!k)return;e.preventDefault();cle.add(k);boule.style.transform='translateX('+(k==='g'?-100:100)+'%)'});
page.addEventListener('keyup',e=>{const k=e.key==='ArrowLeft'?'g':e.key==='ArrowRight'?'d':'';if(k){cle.delete(k);if(!cle.size)pencher(0)}});
page.addEventListener('focusout',()=>{cle.clear();if(prise===null)pencher(0)});

const MOTS={vide:['Du vide. Un beau paquet de vide.','Il n’y avait rien, là.','Elle a attrapé de l’air.'],bas:['Elle l’a à peine touché.','Trop glissant.','Les pinces sont molles, non ?'],haut:['Ah non ! Il était presque là-haut.','Elle a eu un petit spasme.','Il a glissé tout seul, promis.'],bord:['À UN CENTIMÈTRE.','Sur le rebord… et non.','Il t’a regardé dans les yeux avant de tomber.']};
const nomDe=o=>o.g==='sac'?'un sac de '+fmt(o.u)+' urabucks':o.g==='booster'?'un booster':o.n+', '+RAR[o.r];
async function tomber(o,a,b,r,i){ // retombe dans le tas
 chute={o,x:a,y:b,r};secoue=3;const fx=i==null?a:placeX(i),fy=i==null?SOL-28:placeY(i),fr=i==null?r:pente(i);await vers(520,q=>{chute.x=a+(fx-a)*q;chute.y=b+(fy-b)*q*q-Math.sin(q*Math.PI)*12;chute.r=r+(fr-r)*q+q*(1-q)*3});secoue=4;navigator.vibrate?.(18);chute=null}
async function jouer(){
 if(occupe)return;const u=user(),non=!u?'Connecte-toi pour jouer.':!etat?'La machine s’allume, réessaie.':Number(etat.solde)<etat.prix?'Il te faut '+etat.prix+' urabucks.':'';if(non){dire(non);if(u&&!etat)ouvrir();return}
 occupe=true;gain=null;page.classList.remove('gagne');pencher(0);peindre();dire('Elle descend…');lancer();
 const haut=46,bas=SOL-RAIL-92;let r=null,vise=0,pris=false;
 try{
  await vers(1050,q=>{P.l=haut+(bas-haut)*q},doux);
  const [px]=pointe();vise=Math.max(0,Math.min(1000,V(px)));dire('Elle serre…');const but=Math.round((vise-270)/80),la=but>=0&&but<=8&&Math.abs(vise-270-80*but)<=40;
  P.w*=.2;const serre=vers(480,q=>{P.ouv=1-q*(la?.72:.96)},doux);[r]=await Promise.all([rpc('vacre_78_pince_jouer',{p_request_id:demande||(demande=crypto.randomUUID()),p_x:vise}),serre]);demande=null;
  if(user()?.id!==u.id)return;const place=r.place,o=r.objet,nouv=r.bac,ou=place==null||r.fin==='gagne'?-1:nouv.findIndex((v,i)=>i!==place&&JSON.stringify(v)===JSON.stringify(o)&&JSON.stringify(nouv[place])===JSON.stringify(bac[i]));
  etat=r;
  if(o){P.tient=o;P.pente=pente(place);P.cache=place;pris=true}
  const monter=(de,a,ms)=>vers(ms,q=>{P.l=de+(a-de)*q},doux),lache=async()=>{const [a,b]=pointe();P.tient=null;P.ouv=.9;const arr=ou>=0?ou:place;if(ou>=0){bac[place]=bac[ou];bac[ou]=o;P.cache=ou}await tomber(o,a,b+43,P.pente,arr);P.cache=-1};
  if(!o){await monter(bas,haut,900)}
  else if(r.fin==='bas'){await monter(bas,bas-34,420);await lache();await monter(bas-34,haut,800)}
  else{
   dire(alea(['Oh… elle le tient.','Elle l’a. Elle l’a ?','Ne respire plus.']));await monter(bas,haut+8,1300);
   if(r.fin==='haut'){await dodo(calme.matches?0:380);P.w+=1.2;await dodo(calme.matches?0:160);dire('Non…');await lache()}
   else{
    dire('Doucement…');const d=P.x,fin=r.fin==='gagne'?41:104;await vers(Math.max(500,Math.abs(d-fin)*9),q=>{P.x=d+(fin-d)*q},doux);await dodo(calme.matches?0:r.fin==='bord'?650:350);
    if(r.fin==='bord'){const [a,b]=pointe();P.tient=null;P.ouv=.9;chute={o,x:a,y:b+43,r:P.pente};await vers(380,q=>{chute.x=a+(84-a)*q;chute.y=b+43+(SOL-126-b-43)*q*q;chute.r=P.pente*(1-q)});dire('Il tient sur le rebord…');navigator.vibrate?.(15);
     await vers(1500,q=>{chute.r=Math.sin(q*17)*.3*(1-q*.4);chute.x=84+Math.sin(q*17)*4});const arr=ou>=0?ou:place;if(ou>=0){bac[place]=bac[ou];bac[ou]=o;P.cache=ou}await tomber(o,chute.x,chute.y,chute.r,arr);P.cache=-1}
    else{const [a,b]=pointe();P.tient=null;P.ouv=.9;gain={o,y:b+43,r:P.pente};await vers(620,q=>{gain.y=b+43+(SOL+60-b-43)*q*q;gain.r=P.pente+q*2})}
   }
  }
  P.cache=-1;bac=r.bac;
  if(r.fin==='gagne'){page.classList.add('gagne');dire('Attrapé : '+nomDe(o)+' !');navigator.vibrate?.([30,40,60])}else dire(alea(MOTS[r.fin]));
  Promise.allSettled([window.loadMarketWallet?.(),o&&r.fin==='gagne'&&o.g==='booster'&&typeof refreshServerBoosters==='function'&&refreshServerBoosters(),o&&r.fin==='gagne'&&o.g==='carte'&&window.v23RefreshInventory?.()]).then(()=>window.v311Coins?.());
 }catch(e){if(e.code==='P0001'){demande=null;dire(e.message)}else dire('Connexion perdue. Réessaie : ce coup ne sera payé qu’une fois.');P.tient=null;P.cache=-1;chute=null}
 finally{const de=P.l,o0=P.ouv;if(de>haut+1||o0<1)await vers(450,q=>{P.l=de+(haut-de)*q;P.ouv=o0+(1-o0)*q},doux);occupe=false;peindre()}
}
go.onclick=jouer;
function peindre(){const u=user();$('.p78-co').hidden=!!u;go.disabled=occupe||!u;manche.classList.toggle('bloque',occupe);$('.p78-solde').textContent=!u?'Connecte-toi pour jouer.':etat?'Tu as '+fmt(Math.floor(etat.solde))+' U. '+(Number(etat.joues)?etat.gagnes+' attrapé'+(etat.gagnes>1?'s':'')+' en '+etat.joues+' coup'+(etat.joues>1?'s':'')+'.':''):''}
async function ouvrir(){const id=user()?.id||null;taille();lancer();if(occupe)return;if(id!==charge){charge=id;etat=null;demande=null;bac=[];gain=null;page.classList.remove('gagne')}peindre();if(id)try{const r=await rpc('vacre_78_pince_etat');if(user()?.id===id&&!occupe){etat=r;bac=r.bac}}catch(e){dire('La machine est en panne. Réessaie dans un instant.')}peindre()}
window.v78Ouvrir=ouvrir;window.v78Pince={P,get bac(){return bac},get occupe(){return occupe}};
$('.p78-co').onclick=()=>document.getElementById('account-button')?.click();
document.addEventListener('visibilitychange',()=>{if(!document.hidden)lancer()});
/* L'onglet, à côté des autres tables. */
const nav=root.querySelector('.r52-choix'),b=document.createElement('button');b.type='button';b.dataset.t='pince';b.textContent='pince';b.setAttribute('aria-pressed','false');nav.append(b);
nav.addEventListener('click',e=>{const q=e.target.closest('button');if(q?.dataset.t==='pince'){root.dataset.table='pince';nav.querySelectorAll('button').forEach(k=>k.setAttribute('aria-pressed',String(k===q)));ouvrir();const y=page.firstChild.getBoundingClientRect();if(y.bottom>innerHeight-80)scrollBy({top:y.top-70,behavior:calme.matches?'auto':'smooth'})}});
for(const n of ['touchstart','touchmove','touchend'])manche.addEventListener(n,e=>e.stopPropagation(),{passive:true});
const nv=window.v2Navigate;window.v2Navigate=function(p,...a){const r=nv.call(this,p,...a);if(p==='casino'&&root.dataset.table==='pince')ouvrir();return r};
setInterval(()=>{if(document.body.dataset.v2Page==='casino'&&root.dataset.table==='pince'&&!occupe&&(user()?.id||null)!==charge)ouvrir()},1200);
peindre();
})();
