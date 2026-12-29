/* VACRE 5.9 — Distributeur à assiettes. Il fait tomber une assiette par terre, elle se casse, et c'est tout. */
(function(){
'use strict';
const page=document.getElementById('distributeur');if(!page)return;
const INK='#25282a',CRE='#fbf8ee',H=780,SOL=622,calme=matchMedia('(prefers-reduced-motion:reduce)');
const COLS=[186,268,350],RANGS=[166,264,362,460],R=33,borne=(v,a,b)=>Math.max(a,Math.min(b,v)),hasard=(a,b)=>a+Math.random()*(b-a);
const lire=(k,d)=>{try{const v=JSON.parse(localStorage.getItem('vacre-assiettes-'+k));return v??d}catch(e){return d}},garder=(k,v)=>{try{localStorage.setItem('vacre-assiettes-'+k,JSON.stringify(v))}catch(e){}};
const reg={chute:borne(+lire('chute',62)||0,0,100),attente:borne(+lire('attente',2)||0,0,30),eclats:lire('eclats',true)!==false,son:lire('son',true)!==false};let total=Math.max(0,+lire('total',0)||0);
/* de 10 secondes (une plume) à un dixième de seconde (une enclume) */
const duree=()=>10*Math.pow(.01,reg.chute/100);

const etiq=RANGS.map((y,r)=>COLS.map((x,c)=>`<text x="${x}" y="${y+48}" text-anchor="middle">${'ABCD'[r]}${c+1}</text>`).join('')).join('');
page.innerHTML=`<h2>distributeur à assiettes</h2><p class="d59-mot">Appuie, attends, admire.</p>
<div class="d59-scene"><svg preserveAspectRatio="xMidYMid meet" aria-hidden="true"><defs><pattern id="d59c" width="92" height="46" patternUnits="userSpaceOnUse"><path d="M0 0H92M0 23H92M0 46H92M23 0V23M69 0V23M0 23V46M46 23V46M92 23V46" stroke="#8d7a60" stroke-width="2" opacity=".5"/></pattern></defs>
<rect x="-1500" width="3700" height="${SOL}" fill="#dce6dc"/><rect x="-1500" y="${SOL-96}" width="3700" height="96" fill="#b9cdbd"/><path d="M-1500 ${SOL-96}H2200M-1500 ${SOL}H2200" stroke="${INK}" stroke-width="4"/><rect x="-1500" y="${SOL}" width="3700" height="${H-SOL}" fill="#c9b594"/><rect x="-1500" y="${SOL}" width="3700" height="${H-SOL}" fill="url(#d59c)"/>
<ellipse cx="312" cy="668" rx="214" ry="16" fill="#0003"/>
<g class="d59-machine" stroke="${INK}" stroke-width="5" stroke-linejoin="round"><path d="M138 640h42v26h-42ZM444 640h42v26h-42Z" fill="${INK}"/><rect x="116" y="30" width="392" height="616" rx="22" fill="#3f7fc4"/><path d="M116 98H508" /><path d="M138 30H486a22 22 0 0 1 22 22V98H116V52a22 22 0 0 1 22-22Z" fill="#f3da63"/><text x="312" y="79" text-anchor="middle" stroke="none" fill="${INK}" font-size="40" font-weight="900" letter-spacing="-1.5">assiettes</text>
<rect x="136" y="114" width="264" height="404" rx="12" fill="#1c2b36"/>${RANGS.map(y=>`<path d="M140 ${y+36}H396" stroke="#7d8b91" stroke-width="5"/>`).join('')}<g stroke="none" fill="#c6d0cf" font-size="13" font-weight="800">${etiq}</g>
<rect x="150" y="544" width="236" height="74" rx="12" fill="#2d5f97"/><path d="M160 552H376V600H160Z" fill="#25282a"/><text x="268" y="583" text-anchor="middle" stroke="none" fill="#8fb6dc" font-size="20" font-weight="800">poussez</text>
<rect x="414" y="114" width="80" height="48" rx="8" fill="#16241b"/><text class="d59-ecran" x="454" y="144" text-anchor="middle" stroke="none" fill="#a8e28a" font-size="14" font-weight="800">bonjour</text>
<g fill="${CRE}" stroke-width="3">${[0,1,2,3].map(r=>[0,1,2].map(c=>`<rect x="${417+c*26}" y="${178+r*26}" width="22" height="20" rx="5"/>`).join('')).join('')}</g>
<rect x="426" y="306" width="56" height="62" rx="8" fill="#2d5f97"/><path d="M454 318v28" stroke-width="7" stroke-linecap="round"/><rect x="430" y="386" width="48" height="26" rx="6" fill="${INK}"/><text x="454" y="446" text-anchor="middle" stroke="none" fill="${CRE}" font-size="13" font-weight="800">gratuit</text><path d="M426 474h56M426 486h56M426 498h56" stroke-width="4" stroke-linecap="round"/></g></svg><canvas role="img" aria-label="Un distributeur rempli d’assiettes. Touche une assiette pour la faire tomber."></canvas></div>
<div class="d59-bas"><button type="button" class="d59-go">faire tomber une assiette</button><button type="button" class="d59-net" disabled>nettoyer</button><p class="d59-total" role="status"></p></div>
<div class="d59-reglages p52-cadre"><h3>Réglages</h3>
<label class="d59-r"><span>Vitesse de la chute</span><output data-o="chute"></output><input type="range" data-r="chute" min="0" max="100" step="1"></label>
<label class="d59-r"><span>Temps avant que l’assiette tombe</span><output data-o="attente"></output><input type="range" data-r="attente" min="0" max="30" step="0.5"></label>
<label class="d59-c"><span>Garder les éclats par terre</span><input type="checkbox" data-c="eclats"></label><label class="d59-c"><span>Le bruit</span><input type="checkbox" data-c="son"></label></div>`;
const $=s=>page.querySelector(s),scene=$('.d59-scene'),svg=$('.d59-scene svg'),toile=$('.d59-scene canvas'),g=toile.getContext('2d'),ecran=()=>$('.d59-ecran'),machine=()=>$('.d59-machine');

/* ---------- Les assiettes : six motifs, dessinés une fois, puis découpés en éclats ---------- */
const D=220,feuille=(w,h=w)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const MOTIFS=[(x)=>{anneau(x,88,7,'#3f7fc4');anneau(x,76,2.5,'#3f7fc4')},(x)=>{for(let i=0;i<18;i++){const a=i*Math.PI/9;rond(x,Math.cos(a)*84,Math.sin(a)*84,6,'#d1434d')}},(x)=>{anneau(x,86,14,'#f3da63');anneau(x,77,2,INK)},(x)=>{for(let i=0;i<8;i++){x.save();x.rotate(i*Math.PI/4);x.fillStyle='#4f8a35';x.beginPath();x.ellipse(0,-84,6,13,.7,0,7);x.fill();x.restore()}rond(x,0,0,9,'#d1434d');for(let i=0;i<6;i++){const a=i*Math.PI/3;rond(x,Math.cos(a)*17,Math.sin(a)*17,8,'#f39ab6')}},(x)=>{anneau(x,92,5,'#c9942a')},(x)=>{for(let i=0;i<4;i++)anneau(x,90-i*22,3,'#7e52c2')}];
function rond(x,a,b,r,c){x.fillStyle=c;x.beginPath();x.arc(a,b,r,0,7);x.fill()}function anneau(x,r,l,c){x.strokeStyle=c;x.lineWidth=l;x.beginPath();x.arc(0,0,r,0,7);x.stroke()}
const ASSIETTES=MOTIFS.map(m=>{const c=feuille(D),x=c.getContext('2d');x.translate(D/2,D/2);rond(x,0,0,101,'#fffdf6');rond(x,2,4,68,'#d9d5c6');rond(x,0,0,66,'#fffdf6');m(x);anneau(x,101,7,INK);x.strokeStyle='#ffffffcc';x.lineWidth=6;x.lineCap='round';x.beginPath();x.arc(0,0,58,3.5,4.4);x.stroke();return c});
/* trois façons de se casser : des quartiers cassés en deux, aux bords irréguliers */
const COUPES=[7,9,11].map(n=>{const a=[...Array(n)].map((_,i)=>(i+hasard(-.28,.28))*2*Math.PI/n),m=a.map(()=>hasard(38,62)),o=[];const P=(t,r)=>[Math.cos(t)*r,Math.sin(t)*r];
 for(let i=0;i<n;i++){const j=(i+1)%n,b=a[j]+(j?0:2*Math.PI),c=(a[i]+b)/2,mi=hasard(34,60);o.push([[0,0],P(a[i],m[i]),P(c,mi),P(a[j],m[j])]);o.push([P(a[i],m[i]),P(a[i],112),P(c,114),P(a[j],112),P(a[j],m[j]),P(c,mi)])}return o});
const cache=new Map();
function eclat(a,k,i){const cle=a+'-'+k+'-'+i;if(cache.has(cle))return cache.get(cle);const p=COUPES[k][i],xs=p.map(q=>q[0]),ys=p.map(q=>q[1]),x0=Math.max(-106,Math.min(...xs))-4,y0=Math.max(-106,Math.min(...ys))-4,w=Math.min(106,Math.max(...xs))+4-x0,h=Math.min(106,Math.max(...ys))+4-y0,c=feuille(Math.ceil(w),Math.ceil(h)),x=c.getContext('2d');
 x.translate(-x0,-y0);x.beginPath();p.forEach((q,n)=>n?x.lineTo(...q):x.moveTo(...q));x.closePath();x.save();x.clip();x.drawImage(ASSIETTES[a],-D/2,-D/2);x.restore();x.globalCompositeOperation='source-atop';x.strokeStyle=INK;x.lineWidth=6;x.lineJoin='round';x.stroke();const o={c,x:x0+w/2,y:y0+h/2};cache.set(cle,o);return o}

/* ---------- La scène ---------- */
let ech=1,ox=0,larg=640,dpr=1,cadre=0,avant=0,occupees=0,balai=null,mouv=[],restes=[],fond=feuille(1),fondSale=true,secousse=0;
const nouvelle=()=>({motif:Math.floor(Math.random()*MOTIFS.length),etat:'la',t:0,ne:1,tour:hasard(0,6)}),cases=RANGS.flatMap(y=>COLS.map(x=>({x,y,...nouvelle()}))),chutes=[];
function taille(){const w=scene.clientWidth;if(!w)return;const h=Math.round(Math.min(w*1.22,innerHeight*.74,680));scene.style.height=h+'px';dpr=Math.min(2,devicePixelRatio||1);ech=h/H;larg=w/ech;ox=(larg-624)/2;svg.setAttribute('viewBox',`${-ox} 0 ${larg} ${H}`);for(const c of [toile,fond]){c.width=Math.round(w*dpr);c.height=Math.round(h*dpr)}fondSale=true;if(menage){for(const e of restes)ranger(e);if(!menage.pelle.tenu)poserPelle()}peindre()}
const base=x=>x.setTransform(ech*dpr,0,0,ech*dpr,ox*ech*dpr,0);
function piece(x,e){x.save();x.translate(e.x,e.y-e.z);x.rotate(e.a);x.scale(e.s,e.s*e.plat);x.drawImage(e.i.c,-e.i.c.width/2,-e.i.c.height/2);x.restore()}
function peindreFond(){const x=fond.getContext('2d');x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,fond.width,fond.height);base(x);for(const e of restes)piece(x,e);fondSale=false}
function assiette(x,m,a,b,s,r=0,ap=1){x.save();x.translate(a,b);x.rotate(r);x.scale(s,s*ap);x.drawImage(ASSIETTES[m],-R*1.09,-R*1.09,R*2.18,R*2.18);x.restore()}
function peindre(){
 if(fondSale)peindreFond();g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,toile.width,toile.height);base(g);const dy=secousse>0?Math.sin(secousse*70)*secousse*7:0;
 for(const c of cases){const q=c.etat==='pousse'?c.q:0;if(c.etat!=='vide')assiette(g,c.motif,c.x+(c.etat==='pousse'&&!calme.matches?Math.sin(c.t*38)*.8:0),c.y+dy+q*3,(.86+.2*q)*c.ne);
  g.save();g.translate(c.x,c.y+dy+4);g.rotate(c.tour);g.strokeStyle='#aab4b5';g.lineWidth=4.5;g.lineCap='round';g.beginPath();g.arc(0,0,R+1,.5,5.6);g.stroke();g.restore()}
 g.save();g.setTransform(1,0,0,1,0,0);g.drawImage(fond,0,0);g.restore();
 mouv.sort((a,b)=>a.y-b.y);for(const e of mouv)piece(g,e);
 for(const p of chutes){const q=(p.y-p.y0)/(p.y1-p.y0);g.fillStyle='rgba(0,0,0,'+(.05+.22*q)+')';g.beginPath();g.ellipse(p.x,p.y1+R+4,R*(.5+.7*q),6*(.5+.7*q),0,0,7);g.fill()}
 for(const p of chutes)assiette(g,p.m,p.x+p.dx,p.y,1.1+.12*(p.y-p.y0)/(p.y1-p.y0),p.r);
 if(menage)dessinerMenage();
 if(balai){const b=balai.x;g.save();g.translate(b,H-26);g.rotate(-.12+Math.sin(balai.t*13)*.09);g.lineJoin='round';g.lineCap='round';g.strokeStyle=INK;g.lineWidth=15;g.beginPath();g.moveTo(0,-60);g.lineTo(26,-270);g.stroke();g.strokeStyle='#d6a75c';g.lineWidth=7;g.stroke();g.fillStyle='#efb92f';g.strokeStyle=INK;g.lineWidth=5;g.beginPath();g.moveTo(-26,-64);g.lineTo(26,-64);g.lineTo(46,10);g.lineTo(-40,10);g.closePath();g.fill();g.stroke();g.lineWidth=3;for(const k of [-18,2,22]){g.beginPath();g.moveTo(k*.7,-44);g.lineTo(k,6);g.stroke()}g.fillStyle='#d1434d';g.lineWidth=5;g.beginPath();g.rect(-28,-72,56,18);g.fill();g.stroke();g.restore()}
}
function casser(p){
 const k=Math.floor(Math.random()*COUPES.length),s=R*2.18/D*1.22,sol=p.y1+R;total++;garder('total',total);if(!menage)compter();bruit();navigator.vibrate?.(25);if(!calme.matches)secousse=.28;
 for(let i=0;i<COUPES[k].length;i++){const e=eclat(p.m,k,i),c=Math.cos(p.r),d=Math.sin(p.r),ex=(e.x*c-e.y*d)*s,ey=(e.x*d+e.y*c)*s,y=borne(sol+hasard(-34,48),SOL+34,H-10);mouv.push({i:e,x:p.x+p.dx+ex,y,z:Math.max(1,y-(p.y+ey)),a:p.r,s,plat:1,vx:ex*hasard(3,9)+hasard(-60,60),vz:hasard(90,400)-ey*2,va:hasard(-11,11),bas:hasard(.45,.75),t:0})}
 if(reg.eclats){const trop=restes.length-900;if(trop>0){restes.splice(0,trop);fondSale=true}}
}
function balayer(){if(menage)finir();if(balai||!(restes.length||mouv.length))return;mouv.push(...restes);restes=[];fondSale=true;balai={x:-ox-70,t:0};vivre()}
function pas(dt){
 if(secousse>0)secousse=Math.max(0,secousse-dt);
 for(const c of cases){if(c.ne<1)c.ne=Math.min(1,c.ne+dt*3);
  if(c.etat==='pousse'){c.t+=dt;c.q=c.d?Math.min(1,c.t/c.d):1;c.tour+=dt*(c.d?Math.min(9,Math.PI*2*Math.max(1,Math.round(c.d/1.4))/c.d):0);
   if(c.q>=1){chutes.push({m:c.motif,x:c.x,dx:0,y:c.y+3,y0:c.y+3,y1:borne(SOL+hasard(52,78),0,H-60),t:0,d:duree(),r:0,vr:hasard(-1,1)*.9});sifflet(duree());dire('attention');Object.assign(c,nouvelle(),{etat:'vide',t:0,tour:c.tour});}}
  else if(c.etat==='vide'){c.t+=dt;if(c.t>.45){c.etat='la';c.ne=.2}}}
 for(let i=chutes.length;i--;){const p=chutes[i];p.t+=dt;const q=Math.min(1,p.t/p.d),lent=calme.matches?0:borne((p.d-1.5)/4,0,1);p.y=p.y0+(p.y1-p.y0)*(q*q*(1-lent)+q*lent);p.dx=lent*Math.sin(p.t*2.2)*26*Math.sin(q*Math.PI);p.r=p.vr*q+lent*Math.sin(p.t*2.2+1)*.22;if(q>=1){chutes.splice(i,1);casser(p);occupees--;dire(occupees?'encore':menage?'oups':'merci')}}
 if(balai){balai.t+=dt;balai.x+=dt*(larg/1.5);if(balai.x>larg-ox+90){balai=null;mouv=mouv.filter(e=>e.x<larg-ox+30)}}
 for(let i=mouv.length;i--;){const e=mouv[i];e.t+=dt;if(balai&&e.x<balai.x+34){e.x=balai.x+34+hasard(0,16);e.vx=Math.max(e.vx,60);e.a+=dt*9;continue}
  if(!e.pose){e.vz-=1500*dt;e.z+=e.vz*dt;e.x+=e.vx*dt;e.a+=e.va*dt;if(e.z<=0){e.z=0;if(Math.abs(e.vz)<110){e.pose=true;e.vz=0;e.va=0}else{e.vz*=-.32;e.vx*=.55;e.va*=.5}}e.plat+=(e.bas-e.plat)*Math.min(1,dt*3)}
  else if(!balai){if(reg.eclats){e.z=0;restes.push(e);const x=fond.getContext('2d');base(x);piece(x,e);mouv.splice(i,1)}else if(menage){e.z=0;restes.push(e);fondSale=true;mouv.splice(i,1)}else if(e.t>1.4&&!chutes.length)balayer.attend=true}}
 if(menage)pasMenage(dt);majNet();
 if(balayer.attend){balayer.attend=false;if(!balai&&!reg.eclats)balayer()}
}
const actif=()=>jetes.length||menage?.pelle.vide>0||menage?.fini>0||(menage&&(menage.couv>0&&menage.couv<1||menage.bouge))||secousse>0||chutes.length||mouv.length||balai||cases.some(c=>c.etat!=='la'||c.ne<1);
function vivre(){if(cadre)return;avant=0;cadre=requestAnimationFrame(boucle)}
function boucle(t){cadre=0;const dt=avant?Math.min(.04,(t-avant)/1000):0;avant=t;if(!visible()){avant=0;return}pas(dt);peindre();ronron();if(actif())cadre=requestAnimationFrame(boucle);else avant=0}
const visible=()=>document.body.dataset.v2Page==='distributeur';

