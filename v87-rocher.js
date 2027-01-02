/* Le rocher surprise. Un point brille, un anneau se referme : toucher au bon moment casse la roche, couche après couche, jusqu'au cristal. Le serveur tire les points et rejoue les coups (vacre_87_rocher_*). */
(function(){
'use strict';
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e},al=(a,b)=>a+Math.random()*(b-a),TAU=Math.PI*2,calme=matchMedia('(prefers-reduced-motion:reduce)');
const rpc=async(n,a={})=>{const {data,error}=await supabaseClient.rpc(n,a);if(error)throw error;return data},moi=()=>{try{return currentUser}catch(e){return null}},beau=n=>typeof vacreBotDisplayName==='function'?vacreBotDisplayName(n):n;
const PALIERS=[30,80,130,185,245],NOM=['commune','rare','épique','légendaire','mythique'],COUL=['#aab4bb','#4a9ce8','#4a9ce8','#ac70f0','#ac70f0','#efb92f'],GAR=['aucune garantie','rare garantie','rare garantie, épique probable','épique garantie','épique garantie, légendaire probable','légendaire garantie'],RCOUL={common:'#9aa5ad',rare:'#4a9ce8',epic:'#ac70f0',legendary:'#efb92f',mythic:'#e4505c'},RNOM={common:'commune',rare:'rare',epic:'épique',legendary:'légendaire',mythic:'mythique'};
const T=i=>Math.max(460,740-14*i);
/* Même règle que vacre_87_rocher_score. */
function regle(S){const e={i:0,ap:300,k:0,s:0,d:-100,r:0,n:S.length};
 e.avancer=t=>{let rate=0;while(t>e.ap+T(e.i)+320&&e.i<e.n-1){e.k=0;e.ap+=T(e.i)+480;e.i++;rate++}return rate};
 e.coup=(t,x,y)=>{if(t-e.d<70||t>12000)return null;e.d=t;e.avancer(t);const a=T(e.i),p=S[e.i];
  if(t>=e.ap&&t<=e.ap+a+320&&(x-p[0])**2+(y-p[1])**2<=12100){const ok=Math.abs(t-e.ap-a)<=120,g=ok?14+2*Math.min(e.k,5):6;if(ok)e.k++;e.s+=g;e.ap=t+160;if(e.i<e.n-1)e.i++;return {ok,g,p}}
  let g=0;if(e.r<50){e.s++;e.r++;g=1}e.k>>=1;return {rate:true,g}};return e}
window.v87Regle=(S,C)=>{const e=regle(S);for(const c of C)e.coup(...c);return e.s};

/* ---------- le décor ---------- */
const O=el('div','v87');O.id='v87-rocher';O.hidden=true;O.setAttribute('role','dialog');O.setAttribute('aria-modal','true');O.setAttribute('aria-label','Rocher surprise');
const H=el('div','v87-haut'),titre=el('strong',null,'Rocher surprise'),temps=el('div','v87-temps'),jauge=el('i'),C=el('canvas','v87-toile'),bas=el('div','v87-bas'),ech=el('div','v87-echelle'),gar=el('p','v87-gar'),zone=el('div','v87-zone');temps.append(jauge);H.append(titre,temps);C.tabIndex=0;C.setAttribute('role','button');C.setAttribute('aria-label','Rocher. Touche le point quand l’anneau se referme, ou appuie sur Espace.');
for(let i=0;i<5;i++)ech.append(el('i'));bas.append(gar,ech,zone);O.append(H,C,bas);document.body.append(O);
const g=C.getContext('2d');let L=0,R=1,etat=null,raf=0;
function tailler(){const r=C.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1);L=r.width;C.width=C.height=Math.round(L*d);R=L*d/1000}
addEventListener('resize',()=>{if(!O.hidden)tailler()});

