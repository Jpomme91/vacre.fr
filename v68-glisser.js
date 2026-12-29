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

let g=null; // le geste en cours : {ici, la, dir, A, B, x, L, t (touche), anim}

/* Prépare la page voisine, sans jamais laisser voir l'état intermédiaire. */
function preparer(dir){
 const i=PAGES.indexOf(page()),la=PAGES[i+dir],A=g.A||visibles(),y=scrollY;g.A=A;retirerB();g.dir=dir;g.la=la;g.B=[];
 for(const e of A)e.classList.add('v68-page');document.body.classList.add('v68-glisse');
 for(const e of A)if(!e.style.clipPath){const b=e.getBoundingClientRect(),h=Math.max(0,-b.top-40),z=Math.max(0,b.bottom-innerHeight-40);if(h||z)poser(e,{'clip-path':`inset(${h}px -30px ${z}px -30px)`})}
 if(!la)return;
 const ici=page(),avant=new Set(A);
 // La page actuelle garde sa place pendant la mesure : rien à recalculer chez elle, ses animations ne redémarrent pas.
 for(const e of A)poser(e,{display:getComputedStyle(e).display});
 const haut=A.map(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return {e,h:r.height+parseFloat(s.marginTop)+parseFloat(s.marginBottom)}});
 document.body.dataset.v2Page=la;const bank=document.getElementById('v34-bank');
 const B=visibles().filter(e=>!avant.has(e)&&e!==bank);
 const m=B.map(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);let top=r.top+scrollY;for(const a of haut)if(a.e.compareDocumentPosition(e)&4)top-=a.h;return {e,top,left:r.left,w:r.width,d:s.display}});
 if(m.length){const v=(document.querySelector('body>header')?.offsetHeight||0)+Math.max(0,parseFloat(getComputedStyle(m[0].e).marginTop)||0)-m[0].top;for(const o of m)o.top+=v}
 document.body.dataset.v2Page=ici;for(const e of A)oter(e,['display']);
 for(const {e,left,w,top,d} of m)poser(e,{display:d,position:'absolute',top:top+y+'px',left:left+'px',width:w+'px',margin:'0','z-index':'1'});
 for(const {e,top,left} of m){e.classList.add('v68-page');const r=e.getBoundingClientRect(),dy=top-r.top,dx=left-r.left;if(Math.abs(dy)>.5)poser(e,{top:top+y+dy+'px'});if(Math.abs(dx)>.5)poser(e,{left:left+dx+'px'})}
 if(Math.abs(scrollY-y)>1)scrollTo({top:y,behavior:'instant'});
 // On ne dessine que ce qui tient à l'écran : la collection fait 40 écrans de haut.
 const H=innerHeight+40;for(const e of B){const b=e.getBoundingClientRect(),h=Math.max(0,H-(b.top-0));if(b.height>h)poser(e,{height:h+'px',overflow:'clip'})}
 g.B=B;
}
function retirerB(){for(const e of g?.B||[]){oter(e,PROPS);e.classList.remove('v68-page')}if(g)g.B=[]}
function nettoyer(){if(!g)return;stop();retirerB();for(const e of g.A||[]){oter(e,['transform','clip-path']);e.classList.remove('v68-page')}document.body.classList.remove('v68-glisse');g=null}
function stop(){for(const a of g?.anim||[])a.cancel();if(g)g.anim=null}
function placer(x){g.x=x;for(const e of g.A)poser(e,{transform:`translate3d(${x}px,0,0)`});for(const e of g.B)poser(e,{transform:`translate3d(${x+g.dir*g.L}px,0,0)`})}
const marquer=p=>{for(const b of barre.querySelectorAll('[data-v47-page]'))b.dataset.v47Page===p?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current')};

/* Fin du geste : un ressort sans rebond qui repart exactement à la vitesse du doigt. */
function finir(aller,v){
 const but=aller?-g.dir*g.L:0,d0=g.x-but,W=aller?13:16,b=v+W*d0,pas=[],DT=1/60;let t=0,x=d0;
 while(t<.7&&(Math.abs(x)>.4||t===0)){pas.push(x);t+=DT;x=(d0+b*t)*Math.exp(-W*t);if(d0&&Math.sign(x)!==Math.sign(d0))x=0}
 pas.push(0);const moi=g,duree=Math.max(1,(pas.length-1)*DT*1000);g.but=but;g.aller=aller;g.deb=performance.now();g.pas=pas;g.duree=duree;
 marquer(aller?g.la:page());
 const jouer=(e,o)=>{oter(e,['transform']);return e.animate(pas.map(p=>({transform:`translate3d(${but+p+o}px,0,0)`})),{duration:duree,easing:'linear',fill:'both'})};
 g.anim=[...g.A.map(e=>jouer(e,0)),...g.B.map(e=>jouer(e,g.dir*g.L))];
 (g.anim[0]?g.anim[0].finished:Promise.resolve()).then(()=>{if(g===moi&&g.anim)terminer()}).catch(()=>{});
}
function terminer(){const {aller,la}=g;if(!aller){nettoyer();return}
 // Tout dans la même image : la page posée à côté devient la page courante au même endroit.
 const enCours=g;g=null;for(const a of enCours.anim||[])a.cancel();
 for(const e of enCours.B){oter(e,PROPS);e.classList.remove('v68-page')}for(const e of enCours.A){oter(e,['transform','clip-path']);e.classList.remove('v68-page')}
 document.body.classList.remove('v68-glisse');window.v2Navigate(la);scrollTo({top:0,behavior:'instant'})}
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
 if(e.touches.length>1){if(d){d=null;if(g&&!g.anim)finir(false,0)}return}
 const t=e.touches[0];
 if(g){if(g.anim){const but=g.aller;attraper();d={x:t.clientX,y:t.clientY,base:g.x,sens:'h',repris:but,p:[[e.timeStamp,t.clientX]]}}return}
 if(!libre()||pris(e.target)||!appli&&(t.clientX<18||t.clientX>innerWidth-18))return;
 d={x:t.clientX,y:t.clientY,base:0,sens:'',p:[[e.timeStamp,t.clientX]]};
},{passive:true});
document.addEventListener('touchmove',e=>{
 if(!d)return;const t=e.touches[0],dx=t.clientX-d.x,dy=t.clientY-d.y;
 if(!d.sens){
  if(Math.abs(dx)<9&&Math.abs(dy)<9)return;
  if(Math.abs(dx)<Math.abs(dy)*1.3||!e.cancelable){d=null;return}
  d.sens='h';d.x=t.clientX-Math.sign(dx);g={L:innerWidth,x:0,A:null,B:[],dir:0};preparer(dx<0?1:-1);
 }
 if(e.cancelable)e.preventDefault();
 d.p.push([e.timeStamp,t.clientX]);while(d.p.length>2&&e.timeStamp-d.p[0][0]>90)d.p.shift();
 if(calme.matches)return;
 let x=d.base+t.clientX-d.x;const s=x<0?1:-1;if(x&&s!==g.dir&&!d.image){preparer(s)}
 if(!g.la)x=Math.sign(x)*g.L*.3*(1-Math.exp(-Math.abs(x)/(g.L*.55))); // au bout, ça résiste
 d.but=Math.max(-g.L,Math.min(g.L,x));if(!d.image)d.image=requestAnimationFrame(()=>{if(d){d.image=0;if(g&&!g.anim)placer(d.but)}});
},{passive:false});
function lacher(e){
 if(!d)return;const f=d;d=null;if(f.image)cancelAnimationFrame(f.image);if(!f.sens||!g)return;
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
 e.stopPropagation();e.preventDefault();g={L:innerWidth,x:0,A:null,B:[],dir:0};const dir=j>i?1:-1,vrai=PAGES[i+dir];
 if(vrai!==la){const k=i+dir,ancien=PAGES[k];PAGES[k]=la;try{preparer(dir)}finally{PAGES[k]=ancien}}else preparer(dir);
 placer(0);marquer(la);requestAnimationFrame(()=>{if(g&&!g.anim)finir(true,0)});
},true);
addEventListener('resize',()=>{if(g&&Math.abs(innerWidth-g.L)>2){d=null;const aller=g.anim&&g.aller,la=g.la;nettoyer();if(aller)window.v2Navigate(la)}});
})();
