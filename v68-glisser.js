/* VACRE 6.8 — Glisser d'un onglet à l'autre sur téléphone.
   La page voisine est affichée à côté de la page actuelle et les deux suivent le doigt ;
   le vrai changement de page (v2Navigate) n'a lieu qu'une fois le mouvement fini, pour ne jamais le ralentir. */
(function(){
'use strict';
const barre=document.querySelector('.v47-onglets');if(!barre)return;
const PAGES=[...barre.querySelectorAll('[data-v47-page]')].map(b=>b.dataset.v47Page),calme=matchMedia('(prefers-reduced-motion:reduce)');
const page=()=>document.body.dataset.v2Page,actif=()=>getComputedStyle(barre).display!=='none';window.v68Actif=actif;
const FIXE=new Set(['fixed','sticky']);
const visibles=()=>[...document.body.children].filter(e=>{if(e===barre||/^(SCRIPT|STYLE|TEMPLATE|LINK|DIALOG|HEADER|NAV|ASIDE)$/.test(e.tagName))return false;const s=getComputedStyle(e);return s.display!=='none'&&!FIXE.has(s.position)});
const poser=(e,l)=>{for(const k in l)e.style.setProperty(k,l[k],'important')},oter=(e,l)=>{for(const k of l)e.style.removeProperty(k)};
const PROPS=['height','overflow','display','position','top','left','width','margin','transform','z-index'];
const PROPS_A=['transform','height','min-height','overflow'],APPARTE=document.documentElement,large=()=>APPARTE.clientWidth;

let g=null; // le geste en cours : {la, dir, A, B, x, L, anim}

/* Où se place chaque morceau d'une page. Mesuré une fois, au calme, puis gardé : au départ du doigt il ne reste presque rien à calculer. */
const plans=new Map(),cle=la=>la+'|'+large()+'|'+(document.body.dataset.theme||'');
const frais=la=>{const p=plans.get(cle(la));return p&&Date.now()-p.t<30000};
function plan(la,neuf){
 const k=cle(la);if(!neuf&&plans.has(k))return plans.get(k).filter(o=>!o.e.hidden&&o.e.style.display!=='none');
 const ici=page(),A=visibles(),avant=new Set(A),y=scrollY,bank=document.getElementById('v34-bank');
 // La page actuelle garde sa place pendant la mesure : ses animations ne redémarrent pas.
 for(const e of A)poser(e,{display:getComputedStyle(e).display});
 const haut=A.map(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return {e,h:r.height+parseFloat(s.marginTop)+parseFloat(s.marginBottom)}});
 document.body.dataset.v2Page=la;
 const m=visibles().filter(e=>!avant.has(e)&&e!==bank).map(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);let top=r.top+scrollY;for(const a of haut)if(a.e.compareDocumentPosition(e)&4)top-=a.h;return {e,top,h:r.height,left:r.left,w:r.width,d:s.display,mt:Math.max(0,parseFloat(s.marginTop)||0)}});
 document.body.dataset.v2Page=ici;for(const e of A)oter(e,['display']);
 if(Math.abs(scrollY-y)>1)scrollTo({top:y,behavior:'instant'});
 const debut=(document.querySelector('body>header')?.offsetHeight||0)+(m[0]?.mt||0);
 const p=m.map((o,n)=>({e:o.e,d:o.d,left:o.left,w:o.w,ecart:n?o.top-m[n-1].top-m[n-1].h:debut}));
 // Une page dont un morceau en commun avec la page actuelle manquerait n'est pas gardée.
 p.t=Date.now();if(p.length)plans.set(k,p);return p;
}
/* Loin dans la collection (40 écrans de haut), les cartes déjà passées au-dessus ne sont pas dessinées pendant le mouvement. */
function alleger(){const t=document.getElementById('collection-grid');if(!t||scrollY<1500||!g.A.some(e=>e.contains(t))||g.cartes)return;
 const H=innerHeight,r=t.getBoundingClientRect();g.cartes=[];if(!r.height)return;
 if(r.top<H+60)for(const c of t.children){const b=c.getBoundingClientRect();if(b.height&&b.bottom>-60&&b.top<H+60)g.cartes.push(c)}
 for(const c of g.cartes)c.style.visibility='visible';t.style.visibility='hidden'}