/* Un rocher à facettes : trois couronnes de points, éclairées d'en haut à gauche. */
function rocher(){
 const A=[],M=[],B=[],n=12,m=8;for(let i=0;i<n;i++){const a=i/n*TAU+al(-.1,.1),r=al(355,425);A.push([500+r*Math.cos(a),530+r*.86*Math.sin(a),0])}for(let i=0;i<m;i++){const a=(i+.5)/m*TAU+al(-.14,.14),r=al(215,275);M.push([500+r*Math.cos(a),515+r*.86*Math.sin(a),al(120,185)])}for(let i=0;i<5;i++){const a=i/5*TAU+al(-.2,.2),r=al(85,130);B.push([500+r*Math.cos(a),505+r*.86*Math.sin(a),al(215,265)])}
 const F=[],coudre=(X,Y)=>{let i=0,j=0;while(i<X.length||j<Y.length){const x=X[i%X.length],y=Y[j%Y.length];if(j>=Y.length||(i<X.length&&(i+1)/X.length<=(j+1)/Y.length)){F.push([x,X[(i+1)%X.length],y]);i++}else{F.push([x,Y[(j+1)%Y.length],y]);j++}}};
 coudre(A,M);coudre(M,B);const c=[500+al(-20,20),500+al(-20,20),285];for(let i=0;i<5;i++)F.push([B[i],B[(i+1)%5],c]);
 const LU=[-.45,-.62,.64];return F.map((t,k)=>{const [a,b,c]=t,u=b.map((v,i)=>v-a[i]),v=c.map((w,i)=>w-a[i]);let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];const q=Math.hypot(...n)||1;if(n[2]<0)n=n.map(x=>-x);const l=Math.max(0,(n[0]*LU[0]+n[1]*LU[1]+n[2]*LU[2])/q),x=(a[0]+b[0]+c[0])/3,y=(a[1]+b[1]+c[1])/3;return {t,x,y,l:.2+l*.8,d:Math.hypot(x-500,y-510)+al(-200,200),la:true}}).sort((a,b)=>b.d-a.d)
}
const gris=l=>`rgb(${Math.round(52+l*112)},${Math.round(50+l*104)},${Math.round(60+l*92)})`,mel=(h,k)=>{const n=parseInt(h.slice(1),16),f=v=>Math.max(0,Math.min(255,Math.round(k<1?v*k:v+(255-v)*(k-1))));return `rgb(${f(n>>16)},${f(n>>8&255)},${f(n&255)})`};
const GEM=(()=>{const P=[];for(let i=0;i<8;i++){const a=i/8*TAU-TAU/16;P.push([500+235*Math.cos(a),515+(i<4?265:225)*Math.sin(a)])}const Q=P.map(p=>[500+(p[0]-500)*.5,490+(p[1]-515)*.46]);return {P,Q}})();
function gemme(c,t,k=1){
 g.save();g.translate(500,510);g.scale(k,k);g.translate(-500,-510);const h=g.createRadialGradient(500,510,60,500,510,480);h.addColorStop(0,c+'cc');h.addColorStop(1,c+'00');g.fillStyle=h;g.fillRect(0,0,1000,1000);
 const {P,Q}=GEM,poly=(l,f)=>{g.beginPath();l.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath();g.fillStyle=f;g.fill()},lum=[.62,.5,.6,.78,1.05,1.3,1.42,.95];
 for(let i=0;i<8;i++)poly([P[i],P[(i+1)%8],Q[(i+1)%8],Q[i]],mel(c,lum[i]+.07*Math.sin(t*2+i)));poly(Q,mel(c,1.55));g.globalAlpha=.55;poly([Q[5],Q[6],[500,490],Q[4]],'#fff');g.globalAlpha=1;g.restore()}

