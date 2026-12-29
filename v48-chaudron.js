/* VACRE 4.8 — Chaudron de la Vacrerie, scène dessinée sur canvas.
   Purement visuel : observe l'état de la page (classes, éléments masqués) et n'appelle jamais le serveur.
   Si ce fichier ne se charge pas, l'ancien chaudron reste affiché. */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const lab=document.querySelector('#vacrerie .vx-lab'),pot=$('vx-pot'),flyZone=$('vx-fly-zone'),cloud=$('vx-cloud'),result=$('vx-result');
if(!lab||!pot||!flyZone||!cloud||!result)return;
const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
if(!ctx)return;
canvas.className='v48-scene';canvas.setAttribute('aria-hidden','true');lab.prepend(canvas);lab.classList.add('v48-on');

const style=document.createElement('style');style.textContent=`
#vacrerie .vx-lab.v48-on{background:#15181a!important;border:0!important;min-height:460px}
.v48-scene{position:absolute;inset:0;width:100%;height:100%;display:block;z-index:1}
.v48-on>:is(.vx-moon,.vx-runes,.vx-spoon,.vx-pot,.vx-fly-zone){display:none!important}
.v48-on .vx-cloud{background:none!important;justify-content:flex-end;padding-bottom:26px;outline-offset:-6px}
.v48-on .vx-cloud .vx-mist{display:none}
.v48-on .vx-cloud strong{background:#f6efdc;color:#25282a;border-radius:14px;padding:13px 22px;font-size:15px;letter-spacing:0;text-transform:lowercase}
.v48-on .vx-result{background:#101314b8!important}
.v48-on .vx-result>span{font-size:15px;letter-spacing:.02em;color:#f6efdc}
.v48-on .vx-result-card{animation:v48-flip .75s cubic-bezier(.2,.8,.25,1) both}
@keyframes v48-flip{from{transform:perspective(900px) rotateY(180deg) scale(.7);opacity:0}45%{opacity:1}to{transform:perspective(900px) rotateY(0) scale(1);opacity:1}}
#vacrerie .v52-prise{position:absolute;z-index:2;touch-action:none;cursor:grab;-webkit-user-select:none;user-select:none}#vacrerie .v52-prise.tenu{cursor:grabbing}#vacrerie .vx-lab:has(.vx-cloud:not([hidden]),.vx-result:not([hidden])) .v52-prise{display:none}
#vacrerie .v52-mot{position:absolute;z-index:3;translate:-50% 0;padding:8px 14px;border-radius:14px 14px 14px 4px;background:#f6efdc;color:#25282a;font-weight:800;font-size:15px;line-height:1.25;max-width:190px;text-align:center;pointer-events:none}#vacrerie .v52-mot[hidden]{display:none}
@media(max-width:760px){#vacrerie .vx-lab.v48-on{min-height:400px}}
`;document.head.append(style);

const calm=matchMedia('(prefers-reduced-motion:reduce)');
const TAU=Math.PI*2,rnd=(a,b)=>a+Math.random()*(b-a),clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t,smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
const mixC=(a,b,t)=>[0,1,2].map(i=>mix(a[i],b[i],t)),rgba=(c,a=1)=>`rgba(${c[0]|0},${c[1]|0},${c[2]|0},${a})`;
const WHITE=[255,250,232],DARK=[14,18,18],BREW=[126,170,88];
const OUT=[[74,156,222],[164,112,232],[240,190,60],[232,84,88]]; // rare, épique, légendaire, mythique

/* Repère de la scène : le centre du liquide est en (0,0), y vers le bas. */
const RX=118,RY=31;
let W=0,H=0,S=1,CX=0,CY=0,dpr=1;
let time=0,color=BREW.slice(),target=BREW,phase='idle',phaseT=0,duration=3.6;
let stir=0,spin=0,swirl=0,heat=0,flash=0,shake=0,card=0,burst=0,rarityIdx=0,castDone=false;
/* 5.2 : on peut prendre la cuillère et touiller soi-même. Purement visuel. */
let tenu=null,elan=0,sens=1;
let bubbles=[],drops=[],rings=[],steam=[],sparks=[],flying=[];