/* ---------- Le ménage : on pousse les éclats dans la pelle avec la balayette, puis on vide la pelle dans la poubelle ---------- */
let menage=null,jetes=[],lache=0;const tenus=new Map(),PLEIN=110;
const point=e=>{const b=toile.getBoundingClientRect();return {x:(e.clientX-b.left)/ech-ox,y:(e.clientY-b.top)/ech}};
const gauche=()=>-ox,droite=()=>larg-ox,poub=()=>droite()-64;
function majNet(){const b=$('.d59-net'),n=restes.length+mouv.length;b.disabled=!menage&&(!n||!!balai);b.textContent=menage?'arrêter le ménage':'nettoyer';if(menage&&!menage.fini){const q=n+menage.pelle.c.length+jetes.length,t=menage.pelle.c.length>=PLEIN?'La pelle est pleine, vide-la dans la poubelle.':menage.pelle.c.length&&!n?'Tout est dans la pelle. À la poubelle !':'Encore '+q+(q>1?' éclats':' éclat')+' à ramasser.';if($('.d59-total').textContent!==t)$('.d59-total').textContent=t}}
const ranger=e=>{e.x=borne(e.x,gauche()+16,poub()-54);e.y=borne(e.y,SOL+24,H-24)};
function commencer(){if(balai||menage)return;scene.classList.add('menage');menage={pelle:{x:poub()-140,y:SOL+92,c:[],vide:0,w:0},brosse:{x:gauche()+80,y:SOL+84,pas:0},couv:0,fini:0};for(const e of restes)ranger(e);poserPelle();fondSale=true;$('.d59-mot').textContent='Pousse les éclats dans la pelle avec la balayette, puis vide la pelle dans la poubelle.';dire('ah, enfin');majNet();vivre()}
function finir(){const m=menage;if(!m)return;menage=null;tenus.clear();jetes=[];scene.classList.remove('menage');toile.style.cursor='';for(const e of m.pelle.c){e.x=m.pelle.x+e.rx;e.y=m.pelle.y+e.ry;ranger(e);restes.push(e)}fondSale=true;$('.d59-mot').textContent='Appuie, attends, admire.';compter();majNet();vivre()}
function outil(q){const {pelle:p,brosse:b}=menage,dansB=Math.abs(q.x-b.x-8)<46&&q.y>b.y-112&&q.y<b.y+38,dansP=q.x>p.x-66&&q.x<p.x+100&&Math.abs(q.y-p.y+8)<48;if(p.vide||menage.fini)return dansB?b:null;if(dansB&&dansP)return Math.hypot(q.x-b.x,q.y-b.y+40)<Math.hypot(q.x-p.x-20,q.y-p.y)?b:p;return dansB?b:dansP?p:null}
/* ce qui est sous la pelle quand on la pose glisse devant : il faut la balayette pour le faire monter dessus */
function poserPelle(){const p=menage.pelle;p.y=borne(p.y,SOL+34,H-30);p.x=borne(p.x,gauche()+70,poub()-60);for(const e of restes)if(Math.abs(e.x-p.x)<62&&Math.abs(e.y-p.y)<34){e.x=p.x-62-hasard(2,34);if(e.x<gauche()+16){e.x=p.x+hasard(-40,40);e.y=p.y+(p.y>SOL+80?-1:1)*hasard(38,52)}ranger(e);fondSale=true}}
function bougerOutil(v,x,y){
 const m=menage;if(!m)return;x=borne(x,gauche()-20,droite()+10);
 if(v.o===m.pelle){if(m.pelle.vide)return;v.o.x=x;v.o.y=borne(y,430,H-24);const px=v.o.x-20,py=v.o.y;if(m.pelle.c.length&&Math.abs(px-poub())<74&&py<SOL+96&&py>SOL-170)vider();vivre();return}
 const b=m.brosse,ny=borne(y,SOL+6,H+4),d=Math.hypot(x-b.x,ny-b.y),n=Math.max(1,Math.ceil(d/14)),ux=d?(x-b.x)/d:0,uy=d?(ny-b.y)/d:0;let touche=0;/* quand elle s'éloigne de la pelle, la balayette se lève : on ne redisperse pas tout au retour */
 if(d>.5)b.leve=!m.pelle.tenu&&Math.abs(ux)>.35&&ux*(m.pelle.x-b.x)<0;
 for(let i=0;i<n;i++){b.x+=(x-b.x)/(n-i);b.y+=(ny-b.y)/(n-i);if(!b.leve)touche+=pousser(b,ux,uy)}b.pas+=d*.05;if(touche)frotter();vivre();
}
function pousser(b,ux,uy){
 const p=menage.pelle,RX=48,RY=36;let k=0;
 for(let i=restes.length;i--;){const e=restes[i],dx=(e.x-b.x)/RX,dy=(e.y-b.y)/RY,q=Math.hypot(dx,dy);if(q>=1)continue;k++;const f=(1.02-q);e.x+=(ux*.85+(q?dx/q:0)*.2)*f*RX;e.y+=(uy*.4+(q?dy/q:0)*.12)*f*RY;if(!p.tenu&&Math.abs(p.x-e.x)<210)e.y+=(p.y-e.y)*.16;e.a+=hasard(-.35,.35);ranger(e);
  /* les tout derniers sautent dans la pelle dès qu'on les touche : pas de chasse à la miette */
  if(!p.tenu&&!p.vide&&p.c.length<PLEIN&&(restes.length<=8||e.x>p.x-54&&e.x<p.x+44&&Math.abs(e.y-p.y)<47)){const h=p.c.length;e.rx=hasard(-36,30);e.ry=hasard(-14,12)-h*.13;p.c.push(e);restes.splice(i,1)}}
 if(k)fondSale=true;return k}