function dessiner(now){
 const e=etat;if(!e)return;const dt=Math.min(.05,(now-e.vu)/1000);e.vu=now;const t=now/1000,c=COUL[e.niv];g.setTransform(R,0,0,R,0,0);g.clearRect(0,0,1000,1000);
 e.sec*=Math.pow(.0009,dt);const s=calme.matches?0:e.sec;g.save();g.translate(al(-s,s),al(-s,s));
 g.fillStyle='#0005';g.beginPath();g.ellipse(500,905,330,38,0,0,TAU);g.fill();
 const gk=e.phase==='fin'?e.gonfle=Math.min(1.06,(e.gonfle||.92)+dt*.25):.92+.015*Math.sin(t*3);if(e.phase!=='ouvert')gemme(c,t,gk);
 const ec=1-e.choc*.045;e.choc=Math.max(0,e.choc-dt*7);g.save();g.translate(500,900);g.scale(2-ec,ec);g.translate(-500,-900);g.lineJoin='round';
 for(const f of e.F)if(f.la){g.beginPath();g.moveTo(f.t[0][0],f.t[0][1]);g.lineTo(f.t[1][0],f.t[1][1]);g.lineTo(f.t[2][0],f.t[2][1]);g.closePath();g.fillStyle=g.strokeStyle=gris(f.l);g.lineWidth=3;g.fill();g.stroke()}
 if(e.fis.length){g.lineCap='round';for(const [l,co] of [[15,'#25222b'],[6,c]]){g.strokeStyle=co;g.lineWidth=l;g.beginPath();for(const f of e.fis){g.moveTo(...f[0]);for(const p of f.slice(1))g.lineTo(...p)}g.stroke()}}
 g.restore();
 for(const p of e.P){p.v+=1500*dt;p.x+=p.u*dt;p.y+=p.v*dt;p.a+=p.w*dt;p.z-=dt;g.save();g.translate(p.x,p.y);g.rotate(p.a);g.globalAlpha=Math.min(1,p.z*2.5);g.fillStyle=p.c;g.beginPath();p.f.forEach((q,i)=>i?g.lineTo(...q):g.moveTo(...q));g.closePath();g.fill();g.restore()}e.P=e.P.filter(p=>p.z>0&&p.y<1300);
 if(e.phase==='jeu'){
  const ms=now-e.t0;if(e.j.avancer(ms)&&ms<12000)mot(500,210,'trop tard','#f6efdc');const q=Math.max(0,1-ms/12000);jauge.style.transform='scaleX('+q+')';temps.classList.toggle('fin',q<.25);
  const a=T(e.j.i),d=ms-e.j.ap,p=e.S[e.j.i];if(d>=0&&ms<12000){const r=1-d/a,ok=Math.abs(d-a)<=120,nait=Math.min(1,d/110),rr=74+Math.max(-.12,r)*190;
   g.globalAlpha=nait;g.fillStyle='#fffdf6';g.beginPath();g.arc(...p,54*nait,0,TAU);g.fill();g.lineWidth=10;g.strokeStyle='#25282a';g.beginPath();g.arc(...p,74,0,TAU);g.stroke();g.lineWidth=7;g.strokeStyle=ok?'#7fe0a4':'#fffdf6';g.beginPath();g.arc(...p,74,0,TAU);g.stroke();
   g.lineWidth=ok?18:12;g.strokeStyle=ok?'#7fe0a4':'#f3da63';g.beginPath();g.arc(...p,rr,0,TAU);g.stroke();g.globalAlpha=1}
  if(ms>=12000)finir()}
 g.textAlign='center';g.textBaseline='middle';for(const m of e.M){m.z-=dt;m.y-=90*dt;g.globalAlpha=Math.max(0,Math.min(1,m.z*3));g.font='900 '+m.h+'px Nunito,system-ui';g.lineWidth=14;g.strokeStyle='#25282a';g.strokeText(m.t,m.x,m.y);g.fillStyle=m.c;g.fillText(m.t,m.x,m.y)}g.globalAlpha=1;e.M=e.M.filter(m=>m.z>0);
 g.restore();raf=requestAnimationFrame(dessiner)}
function mot(x,y,t,c,h=58){etat.M.push({x:Math.max(180,Math.min(820,x)),y:y-110,t,c,h,z:.75})}
function eclats(x,y,n,c,f=1){for(let i=0;i<n;i++){const r=al(10,30)*f;etat.P.push({x,y,u:al(-620,620),v:al(-900,-150),a:al(0,6),w:al(-9,9),z:al(.5,1.1),c:c||gris(al(.3,1)),f:[[-r,al(-r,0)],[al(0,r),-r],[r,al(0,r)],[al(-r,0),r]]})}}
function fissure(x,y){for(let k=0;k<2;k++){const l=[[x,y]];let a=al(0,TAU),px=x,py=y;for(let i=0;i<3;i++){a+=al(-.8,.8);px+=al(35,75)*Math.cos(a);py+=al(35,75)*Math.sin(a);if(Math.hypot(px-500,(py-520)*1.1)>320)break;l.push([px,py])}if(l.length>1)etat.fis.push(l)}if(etat.fis.length>46)etat.fis.splice(0,2)}
function niveau(){
 const e=etat,n=PALIERS.filter(p=>e.j.s>=p).length;[...ech.children].forEach((b,i)=>{const a=i?PALIERS[i-1]:0;b.style.setProperty('--v',Math.max(0,Math.min(1,(e.j.s-a)/(PALIERS[i]-a))));b.style.setProperty('--c',COUL[i+1])});
 if(n===e.niv)return;const total=e.F.length,but=n>=5?0:Math.round(total*(1-n*.17));e.niv=n;gar.textContent=GAR[n];gar.style.setProperty('--c',COUL[n]);gar.classList.remove('saut');void gar.offsetWidth;gar.classList.add('saut');
 const par=e.F.filter(f=>f.la);for(const f of par.slice(0,par.length-but)){f.la=false;e.P.push({x:f.x,y:f.y,u:(f.x-500)*al(1.5,3.2),v:al(-900,-300),a:0,w:al(-5,5),z:1.3,c:gris(f.l),f:f.t.map(p=>[p[0]-f.x,p[1]-f.y])})}
 e.fis=e.fis.filter(l=>e.F.some(f=>f.la&&Math.hypot(f.x-l[0][0],f.y-l[0][1])<95));e.sec=34;try{navigator.vibrate?.([50,30,80])}catch(_){}}