function resize(){const r=lab.getBoundingClientRect();if(!r.width)return;W=lab.clientWidth;H=lab.clientHeight;dpr=Math.min(2,devicePixelRatio||1);canvas.width=W*dpr;canvas.height=H*dpr;S=Math.min(W/430,H/470,1.3);CX=W/2;CY=Math.min(H-190*S,H*.5+70*S);}
function setPhase(p){phase=p;phaseT=0}
function currentRarity(){const all=[...document.querySelectorAll('#vx-rarity button')];return Math.max(0,all.findIndex(b=>b.classList.contains('active')))}
function filled(){return document.querySelectorAll('#vx-slots>div>span').length}

/* ---------- Liaison avec la page ---------- */
new MutationObserver(()=>{const on=pot.classList.contains('stir');
 if(on&&phase!=='stir'){rarityIdx=currentRarity();duration=pot.classList.contains('vx35-casting')?3:3.6;castDone=false;setPhase('stir')}
 else if(!on&&phase==='stir'){if(!castDone)climax();setPhase('idle')}
}).observe(pot,{attributes:true,attributeFilter:['class']});
new MutationObserver(list=>{for(const m of list)for(const n of m.addedNodes)if(n.classList?.contains('vx-flying'))toss(n.textContent)}).observe(flyZone,{childList:true});
/* 6.0 : une carte glissée à la main dit elle-même où elle tombe */
lab.addEventListener('vacre:plouf',e=>{splash(e.detail.x,2,16,1);heat=Math.min(1,heat+.35)});
new MutationObserver(sync).observe(cloud,{attributes:true,attributeFilter:['hidden']});
new MutationObserver(sync).observe(result,{attributes:true,attributeFilter:['hidden']});
function sync(){if(!result.hidden){if(phase!=='shown'){setPhase('shown');burst=1;for(let i=0;i<40;i++)spark(0,-150,rnd(60,250),rnd(0,TAU))}}
 else if(!cloud.hidden){if(phase!=='orb')setPhase('orb')}
 else if(phase==='orb'||phase==='shown')setPhase('idle')}

/* ---------- Particules ---------- */
function toss(symbol){flying.push({s:symbol,t:0,r:rnd(-.5,.5),x:rnd(-34,34)})}
function splash(x,y,n,force){for(let i=0;i<n;i++)drops.push({x:x+rnd(-8,8),y,vx:rnd(-70,70)*force,vy:-rnd(110,240)*force,r:rnd(1.6,4.6),y0:y+rnd(-6,10)});rings.push({x,y,t:0,p:1})}
function spark(x,y,v,a){sparks.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,t:0,l:rnd(.6,1.5),r:rnd(1,2.8)})}
function climax(){castDone=true;flash=1;splash(0,0,26,1.35);for(let i=0;i<44;i++)spark(rnd(-60,60),-6,rnd(120,340),-Math.PI/2+rnd(-.75,.75))}