function vider(){const p=menage.pelle;p.vide=.9;for(const [id,v] of tenus)if(v.o===p)tenus.delete(id);p.tenu=false;lache=Date.now();p.x=poub()-34;p.y=SOL-46;p.c.forEach((e,i)=>jetes.push({e,x:p.x+e.rx,y:p.y+e.ry,t:-.25-i/p.c.length*.4,v:hasard(-16,16)}));p.c=[];tinter();dire('merci');vivre()}
function pasMenage(dt){
 const m=menage,p=m.pelle;m.bouge=false;const pres=p.vide>0||jetes.length||(p.tenu&&p.c.length&&Math.abs(p.x-poub())<190);m.couv+=((pres?1:0)-m.couv)*Math.min(1,dt*12);if(Math.abs(m.couv-(pres?1:0))<.02)m.couv=pres?1:0;else m.bouge=true;
 if(p.vide>0){p.vide-=dt;p.w=Math.min(1,(.9-p.vide)*5);if(p.vide<=0){p.vide=0;p.w=0;p.x=poub()-140;p.y=SOL+92;poserPelle()}}
 for(let i=jetes.length;i--;){jetes[i].t+=dt;if(jetes[i].t>.38)jetes.splice(i,1)}
 if(m.fini>0){m.fini-=dt;if(m.fini<=0){finir();dire('propre');$('.d59-total').textContent='Tout est propre. Tu peux recommencer.'}}
 else if(!restes.length&&!mouv.length&&!chutes.length&&!p.c.length&&!jetes.length&&!p.vide&&!cases.some(c=>c.etat==='pousse'))m.fini=.7;
}
function trace(f,c,l=5){g.beginPath();f();if(c){g.fillStyle=c;g.fill()}if(l){g.strokeStyle=INK;g.lineWidth=l;g.stroke()}}
function dessinerMenage(){
 const m=menage,p=m.pelle,b=m.brosse,X=poub(),Y=H-30;g.lineJoin='round';g.lineCap='round';
 const ombre=(x,y,a,c)=>{g.fillStyle='rgba(0,0,0,.16)';g.beginPath();g.ellipse(x,y,a,c,0,0,7);g.fill()};
 /* l'intérieur de la poubelle, puis ce qui y tombe, puis son devant */
 ombre(X,Y+2,52,10);trace(()=>g.ellipse(X,Y-116,42,11,0,0,7),INK,5);
 for(const j of jetes){const q=Math.max(0,j.t/.38);if(j.t<0&&p.vide)continue;piece(g,{...j.e,x:j.x+(X+j.v-j.x)*q,y:j.y+(Y-96-j.y)*q*q-Math.sin(q*Math.PI)*26,z:0,a:j.e.a+q*4})}
 trace(()=>{g.moveTo(X-42,Y-116);g.bezierCurveTo(X-40,Y-101,X+40,Y-101,X+42,Y-116);g.lineTo(X+34,Y-4);g.bezierCurveTo(X+20,Y+5,X-20,Y+5,X-34,Y-4);g.closePath()},'#8b979a');trace(()=>{for(const k of [-18,0,18]){g.moveTo(X+k*1.15,Y-92);g.lineTo(X+k,Y-14)}},null,4);
 g.save();g.translate(X+42,Y-120);g.rotate(m.couv*1.35);g.translate(-42,0);trace(()=>{g.moveTo(-48,2);g.bezierCurveTo(-40,-22,40,-22,48,2);g.closePath()},'#aab4b5');trace(()=>{g.moveTo(-11,-17);g.bezierCurveTo(-11,-30,11,-30,11,-17)},null);g.restore();
 /* la pelle */
 if(!p.tenu&&!p.vide)ombre(p.x+4,p.y+27,58,7);
 g.save();g.translate(p.x,p.y);g.translate(48*p.w,0);g.rotate(p.w*-.9);g.translate(-48*p.w,0);
 trace(()=>{g.moveTo(44,-8);g.lineTo(92,-16);g.lineTo(94,-2);g.lineTo(44,8);g.closePath()},'#3f7fc4');trace(()=>{g.moveTo(-58,26);g.lineTo(-52,-24);g.lineTo(40,-28);g.lineTo(48,-18);g.lineTo(48,18);g.lineTo(42,26);g.closePath()},'#5b9bdc');trace(()=>{g.moveTo(-52,-24);g.lineTo(40,-28);g.lineTo(48,-18);g.lineTo(48,18);g.lineTo(42,26);g.lineTo(34,16);g.lineTo(34,-16);g.closePath()},'#2d5f97',4);
 for(const e of p.c)piece(g,{...e,x:e.rx,y:e.ry,z:0});g.restore();
 /* la balayette */
 ombre(b.x,b.y+22,b.leve?34:42,b.leve?5:7);g.save();g.translate(b.x,b.y-(b.leve?14:0));g.rotate(Math.sin(b.pas)*.09);trace(()=>{g.moveTo(4,-26);g.lineTo(22,-98)},null,19);g.strokeStyle='#d1434d';g.lineWidth=10;g.stroke();trace(()=>{g.moveTo(-34,-10);g.lineTo(34,-10);g.lineTo(44,22);g.lineTo(-44,22);g.closePath()},'#efb92f');trace(()=>{for(const k of [-24,-8,8,24]){g.moveTo(k,0);g.lineTo(k*1.22,18)}},null,3);trace(()=>g.roundRect(-38,-28,76,20,8),'#d1434d');g.restore();
}
let dernierFrot=0;
function frotter(){const t=Date.now();if(t-dernierFrot<110||!son())return;dernierFrot=t;const q=ac.currentTime,n=ac.sampleRate*.09|0,b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.sin(i/n*Math.PI);const s=ac.createBufferSource(),f=ac.createBiquadFilter(),v=ac.createGain();s.buffer=b;f.type='bandpass';f.frequency.value=3200;v.gain.value=.12;s.connect(f).connect(v).connect(ac.destination);s.start(q);tinter(1,.012)}
function tinter(n=16,fort=.035){if(!son())return;const t=ac.currentTime;for(let i=0;i<n;i++){const q=t+(n>1?.25+i*.035:0)+hasard(0,.03),o=ac.createOscillator(),w=ac.createGain();o.type='triangle';o.frequency.value=hasard(2200,5600);w.gain.setValueAtTime(fort,q);w.gain.exponentialRampToValueAtTime(.0001,q+.12);o.connect(w).connect(ac.destination);o.start(q);o.stop(q+.14)}}

