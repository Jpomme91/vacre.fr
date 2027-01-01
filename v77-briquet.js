/* VACRE 7.7 — Plusieurs boosters : on passe le briquet dessus, tout brûle, tout s'ouvre d'un coup.
   Visuel seulement : les cartes sont tirées par le code habituel, une fois les paquets en cendres. */
(function(){
'use strict';
const overlay=document.getElementById('v28-overlay'),porte=document.querySelector('.v49-holder');if(!overlay||!porte||!window.v49Paquet)return;
const calme=matchMedia('(prefers-reduced-motion:reduce)'),R=(a,b)=>a+Math.random()*(b-a),TAU=Math.PI*2;
const phrase=[...overlay.querySelectorAll('p')].find(p=>/GLISSE/.test(p.textContent)),phrase0=phrase?.textContent;
const boite=document.createElement('div');boite.className='v77-feu';boite.hidden=true;
const cv=document.createElement('canvas');cv.tabIndex=0;cv.setAttribute('role','button');
const un=document.createElement('button');un.type='button';un.className='v77-un';un.textContent='les déchirer un par un';boite.append(cv,un);porte.after(boite);
const x=cv.getContext('2d');
let W=0,H=0,D=1,P=[],part=[],actif=false,raf=0,avant=0,t=0,bri=null,prise=false,auto=0,fini=0,n=0,flamme=1;

window.v77Briquet=function(nb){
 fermer();if(nb<2||overlay.classList.contains('v461-gift-mode'))return;
 n=nb;actif=true;boite.hidden=false;overlay.classList.add('v77-mode');document.getElementById('v28-overlay-title').textContent=nb+' boosters';if(phrase)phrase.textContent='Attrape le briquet et passe-le sur les boosters.';
 cv.setAttribute('aria-label','Brûler les '+nb+' boosters avec le briquet');part=[];t=0;auto=0;fini=0;prise=false;un.hidden=false;
 requestAnimationFrame(()=>{if(!actif)return;poser();avant=performance.now();raf=requestAnimationFrame(tour);cv.focus({preventScroll:true})});
};
function fermer(){actif=false;cancelAnimationFrame(raf);boite.hidden=true;overlay.classList.remove('v77-mode');if(phrase)phrase.textContent=phrase0}
un.onclick=()=>{if(fini)return;fermer();document.getElementById('v28-overlay-title').textContent='booster 1 sur '+n};

function poser(){
 W=Math.min(620,boite.clientWidth||innerWidth-48);H=Math.min(W<480?440:420,Math.max(300,innerHeight*.6));D=Math.min(2,devicePixelRatio||1);cv.style.width=W+'px';cv.style.height=H+'px';cv.width=W*D;cv.height=H*D;
 const k=Math.min(n,10),col=k<=3?k:W<480?(k<=4?2:k<=6?3:4):Math.min(5,Math.ceil(k/2)),lig=Math.ceil(k/col),place=H-84,l=Math.min((W-20)/col*.94,(place/lig)*.97*.618,150),h=l/.618,pasX=Math.min((W-l-10)/Math.max(1,col-1),l*1.06),pasY=lig>1?Math.min((place-h)/(lig-1),h*1.04):0;
 const im=window.v49Paquet(Math.round(l*D),Math.round(h*D));P=[];
 for(let i=0;i<k;i++){const r=Math.floor(i/col),dans=Math.min(col,k-r*col),c=i%col;P.push({x:W/2+(c-(dans-1)/2)*pasX+R(-3,3),y:h/2+6+r*pasY+(place-h-pasY*(lig-1))/2*(lig>1?1:.8),a:R(-.06,.06),l,h,im,toile:null,feu:null,r:0,fin:0})}
 bri={x:W/2,y:H-66,cx:W/2,cy:H-66};
}
/* Le contour brûlé : un rond irrégulier qui grandit. */
function tache(g,q,r){g.beginPath();for(let i=0;i<=40;i++){const a=i/40*TAU,b=r*(1+.13*Math.sin(a*3+q.g)+.09*Math.sin(a*7-q.g*2)+.05*Math.sin(a*13+q.g*3));g.lineTo(q.fx+Math.cos(a)*b,q.fy+Math.sin(a)*b)}g.closePath()}
function allumer(q,px,py){if(q.feu)return;const c=Math.cos(-q.a),s=Math.sin(-q.a),dx=px-q.x,dy=py-q.y;q.fx=Math.max(4,Math.min(q.l-4,dx*c-dy*s+q.l/2));q.fy=Math.max(4,Math.min(q.h-4,dx*s+dy*c+q.h/2));q.g=R(0,6);q.feu=t;q.max=Math.max(...[[0,0],[q.l,0],[0,q.h],[q.l,q.h]].map(([a,b])=>Math.hypot(a-q.fx,b-q.fy)))*1.32;q.toile=document.createElement('canvas');q.toile.width=q.im.width;q.toile.height=q.im.height;navigator.vibrate?.(12)}
function dansPaquet(q,px,py){const c=Math.cos(-q.a),s=Math.sin(-q.a),dx=px-q.x,dy=py-q.y;return Math.abs(dx*c-dy*s)<q.l/2+5&&Math.abs(dx*s+dy*c)<q.h/2+5}

/* Le briquet suit le doigt ; sa flamme est au-dessus, pour rester visible. */
const ou=e=>{const r=cv.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]};
cv.addEventListener('pointerdown',e=>{if(!actif||fini)return;e.preventDefault();prise=true;auto=0;try{cv.setPointerCapture(e.pointerId)}catch(_){}[bri.cx,bri.cy]=ou(e)});
cv.addEventListener('pointermove',e=>{if(prise)[bri.cx,bri.cy]=ou(e)});
for(const k of ['pointerup','pointercancel'])cv.addEventListener(k,()=>{prise=false});
boite.addEventListener('keyup',e=>{if(e.key==='Tab')boite.classList.add('clavier')});
cv.addEventListener('keydown',e=>{if(!actif||fini||e.repeat||(e.key!=='Enter'&&e.key!==' '))return;e.preventDefault();auto=t||.01});

function tour(m){
 if(!actif)return;if(overlay.hidden){fermer();return}
 const dt=Math.min(.05,(m-avant)/1000);avant=m;t+=dt;
 if(auto){const k=(t-auto)/1.5;bri.cx=W*(.5+.46*Math.sin(k*9));bri.cy=H*.16+k*H*.7;if(k>1)auto=0}
 const v=1-Math.exp(-dt*26);bri.x+=(bri.cx-bri.x)*v;bri.y+=(bri.cy-bri.y)*v;
 const fx=bri.x,fy=bri.y-44;
 if(prise||auto)for(const q of P)if(!q.feu&&dansPaquet(q,fx,fy))allumer(q,fx,fy);
 let brule=0;
 for(const q of P){if(!q.feu||q.fin)continue;brule++;q.r+=dt*q.l*(calme.matches?3:.55+q.r/q.l*1.5);
  if(q.r>q.l*.75&&!q.passe){q.passe=true;const p=P.filter(o=>!o.feu).sort((a,b)=>Math.hypot(a.x-q.x,a.y-q.y)-Math.hypot(b.x-q.x,b.y-q.y))[0];if(p)allumer(p,q.x,q.y)}
  if(q.r>=q.max)q.fin=t;
  if(!calme.matches)for(let i=0;i<2;i++){const a=R(0,TAU),lx=q.fx+Math.cos(a)*q.r,ly=q.fy+Math.sin(a)*q.r;if(lx<0||ly<0||lx>q.l||ly>q.h)continue;part.push({x:q.x+lx-q.l/2,y:q.y+ly-q.h/2,vx:R(-12,12),vy:R(-95,-40),t:0,d:R(.45,.95),r:R(5,11),c:0});if(Math.random()<.25)part.push({x:q.x+lx-q.l/2,y:q.y+ly-q.h/2,vx:R(-34,34),vy:R(-120,-40),t:0,d:R(1,1.9),r:R(1,2.4),c:1})}}
 if((prise||auto||Math.random()<.4)&&!calme.matches)part.push({x:fx+R(-2,2),y:fy-6,vx:R(-5,5),vy:R(-45,-20),t:0,d:.4,r:R(3,5),c:0});
 if(part.length>260)part.splice(0,part.length-260);
 for(const p of part){p.t+=dt/p.d;p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.c)p.vx+=Math.sin(t*9+p.r*9)*50*dt}part=part.filter(p=>p.t<1);
 if(!fini&&P.length&&P.every(q=>q.fin)){fini=t;un.hidden=true;prise=false}
 dessin();
 if(fini&&t-fini>(calme.matches?.1:.55)){actif=false;window.v77Direct=true;window.v49Partir();setTimeout(fermer,520);return}
 raf=requestAnimationFrame(tour);
}
function rondRect(a,b,l,h,r,f){x.fillStyle=f;x.beginPath();x.roundRect(a,b,l,h,r);x.fill()}
function dessin(){
 x.setTransform(D,0,0,D,0,0);x.clearRect(0,0,W,H);
 for(const q of P){x.save();x.translate(q.x,q.y);x.rotate(q.a);
  // les cartes attendent dessous
  if(q.feu){const g=Math.min(1,(t-q.feu)*2)*(fini?Math.max(0,1-(t-fini)*1.6):1);x.globalAlpha=g;const l=q.l*.8,h=q.h*.8;for(let i=2;i>=0;i--){rondRect(-l/2+i*2,-h/2-i*3,l,h,7,'#f3da63');rondRect(-l/2+4+i*2,-h/2+4-i*3,l-8,h-8,4,'#25282a')}x.strokeStyle='#f3da63';x.lineWidth=q.l*.06;x.lineCap=x.lineJoin='round';x.beginPath();x.moveTo(-l*.2,-h*.15-2);x.lineTo(0,h*.14);x.lineTo(l*.2,-h*.15-2);x.stroke();x.globalAlpha=1}
  if(!q.feu){x.shadowColor='#0008';x.shadowBlur=14;x.shadowOffsetY=7;x.drawImage(q.im,-q.l/2,-q.h/2,q.l,q.h)}
  else if(!q.fin){const g=q.toile.getContext('2d'),k=q.im.width/q.l;g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-over';g.clearRect(0,0,q.toile.width,q.toile.height);g.drawImage(q.im,0,0);g.setTransform(k,0,0,k,0,0);g.globalCompositeOperation='source-atop';
   for(const [e,c] of [[15,'#5a3a1288'],[9,'#2a1a0ddd'],[4.5,'#ff8a1f'],[2,'#ffe9a0']]){tache(g,q,q.r+e);g.fillStyle=c;g.fill()}g.globalCompositeOperation='destination-out';tache(g,q,q.r);g.fill();x.drawImage(q.toile,-q.l/2,-q.h/2,q.l,q.h)}
  x.restore()}
 x.globalCompositeOperation='lighter';
 for(const p of part){if(p.c){x.fillStyle=`rgba(255,${150+80*(1-p.t)|0},60,${1-p.t})`;x.beginPath();x.arc(p.x,p.y,p.r,0,TAU);x.fill()}else{const r=p.r*(1-p.t*.7),g=x.createRadialGradient(p.x,p.y,0,p.x,p.y,r*1.5);g.addColorStop(0,`rgba(255,${210-90*p.t|0},${110-90*p.t|0},${.55*(1-p.t)})`);g.addColorStop(1,'rgba(255,90,10,0)');x.fillStyle=g;x.beginPath();x.arc(p.x,p.y,r*1.5,0,TAU);x.fill()}}
 if(fini){const a=Math.sin(Math.min(1,(t-fini)/.55)*Math.PI/2),g=x.createRadialGradient(W/2,H*.45,0,W/2,H*.45,W*.7);g.addColorStop(0,`rgba(255,250,232,${a})`);g.addColorStop(.6,`rgba(246,205,82,${a*.6})`);g.addColorStop(1,'rgba(246,205,82,0)');x.fillStyle=g;x.fillRect(0,0,W,H)}
 x.globalCompositeOperation='source-over';if(!fini)briquet(bri.x,bri.y);
}
function briquet(a,b){
 const s=calme.matches?0:Math.sin(t*23)*1.3+Math.sin(t*37)*.8,h=(prise||auto?30:23)+s*1.6;
 x.save();x.translate(a,b);x.rotate(prise?Math.max(-.3,Math.min(.3,(bri.cx-bri.x)*.006)):-.08);
 // flamme
 x.save();x.translate(0,-33);const f=(l,y,c)=>{x.fillStyle=c;x.beginPath();x.moveTo(0,2);x.bezierCurveTo(-l,0,-l*.75,-y*.55,s*.6,-y);x.bezierCurveTo(l*.75,-y*.5,l,0,0,2);x.fill()};x.shadowColor='#ffae2b';x.shadowBlur=18;f(9,h,'#ff9a24');x.shadowBlur=0;f(6,h*.72,'#ffd34d');f(3.2,h*.4,'#fff6cf');x.restore();
 x.lineJoin='round';x.strokeStyle='#25282a';x.lineWidth=3;
 // tête en métal, molette, gâchette
 x.fillStyle='#c6ccd0';x.beginPath();x.roundRect(-13,-32,20,20,3);x.fill();x.stroke();x.fillStyle='#8a9298';for(const k of [-8,-3,2])x.fillRect(k-1,-27,2,10);
 x.fillStyle='#d8434e';x.beginPath();x.roundRect(7,-22,11,9,3);x.fill();x.stroke();x.fillStyle='#6d757b';x.beginPath();x.arc(9,-28,5.5,0,TAU);x.fill();x.stroke();
 // corps transparent avec le gaz qui bouge
 x.fillStyle='#e0524f';x.beginPath();x.roundRect(-15,-13,32,62,6);x.fill();x.save();x.clip();x.fillStyle='#b9343d';x.beginPath();const y0=8+(prise?(bri.cx-bri.x)*.08:0),y1=8-(prise?(bri.cx-bri.x)*.08:0);x.moveTo(-15,y0);x.lineTo(17,y1);x.lineTo(17,50);x.lineTo(-15,50);x.fill();x.fillStyle='#ffffff55';x.fillRect(-10,-9,5,54);x.restore();x.beginPath();x.roundRect(-15,-13,32,62,6);x.stroke();
 x.fillStyle='#f3da63';x.beginPath();x.moveTo(-5,16);x.lineTo(2,34);x.lineTo(9,16);x.lineWidth=4.5;x.strokeStyle='#f3da63';x.lineCap='round';x.stroke();
 x.restore();
}
addEventListener('resize',()=>{if(actif&&!P.some(q=>q.feu))poser()});
window.v77Feu={get etat(){return {actif,n,paquets:P.map(q=>({x:q.x,y:q.y,feu:!!q.feu,fin:!!q.fin})),W,H}}};
})();