/* ---------- Simulation ---------- */
function step(dt){
 time+=dt;phaseT+=dt;
 const p=phase==='stir'?clamp(phaseT/duration):0,brewing=phase==='stir'&&!castDone;
 const n=filled();if(phase!=='stir'&&phase!=='orb'&&phase!=='shown')rarityIdx=currentRarity();
 target=phase==='stir'?mixC(BREW,OUT[rarityIdx],.35+.65*smooth(p*1.3)):phase==='idle'?mixC(BREW,OUT[rarityIdx],Math.min(n,3)*.13):OUT[rarityIdx];
 color=mixC(color,target,1-Math.exp(-dt*4));
 if(tenu){elan*=Math.exp(-dt*5)}else elan*=Math.exp(-dt*.9);
 const want=brewing?1.4+7*smooth(p*1.15):Math.max(.28,elan);if(brewing)sens=1;
 stir+=(want-stir)*(1-Math.exp(-dt*(brewing?2.4:tenu?7:1.5)));if(!tenu||brewing)spin+=stir*dt*sens;swirl+=stir*dt*.75*sens;
 heat+=((brewing?.35+.65*p:Math.max(n*.08,clamp((elan-1)/9)*.8))-heat)*(1-Math.exp(-dt*3));
 shake=brewing?smooth((p-.5)/.42)*2.6:shake*Math.exp(-dt*8);
 if(brewing&&p>.9)climax();
 flash*=Math.exp(-dt*3.2);burst*=Math.exp(-dt*.5);
 card+=((phase==='orb'||(phase==='stir'&&castDone&&!pot.classList.contains('vx35-casting'))?1:0)-card)*(1-Math.exp(-dt*(phase==='shown'?14:3.2)));
 if(calm.matches)return;
 if(Math.random()<dt*(3+heat*16)&&bubbles.length<34){const a=rnd(0,TAU),d=Math.sqrt(Math.random())*.8;bubbles.push({a,d,t:0,l:rnd(.7,1.5),r:rnd(3,8.5)})}
 if(Math.random()<dt*(3.4+heat*9)&&steam.length<34)steam.push({x:rnd(-80,80),y:rnd(-8,6),t:0,l:rnd(2.4,4),r:rnd(13,25),w:rnd(0,TAU)});
 if(brewing&&Math.random()<dt*34*p)spark(rnd(-90,90),rnd(-12,8),rnd(35,130),-Math.PI/2+rnd(-.4,.4));
 for(const b of bubbles){b.t+=dt/b.l;b.a+=stir*dt*.7*sens;if(b.t>=1){const [x,y]=onBrew(b.a,b.d);rings.push({x,y,t:0,p:.35});if(b.r>6)drops.push({x,y,vx:rnd(-16,16),vy:-rnd(45,85),r:1.7,y0:y+2})}}
 for(const s of steam){s.t+=dt/s.l;s.y-=dt*(27+heat*24);s.x+=Math.sin(time*1.1+s.w)*dt*9}
 for(const d of drops){d.vy+=520*dt;d.x+=d.vx*dt;d.y+=d.vy*dt;if(d.vy>0&&d.y>d.y0)d.dead=true}
 for(const s of sparks){s.t+=dt/s.l;s.vx*=Math.exp(-dt*1.4);s.vy=s.vy*Math.exp(-dt*1.4)-14*dt;s.x+=s.vx*dt;s.y+=s.vy*dt}
 for(const r of rings)r.t+=dt*1.5;
 bubbles=bubbles.filter(b=>b.t<1);steam=steam.filter(s=>s.t<1);drops=drops.filter(d=>!d.dead);sparks=sparks.filter(s=>s.t<1);rings=rings.filter(r=>r.t<1);
}
function stepFlying(dt){for(const f of flying){f.t+=dt/.78;if(f.t>=1){splash(f.x,2,16,1);heat=Math.min(1,heat+.35)}}flying=flying.filter(f=>f.t<1)}
const onBrew=(a,d)=>[Math.cos(a)*RX*d*.92,Math.sin(a)*RY*d*.92+vortex(d)];
const vortex=d=>clamp((stir-1.6)/7)*20*Math.pow(1-clamp(d),2);

/* ---------- Dessin ---------- */
function ellipse(x,y,rx,ry,a=0,b=TAU,ccw=false){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,a,b,ccw)}
function glow(x,y,r,c,a){const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,rgba(c,a));g.addColorStop(.45,rgba(c,a*.36));g.addColorStop(1,rgba(c,0));ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2)}