/* ---------- Le bruit, fabriqué sur place : ronronnement, sifflet, casse ---------- */
let ac=null,moteur=null;
function son(){if(!reg.son)return null;try{ac||=new (window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume();return ac}catch(e){return null}}
function ronron(){const on=reg.son&&visible()&&cases.some(c=>c.etat==='pousse');if(on&&!moteur&&ac){const o=ac.createOscillator(),f=ac.createBiquadFilter(),v=ac.createGain();o.type='sawtooth';o.frequency.value=58;f.type='lowpass';f.frequency.value=260;v.gain.value=.05;o.connect(f).connect(v).connect(ac.destination);o.start();moteur=o}else if(!on&&moteur){moteur.stop();moteur=null}}
function sifflet(d){if(d<.35||!son())return;const t=ac.currentTime,o=ac.createOscillator(),v=ac.createGain();o.type='sine';o.frequency.setValueAtTime(1500,t);o.frequency.exponentialRampToValueAtTime(260,t+d);v.gain.setValueAtTime(.0001,t);v.gain.linearRampToValueAtTime(.05,t+.08);v.gain.setValueAtTime(.05,t+d-.03);v.gain.linearRampToValueAtTime(.0001,t+d);o.connect(v).connect(ac.destination);o.start(t);o.stop(t+d)}
function bruit(){if(!son())return;const t=ac.currentTime,n=ac.sampleRate*.35|0,b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,5);const s=ac.createBufferSource(),f=ac.createBiquadFilter(),v=ac.createGain();s.buffer=b;f.type='highpass';f.frequency.value=1700;v.gain.value=.4;s.connect(f).connect(v).connect(ac.destination);s.start(t);
 for(let i=0;i<13;i++){const q=t+(i<4?0:hasard(.02,.55)),o=ac.createOscillator(),w=ac.createGain();o.type='triangle';o.frequency.value=hasard(1900,6400);w.gain.setValueAtTime(i<4?.09:hasard(.015,.05),q);w.gain.exponentialRampToValueAtTime(.0001,q+hasard(.05,.2));o.connect(w).connect(ac.destination);o.start(q);o.stop(q+.22)}}