function frapper(x,y){
 const e=etat;if(!e||e.phase!=='jeu')return;const t=Math.round(performance.now()-e.t0);if(t<0)return;x=Math.round(x);y=Math.round(y);if(Math.hypot(x-500,(y-520)*1.1)>470)return;const r=e.j.coup(t,x,y);if(!r)return;e.coups.push([t,x,y]);e.choc=1;
 if(r.rate){eclats(x,y,3,null,.7);e.sec=Math.max(e.sec,5)}else if(r.ok){e.parfaits++;eclats(...r.p,14,null,1.2);eclats(...r.p,5,COUL[Math.min(5,e.niv+1)]);fissure(...r.p);e.sec=Math.max(e.sec,20);mot(...r.p,e.j.k>1?'parfait ×'+e.j.k:'parfait','#7fe0a4',58+Math.min(5,e.j.k)*6);try{navigator.vibrate?.(25)}catch(_){}}
 else{eclats(...r.p,7);fissure(...r.p);e.sec=Math.max(e.sec,10);mot(...r.p,'touché','#fffdf6',48)}
 niveau();if(e.j.s>=PALIERS[4])finir()}
C.addEventListener('pointerdown',e=>{if(etat?.phase!=='jeu')return;e.preventDefault();const r=C.getBoundingClientRect();frapper((e.clientX-r.left)/r.width*1000,(e.clientY-r.top)/r.height*1000)});
O.addEventListener('keydown',e=>{e.stopPropagation();if((e.key===' '||e.key==='Enter')&&etat?.phase==='jeu'){e.preventDefault();if(!e.repeat){etat.j.avancer(performance.now()-etat.t0);frapper(...etat.S[etat.j.i])}}});
O.addEventListener('touchmove',e=>{if(etat?.phase==='jeu')e.preventDefault()},{passive:false});

const bouton=(t,f,c)=>{const b=el('button',c,t);b.type='button';b.onclick=f;return b};
function accueil(reste){
 const e=etat;e.phase='attente';gar.textContent='';ech.hidden=true;temps.style.visibility='hidden';jauge.style.transform='';temps.classList.remove('fin');titre.textContent='Un rocher surprise !';
 const go=bouton('casser le rocher',async()=>{go.disabled=plus.disabled=true;go.textContent='…';try{const d=await rpc('vacre_87_rocher_commencer',{p_id:e.id});e.S=d.points;e.j=regle(e.S);e.coups=[];zone.replaceChildren();ech.hidden=false;temps.style.visibility='';titre.textContent='Rocher surprise';gar.textContent=GAR[0];gar.style.setProperty('--c',COUL[0]);niveau();e.t0=performance.now()+700;e.phase='jeu';C.focus({preventScroll:true})}catch(x){go.disabled=plus.disabled=false;go.textContent='réessayer';dit.textContent=x.message}}),
  plus=bouton('plus tard',()=>fermer('tard'),'v87-lien'),dit=el('p','v87-dit','Un point s’allume sur la roche. Touche-le quand l’anneau se referme dessus : plus tu es précis, plus la carte sera rare.');
 zone.replaceChildren(dit,go,plus);if(reste>1)plus.textContent='plus tard ('+reste+' rochers t’attendent)';go.focus({preventScroll:true})}
