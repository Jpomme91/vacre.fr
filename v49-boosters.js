/* VACRE 4.9 — Ouverture des boosters : paquet à déchirer et révélation selon la rareté.
   Visuel seulement : les cartes sont toujours tirées par le code existant, avant l'animation. */
(function(){
'use strict';
const $=id=>document.getElementById(id),TAU=Math.PI*2,rnd=(a,b)=>a+Math.random()*(b-a),clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),smooth=t=>{t=clamp(t);return t*t*(3-2*t)},rgba=(c,a=1)=>`rgba(${c[0]|0},${c[1]|0},${c[2]|0},${a})`;
const calm=matchMedia('(prefers-reduced-motion:reduce)');
const overlay=$('v28-overlay'),stack=$('v33-pack-stack'),oldRip=window.v28Rip,oldIntro=window.v28PackIntro;
if(!overlay||!stack||typeof oldRip!=='function'||typeof oldIntro!=='function'||typeof window.revealCard!=='function')return;
const CREAM=[255,250,232],GOLD=[246,205,82];
const TIERS={
 common:{c:[176,186,194],wait:240,show:560,p:12},rare:{c:[74,156,232],wait:460,show:780,p:28},epic:{c:[172,112,240],wait:900,show:1050,p:52},
 legendary:{c:[250,196,58],wait:1750,show:2000,p:110,big:1},mythic:{c:[240,72,86],wait:2600,show:2900,p:170,big:2},special:{c:[92,214,150],wait:900,show:1300,p:60,big:1}
};

const style=document.createElement('style');style.textContent=`
#v28-overlay:not(.v461-gift-mode) #v33-pack-stack{display:none!important}
#v28-overlay:is(.v461-gift-mode,.v461-gift-result-mode) #v49-tear{display:none!important}
#v49-tear{display:block;width:min(340px,86vw);aspect-ratio:34/43;max-height:62vh;margin:4px auto;padding:0;border:0!important;background:none!important;box-shadow:none!important;cursor:grab;touch-action:none;-webkit-tap-highlight-color:transparent;border-radius:18px}
#v49-tear:active{cursor:grabbing}#v49-tear:focus-visible{outline:3px solid #f3da63;outline-offset:4px}#v49-tear{position:relative;overflow:visible!important}#v49-tear canvas{position:absolute;left:0;bottom:0;width:100%;height:120.93%;pointer-events:none}
.v49-all{display:block;margin:10px auto 0;min-height:44px;padding:9px 20px;border:0;border-radius:12px;background:var(--fond-jaune);color:var(--encre);font:800 16px Nunito,system-ui,sans-serif;cursor:pointer}.v49-all[hidden],.v461-gift-mode .v49-all,.v461-gift-result-mode .v49-all{display:none!important}
#v28-overlay.v49-leave{opacity:0;transition:opacity .4s ease-in}
#reveal-stage.v49{position:relative!important;display:block!important;height:470px!important;min-height:0!important;padding:0!important;overflow:hidden!important;background:#15181a!important;border-radius:22px!important;animation:none!important;perspective:1100px;touch-action:pan-y}
#reveal-stage.v49>canvas{position:absolute;inset:0;width:100%;height:100%}
.v49-slot{position:absolute;left:50%;top:50%;width:206px;height:300px;margin:-164px 0 0 -103px;transform-style:preserve-3d;will-change:transform}
.v49-card{width:100%;height:100%;position:relative;transform-style:preserve-3d;transform:rotateY(180deg);transition:transform .62s cubic-bezier(.2,.75,.2,1.12)}
.v49-slot.revealed .v49-card{transform:none}
.v49-slot.v49-in{animation:v49-in .42s cubic-bezier(.15,.8,.3,1) both}
.v49-face{position:absolute;inset:0;border-radius:16px;backface-visibility:hidden;-webkit-backface-visibility:hidden;overflow:hidden;box-sizing:border-box}
.v49-back{transform:rotateY(180deg);background:var(--fond-jaune);border:7px solid #25282a;display:grid;place-items:center}
.v49-back:before{content:"";position:absolute;inset:9px;border:2px solid #25282a;border-radius:7px;background:repeating-linear-gradient(45deg,#25282a14 0 8px,transparent 8px 16px)}
.v49-back img{width:176px;position:relative;left:7px;top:3px;clip-path:circle(36.6% at 45.6% 48.2%)}
.v49-front{background:#fbf8ee;border:7px solid var(--v49);color:var(--encre);display:flex;flex-direction:column;text-align:center;box-shadow:0 0 34px color-mix(in srgb,var(--v49) 60%,transparent)}
.v49-art{flex:1;min-height:0;margin:9px 9px 0;border-radius:8px;display:grid;place-items:center;font-size:74px;line-height:1;position:relative;overflow:hidden;color:#fffdf6;background:radial-gradient(circle at 50% 45%,color-mix(in srgb,var(--v49) 78%,#fff) 0,var(--v49) 38%,color-mix(in srgb,var(--v49) 38%,#15181a) 100%)}
.v49-art:before{content:"";position:absolute;inset:-60%;background:repeating-conic-gradient(#ffffff26 0 9deg,transparent 9deg 24deg)}
.v49-big .v49-art:before{animation:v49-turn 22s linear infinite}
.v49-art span{position:relative;text-shadow:0 4px 12px #0007}
.v49-name{font-size:17px;font-weight:900;line-height:1.15;padding:10px 10px 3px;overflow-wrap:anywhere}
.v49-rarity{font-size:14px;font-weight:800;padding:0 8px 11px;color:color-mix(in srgb,var(--v49) 55%,#25282a);text-transform:lowercase}
.v49-shine{position:absolute;inset:0;pointer-events:none;background:linear-gradient(112deg,transparent 38%,#fff8 48%,#fffb 51%,transparent 62%);background-size:300% 100%;background-position:130% 0;mix-blend-mode:soft-light}
.revealed .v49-shine{animation:v49-shine 1.1s .28s ease-out both}.v49-big.revealed .v49-shine{animation:v49-shine 2.3s .28s ease-in-out infinite}
.v49-nav{position:absolute;top:50%;width:52px;height:64px;margin-top:-46px;z-index:5;padding:0!important;border:0!important;border-radius:16px!important;background:#fbf8ee!important;color:var(--encre)!important;display:grid;place-items:center;cursor:pointer}.v49-nav svg{width:28px;height:28px}.v49-nav:disabled{opacity:.22!important;cursor:default!important}.v49-prev{left:max(12px,calc(50% - 215px))}.v49-next{right:max(12px,calc(50% - 215px));background:var(--fond-jaune)!important}
.v49-pips i.v49-here{box-shadow:0 0 0 2px #fbf8ee}#v28-next{display:none!important}
@media(max-width:480px){.v49-nav{width:44px;height:58px}.v49-prev{left:7px}.v49-next{right:7px}}
.v49-pips{position:absolute;left:18px;right:18px;bottom:16px;height:7px;display:flex;gap:3px;z-index:3}.v49-pips.v49-many{gap:0}
.v49-pips i{flex:1;min-width:0;background:#ffffff24;border-radius:4px;transition:background .3s}
#reveal-stage.v49 .v23-new{position:absolute!important;inset:22px auto auto 50%!important;z-index:6;margin:0!important;background:var(--fond-jaune)!important;color:var(--encre)!important;border:0!important;border-radius:12px!important;padding:8px 16px!important;font-size:16px!important;font-weight:900!important;text-transform:lowercase;letter-spacing:0!important;transform:translateX(-50%);animation:v49-new .4s cubic-bezier(.2,.9,.3,1.3) both!important}
#reveal-stage.v463-results-active .result-card{animation:v49-pop .38s cubic-bezier(.2,.8,.3,1.1) both}
${Array.from({length:12},(_,i)=>`#reveal-stage.v463-results-active .result-card:nth-child(${i+1}){animation-delay:${i*45}ms}`).join('')}
@keyframes v49-in{from{transform:translateY(330px) rotate(9deg) scale(.72)}to{transform:none}}
@keyframes v49-turn{to{transform:rotate(360deg)}}
@keyframes v49-shine{from{background-position:130% 0}to{background-position:-60% 0}}
@keyframes v49-new{from{transform:translateX(-50%) scale(.3);opacity:0}to{transform:translateX(-50%);opacity:1}}
@keyframes v49-pop{from{transform:translateY(18px) scale(.86);opacity:0}}
@media(max-width:480px){#reveal-stage.v49{height:430px!important}.v49-slot{width:190px;height:278px;margin:-154px 0 0 -95px}}
@media(prefers-reduced-motion:reduce){.v49-slot,.v49-card,.v49-shine,.v49-art:before,#reveal-stage .result-card{animation:none!important;transition:none!important}}
`;document.head.append(style);

/* ================= 1. Le paquet à déchirer ================= */
const btn=document.createElement('button');btn.type='button';btn.id='v49-tear';btn.setAttribute('aria-label','Déchirer le booster');
const cv=document.createElement('canvas');cv.width=1020;cv.height=1560;btn.append(cv);const holder=document.createElement('div');holder.className='v49-holder';holder.append(btn);const allBtn=document.createElement('button');allBtn.type='button';allBtn.className='v49-all';allBtn.textContent='tout déchirer';allBtn.hidden=true;holder.append(allBtn);stack.after(holder);let left=1,auto=false;const g=cv.getContext('2d');
const logo=new Image();logo.src='vacre-logo-45.svg';
const PX=65,PY=42,PW=210,PH=340,CUT=80; // paquet dans un repère 340 × 430
let count=1,tear=0,goal=0,mode='idle',mt=0,bits=[],raf=0,last=0,t=0,startX=0,moved=0,dragged=false,tilt=0;

window.v28PackIntro=function(title,n=1){count=Math.max(1,Number(n)||1);left=count;auto=false;tear=goal=mt=0;bits=[];mode='idle';dragged=false;btn.disabled=false;overlay.classList.remove('v49-leave');const r=oldIntro(title,n);label();window.v77Briquet?.(count,overlay);if(!raf){last=performance.now();raf=requestAnimationFrame(loop)}return r};
/* Le briquet (v77-briquet.js) : un paquet dessiné à plat, et la sortie une fois tout brûlé. */
window.v49Partir=()=>{overlay.classList.add('v49-leave');oldRip()};
window.v49Paquet=(l,h)=>{const g0=[left,tear,mode,tilt,t,bits];left=1;tear=0;mode='plat';tilt=0;t=0;bits=[];drawPack();[left,tear,mode,tilt,t,bits]=g0;const c=document.createElement('canvas');c.width=l;c.height=h;c.getContext('2d').drawImage(cv,(PX-6)*3,(PY-2)*3+270,(PW+12)*3,(PH+4)*3,0,0,l,h);return c};
window.v28Rip=function(){if(overlay.classList.contains('v461-gift-mode'))return oldRip();finish()};
function label(){allBtn.hidden=left<2||auto||overlay.classList.contains('v461-gift-mode');if(count>1&&!overlay.classList.contains('v461-gift-mode'))$('v28-overlay-title').textContent='booster '+(count-left+1)+' sur '+count}
function nextPack(){left--;tear=goal=mt=0;mode='idle';dragged=false;btn.disabled=false;label();if(auto)finish()}
allBtn.addEventListener('click',()=>{auto=true;label();if(mode==='idle')finish()});
function finish(){if(mode==='rip'||mode==='gone')return;mode='rip';btn.disabled=true}
const at=e=>{const r=btn.getBoundingClientRect();return (e.clientX-r.left)/r.width*340};
btn.addEventListener('pointerdown',e=>{if(mode!=='idle')return;mode='drag';startX=at(e);moved=0;dragged=false;try{btn.setPointerCapture(e.pointerId)}catch(_){}});
btn.addEventListener('pointermove',e=>{if(mode!=='drag')return;const x=at(e);moved=Math.max(moved,Math.abs(x-startX));if(moved>8)dragged=true;goal=dragged?clamp(Math.max(goal,(x-Math.max(PX,Math.min(startX,PX+90)))/(PW-20)),0,1):0;if(goal>.86)finish()});
const release=()=>{if(mode!=='drag')return;if(dragged&&goal<.3){goal=0;mode='idle'}else if(dragged)finish();else mode='idle'};
btn.addEventListener('pointerup',release);btn.addEventListener('pointercancel',()=>{if(mode==='drag'){goal=0;mode='idle'}});
btn.addEventListener('click',()=>{if(mode==='idle'&&!dragged)finish();dragged=false});

const edge=x=>Math.sin(x*.55)*1.7+Math.sin(x*1.37+1)*1.3; // bord de déchirure irrégulier
function outline(top,bottom,x1=PX+PW,torn=false,x0=PX){ // contour avec dents en haut/bas
 g.beginPath();const N=26;
 if(torn){g.moveTo(x0,top+edge(x0));for(let x=x0;x<=x1;x+=3)g.lineTo(x,top+edge(x));g.lineTo(x1,top+edge(x1))}else{g.moveTo(x0,top+4);for(let i=0;i<N;i++){const a=x0+(x1-x0)*(i+.5)/N,b=x0+(x1-x0)*(i+1)/N;g.lineTo(a,top);g.lineTo(b,top+4)}}
 if(bottom===PY+PH){g.bezierCurveTo(x1+5,top+90,x1+5,bottom-90,x1,bottom-4);for(let i=N;i>0;i--){g.lineTo(x0+(x1-x0)*(i-.5)/N,bottom);g.lineTo(x0+(x1-x0)*(i-1)/N,bottom-4)}g.bezierCurveTo(x0-5,bottom-90,x0-5,top+90,x0,top+4)}
 else{for(let x=x1;x>=x0;x-=3)g.lineTo(x,bottom+edge(x));g.lineTo(x0,bottom+edge(x0))}
 g.closePath();
}
function foil(shift=0){const f=g.createLinearGradient(PX,PY,PX+PW,PY+70);f.addColorStop(0,'#d7b234');f.addColorStop(.16,'#f7e27c');f.addColorStop(.42,'#f3d64f');f.addColorStop(.62,'#fdf0a8');f.addColorStop(.78,'#efcd45');f.addColorStop(1,'#c69d24');g.fillStyle=f;g.fill()}
function crimp(y,h){g.strokeStyle='#8f6f1455';g.lineWidth=1.6;for(let x=PX+5;x<PX+PW;x+=6){g.beginPath();g.moveTo(x,y);g.lineTo(x,y+h);g.stroke()}g.strokeStyle='#fff7c980';g.lineWidth=1;for(let x=PX+7;x<PX+PW;x+=6){g.beginPath();g.moveTo(x,y);g.lineTo(x,y+h);g.stroke()}}
function art(){
 g.save();g.fillStyle='#25282a';g.beginPath();g.moveTo(PX-6,PY+150);g.lineTo(PX+PW+6,PY+112);g.lineTo(PX+PW+6,PY+252);g.lineTo(PX-6,PY+290);g.fill();
 g.translate(PX+PW/2,PY+200);g.save();for(let i=0;i<16;i++){g.rotate(TAU/16);g.fillStyle='#f3da6322';g.beginPath();g.moveTo(0,0);g.lineTo(-9,-66);g.lineTo(9,-66);g.fill()}g.restore();
 if(logo.complete&&logo.naturalWidth){g.save();g.beginPath();g.arc(0,0,52,0,TAU);g.fillStyle='#000';g.fill();g.clip();g.drawImage(logo,-66,-69.5,144.8,144.8);g.restore();g.lineWidth=3;g.strokeStyle='#f3da63';g.beginPath();g.arc(0,0,52,0,TAU);g.stroke()}
 g.textAlign='center';g.fillStyle='#25282a';g.font='900 46px Nunito,system-ui,sans-serif';g.fillText('vacre',0,-86);g.font='800 16px Nunito,system-ui,sans-serif';g.fillText('10 cartes',0,117);g.restore();
 // reflet qui passe
 const s=((t*.32)%1.6)*PW*1.9-PW*.7,l=g.createLinearGradient(PX+s,PY,PX+s+70,PY+34);l.addColorStop(0,'#fff0');l.addColorStop(.5,'#ffffff70');l.addColorStop(1,'#fff0');g.fillStyle=l;g.fillRect(PX-8,PY,PW+16,PH);
}
function drawPack(){
 g.setTransform(3,0,0,3,0,270);g.clearRect(0,-90,340,520);
 const out=mode==='gone'?smooth(mt/.62):0,x=PX+tear*PW;
 g.save();g.translate(170,225);g.rotate(tilt);g.translate(-170,-225+(calm.matches?0:Math.sin(t*1.8)*4)+out*46);
 for(let i=Math.min(left,4)-1;i>0;i--){const s=i%2?1:-1,k=Math.ceil(i/2);g.save();g.translate(170,390);g.rotate(s*k*.11);g.translate(-170,-390);outline(PY,PY+PH);foil();g.fillStyle='#25282a66';g.fill();crimp(PY+6,22);g.restore()}
 // lumière qui s'échappe
 if(tear>.01){g.save();g.globalCompositeOperation='lighter';const h=50+70*tear+30*out,l=g.createLinearGradient(0,CUT-h,0,CUT+8);l.addColorStop(0,rgba(GOLD,0));l.addColorStop(1,rgba(CREAM,.9*(1-out*.35)));g.fillStyle=l;g.beginPath();g.moveTo(PX,CUT+6);g.lineTo(x,CUT+6);g.lineTo(x+h*.22*tear,CUT-h);g.lineTo(PX-h*.22,CUT-h);g.fill();g.restore()}
 // cartes qui montent
 if(tear>.05){for(let i=2;i>=0;i--){const up=(8*tear+out*140)-i*6,y=CUT+22-up;g.save();g.beginPath();g.rect(PX-60,-200,x-PX+60+(out>0?200:0),CUT+215);g.clip();g.fillStyle='#25282a';g.beginPath();g.roundRect(PX+12+i*2,y,PW-24-i*4,240,12);g.fill();g.fillStyle='#f3da63';g.beginPath();g.roundRect(PX+18+i*2,y+6,PW-36-i*4,228,8);g.fill();g.restore()}}
 // corps
 g.save();g.globalAlpha=1-out*.9;outline(CUT,PY+PH,PX+PW,true);g.save();g.shadowColor='#0009';g.shadowBlur=60;g.shadowOffsetY=36;foil();g.restore();g.save();g.clip();art();crimp(PY+PH-28,24);const d=g.createLinearGradient(0,PY+PH-120,0,PY+PH);d.addColorStop(0,'#6b4d0000');d.addColorStop(1,'#6b4d0055');g.fillStyle=d;g.fillRect(PX-8,PY+PH-120,PW+16,120);g.restore();
 if(tear>.01){g.strokeStyle='#fffbe0';g.lineWidth=2;g.beginPath();for(let q=PX;q<=x;q+=3)g.lineTo(q,CUT+edge(q));g.stroke()}g.restore();
 // languette : partie intacte, puis partie arrachée qui se recourbe
 const strip=()=>{outline(PY,CUT);foil();g.save();g.clip();crimp(PY+6,22);g.restore()};
 if(mode==='gone'){g.save();g.globalAlpha=1-smooth(mt/.5);g.translate(PX+PW+mt*330,CUT-mt*190+mt*mt*260);g.rotate(.5+mt*5);g.translate(-PX-PW,-CUT);strip();g.restore()}
 else{if(tear<1){g.save();g.beginPath();g.rect(x,0,400,CUT+6);g.clip();strip();g.restore()}
  if(tear>.01){g.save();g.translate(x,CUT);g.rotate(tear*.62+.05);g.translate(-x,-CUT);g.beginPath();g.rect(PX-10,-40,x-PX+10,CUT+46);g.clip();strip();g.fillStyle='#7a5c1030';g.fillRect(PX-10,PY-4,x-PX+10,60);g.restore()}
  if(tear<.02&&mode!=='plat'){const p=(t*.55)%1.5,hx=PX+10+smooth(p)*(PW-20);g.setLineDash([7,6]);g.strokeStyle='#25282a99';g.lineWidth=1.8;g.beginPath();g.moveTo(PX+6,CUT);g.lineTo(PX+PW-6,CUT);g.stroke();g.setLineDash([]);if(p<1&&!calm.matches){const a=Math.sin(p*Math.PI),h=g.createRadialGradient(hx,CUT,0,hx,CUT,24);h.addColorStop(0,rgba([255,255,255],a));h.addColorStop(1,rgba([255,255,255],0));g.fillStyle=h;g.fillRect(hx-24,CUT-24,48,48)}}}
 g.restore();
 for(const b of bits){g.save();g.globalAlpha=clamp((1-b.t)*2);g.translate(b.x,b.y);g.rotate(b.a);g.scale(1,Math.cos(b.a*2.3));g.fillStyle=b.c;g.fillRect(-b.r,-b.r*.6,b.r*2,b.r*1.2);g.restore()}
 if(mode==='gone'){g.save();g.globalCompositeOperation='lighter';const a=Math.sin(clamp(mt/.55)*Math.PI),r=g.createRadialGradient(170,CUT+20,0,170,CUT+20,230);r.addColorStop(0,rgba(CREAM,a*.95));r.addColorStop(.4,rgba(GOLD,a*.4));r.addColorStop(1,rgba(GOLD,0));g.fillStyle=r;g.fillRect(0,-90,340,520);g.restore()}
 if(left>1&&mode!=='gone'){g.fillStyle='#25282a';g.beginPath();g.roundRect(236,338,62,42,14);g.fill();g.strokeStyle='#f3da63';g.lineWidth=3;g.stroke();g.fillStyle='#f3da63';g.font='900 22px Nunito,system-ui,sans-serif';g.textAlign='center';g.fillText('×'+left,267,367)}
}
function loop(now){
 raf=0;if(overlay.hidden){return}const dt=Math.min(.05,(now-last)/1000);last=now;t+=dt;
 if(mode==='rip')goal=Math.min(1.02,goal+dt*(auto?5:2.7));
 const before=tear;tear+=(goal-tear)*(1-Math.exp(-dt*(mode==='rip'?26:18)));if(goal===0&&tear<.004)tear=0;
 if(tear>before+.002&&!calm.matches)for(let i=0;i<2;i++)bits.push({x:PX+tear*PW,y:CUT,vx:rnd(-50,90),vy:rnd(-150,-30),a:rnd(0,6),w:rnd(-9,9),r:rnd(1.5,4),t:0,c:['#fdf0a8','#f3d64f','#fffbe0'][i]||'#fff'});
 if(mode==='rip'&&tear>.985){mode='gone';mt=0;tear=1;if(!calm.matches)for(let i=0;i<46;i++)bits.push({x:rnd(PX,PX+PW),y:CUT,vx:rnd(-190,190),vy:rnd(-330,-60),a:rnd(0,6),w:rnd(-12,12),r:rnd(1.6,4.6),t:0,c:['#fdf0a8','#f3d64f','#fffbe0','#25282a'][i%4]});setTimeout(()=>{if(overlay.hidden)return;if(left>1)nextPack();else{overlay.classList.add('v49-leave');oldRip()}},left>1?(auto?300:520):330)}
 if(mode==='gone')mt+=dt;
 tilt+=((mode==='drag'?.03*(goal-.3):0)-tilt)*(1-Math.exp(-dt*8));
 for(const b of bits){b.t+=dt/1.1;b.vy+=420*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.a+=b.w*dt}bits=bits.filter(b=>b.t<1);
 drawPack();raf=requestAnimationFrame(loop);
}

/* ================= 2. La révélation ================= */
let fx=null;
function scene(stage,total){
 if(fx&&fx.canvas.isConnected&&fx.canvas.parentElement===stage&&fx.total===total)return fx;
 stage.replaceChildren();
 const arrow=(cls,nom,d)=>{const b=document.createElement('button');b.type='button';b.className='v49-nav '+cls;b.setAttribute('aria-label',nom);b.disabled=true;b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+d+'"/></svg>';return b},prev=arrow('v49-prev','Carte précédente','M15 5l-7 7 7 7'),next=arrow('v49-next','Carte suivante','M9 5l7 7-7 7');prev.onclick=()=>go(-1);next.onclick=()=>go(1);
 const canvas=document.createElement('canvas'),pips=document.createElement('div');canvas.setAttribute('aria-hidden','true');pips.className='v49-pips'+(total>30?' v49-many':'');for(let i=0;i<total;i++)pips.append(document.createElement('i'));
 stage.append(canvas,pips,prev,next);
 fx={prev,next,hist:[],at:-1,canvas,c:canvas.getContext('2d'),pips,total,parts:[],rings:[],color:TIERS.common.c.slice(),target:TIERS.common.c,tier:TIERS.common,charge:0,charging:false,dur:1,shown:0,flash:0,rays:0,t:0,slot:null,last:performance.now(),px:0,py:0};
 const f=fx;stage.onpointermove=e=>{const r=stage.getBoundingClientRect();f.px=clamp((e.clientX-r.left)/r.width*2-1,-1,1);f.py=clamp((e.clientY-r.top)/r.height*2-1,-1,1)};stage.onpointerleave=()=>{f.px=f.py=0};
 let sx=null,sy=0;stage.onpointerdown=e=>{sx=e.target.closest('button')?null:e.clientX;sy=e.clientY};stage.onpointerup=e=>{if(sx===null)return;const dx=e.clientX-sx,dy=e.clientY-sy;sx=null;if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.4)go(dx<0?1:-1)};
 requestAnimationFrame(n=>tick(f,n));return f;
}
function tick(f,now){
 if(!f.canvas.isConnected)return;
 const dt=Math.min(.05,Math.max(0,(now-f.last)/1000));f.last=now;f.t+=dt;const c=f.c,W=f.canvas.clientWidth,H=f.canvas.clientHeight,d=Math.min(2,devicePixelRatio||1);
 if(W&&(f.canvas.width!==Math.round(W*d)||f.canvas.height!==Math.round(H*d))){f.canvas.width=Math.round(W*d);f.canvas.height=Math.round(H*d)}
 const cx=W/2,cy=H/2-14,big=f.tier.big||0,still=calm.matches;
 f.color=f.color.map((v,i)=>v+(f.target[i]-v)*(1-Math.exp(-dt*6)));
 if(f.charging)f.charge=Math.min(1,f.charge+dt/f.dur);else f.charge*=Math.exp(-dt*7);
 f.flash*=Math.exp(-dt*3.4);f.rays+=((f.shown&&big?1:0)-f.rays)*(1-Math.exp(-dt*4));
 if(f.charging&&!still&&Math.random()<dt*(18+f.tier.p*.9)){const a=rnd(0,TAU),r=rnd(190,320);f.parts.push({in:1,a,r,r0:r,t:0,l:rnd(.5,.95),s:rnd(1.2,3)})}
 if(f.shown&&big&&!still&&Math.random()<dt*24)f.parts.push({x:cx+rnd(-170,170),y:H+6,vx:rnd(-12,12),vy:-rnd(50,120),g:-8,t:0,l:rnd(1.6,3),s:rnd(1.2,3.2)});
 for(const p of f.parts){p.t+=dt/p.l;if(p.in){p.r=p.r0*(1-p.t*p.t);p.a+=dt*2.6*(1+f.charge)}else{p.vx*=Math.exp(-dt*1.5);p.vy=p.vy*Math.exp(-dt*1.5)+(p.g??70)*dt;p.x+=p.vx*dt;p.y+=p.vy*dt}}f.parts=f.parts.filter(p=>p.t<1);for(const r of f.rings)r.t+=dt/r.l;f.rings=f.rings.filter(r=>r.t<1);
 c.setTransform(d,0,0,d,0,0);const bg=c.createRadialGradient(cx,cy,20,cx,cy,Math.max(W,H)*.62);bg.addColorStop(0,'#2b3033');bg.addColorStop(1,'#101314');c.fillStyle=bg;c.fillRect(0,0,W,H);
 if(big&&f.charging){c.fillStyle=`rgba(6,8,9,${.72*smooth(f.charge*2)})`;c.fillRect(0,0,W,H)}
 c.globalCompositeOperation='lighter';
 if(f.rays>.02){c.save();c.translate(cx,cy);const R=Math.hypot(W,H)*.62,n=big>1?20:14;for(let i=0;i<n;i++){const a=i/n*TAU+f.t*(i%2?.14:.09),w=TAU/n*(i%2?.32:.5),q=c.createRadialGradient(0,0,60,0,0,R);q.addColorStop(0,rgba(f.color,.42*f.rays));q.addColorStop(1,rgba(f.color,0));c.fillStyle=q;c.beginPath();c.moveTo(0,0);c.arc(0,0,R,a,a+w);c.fill()}c.restore()}
 const ga=.2+.75*f.charge*(big?1:.7)+(f.shown?.3:0)+f.flash*.5,gr=190+90*f.charge+(big?70:0)*f.rays,q=c.createRadialGradient(cx,cy,30,cx,cy,gr);q.addColorStop(0,rgba(f.color,Math.min(1,ga)));q.addColorStop(.5,rgba(f.color,ga*.32));q.addColorStop(1,rgba(f.color,0));c.fillStyle=q;c.fillRect(0,0,W,H);
 for(const r of f.rings){c.strokeStyle=rgba(f.color.map(v=>(v+255)/2),(1-r.t)*.9);c.lineWidth=10*(1-r.t)+1;c.beginPath();c.arc(cx,cy,60+smooth(r.t)*r.r,0,TAU);c.stroke()}
 for(const p of f.parts){const x=p.in?cx+Math.cos(p.a)*p.r:p.x,y=p.in?cy+Math.sin(p.a)*p.r:p.y;c.fillStyle=rgba(f.color.map(v=>v*.55+255*.45),p.in?p.t:1-p.t);c.beginPath();c.arc(x,y,p.s,0,TAU);c.fill()}
 if(f.flash>.02&&!still){c.fillStyle=rgba(CREAM,f.flash*.8);c.fillRect(0,0,W,H)}c.globalCompositeOperation='source-over';
 if(f.slot&&!still){const s=f.charging?Math.pow(f.charge,2)*(big?6:2):f.flash*(big>1?9:4)*(big?1:0),sx=Math.sin(f.t*67)*s,sy=Math.cos(f.t*59)*s,k=1+(f.charging?f.charge*(big?.09:.03):0);f.rx=(f.rx||0)+((f.shown?f.px*13:0)-(f.rx||0))*(1-Math.exp(-dt*8));f.ry=(f.ry||0)+((f.shown?-f.py*10:0)-(f.ry||0))*(1-Math.exp(-dt*8));f.slot.style.translate=`${sx}px ${sy}px`;f.slot.style.scale=k;f.slot.firstChild.style.rotate=f.shown?`${f.rx>=0?'':'-'}y ${Math.abs(f.rx)}deg`.replace('-y','0 -1 0'):''}
 requestAnimationFrame(n=>tick(f,n));
}
function boom(f){const W=f.canvas.clientWidth,H=f.canvas.clientHeight,k=f.tier.big||0;f.shown=1;f.charging=false;f.flash=k>1?1:k?.8:f.tier.p>40?.32:.1;if(calm.matches)return;for(let i=0;i<f.tier.p;i++){const a=rnd(0,TAU),v=rnd(90,k?620:360);f.parts.push({x:W/2,y:H/2-14,vx:Math.cos(a)*v,vy:Math.sin(a)*v,t:0,l:rnd(.6,k?1.9:1.1),s:rnd(1.3,k?4.6:3)})}for(let i=0;i<=k;i++)f.rings.push({t:-i*.16,l:.85,r:k?380:190});f.rings=f.rings.map(r=>({...r,t:Math.max(0,r.t),l:r.l-r.t}))}

/* Navigation : la flèche suivante révèle la carte d'après, la précédente revient sur les cartes déjà vues. */
let waiting=null;
const live=()=>fx&&fx.canvas.isConnected;
function arrows(){if(!live())return;const f=fx,last=f.hist.length-1;f.prev.disabled=f.busy||f.at<=0;f.next.disabled=f.busy||(f.at>=last&&!waiting);f.next.setAttribute('aria-label',f.at===f.total-1?'Voir toutes les cartes':'Carte suivante');[...f.pips.children].forEach((p,i)=>p.classList.toggle('v49-here',i===f.at));$('reveal-counter').textContent=`CARTE ${f.at+1} / ${f.total}`}
function go(dir){
 if(!live()||fx.busy)return;const f=fx,last=f.hist.length-1;
 if(dir>0&&f.at>=last){if(waiting){const w=waiting;waiting=null;arrows();w()}return}
 const to=f.at+dir;if(to<0)return;
 if(f.at===last)f.hist[last].isNew=!!f.canvas.parentElement.querySelector('.v23-new');
 const h=f.hist[to],slot=place(h.card,h.tier);slot.classList.remove('v49-in');slot.firstChild.style.transition='none';slot.classList.add('revealed');
 if(!calm.matches)slot.animate([{transform:`translateX(${dir*70}px)`,opacity:.2},{transform:'none',opacity:1}],{duration:200,easing:'ease-out'});
 if(h.isNew){const n=document.createElement('div');n.className='v23-new';n.textContent='NOUVEAU';f.canvas.parentElement.append(n)}
 f.at=to;f.shown=1;f.charging=false;f.charge=0;f.parts=[];f.rings=[];arrows();
}
/* Attend la flèche suivante, ou « tout récupérer » (v28SkipAll appelle v28Next). */
window.v49Next=()=>{if(window.v28Skip||!live())return Promise.resolve();return new Promise(ok=>{waiting=ok;arrows()})};
const oldNext=window.v28Next;window.v28Next=function(){oldNext?.();if(window.v28Skip&&waiting){const w=waiting;waiting=null;w()}};
document.addEventListener('keydown',e=>{if(!live()||!overlay.hidden||!$('v42-info-modal')?.hidden||/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName))return;if(e.key==='ArrowRight'){e.preventDefault();go(1)}else if(e.key==='ArrowLeft'){e.preventDefault();go(-1)}});

function place(card,tier){
 const f=fx,stage=f.canvas.parentElement;stage.querySelectorAll('.v49-slot,.v23-new').forEach(n=>n.remove());
 const slot=document.createElement('div');slot.id='current-card';slot.className='v49-slot v49-in'+(tier.big?' v49-big':'');slot.style.setProperty('--v49',rgba(tier.c));
 slot.innerHTML='<div class="v49-card"><div class="v49-face v49-back"><img src="vacre-logo-45.svg" alt=""></div><div class="v49-face v49-front"><div class="v49-art"><span></span></div><div class="v49-name"></div><div class="v49-rarity"></div><div class="v49-shine"></div></div></div>';
 if(!card.is_urabucks)slot.dataset.carte=card.name;slot.querySelector('.v49-art span').textContent=card.symbol||'✦';slot.querySelector('.v49-name').textContent=card.name;slot.querySelector('.v49-rarity').textContent=rarityText(card.rarity);
 stage.insertBefore(slot,f.pips);f.slot=slot;f.tier=tier;f.target=tier.c;return slot;
}
window.revealCard=async function(card,number,total){
 const stage=$('reveal-stage'),tier=card.name==='VACRE TROLL'?TIERS.legendary:TIERS[card.rarity]||TIERS.common;
 stage.className='reveal-stage v49';const f=scene(stage,total);
 f.busy=true;f.shown=0;f.charge=0;f.charging=true;f.hist.push({card,tier});f.at=number-1;
 const slot=place(card,tier);arrows();
 const own=()=>{f.pips.children[number-1].style.background=rgba(tier.c);if(!collection.includes(card.name)){collection.push(card.name);if(!currentUser)saveCollection();return true}return false};
 if(!(window.v28Manual&&!tier.big)){const speed=window.v28Manual?1:2.6-(Number(window.v31Speed)||0)*.024;f.dur=(tier.wait+180)*speed/1000;await v31Wait(tier.wait+180)}
 slot.classList.add('revealed');boom(f);const neuf=own();
 await v31Wait(tier.big?700:220);f.busy=false;arrows();if(neuf)renderCollection();
};
})();

/* 5.4 — Changer d'onglet range les cartes du dernier booster : l'accueil redevient propre. */
(function(){
const $=id=>document.getElementById(id),aller=window.v2Navigate;
window.v2Navigate=function(...a){
 const avant=document.body.dataset.v2Page||'accueil',r=aller.apply(this,a);
 let encore=false;try{encore=opening}catch(e){}
 if(encore||document.body.dataset.v2Page===avant)return r;
 const scene=$('reveal-stage'),bilan=$('pack-results');if(!scene||!bilan)return r;
 if(scene.contains(bilan))scene.after(bilan);
 bilan.replaceChildren();scene.replaceChildren();scene.className='reveal-stage';scene.removeAttribute('style');$('opening-title').textContent='';$('reveal-counter').textContent='';
 return r;
};
})();