function alourdir(o){if(!o.cartes)return;for(const c of o.cartes)c.style.visibility='';document.getElementById('collection-grid').style.visibility='';o.cartes=null}

/* Pose la page voisine à côté, sans jamais laisser voir l'état intermédiaire. */
function preparer(dir,vers){
 const la=vers||PAGES[PAGES.indexOf(page())+dir],y=g.y??=scrollY;retirerB();g.dir=dir;g.la=la;
 const p=la?plan(la):[];g.A||=visibles();
 for(const e of g.A)e.classList.add('v68-page');document.body.classList.add('v68-glisse');
 for(const o of p){poser(o.e,{display:o.d,position:'absolute',top:y+'px',left:o.left+'px',width:o.w+'px',margin:'0','z-index':'1'});o.e.classList.add('v68-page')}
 const m=p.map(o=>o.e.getBoundingClientRect());let bas=0;
 p.forEach((o,n)=>{const top=bas+o.ecart,r=m[n];bas=top+r.height;const vu=Math.max(0,innerHeight+40-top),l={top:y+(top-(r.top))+'px'};if(Math.abs(r.left-o.left)>.5)l.left=o.left*2-r.left+'px';if(r.height>vu){l.height=vu+'px';l.overflow='clip'}poser(o.e,l)});
 // La page actuelle est coupée juste sous l'écran : son image à déplacer reste petite.
 if(!g.coupe){const h=g.A.map(e=>e.getBoundingClientRect());g.coupe=true;g.A.forEach((e,n)=>{const r=h[n],vu=innerHeight+40-r.top;if(r.height>vu&&vu>0)poser(e,{height:vu+'px','min-height':'0',overflow:'clip'})})}
 g.B=p.map(o=>o.e);alleger();caler(y);
}
const caler=y=>{if(Math.abs(scrollY-y)>1)scrollTo({top:y,behavior:'instant'})}; // la page ne doit jamais bouger en hauteur
function retirerB(){for(const e of g?.B||[]){oter(e,PROPS);e.classList.remove('v68-page')}if(g)g.B=[]}
function nettoyer(){if(!g)return;const y=g.y;stop();retirerB();for(const e of g.A||[]){oter(e,PROPS_A);e.classList.remove('v68-page')}alourdir(g);document.body.classList.remove('v68-glisse');window.v68Vers=null;g=null;if(y!=null)caler(y)}
function stop(){for(const a of g?.anim||[])a.cancel();if(g)g.anim=null}
function placer(x){g.x=x;for(const e of g.A)poser(e,{transform:`translate3d(${x}px,0,0)`});for(const e of g.B)poser(e,{transform:`translate3d(${x+g.dir*g.L}px,0,0)`})}
const marquer=p=>{for(const b of barre.querySelectorAll('[data-v47-page]'))b.dataset.v47Page===p?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current')};

/* Fin du geste : un ressort sans rebond qui repart exactement à la vitesse du doigt. */
function finir(aller,v){
 const but=aller?-g.dir*g.L:0,d0=g.x-but,W=aller?17:19,b=v+W*d0,pas=[],DT=1/60;let t=0,x=d0;
 while(t<.7&&(Math.abs(x)>.5||t===0)){pas.push(x);t+=DT;x=(d0+b*t)*Math.exp(-W*t);if(d0&&Math.sign(x)!==Math.sign(d0))x=0}
 pas.push(0);const moi=g,duree=Math.max(1,(pas.length-1)*DT*1000);g.but=but;g.aller=aller;g.deb=performance.now();g.pas=pas;g.duree=duree;
 window.v68Vers=aller?g.la:null;marquer(aller?g.la:page());
 const jouer=(e,o)=>{oter(e,['transform']);return e.animate(pas.map(p=>({transform:`translate3d(${but+p+o}px,0,0)`})),{duration:duree,easing:'linear',fill:'both'})};
 g.anim=[...g.A.map(e=>jouer(e,0)),...g.B.map(e=>jouer(e,g.dir*g.L))];
 (g.anim[0]?g.anim[0].finished:Promise.resolve()).then(()=>{if(g===moi&&g.anim)terminer()}).catch(()=>{});
}
function terminer(){const {aller,la}=g;if(!aller){nettoyer();return}
 // Tout dans la même image : la page posée à côté devient la page courante au même endroit.
 const enCours=g;g=null;for(const a of enCours.anim||[])a.cancel();
 for(const e of enCours.B){oter(e,PROPS);e.classList.remove('v68-page')}for(const e of enCours.A){oter(e,PROPS_A);e.classList.remove('v68-page')}alourdir(enCours);
 document.body.classList.remove('v68-glisse');window.v68Arrive=true;try{window.v2Navigate(la)}finally{window.v68Arrive=false;window.v68Vers=null}scrollTo({top:0,behavior:'instant'});rechauffer()}
function attraper(){ // le doigt revient pendant l'animation : la page s'arrête sous lui
 const k=Math.min(g.pas.length-1,(performance.now()-g.deb)/g.duree*(g.pas.length-1)),a=Math.floor(k),x=g.but+g.pas[a]+((g.pas[a+1]??0)-g.pas[a])*(k-a);stop();placer(x)}

/* Où le glissement appartient déjà à autre chose */
function pris(c){
 for(let e=c;e&&e!==document.body&&e.nodeType===1;e=e.parentElement){
  if(/^(INPUT|SELECT|TEXTAREA|CANVAS|DIALOG)$/.test(e.tagName)||e.isContentEditable||e.getAttribute('role')==='slider'||e.getAttribute('role')==='dialog')return true;
  const s=getComputedStyle(e);if(s.position==='fixed'||/none|pan-y/.test(s.touchAction))return true;
  if(e.scrollWidth>e.clientWidth+4&&/auto|scroll/.test(s.overflowX))return true}
 return false}
const libre=()=>{try{if(opening)return false}catch(e){}return actif()&&PAGES.includes(page())&&!document.querySelector('dialog[open]')&&!document.querySelector('.v2-drawer.open,.v2-drawer.active,.v2-drawer[aria-hidden=false]')&&!(visualViewport&&visualViewport.scale>1.02)};
const appli=matchMedia('(display-mode:standalone)').matches||navigator.standalone===true;
let d=null;
document.addEventListener('touchstart',e=>{
 if(e.touches.length>1){if(d){const f=d;d=null;if(g&&!g.anim)finir(f.sens?false:!!f.repris,0)}return}
 const t=e.touches[0];
 if(g?.anim){ // on retouche pendant la fin du mouvement
  const but=g.aller;attraper();const reste=Math.abs(g.x-(but?-g.dir*g.L:0));
  if(reste<g.L*.3){g.aller=but;if(but)terminer();else nettoyer()} // presque arrivé : la page est là, on peut tout de suite la faire défiler
  else{d={x:t.clientX,y:t.clientY,base:g.x,sens:'',repris:but,p:[[e.timeStamp,t.clientX]]};return}
 }
 if(g||!libre()||pris(e.target)||!appli&&(t.clientX<18||t.clientX>large()-18))return;
 d={x:t.clientX,y:t.clientY,base:0,sens:'',p:[[e.timeStamp,t.clientX]]};
},{passive:true});
document.addEventListener('touchmove',e=>{
 if(!d)return;const t=e.touches[0],dx=t.clientX-d.x,dy=t.clientY-d.y;
 if(!d.sens){
  // La décision se prend très tôt : passé 10 px, Safari a déjà choisi de faire défiler.
  if(Math.abs(dx)<5&&Math.abs(dy)<5)return;
  if(Math.abs(dx)<Math.abs(dy)||!e.cancelable){const f=d;d=null;if(g&&!g.anim)finir(!!f.repris,0);return}
  d.sens='h';d.x=t.clientX-Math.sign(dx);if(!g){g={L:large(),x:0,A:null,B:[],dir:0};preparer(dx<0?1:-1)}
 }
 if(e.cancelable)e.preventDefault();
 d.p.push([e.timeStamp,t.clientX]);while(d.p.length>2&&e.timeStamp-d.p[0][0]>90)d.p.shift();
 if(calme.matches)return;
 let x=d.base+t.clientX-d.x;const s=x<0?1:-1;if(x&&s!==g.dir&&!d.image){preparer(s)}
 if(!g.la)x=Math.sign(x)*g.L*.3*(1-Math.exp(-Math.abs(x)/(g.L*.55))); // au bout, ça résiste
 d.but=Math.max(-g.L,Math.min(g.L,x));if(!d.image)d.image=requestAnimationFrame(()=>{if(d){d.image=0;if(g&&!g.anim)placer(d.but)}});
},{passive:false});
function lacher(e){
 if(!d)return;const f=d;d=null;if(f.image)cancelAnimationFrame(f.image);if(!g)return;if(!f.sens){if(!g.anim)finir(!!f.repris,0);return}
 const a=f.p[0],z=f.p[f.p.length-1],dt=z[0]-a[0],vieux=e.timeStamp-z[0]>80,v=dt>0&&!vieux?(z[1]-a[1])/dt*1000:0;
 if(calme.matches){const la=g.la,ok=Math.abs(z[1]-f.x)>60;nettoyer();if(la&&ok){window.v2Navigate(la);scrollTo({top:0,behavior:'instant'})}return}
 if(f.but!=null)placer(f.but);
 const vers=-g.dir,avance=g.x*vers,vv=v*vers;
 const aller=!!g.la&&e.type!=='touchcancel'&&(f.p.length<2&&f.repris!=null?f.repris:vv>320||(vv>-200&&avance>g.L*.4));
 finir(aller,g.la?v:0);
}
document.addEventListener('touchend',lacher,{passive:true});document.addEventListener('touchcancel',lacher,{passive:true});

/* Toucher un onglet du bas fait le même mouvement. */
barre.addEventListener('click',e=>{
 const b=e.target.closest('[data-v47-page]');if(!b||e.defaultPrevented)return;const la=b.dataset.v47Page,i=PAGES.indexOf(page()),j=PAGES.indexOf(la);
 if(g){e.stopPropagation();e.preventDefault();return}
 if(i<0||i===j||calme.matches||!libre())return;
 e.stopPropagation();e.preventDefault();g={L:large(),x:0,A:null,B:[],dir:0};preparer(j>i?1:-1,la);
 placer(0);window.v68Vers=la;marquer(la);requestAnimationFrame(()=>{if(g&&!g.anim)finir(true,0)});
},true);
addEventListener('resize',()=>{if(g&&Math.abs(large()-g.L)>2){d=null;const aller=g.anim&&g.aller,la=g.la;nettoyer();if(aller)window.v2Navigate(la)}});

/* Mesure les pages voisines dès que le téléphone ne fait rien. */
let chauffe=0;
function rechauffer(){clearTimeout(chauffe);chauffe=setTimeout(()=>{const i=PAGES.indexOf(page());if(i<0||g||d||document.hidden||!libre()){if(i>=0)rechauffer();return}
 const n=[PAGES[i-1],PAGES[i+1]].find(p=>p&&!frais(p));if(!n)return;(window.requestIdleCallback||(f=>f()))(()=>{if(!g&&!d&&libre()&&page()!==n){plan(n,true);rechauffer()}})},700)}
{const nav=window.v2Navigate;window.v2Navigate=function(...a){const r=nav.apply(this,a);rechauffer();return r}}
rechauffer();
})();