function backdrop(){
 const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#181c1e');g.addColorStop(1,'#101314');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 ctx.save();ctx.translate(CX,CY);ctx.scale(S,S);
 // Niche en pierre derrière le chaudron
 const top=-250;ctx.beginPath();ctx.moveTo(-176,170);ctx.lineTo(-176,-90);ctx.bezierCurveTo(-176,top,176,top,176,-90);ctx.lineTo(176,170);ctx.closePath();
 const n=ctx.createLinearGradient(0,top,0,170);n.addColorStop(0,'#20262a');n.addColorStop(1,'#2a2c2a');ctx.fillStyle=n;ctx.fill();
 ctx.lineWidth=15;ctx.strokeStyle='#2f3538';ctx.stroke();ctx.lineWidth=2;ctx.strokeStyle='#0d1011';
 for(const y of [130,78,26,-26,-78]){ctx.beginPath();ctx.moveTo(-184,y);ctx.lineTo(-168,y);ctx.moveTo(168,y);ctx.lineTo(184,y);ctx.stroke()}
 // Sol
 const f=ctx.createLinearGradient(0,140,0,230);f.addColorStop(0,'#24282a');f.addColorStop(1,'#15181a');ctx.fillStyle=f;ctx.fillRect(-W/S,146,2*W/S,(H-CY)/S);
 ctx.globalCompositeOperation='lighter';
 glow(0,-40,250,color,.2+.2*heat+.45*flash);
 ctx.globalCompositeOperation='source-over';ctx.restore();
}
function runes(){
 const on=clamp(heat*1.1+flash+card*.5);if(on<.03)return;
 ctx.save();ctx.globalCompositeOperation='lighter';ctx.font='22px Georgia,serif';ctx.textAlign='center';ctx.textBaseline='middle';
 const signs='ᚠᚱᚹᚨᚷᛟᛉᛏᛒᛞ';for(let i=0;i<10;i++){const a=i/10*TAU+swirl*.32,z=Math.sin(a);const y=-62-34*heat+z*25;ctx.fillStyle=rgba(mixC(color,WHITE,.45),on*(.3+.35*(z+1)));if((z<0)===runes.back)ctx.fillText(signs[i],Math.cos(a)*158,y)}
 ctx.restore();
}
function fire(front){
 ctx.save();ctx.globalCompositeOperation='lighter';const k=1+heat*.5;
 for(let i=0;i<9;i++){if((i%2===0)!==front)continue;const x=(i-4)*21,h=(30+20*Math.sin(time*7+i*2.3)*Math.sin(time*4.1+i)+(4-Math.abs(i-4))*6)*k,sw=Math.sin(time*5+i*1.7)*6,y=164;
  for(const [m,c,a] of [[1,[214,78,28],.6],[.66,[250,152,44],.62],[.36,[255,226,140],.75]]){const w=14*m+3,hh=h*m;ctx.fillStyle=rgba(c,a);ctx.beginPath();ctx.moveTo(x-w,y);ctx.bezierCurveTo(x-w,y-hh*.5,x+sw*m-3,y-hh*.55,x+sw*m,y-hh);ctx.bezierCurveTo(x+sw*m+3,y-hh*.5,x+w,y-hh*.45,x+w,y);ctx.fill()}}
 if(front)glow(0,152,150,[240,130,40],.26+.16*heat+.04*Math.sin(time*9));
 ctx.restore();
}
function logs(){for(const [x,a] of [[-30,.1],[30,-.1]]){ctx.save();ctx.translate(x,163);ctx.rotate(a);const g=ctx.createLinearGradient(0,-9,0,9);g.addColorStop(0,'#8a5d39');g.addColorStop(1,'#4a2f1d');ctx.fillStyle=g;ctx.beginPath();ctx.roundRect(-58,-8,116,16,8);ctx.fill();ctx.fillStyle='#b98a5b';ellipse(x<0?-55:55,0,4,7.5);ctx.fill();ctx.restore()}}
function bodyPath(){ctx.beginPath();ctx.moveTo(-127,-4);ctx.bezierCurveTo(-120,24,-160,52,-146,96);ctx.bezierCurveTo(-134,136,-72,148,0,148);ctx.bezierCurveTo(72,148,134,136,146,96);ctx.bezierCurveTo(160,52,120,24,127,-4);ctx.ellipse(0,-4,127,36,0,0,Math.PI);ctx.closePath()}
function rimPaint(){const r=ctx.createLinearGradient(-134,0,134,0);r.addColorStop(0,'#3a4342');r.addColorStop(.3,'#8d9892');r.addColorStop(.55,'#5e6864');r.addColorStop(1,'#2c3433');return r}
function potBack(){
 for(const x of [-92,92]){ctx.fillStyle='#101415';ctx.beginPath();ctx.moveTo(x-15,116);ctx.lineTo(x+15,116);ctx.lineTo(x+Math.sign(x)*9+6,172);ctx.lineTo(x+Math.sign(x)*9-6,172);ctx.fill()}
 // Lèvre arrière et paroi intérieure
 ctx.fillStyle=rimPaint();ellipse(0,-10,134,41);ctx.fill();
 const g=ctx.createLinearGradient(0,-46,0,20);g.addColorStop(0,'#0b0e0e');g.addColorStop(1,'#262c2a');ctx.fillStyle=g;ellipse(0,-9,123,34);ctx.fill();
 ctx.save();ellipse(0,-9,123,34);ctx.clip();ctx.globalCompositeOperation='lighter';glow(0,-14,130,color,.4);ctx.restore();
}
function liquid(){
 ctx.save();ellipse(0,-9,123,34);ctx.clip();ellipse(0,0,RX,RY);ctx.clip();
 const deep=clamp((stir-1.6)/7),g=ctx.createRadialGradient(0,vortex(0)*.8,2,0,0,RX);
 g.addColorStop(0,rgba(mixC(color,deep>.05?DARK:WHITE,deep>.05?.65*deep:.2)));g.addColorStop(.3,rgba(mixC(color,WHITE,.22)));g.addColorStop(.72,rgba(color));g.addColorStop(1,rgba(mixC(color,DARK,.55)));
 ctx.fillStyle=g;ctx.fillRect(-RX,-RY,RX*2,RY*2);
 // Filets en spirale, en perspective
 ctx.lineCap='round';
 for(let arm=0;arm<7;arm++){const light=arm%2===0;let last=null;ctx.lineCap='butt';for(let i=0;i<=44;i++){const d=.1+i/44*.88,a=arm/7*TAU+swirl*(1.5-.5*d)-(1.1+2.6*deep)*(1-d)*1.7+Math.sin(time*.7+arm+d*5)*.13,q=onBrew(a,d);if(last){ctx.strokeStyle=rgba(mixC(color,light?WHITE:DARK,light?.55:.5),(light?.5:.4)*Math.sin(Math.PI*i/44));ctx.lineWidth=mix(1.4,7,d)*(.6+.4*Math.abs(Math.sin(a)));ctx.beginPath();ctx.moveTo(...last);ctx.lineTo(...q);ctx.stroke()}last=q}}
 for(const r of rings){ctx.strokeStyle=rgba(mixC(color,WHITE,.65),(1-r.t)*.8*Math.min(1,r.p+.3));ctx.lineWidth=2.2*(1-r.t)+.4;ellipse(r.x,r.y,r.t*70*r.p+3,(r.t*70*r.p+3)*.27);ctx.stroke()}
 ctx.restore();
 for(const b of bubbles){const [x,y]=onBrew(b.a,b.d),k=b.t<.9?smooth(b.t/.6):1+(b.t-.9)*3,r=b.r*k,al=b.t<.9?1:(1-b.t)*10;ctx.save();ctx.globalAlpha=al;const bg=ctx.createRadialGradient(x-r*.3,y-r*.8,r*.1,x,y-r*.4,r);bg.addColorStop(0,rgba(WHITE,.95));bg.addColorStop(.3,rgba(mixC(color,WHITE,.4),.75));bg.addColorStop(1,rgba(mixC(color,DARK,.2),.85));ctx.fillStyle=bg;ctx.beginPath();ctx.arc(x,y-r*.35,r,Math.PI*.94,Math.PI*2.06);ctx.ellipse(x,y-r*.25,r,r*.32,0,0,Math.PI);ctx.fill();ctx.restore()}
}
function ladle(){
 // Le bas suit le tourbillon, le haut pivote à peine : un vrai geste de brassage.
 const lift=smooth(card)*0+smooth(flash),a=spin*.85,x=Math.cos(a)*62,y=Math.sin(a)*15+3,tx=54+Math.cos(a)*20,ty=-186+Math.sin(a)*7-lift*6;
 const dx=tx-x,dy=ty-y,L=Math.hypot(dx,dy);ctx.save();ctx.globalAlpha=1-smooth(card);if(ctx.globalAlpha>.02){
 ctx.fillStyle=rgba(mixC(color,DARK,.6),.6);ellipse(x,y+2,15,5);ctx.fill();
 ctx.translate(x,y);ctx.rotate(Math.atan2(dy,dx)+Math.PI/2);
 const g=ctx.createLinearGradient(-8,0,8,0);g.addColorStop(0,'#5a3c22');g.addColorStop(.38,'#d3a567');g.addColorStop(.6,'#b98748');g.addColorStop(1,'#4b3019');ctx.fillStyle=g;
 ctx.beginPath();ctx.moveTo(-7,1);ctx.lineTo(-5,-L+10);ctx.bezierCurveTo(-10,-L-8,10,-L-8,5,-L+10);ctx.lineTo(7,1);ctx.quadraticCurveTo(0,5,-7,1);ctx.fill();
 const w=ctx.createLinearGradient(0,-46,0,0);w.addColorStop(0,rgba(color,0));w.addColorStop(1,rgba(color,.75));ctx.fillStyle=w;ctx.fillRect(-7,-46,14,47);
 ctx.fillStyle='#2c1c10';ellipse(0,-L+8,2.2,3.2);ctx.fill();}
 ctx.restore();
 if(card<.5){ctx.strokeStyle=rgba(mixC(color,WHITE,.6),.75*(1-card));ctx.lineWidth=2;ellipse(x,y+1,14+Math.sin(time*5)*1.5,4.6,.1,Math.PI-.1);ctx.stroke()}
}
function potFront(){
 bodyPath();const g=ctx.createLinearGradient(-150,0,150,0);g.addColorStop(0,'#0c1011');g.addColorStop(.2,'#3b4443');g.addColorStop(.36,'#525c59');g.addColorStop(.62,'#252c2c');g.addColorStop(1,'#0a0d0e');ctx.fillStyle=g;ctx.fill();
 ctx.save();bodyPath();ctx.clip();
 const v=ctx.createLinearGradient(0,20,0,150);v.addColorStop(0,'rgba(6,8,8,0)');v.addColorStop(1,'rgba(6,8,8,.72)');ctx.fillStyle=v;ctx.fillRect(-160,-10,320,170);
 ctx.globalCompositeOperation='lighter';glow(0,176,150,[236,118,36],.42+.25*heat);glow(0,22,130,color,.13+.25*flash);
 ctx.strokeStyle='rgba(255,250,232,.13)';ctx.lineWidth=9;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(-104,42);ctx.bezierCurveTo(-124,66,-120,92,-100,112);ctx.stroke();ctx.restore();
 // Rune forgée, qui s'allume avec la préparation
 ctx.save();ctx.font='58px Georgia,serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#0b0f0f';ctx.fillText('ᚷ',0,86);const l=.3+.7*clamp(heat+flash+card*.6);ctx.shadowColor=rgba(color);ctx.shadowBlur=22*l*S*dpr;ctx.fillStyle=rgba(mixC(color,WHITE,.35),l);ctx.fillText('ᚷ',0,84);ctx.restore();
 // Lèvre avant : anneau entre deux ellipses
 ctx.beginPath();ctx.ellipse(0,-10,134,41,0,0,Math.PI);ctx.ellipse(0,-9,123,34,0,Math.PI,0,true);ctx.closePath();ctx.fillStyle=rimPaint();ctx.fill();
 ctx.strokeStyle=rgba(mixC(color,WHITE,.3),.6);ctx.lineWidth=1.6;ellipse(0,-9,123,34,.08,Math.PI-.08);ctx.stroke();
 // Anses
 for(const s of [-1,1]){ctx.strokeStyle='#4c5552';ctx.lineWidth=7;ellipse(s*146,40,13,20);ctx.stroke();ctx.strokeStyle='#78837e';ctx.lineWidth=2;ellipse(s*146-2,39,13,20,Math.PI*.8,Math.PI*1.5);ctx.stroke();ctx.fillStyle='#38413f';ctx.beginPath();ctx.roundRect(s*137-8,16,16,14,5);ctx.fill()}
}
function particles(){
 ctx.save();
 for(const s of steam){const a=Math.sin(Math.PI*s.t)*.13,r=s.r*(1+s.t*1.7),g=ctx.createRadialGradient(s.x,s.y,0,s.x,s.y,r);g.addColorStop(0,rgba(mixC(color,WHITE,.55),a));g.addColorStop(1,rgba(color,0));ctx.fillStyle=g;ctx.fillRect(s.x-r,s.y-r,r*2,r*2)}
 for(const d of drops){ctx.fillStyle=rgba(mixC(color,WHITE,.3));ctx.beginPath();ctx.arc(d.x,d.y,d.r,0,TAU);ctx.fill()}
 ctx.globalCompositeOperation='lighter';
 for(const s of sparks){ctx.fillStyle=rgba(mixC(color,WHITE,.6),1-s.t);ctx.beginPath();ctx.arc(s.x,s.y,s.r*(1-s.t*.5),0,TAU);ctx.fill()}
 if(flash>.02){const h=330,g=ctx.createLinearGradient(-95,0,95,0);g.addColorStop(0,rgba(color,0));g.addColorStop(.5,rgba(mixC(color,WHITE,.7),flash*.85));g.addColorStop(1,rgba(color,0));ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(-88,0);ctx.lineTo(-120,-h);ctx.lineTo(120,-h);ctx.lineTo(88,0);ctx.ellipse(0,0,88,20,0,0,Math.PI);ctx.fill();glow(0,-10,200,WHITE,flash*.7)}
 ctx.restore();
}
function cardShape(w,h,face,symbol){
 ctx.beginPath();ctx.roundRect(-w/2,-h/2,w,h,9);ctx.fillStyle=face?'#f6efdc':'#25292b';ctx.fill();ctx.lineWidth=3;ctx.strokeStyle=rgba(mixC(color,WHITE,.35));ctx.stroke();
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=face?'#25282a':rgba(mixC(color,WHITE,.4));ctx.font=(face?30:48)+'px Georgia,"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",serif';ctx.fillText(symbol,0,2)
}
function flyingCards(){for(const f of flying){const t=f.t,x=mix(170,f.x,smooth(t)),y=mix(-130,6,t*t)-110*Math.sin(Math.PI*t)*.75;ctx.save();ctx.beginPath();ctx.rect(-900,-900,1800,904);ctx.clip();ctx.translate(x,y);ctx.rotate(f.r+t*2.2);ctx.scale(mix(1,.72,t)*Math.max(.12,Math.abs(Math.cos(t*5))),mix(1,.72,t));cardShape(50,68,true,f.s);ctx.restore()}}
function risenCard(){
 if(card<.02)return;const k=smooth(card),y=mix(20,-128,k)+Math.sin(time*1.7)*5*k;ctx.save();ctx.globalAlpha=k;
 ctx.globalCompositeOperation='lighter';glow(0,y,165,color,.5+.08*Math.sin(time*3));ctx.globalCompositeOperation='source-over';
 ctx.translate(0,y);ctx.rotate(Math.sin(time*1.1)*.035);ctx.scale(Math.cos(Math.sin(time*.9)*.45)*k,k);ctx.shadowColor=rgba(color);ctx.shadowBlur=26*S*dpr;cardShape(92,126,false,'ᚷ');ctx.shadowBlur=0;ctx.strokeStyle=rgba(color,.55);ctx.lineWidth=1.4;ctx.beginPath();ctx.roundRect(-38,-55,76,110,5);ctx.stroke();ctx.restore();
}
function rays(){if(phase!=='shown')return;ctx.save();ctx.translate(W/2,H/2);ctx.globalCompositeOperation='lighter';const R=Math.max(W,H)*.75;for(let i=0;i<14;i++){const a=i/14*TAU+time*.12,g=ctx.createRadialGradient(0,0,20,0,0,R);g.addColorStop(0,rgba(color,.3+.4*burst));g.addColorStop(1,rgba(color,0));ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,R*smooth(phaseT*2),a,a+.2);ctx.fill()}ctx.restore()}

