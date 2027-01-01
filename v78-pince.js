/* La machine à pince. La pince attrape ce qu'on vise (vacre_81_pince_serrer), puis les agents du fisc viennent reprendre le lot : il faut les esquiver jusqu'à l'ouverture de la trappe. Le serveur rejoue toute la fuite (vacre_81_pince_retour). */
(function(){
'use strict';
const root=document.getElementById('casino'),avant=root?.querySelector('.m58');if(!avant)return;
const calme=matchMedia('(prefers-reduced-motion:reduce)'),fmt=n=>Number(n).toLocaleString('fr-FR',{maximumFractionDigits:0}),dodo=ms=>new Promise(f=>setTimeout(f,ms)),alea=l=>l[Math.floor(Math.random()*l.length)],nb=t=>t.replace(/ ([!?:])/g,'\u00a0$1');
const user=()=>{try{return currentUser}catch(e){return null}},rpc=async(n,a={})=>{const {data,error}=await supabaseClient.rpc(n,a);if(error)throw error;return data};
const COUL={common:'#9aa5ad',rare:'#4a9ce8',epic:'#ac70f0',legendary:'#efb92f',mythic:'#e4505c'},RAR={common:'une commune',rare:'une rare',epic:'une épique',legendary:'une légendaire',mythic:'une mythique'};
const page=document.createElement('div');page.className='p78';
page.innerHTML=`<div class="m58-table"><div class="p78-meuble"><div class="p78-fronton"><b>la pince</b><span>100 U le coup</span></div>
<canvas class="p78-vitre" role="img" aria-label="La machine à pince"></canvas><p class="p78-dit" role="status">Choisis ton lot et lâche la pince.</p>
<div class="p78-bord"><div class="p78-manche" tabindex="0" role="group" aria-label="Manche : les flèches déplacent la pince"><svg viewBox="0 0 140 140" aria-hidden="true"><path class="c" d="M53 3h34a8 8 0 0 1 8 8v34h34a8 8 0 0 1 8 8v34a8 8 0 0 1-8 8H95v34a8 8 0 0 1-8 8H53a8 8 0 0 1-8-8V95H11a8 8 0 0 1-8-8V53a8 8 0 0 1 8-8h34V11a8 8 0 0 1 8-8Z"/><path class="f" d="M70 12 81 26H59ZM70 128 59 114H81ZM12 70 26 59V81ZM128 70 114 81V59Z"/></svg><i></i></div><button type="button" class="p78-go"><span>lâcher</span></button></div></div></div>
<div class="m58-bas"><p class="p78-solde"></p><button type="button" class="v50-or p78-co" hidden>se connecter</button></div>
<div class="v50-bas"><details><summary>Les règles</summary><p>Un coup coûte 100 urabucks. Place la pince au-dessus d’un lot et appuie sur lâcher : elle l’attrape à tous les coups. Mais le fisc n’est pas d’accord. Des agents arrivent pour reprendre le lot, et la trappe de sortie met quelques secondes à s’ouvrir. Esquive-les avec le manche ou directement dans la vitre, puis amène le lot au-dessus de la sortie. Un seul contact et il est saisi. Plus le lot est gros, plus ils sont nombreux et rapides : 2 agents pour une commune ou un sac de 150 U, 3 pour une rare, 4 pour un sac de 400 U, 5 pour une épique, 6 pour un booster, 7 pour une légendaire, 8 pour un sac de 1 500 U et 10 pour une mythique. Ce qui est saisi retourne dans le tas.</p></details><p>Monnaie fictive : les urabucks ne s’achètent pas et ne valent pas d’argent réel.</p></div>`;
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
 x.fillStyle='#14302f';x.fillRect(0,SOL-92,82,H);x.fillStyle='#0b1b1b';x.fillRect(8,SOL-84,66,H);if(gain)poser(gain.o,gain.x??41,gain.y,gain.r);rr(x,78,SOL-96,9,120,3,'#f3da63',INK,2.5);trappe();
 x.fillStyle='#163f3f';x.fillRect(87,SOL+4,L,30);
 // le tas
 for(const pair of [1,0])for(let i=0;i<bac.length;i++)if(i%2===pair&&bac[i]&&!(P.cache===i))poser(bac[i],placeX(i),placeY(i),pente(i));
 if(chute)poser(chute.o,chute.x,chute.y,chute.r);
 // rail, chariot, câble, pince
 rr(x,-10,10,L+20,13,2,'#c9ced0',INK,3);rr(x,P.x-25,5,50,25,5,'#d1434d',INK,3);x.fillStyle=INK;for(const a of [-14,14]){x.beginPath();x.arc(P.x+a,30,5,0,7);x.fill()}
 const [a,b]=R?[R.e.px,R.e.py]:pointe();x.strokeStyle=INK;x.lineWidth=5;x.beginPath();x.moveTo(P.x,RAIL-4);x.lineTo(a,b);x.stroke();x.strokeStyle='#c9ced0';x.lineWidth=2;x.stroke();
 x.save();x.translate(a,b);x.rotate(R?(P.x-a)*.012:-P.a*.8);if(P.tient)poser(P.tient,0,43,(P.pente||0)+Math.sin(t*21)*.05);
 const o=P.ouv;for(const q of [-1,1]){x.save();x.scale(q,1);x.translate(8,8);x.rotate(-o*.55);x.lineCap=x.lineJoin='round';for(const [w,c] of [[10,INK],[5,'#d9dee0']]){x.strokeStyle=c;x.lineWidth=w;x.beginPath();x.moveTo(0,0);x.lineTo(15,17);x.lineTo(5,40);x.stroke()}x.restore()}
 rr(x,-15,-9,30,20,7,'#eef1f2',INK,3);x.fillStyle='#d1434d';x.beginPath();x.arc(0,1,4,0,7);x.fill();x.restore();
 agents();
 // reflets de la vitre
 x.fillStyle='#ffffff12';x.beginPath();x.moveTo(250,0);x.lineTo(310,0);x.lineTo(150,H);x.lineTo(90,H);x.fill();x.beginPath();x.moveTo(330,0);x.lineTo(345,0);x.lineTo(185,H);x.lineTo(170,H);x.fill();
}

/* ---------- Mouvement : le câble balance, et ça se voit surtout en bas ---------- */
let R=null; // la fuite : {e : règle, X, Y : trajet, sens}
function physique(dt){
 if(R){P.x+=(R.e.px-P.x)*(1-Math.exp(-dt*14));return}
 const voulu=occupe?0:(cle.has('g')?-1:0)+(cle.has('d')?1:0)||axe,a0=P.v;P.v+=(voulu*165-P.v)*(1-Math.exp(-dt*10));const acc=(P.v-a0)/Math.max(dt,.001);
 P.x+=P.v*dt;if(P.x<41){P.x=41;P.v=0}if(P.x>L-26){P.x=L-26;P.v=0}
 const monte=occupe?0:(cle.has('b')?1:0)-(cle.has('h')?1:0)||axeY;if(!occupe)P.l=Math.max(46,Math.min(190,P.l+monte*165*dt));
 P.w+=(-9*P.a-5*P.w-acc*.0016)*dt;P.a=Math.max(-.16,Math.min(.16,P.a+P.w*dt)); // juste un peu de vie, sans gêner
 if(secoue>0)secoue=Math.max(0,secoue-dt*9);
}
/* Une image = 20 ms, positions en seizièmes de pixel, nombres entiers : le serveur rejoue la même fuite (vacre_81_pince_rejouer).
   A = agents [t, x, y, accélération, vitesse, décalage x, décalage y] ; porte = image où la trappe s'ouvre. */
function regleFuite(A,porte,x0){
 const e={n:0,px:x0,py:72,porte,fin:null,par:-1,ag:A.map(a=>({t:a[0],X:a[1]*16,Y:a[2]*16,A:a[3],V:a[4],ox:a[5]*16,oy:a[6]*16,vx:0,vy:0}))};
 const b=(v,a,z)=>v<a?a:v>z?z:v;
 e.avance=(x,y)=>{const n=++e.n;x=b(Math.round(x),41,372);y=b(Math.round(y),72,250);e.px=b(x,e.px-3,e.px+3);e.py=b(y,e.py-3,e.py+3);const X=e.px*16,Y=(e.py+43)*16;
  for(let i=0;i<e.ag.length;i++){const a=e.ag[i];if(n<a.t+35)continue;const p=X+a.ox,q=Y+a.oy;a.vx=b(a.vx+(p>a.X?a.A:p<a.X?-a.A:0),-a.V,a.V);a.vy=b(a.vy+(q>a.Y?a.A:q<a.Y?-a.A:0),-a.V,a.V);a.X+=a.vx;a.Y+=a.vy;if(Math.abs(a.X-X)<352&&Math.abs(a.Y-Y)<512){e.fin='pris';e.par=i;return}}
  if(n>=porte&&e.px<=50){e.fin='gagne';return}if(n>=1500)e.fin='temps'};
 return e;
}
window.v81Regle=regleFuite;
/* La trappe de sortie et son compte à rebours. */
function trappe(){
 const ferme=R?Math.max(0,(R.e.porte-R.e.n)/50):0;x.textAlign='center';x.textBaseline='middle';
 if(R&&ferme>0){rr(x,-6,SOL-97,88,14,2,'#f3da63',INK,2.5);x.save();x.beginPath();x.rect(0,SOL-95,80,10);x.clip();x.fillStyle=INK;for(let i=-1;i<7;i++){x.beginPath();x.moveTo(i*16,SOL-85);x.lineTo(i*16+8,SOL-85);x.lineTo(i*16+16,SOL-95);x.lineTo(i*16+8,SOL-95);x.fill()}x.restore();x.fillStyle='#fff6dc';x.font='900 30px Nunito,system-ui,sans-serif';x.fillText(Math.ceil(ferme),39,SOL-44)}
 else{const ici=R&&(calme.matches||Math.sin(t*9)>-.3);x.fillStyle=ici?'#7edba3':'#f3da63';x.font='900 '+(R?19:15)+'px Nunito,system-ui,sans-serif';x.fillText('sortie',41,SOL-108);if(R){x.beginPath();x.moveTo(29,SOL-90+Math.sin(t*9)*3);x.lineTo(53,SOL-90+Math.sin(t*9)*3);x.lineTo(41,SOL-72+Math.sin(t*9)*3);x.fill()}}
}
/* Les agents : casquette à hélice, et un point d'exclamation avant d'entrer. */
function agent(a,b,sens,pas){
 const im=window.v75Images?.[pas?'h1':'h2']();x.save();x.translate(a,b);x.scale(sens,1);if(im){x.imageSmoothingEnabled=false;x.drawImage(im,-17,-21,34,47);x.imageSmoothingEnabled=true}else rr(x,-11,-17,22,36,5,'#25262c',INK,2);
 x.strokeStyle=INK;x.lineWidth=3;x.lineCap='round';x.beginPath();x.moveTo(-2,-21);x.lineTo(-2,-28);x.stroke();const l=calme.matches?13:Math.abs(Math.sin(t*40+a))*14+3;x.lineWidth=4.5;x.beginPath();x.moveTo(-2-l,-29);x.lineTo(-2+l,-29);x.stroke();x.strokeStyle='#f3da63';x.lineWidth=2;x.stroke();x.restore()}
function agents(){
 if(saisie){agent(saisie.x,saisie.y,1,t*8&1);poser(saisie.o,saisie.x+2,saisie.y+34,Math.sin(t*9)*.15)}
 if(!R)return;const e=R.e;for(const a of e.ag){if(e.n<a.t)continue;const X=a.X/16,Y=a.Y/16;if(e.n<a.t+35){if(calme.matches||e.n%12<8){const u=Math.max(20,Math.min(L-20,X)),v=Math.max(70,Math.min(SOL-70,Y));x.fillStyle='#d1434d';x.strokeStyle=INK;x.lineWidth=3;x.beginPath();x.arc(u,v,14,0,7);x.fill();x.stroke();x.fillStyle='#fff';x.font='900 20px Nunito,system-ui,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('!',u,v+1)}}
  else agent(X,Y,e.px<X?-1:1,e.n%16<8)}
 if(!calme.matches&&e.n<150){const a=e.ag.find(a=>e.n>a.t+35);if(a){x.font='900 15px Nunito,system-ui,sans-serif';const m='Contrôle fiscal !',l=x.measureText(m).width+16,u=Math.max(l/2+4,Math.min(L-l/2-4,a.X/16)),v=a.Y/16-52;rr(x,u-l/2,v-12,l,24,7,'#fff',INK,2.5);x.fillStyle=INK;x.textAlign='center';x.textBaseline='middle';x.fillText(m,u,v+1)}}
}
let saisie=null;
function boucle(m){raf=0;if(document.body.dataset.v2Page!=='casino'||root.dataset.table!=='pince'||document.hidden){avantT=0;return}
 const dt=avantT?Math.min(.04,(m-avantT)/1000):0;avantT=m;for(let i=0;i<2;i++){physique(dt/2)}t+=dt;for(const f of [...anims])if(f(dt))anims.delete(f);dessin();raf=requestAnimationFrame(boucle)}
const anims=new Set(),vers=(ms,f,e=q=>q)=>new Promise(ok=>{let q=0;if(calme.matches)ms=Math.min(ms,160);anims.add(dt=>{q=Math.min(1,q+dt*1000/ms);f(e(q));if(q>=1){ok();return true}})});
const lancer=()=>{if(!raf)raf=requestAnimationFrame(boucle)},doux=q=>q*q*(3-2*q);
function taille(){const l=cv.clientWidth;if(!l)return;const r=Math.min(3,devicePixelRatio||1);cv.width=Math.round(l*r);cv.height=Math.round(l*H/L*r);ech=cv.width/L;dessin()}
new ResizeObserver(taille).observe(cv);

/* ---------- Commandes ---------- */
let prise=null,axeY=0,doigt=null;const pencher=(v,w=0)=>{axe=v;axeY=w;boule.style.transform=`translate(${v*80}%,${w*80}%)`};
const bouge=e=>{if(prise!==e.pointerId)return;const r=manche.getBoundingClientRect(),b=q=>Math.max(-1,Math.min(1,q));pencher(b((e.clientX-r.left-r.width/2)/(r.width*.3)),b((e.clientY-r.top-r.height/2)/(r.height*.3)))};
manche.addEventListener('pointerdown',e=>{if(e.button)return;e.preventDefault();prise=e.pointerId;try{manche.setPointerCapture(prise)}catch(_){}bouge(e)});
manche.addEventListener('pointermove',bouge);for(const k of ['pointerup','pointercancel'])manche.addEventListener(k,e=>{if(prise===e.pointerId){prise=null;pencher(0)}});
/* Le doigt dans la vitre : la pince suit son mouvement. */
cv.addEventListener('pointerdown',e=>{if(e.button||occupe&&!R&&!R_bientot)return;try{cv.setPointerCapture(e.pointerId)}catch(_){}doigt={id:e.pointerId,x:e.clientX,y:e.clientY,px:R?R.e.px:P.x,py:R?R.e.py:72,cx:null,cy:null};if(R)e.preventDefault()});
cv.addEventListener('pointermove',e=>{if(doigt?.id!==e.pointerId)return;const k=L/(cv.clientWidth||L)*1.35;doigt.cx=doigt.px+(e.clientX-doigt.x)*k;doigt.cy=doigt.py+(e.clientY-doigt.y)*k;if(!R&&!occupe){P.x=Math.max(41,Math.min(L-26,doigt.cx));P.v=0}});
for(const k of ['pointerup','pointercancel'])cv.addEventListener(k,e=>{if(doigt?.id===e.pointerId)doigt=null});
let R_bientot=false;const TOUCHES={ArrowLeft:'g',ArrowRight:'d',ArrowUp:'h',ArrowDown:'b'},peindreCle=()=>pencherVue((cle.has('d')?1:0)-(cle.has('g')?1:0),(cle.has('b')?1:0)-(cle.has('h')?1:0)),pencherVue=(a,b)=>{boule.style.transform=`translate(${a*80}%,${b*80}%)`};
page.addEventListener('keydown',e=>{const k=TOUCHES[e.key];if(!k||e.target.closest('summary,a'))return;e.preventDefault();cle.add(k);peindreCle()});
page.addEventListener('keyup',e=>{const k=TOUCHES[e.key];if(k){cle.delete(k);peindreCle()}});
page.addEventListener('focusout',e=>{if(page.contains(e.relatedTarget))return;cle.clear();if(prise===null)pencher(0)});

const MOTS={vide:['Du vide. Un beau paquet de vide.','Il n’y avait rien, là.','Elle a attrapé de l’air.'],pris:['Saisi ! Le fisc te remercie.','Confisqué. Bonne année fiscale.','L’agent repart avec ton lot.','Redressement fiscal !'],temps:['Trop long, le fisc a fermé la machine.']};
const nomDe=o=>o.g==='sac'?'un sac de '+fmt(o.u)+' urabucks':o.g==='booster'?'un booster':o.n+', '+RAR[o.r];
async function tomber(o,a,b,r,i){ // retombe dans le tas
 chute={o,x:a,y:b,r};secoue=3;const fx=i==null?a:placeX(i),fy=i==null?SOL-28:placeY(i),fr=i==null?r:pente(i);await vers(520,q=>{chute.x=a+(fx-a)*q;chute.y=b+(fy-b)*q*q-Math.sin(q*Math.PI)*12;chute.r=r+(fr-r)*q+q*(1-q)*3});secoue=4;navigator.vibrate?.(18);chute=null}
/* La fuite : 50 images par seconde, et tout le trajet est gardé pour le serveur. */
function fuir(D){
 const e=regleFuite(D.a,D.porte,D.x0);R={e,X:[],Y:[]};doigt&&Object.assign(doigt,{px:e.px,py:e.py,cx:null});page.classList.add('retour');peindre();let acc=0,ouvert=false;
 return new Promise(ok=>{anims.add(dt=>{acc+=dt;while(acc>=.02&&!e.fin){acc-=.02;let a=axe,b=axeY;if(cle.size){a=(cle.has('d')?1:0)-(cle.has('g')?1:0);b=(cle.has('b')?1:0)-(cle.has('h')?1:0)}
   const x=doigt&&doigt.cx!=null?doigt.cx:e.px+a*3,y=doigt&&doigt.cx!=null?doigt.cy:e.py+b*3;e.avance(x,y);R.X.push(e.px);R.Y.push(e.py)}
  if(doigt&&doigt.cx!=null){/* le doigt ne prend pas d'avance sur la pince */const q=70;if(Math.abs(doigt.cx-e.px)>q)doigt.px-=Math.sign(doigt.cx-e.px)*(Math.abs(doigt.cx-e.px)-q);if(Math.abs(doigt.cy-e.py)>q)doigt.py-=Math.sign(doigt.cy-e.py)*(Math.abs(doigt.cy-e.py)-q)}
  if(!ouvert&&e.n>=e.porte){ouvert=true;dire('La trappe est ouverte, fonce !');navigator.vibrate?.(30)}
  if(!e.fin)return false;const r=R;R=null;page.classList.remove('retour');P.x=e.px;P.l=e.py-RAIL;P.a=P.w=P.v=0;ok(r);return true})})}
async function jouer(){
 if(occupe)return;const u=user(),non=!u?'Connecte-toi pour jouer.':!etat?'La machine s’allume, réessaie.':Number(etat.solde)<etat.prix?'Il te faut '+etat.prix+' urabucks.':'';if(non){dire(non);if(u&&!etat)ouvrir();return}
 occupe=true;gain=null;page.classList.remove('gagne');pencher(0);doigt=null;peindre();dire('Elle descend…');lancer();
 const haut=46,bas=SOL-RAIL-92;let r=null,mot='';const monter=(de,a,ms)=>vers(ms,q=>{P.l=de+(a-de)*q},doux);
 const arrivee=(n,place,o)=>{const i=n.findIndex((v,i)=>i!==place&&JSON.stringify(v)===JSON.stringify(o)&&JSON.stringify(n[place])===JSON.stringify(bac[i]));return i<0?place:i};
 const retombe=async(o,place,n,a,b,rot)=>{const i=arrivee(n,place,o);if(i!==place){bac[place]=bac[i];bac[i]=o}P.cache=i;await tomber(o,a??placeX(i),b,rot,i);P.cache=-1};
 try{
  const vise=Math.max(0,Math.min(1000,V(P.x))),but=Math.round((vise-270)/80),la=but>=0&&but<=8&&Math.abs(vise-270-80*but)<=40,x1=P.x,x2=la?placeX(but):x1,l1=P.l;P.w=0;
  await vers(800,q=>{P.l=l1+(bas-l1)*q;P.x=x1+(x2-x1)*q;P.a*=.8},doux);dire('Elle serre…');
  const id=demande||(demande=crypto.randomUUID()),serre=vers(300,q=>{P.ouv=1-q*(la?.72:.96)},doux);[r]=await Promise.all([rpc('vacre_81_pince_serrer',{p_request_id:id,p_x:vise}),serre]);demande=null;
  if(user()?.id!==u.id)return;const place=r.place,o=r.objet;etat=r;
  if(!o){mot='vide';await monter(bas,haut,700)}
  else{
   const D=r.partie,nb=D.a.length;P.tient=o;P.pente=pente(place);P.cache=place;R_bientot=true;dire(nb>=7?'Aïe… '+nb+' agents du fisc arrivent !':nb+' agents du fisc arrivent !');const x3=P.x;await vers(900,q=>{P.l=bas+(72-RAIL-bas)*q;P.x=x3+(D.x0-x3)*q;P.a=0},doux);R_bientot=false;
   navigator.vibrate?.(25);dire('Esquive-les jusqu’à l’ouverture !');const f=await fuir(D),e=f.e;pencher(0);doigt=null;peindre();
   let retour=null;const envoi=async()=>{for(let k=0;;k++)try{return await rpc('vacre_81_pince_retour',{p_request_id:id,p_x:f.X,p_y:f.Y})}catch(z){if(k>=2||z.code==='P0001')throw z;await dodo(900)}};retour=envoi().then(v=>[v],z=>[null,z]);
   if(e.fin==='gagne'){const a=e.px,b=e.py+43;P.tient=null;P.ouv=.9;gain={o,y:b,r:P.pente,x:a};await vers(680,k=>{gain.x=a+(41-a)*k;gain.y=b+(SOL+60-b)*k*k;gain.r=P.pente+k*2});const [v,z]=await retour;if(!v)throw z;r=v;mot=r.fin==='gagne'?'gagne':'pris'}
   else{mot=e.fin;P.tient=null;P.ouv=.9;secoue=5;navigator.vibrate?.([50,30,50]);dire('SAISI !');const g=e.ag[e.par],a=g?g.X/16:e.px,b=g?g.Y/16:e.py;saisie={o,x:a,y:b};await vers(1000,k=>{saisie.x=a+(L*.62-a)*k;saisie.y=b+(-90-b)*k*k-Math.sin(k*Math.PI)*-14});saisie=null;
    const [v,z]=await retour;if(!v)throw z;r=v;await retombe(o,place,r.bac,null,-40,.4)}
   etat=r;
  }
  P.cache=-1;bac=r.bac;
  if(mot==='gagne'){page.classList.add('gagne');dire('Sauvé du fisc : '+nomDe(o)+' !');navigator.vibrate?.([30,40,60])}else dire(alea(MOTS[mot]||MOTS.pris));
  Promise.allSettled([window.loadMarketWallet?.(),mot==='gagne'&&o.g==='booster'&&typeof refreshServerBoosters==='function'&&refreshServerBoosters(),mot==='gagne'&&o.g==='carte'&&window.v23RefreshInventory?.()]).then(()=>window.v311Coins?.());
 }catch(e){if(e.code==='P0001'){demande=null;dire(e.message)}else dire('Connexion perdue. Réessaie dans un instant.');P.tient=null;P.cache=-1;chute=saisie=null;R=null;R_bientot=false;page.classList.remove('retour');setTimeout(()=>{charge=null;ouvrir()},600)}
 finally{const de=P.l,o0=P.ouv;if(Math.abs(de-haut)>1||o0<1)await vers(450,q=>{P.l=de+(haut-de)*q;P.ouv=o0+(1-o0)*q},doux);occupe=false;peindre()}
}
go.onclick=jouer;
function peindre(){const u=user();$('.p78-co').hidden=!!u;go.disabled=occupe||!u;manche.classList.toggle('bloque',occupe&&!R);page.classList.toggle('prete',occupe);$('.p78-solde').textContent=!u?'Connecte-toi pour jouer.':etat?'Tu as '+fmt(Math.floor(etat.solde))+' U. '+(Number(etat.joues)?etat.gagnes+' attrapé'+(etat.gagnes>1?'s':'')+' en '+etat.joues+' coup'+(etat.joues>1?'s':'')+'.':''):''}
async function ouvrir(){const id=user()?.id||null;taille();lancer();if(occupe)return;if(id!==charge){charge=id;etat=null;demande=null;bac=[];gain=null;page.classList.remove('gagne')}peindre();if(id)try{const r=await rpc('vacre_78_pince_etat');if(user()?.id===id&&!occupe){etat=r;bac=r.bac}}catch(e){dire('La machine est en panne. Réessaie dans un instant.')}peindre()}
window.v78Ouvrir=ouvrir;window.v78Pince={P,get bac(){return bac},get occupe(){return occupe},get retour(){return R}};
$('.p78-co').onclick=()=>document.getElementById('account-button')?.click();
document.addEventListener('visibilitychange',()=>{if(!document.hidden)lancer()}); // caché, tout s'arrête : la fuite reprend où elle en était
/* L'onglet, à côté des autres tables. */
const nav=root.querySelector('.r52-choix'),b=document.createElement('button');b.type='button';b.dataset.t='pince';b.textContent='pince';b.setAttribute('aria-pressed','false');nav.append(b);
nav.addEventListener('click',e=>{const q=e.target.closest('button');if(q?.dataset.t==='pince'){root.dataset.table='pince';nav.querySelectorAll('button').forEach(k=>k.setAttribute('aria-pressed',String(k===q)));ouvrir();const y=page.firstChild.getBoundingClientRect();if(y.bottom>innerHeight-80)scrollBy({top:y.top-70,behavior:calme.matches?'auto':'smooth'})}});
for(const n of ['touchstart','touchmove','touchend'])manche.addEventListener(n,e=>e.stopPropagation(),{passive:true});
const nv=window.v2Navigate;window.v2Navigate=function(p,...a){const r=nv.call(this,p,...a);if(p==='casino'&&root.dataset.table==='pince')ouvrir();return r};
setInterval(()=>{if(document.body.dataset.v2Page==='casino'&&root.dataset.table==='pince'&&!occupe&&(user()?.id||null)!==charge)ouvrir()},1200);
peindre();
})();