/* ---------- Commandes ---------- */
const dire=t=>{const e=ecran();if(e)e.textContent=t};
function compter(){$('.d59-total').textContent=total?total.toLocaleString('fr-FR')+(total>1?' assiettes cassées. Ça n’a servi à rien.':' assiette cassée. Ça n’a servi à rien.'):'Aucune assiette cassée pour l’instant.'}
function demander(c){if(!c||c.etat!=='la')return;son();occupees++;Object.assign(c,{etat:'pousse',t:0,q:0,d:reg.attente,ne:1});dire(reg.attente>=8?'patience':reg.attente?'ça vient':'attention');vivre()}
$('.d59-go').onclick=()=>{const l=cases.filter(c=>c.etat==='la');demander(l[Math.floor(Math.random()*l.length)])};
const sous=e=>{const b=toile.getBoundingClientRect(),x=(e.clientX-b.left)/ech-ox,y=(e.clientY-b.top)/ech;return cases.find(c=>Math.hypot(c.x-x,c.y-y)<44)};
toile.onclick=e=>{if(Date.now()-lache>250)demander(sous(e))};
toile.onpointermove=e=>{const v=tenus.get(e.pointerId);if(v){const q=point(e);bougerOutil(v,q.x+v.dx,q.y+v.dy);return}toile.style.cursor=menage&&outil(point(e))?'grab':sous(e)?'pointer':''};
toile.onpointerdown=e=>{if(!menage||e.button)return;const q=point(e),o=outil(q);if(!o||[...tenus.values()].some(v=>v.o===o))return;son();try{toile.setPointerCapture(e.pointerId)}catch(x){}tenus.set(e.pointerId,{o,dx:o.x-q.x,dy:o.y-q.y});o.tenu=true;toile.style.cursor='grabbing';vivre()};
const lacher=e=>{const v=tenus.get(e.pointerId);if(!v)return;tenus.delete(e.pointerId);v.o.tenu=false;v.o.leve=false;lache=Date.now();if(menage&&v.o===menage.pelle&&!v.o.vide)poserPelle();vivre()};toile.onpointerup=lacher;toile.onpointercancel=lacher;
$('.d59-net').onclick=()=>{menage?finir():commencer()};
const dit=s=>s.toLocaleString('fr-FR',{maximumFractionDigits:s<1?2:1})+' s';
function montrer(){const d=duree();$('[data-o=chute]').textContent=(d>6?'une plume':d>2?'une feuille':d>.9?'tranquille':d>.35?'une assiette':d>.16?'pressée':'une enclume')+', '+dit(d);$('[data-o=attente]').textContent=reg.attente?dit(reg.attente):'tout de suite'}
for(const i of page.querySelectorAll('[data-r]')){i.value=reg[i.dataset.r];i.oninput=()=>{reg[i.dataset.r]=Number(i.value);garder(i.dataset.r,reg[i.dataset.r]);montrer()}}
for(const i of page.querySelectorAll('[data-c]')){i.checked=reg[i.dataset.c];i.onchange=()=>{reg[i.dataset.c]=i.checked;garder(i.dataset.c,i.checked);if(i.dataset.c==='eclats'&&!i.checked)balayer();if(i.dataset.c==='son'){if(i.checked)son();ronron()}}}
const nav=window.v2Navigate;window.v2Navigate=function(...a){const r=nav.apply(this,a);if(visible()){requestAnimationFrame(taille);if(actif())vivre()}else ronron();return r};
new ResizeObserver(()=>{if(visible()&&scene.clientWidth)taille()}).observe(scene);document.addEventListener('visibilitychange',()=>{if(document.hidden&&moteur){moteur.stop();moteur=null}});
montrer();compter();majNet();setTimeout(()=>{if(visible())taille()},300);
})();