function draw(){
 ctx.setTransform(dpr,0,0,dpr,0,0);backdrop();
 const sx=shake?Math.sin(time*61)*shake:0,sy=shake?Math.cos(time*53)*shake*.5:0;
 ctx.save();ctx.translate(CX,CY);ctx.scale(S,S);
 ctx.fillStyle='rgba(0,0,0,.45)';ellipse(0,172,172,22);ctx.fill();
 runes.back=true;runes();fire(false);logs();
 ctx.save();ctx.translate(sx,sy);potBack();liquid();ladle();flyingCards();potFront();ctx.restore();
 fire(true);particles();runes.back=false;runes();risenCard();ctx.restore();rays();
}

/* ---------- Touiller à la souris ou au doigt ---------- */
const mot=document.createElement('div');mot.className='v52-mot';mot.setAttribute('role','status');mot.hidden=true;lab.append(mot);
const PRISE=['Hé, doucement !','Aïe, me touche pas !','Oui, bon, d’accord, on touille.','Tu as les mains propres, au moins ?','C’est moi la cuillère, ici.'],VITE=['Ça tourne, ça tourne…','Je vais vomir.','Plus vite et je décolle !'],PASSE=['Pas touche.','Je te vois venir.','Tu veux essayer ?'];
let finMot=0,dernierMot=0,survolMot=0,vomi=0;
function parle(l){const x=l.filter(y=>y!==mot.textContent);mot.textContent=x[Math.floor(Math.random()*x.length)];mot.hidden=false;dernierMot=performance.now();clearTimeout(finMot);finMot=setTimeout(()=>{mot.hidden=true},2300)}
const zones=[[-126,-46,252,84],[2,-214,116,168]].map(([x,y,w,h])=>{const z=document.createElement('div');z.className='v52-prise';z.boite=[x,y,w,h];lab.append(z);
 const pos=e=>{const r=lab.getBoundingClientRect();return [(e.clientX-r.left-CX)/S,(e.clientY-r.top-CY)/S]},ang=([px,py])=>y<-100?Math.atan2(py+150,px-60):Math.atan2(py/RY,px/RX);
 z.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'&&!tenu&&performance.now()-survolMot>9000){survolMot=performance.now();parle(PASSE)}});
 z.addEventListener('pointerdown',e=>{if(phase!=='idle')return;z.setPointerCapture(e.pointerId);tenu={a:ang(pos(e)),t:performance.now()};z.classList.add('tenu');if(performance.now()-dernierMot>1200)parle(PRISE);splash(Math.cos(spin*.85)*62,4,5,.5)});
 z.addEventListener('pointermove',e=>{if(!tenu)return;if(phase!=='idle'){tenu=null;return}const a=ang(pos(e)),n=performance.now();let d=a-tenu.a;d=Math.atan2(Math.sin(d),Math.cos(d));const dt=Math.max(.008,(n-tenu.t)/1000);tenu.a=a;tenu.t=n;if(Math.abs(d)>1.4)return;
  spin+=d/.85;if(Math.abs(d)>.01)sens=d>0?1:-1;elan=Math.min(11,mix(elan,Math.abs(d)/dt,.22));if(elan>5&&Math.random()<.12)splash(Math.cos(a)*70,Math.sin(a)*16,3,.7);if(elan>7&&n-vomi>6000){vomi=n;parle(VITE)}});
 const lache=()=>{tenu=null;z.classList.remove('tenu')};z.addEventListener('pointerup',lache);z.addEventListener('pointercancel',lache);return z});
function poser(){for(const z of zones){const [x,y,w,h]=z.boite;Object.assign(z.style,{left:CX+x*S+'px',top:CY+y*S+'px',width:w*S+'px',height:h*S+'px'})}mot.style.left=CX+62*S+'px';mot.style.top=Math.max(8,CY-262*S)+'px'}

/* ---------- Boucle : seulement quand le chaudron est à l'écran ---------- */
let visible=false,raf=0,last=0;
function frame(now){raf=0;if(!visible||document.hidden)return;const dt=Math.min(.05,(now-last)/1000||.016);last=now;step(dt);stepFlying(dt);draw();raf=requestAnimationFrame(frame)}
function wake(){if(!raf&&visible&&!document.hidden){last=performance.now();raf=requestAnimationFrame(frame)}}
new ResizeObserver(()=>{resize();if(W){poser();draw()}}).observe(lab);
new IntersectionObserver(e=>{visible=e[e.length-1].isIntersecting;wake()}).observe(lab);
document.addEventListener('visibilitychange',wake);
sync();
})();