async function finir(){
 const e=etat;if(e.phase!=='jeu')return;e.phase='fin';temps.style.visibility='hidden';if(e.niv<5)titre.textContent='Temps écoulé';else titre.textContent='Rocher brisé !';
 const envoyer=async()=>{try{const [d]=await Promise.all([rpc('vacre_87_rocher_finir',{p_id:e.id,p_coups:e.coups}),new Promise(r=>setTimeout(r,900))]);if(etat===e)reveler(d)}catch(x){zone.replaceChildren(el('p','v87-dit',x.message),bouton('réessayer',()=>{zone.replaceChildren();envoyer()}),bouton('fermer',()=>fermer('fin'),'v87-lien'))}};envoyer()}
function reveler(d){
 const e=etat,c=RCOUL[d.rarity]||'#efb92f';for(const f of e.F)if(f.la){f.la=false;e.P.push({x:f.x,y:f.y,u:(f.x-500)*al(2,4),v:al(-1100,-400),a:0,w:al(-6,6),z:1.4,c:gris(f.l),f:f.t.map(p=>[p[0]-f.x,p[1]-f.y])})}e.fis=[];eclats(500,500,34,c,1.5);e.sec=40;e.phase='ouvert';try{navigator.vibrate?.([80,40,160])}catch(_){}
 const k=el('button','v87-carte');k.type='button';k.style.setProperty('--c',c);k.append(el('b',null,d.symbol||'✦'),el('strong',null,beau(d.name)),el('small',null,RNOM[d.rarity]||''));k.setAttribute('aria-label',beau(d.name)+', '+RNOM[d.rarity]+', voir sa fiche');k.onclick=()=>{const x=cards.find(y=>y.name===d.name);if(x)v42ShowCardInfo(x)};O.append(k);e.carte=k;
 titre.textContent='Il y avait une '+RNOM[d.rarity]+' dedans !';gar.textContent=e.parfaits?e.parfaits+' coup'+(e.parfaits>1?'s':'')+' parfait'+(e.parfaits>1?'s':''):'Aucun coup parfait, dommage.';gar.style.setProperty('--c','#f6efdc');ech.hidden=true;
 const n=bouton(e.reste>1?'rocher suivant':'continuer',()=>fermer('suite'));zone.replaceChildren(n,el('p','v87-dit','Touche la carte pour lire sa légende.'));n.focus({preventScroll:true});
 Promise.allSettled([window.v23RefreshInventory?.()]).then(()=>window.v24RenderOwn?.())}
let rendre=null;
function fermer(r){cancelAnimationFrame(raf);etat?.carte?.remove();etat=null;O.hidden=true;document.body.classList.remove('v87-ouvert');const f=rendre;rendre=null;f?.(r)}
function jouer(id,reste){return new Promise(res=>{rendre=res;O.hidden=false;document.body.classList.add('v87-ouvert');zone.replaceChildren();for(const b of ech.children)b.style.setProperty('--v',0);tailler();etat={id,reste,phase:'attente',F:rocher(),fis:[],P:[],M:[],niv:0,sec:0,choc:0,parfaits:0,coups:[],vu:performance.now()};accueil(reste);raf=requestAnimationFrame(dessiner)})}
let enJeu=false;
async function suite(l){l=[...new Set((l||[]).filter(Boolean))];if(!moi()||!l.length||enJeu)return;enJeu=true;try{while(l.length){const r=await jouer(l[0],l.length);if(r==='tard')break;l.shift()}}finally{enJeu=false;rappel()}}
window.v87Rochers=suite;window.v36RockQTE=id=>suite([id]);

/* ---------- les rochers mis de côté ---------- */
const R0=el('div','v87-rappel');R0.hidden=true;let attente=[];const txt=el('p'),rb=bouton('casser',()=>suite(attente));R0.append(txt,rb);document.querySelector('#ouvrir .open-inner')?.before(R0);
async function rappel(){const u=moi()?.id;if(!u){R0.hidden=true;return}try{attente=await rpc('vacre_87_rocher_attente')||[]}catch(e){return}if(moi()?.id!==u)return;R0.hidden=!attente.length;txt.textContent=attente.length>1?attente.length+' rochers surprises t’attendent.':'Un rocher surprise t’attend.'}
supabaseClient.auth.onAuthStateChange(()=>setTimeout(rappel,1200));setTimeout(rappel,3000);
})();
