/* VACRE 5.1 — L'arbre à vacres : verrière du musée, arbre qui pousse et bouge au vent. Dessin seulement. */
(function(){
'use strict';
const TAU=Math.PI*2,clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),smooth=t=>{t=clamp(t);return t*t*(3-2*t)},calm=matchMedia('(prefers-reduced-motion:reduce)');
const hash=n=>{const x=Math.sin(n*127.1+11.7)*43758.5453;return x-Math.floor(x)};
const TONES=[['#1f5a3c','#2f7a4b','#4c9c58','#83c169'],['#2a6a3d','#3d8a4a','#68ac53','#a8d06a']];
let cv,c,W=0,H=0,S=1,dpr=1,G=0,goal=0,t=0,last=0,raf=0,on=false,fruit=null,anchor=null,pour=0,drops=[],falling=[],tips=[],scenery=null,first=true;

const style=document.createElement('style');style.textContent=`
#arbre .v43-tree-stage{max-width:none!important;height:clamp(420px,56vw,560px)!important;background:#25312e!important;margin:14px 0 18px!important}
#arbre .v43-tree-stage:after{content:none!important}#arbre .v43-tree-stage canvas{position:absolute;inset:0;width:100%;height:100%}
#arbre .v43-fruit{width:84px!important;height:96px!important;padding:0!important;border:0!important;background:none!important;box-shadow:none!important;border-radius:20px!important;animation:none!important;transform:translate(-50%,-6px)!important;transform-origin:50% 0;filter:drop-shadow(0 8px 10px #0007) drop-shadow(0 0 16px #ffdf7a)!important}
#arbre .v43-fruit svg{width:100%;height:100%;display:block;transform-origin:50% 0;animation:v51-balance 2.6s ease-in-out infinite}
#arbre .v43-fruit:after{content:"cueillir"!important;font:800 15px Nunito,system-ui,sans-serif!important;background:#f3da63!important;color:#25282a!important;border-radius:12px!important;padding:5px 12px!important;bottom:-30px!important}
#arbre .v43-tree-control button{min-height:52px!important;padding:12px 28px!important;font-size:18px!important;text-transform:lowercase}
@keyframes v51-balance{0%,100%{transform:rotate(-6deg)}50%{transform:rotate(6deg)}}
@media(prefers-reduced-motion:reduce){#arbre .v43-fruit svg{animation:none}}`;document.head.append(style);
const FRUIT='<svg viewBox="0 0 84 96" aria-hidden="true"><path d="M42 2C41 12 41 17 42 25" fill="none" stroke="#5b3c26" stroke-width="5" stroke-linecap="round"/><path d="M43 15C52 3 68 4 74 11 65 22 51 23 43 15Z" fill="#6bb05a" stroke="#25282a" stroke-width="3"/><circle cx="42" cy="58" r="32" fill="#f6c453" stroke="#25282a" stroke-width="4"/><path d="M15 70A32 32 0 0 0 69 70C56 80 28 80 15 70Z" fill="#dba235"/><ellipse cx="27" cy="41" rx="9" ry="5" fill="#fff" opacity=".5" transform="rotate(-35 27 41)"/><g fill="#fff" stroke="#25282a" stroke-width="3"><ellipse cx="32" cy="56" rx="8" ry="10"/><ellipse cx="53" cy="56" rx="8" ry="10"/></g><circle cx="33" cy="58" r="4.6" fill="#25282a"/><circle cx="52" cy="58" r="4.6" fill="#25282a"/><circle cx="31" cy="55" r="1.8" fill="#fff"/><circle cx="50" cy="55" r="1.8" fill="#fff"/><path d="M33 72Q42 81 52 72" fill="none" stroke="#25282a" stroke-width="3.5" stroke-linecap="round"/></svg>';

/* ---------- Décor : la verrière (dessinée une seule fois par taille) ---------- */
function sky(){const h=Number(new Intl.DateTimeFormat('fr-FR',{hour:'numeric',hour12:false,timeZone:'Europe/Paris'}).format(new Date()).replace(/\D/g,''));return h>=8&&h<17?['#8fc3d8','#dff0e4','#7ba97c',0]:h>=6&&h<8||h>=17&&h<20?['#54648f','#f3b98a','#5d7a63',0]:['#141d33','#35506b','#22403d',1]}
function decor(){
 scenery=document.createElement('canvas');scenery.width=cv.width;scenery.height=cv.height;const g=scenery.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);
 const [a,b,hill,night]=sky(),cx=W/2,fy=H*.8;
 let q=g.createLinearGradient(0,0,0,fy);q.addColorStop(0,a);q.addColorStop(1,b);g.fillStyle=q;g.fillRect(0,0,W,H);
 if(night){for(let i=0;i<70;i++){g.fillStyle=`rgba(255,250,225,${.3+hash(i)*.6})`;g.beginPath();g.arc(hash(i+9)*W,hash(i+70)*fy*.7,.6+hash(i+5)*1.2,0,TAU);g.fill()}g.fillStyle='#fdf3cf';g.beginPath();g.arc(cx+W*.27,H*.17,20*S,0,TAU);g.fill()}
 for(let l=0;l<3;l++){g.globalAlpha=.45+.25*l;g.fillStyle=hill;g.beginPath();g.moveTo(0,fy);for(let x=0;x<=W;x+=12)g.lineTo(x,fy-(80-l*22)*S-Math.sin(x*.008/S+l*2.1)*20*S-Math.sin(x*.021/S+l)*8*S);g.lineTo(W,fy);g.fill()}g.globalAlpha=1;
 // Armature : montants, traverses et grand arc
 const R=Math.min(W*.47,330*S),top=H*.03,arcY=top+R*.62,steel='#2c3534',hi='#5d6a66';
 const bar=(d,w)=>{g.strokeStyle=steel;g.lineWidth=w;g.stroke(d);g.save();g.translate(-w*.22,-w*.1);g.strokeStyle=hi;g.lineWidth=Math.max(1,w*.2);g.stroke(d);g.restore()};
 const P=f=>{const p=new Path2D();f(p);return p};const step=92*S;
 for(let x=cx%step;x<=W;x+=step)bar(P(p=>{p.moveTo(x,0);p.lineTo(x,fy)}),4*S);
 for(const y of [.24,.46,.66])bar(P(p=>{p.moveTo(0,H*y);p.lineTo(W,H*y)}),4*S);
 bar(P(p=>{p.moveTo(cx-R,fy);p.lineTo(cx-R,arcY);p.bezierCurveTo(cx-R,top-R*.18,cx+R,top-R*.18,cx+R,arcY);p.lineTo(cx+R,fy)}),13*S);
 for(let i=1;i<8;i++){const an=Math.PI*(1+i/8);bar(P(p=>{p.moveTo(cx,arcY);p.lineTo(cx+Math.cos(an)*R*.99,arcY+Math.sin(an)*R*.53)}),3*S)}
 bar(P(p=>{p.ellipse(cx,arcY,R*.38,R*.21,0,Math.PI,TAU)}),5*S);
 // Reflets sur les vitres
 g.save();g.globalAlpha=night?.05:.13;g.fillStyle='#fff';for(let i=0;i<5;i++){const x=W*(.06+i*.22);g.beginPath();g.moveTo(x,0);g.lineTo(x+46*S,0);g.lineTo(x-90*S,fy);g.lineTo(x-136*S,fy);g.fill()}g.restore();
 // Soubassement et dallage en damier
 q=g.createLinearGradient(0,fy-34*S,0,fy);q.addColorStop(0,'#e4dcc4');q.addColorStop(1,'#b3a88c');g.fillStyle=q;g.fillRect(0,fy-30*S,W,30*S);g.fillStyle='#8f856c';g.fillRect(0,fy-30*S,W,3*S);
 g.fillStyle='#ded5ba';g.fillRect(0,fy,W,H-fy);const rows=5,vy=fy-120*S;for(let r=0;r<rows;r++){const y0=fy+(H-fy)*Math.pow(r/rows,1.5),y1=fy+(H-fy)*Math.pow((r+1)/rows,1.5),k0=(y0-vy)/(fy-vy),k1=(y1-vy)/(fy-vy);for(let i=-26;i<26;i++){if((i+r)&1)continue;const w=58*S;g.fillStyle='#3f4a47';g.beginPath();g.moveTo(cx+i*w*k0,y0);g.lineTo(cx+(i+1)*w*k0,y0);g.lineTo(cx+(i+1)*w*k1,y1);g.lineTo(cx+i*w*k1,y1);g.fill()}}
 q=g.createLinearGradient(0,fy,0,H);q.addColorStop(0,'#0006');q.addColorStop(.5,'#0000');g.fillStyle=q;g.fillRect(0,fy,W,H-fy);
 if(night){g.fillStyle='#0b152844';g.fillRect(0,0,W,H)}
 // Fougères en pots, sur les côtés
 for(const s of [-1,1]){const x=cx+s*Math.min(W*.42,300*S),y=fy+16*S;if(W<520)continue;for(let i=0;i<15;i++){const an=-Math.PI/2+(i-7)*.2,L=(62+hash(i)*22)*S;g.strokeStyle=i%2?'#2f7a4b':'#4c9c58';g.lineWidth=6*S;g.lineCap='round';g.beginPath();g.moveTo(x,y-32*S);g.quadraticCurveTo(x+Math.cos(an)*L*.6,y-32*S+Math.sin(an)*L*1.1,x+Math.cos(an)*L*1.15,y-32*S+Math.sin(an)*L*.55);g.stroke()}g.fillStyle='#b8623f';g.beginPath();g.moveTo(x-25*S,y-36*S);g.lineTo(x+25*S,y-36*S);g.lineTo(x+18*S,y+8*S);g.lineTo(x-18*S,y+8*S);g.fill();g.fillStyle='#d37a50';g.fillRect(x-29*S,y-40*S,58*S,10*S)}
}
function planter(){ // jardinière en pierre avec cartel en laiton
 c.fillStyle='#0004';c.beginPath();c.ellipse(0,64,170,15,0,0,TAU);c.fill();
 let q=c.createLinearGradient(-130,0,130,0);q.addColorStop(0,'#8d8571');q.addColorStop(.3,'#efe7d0');q.addColorStop(.7,'#c9bfa4');q.addColorStop(1,'#7d755f');
 c.fillStyle=q;c.beginPath();c.moveTo(-118,2);c.lineTo(118,2);c.bezierCurveTo(116,40,84,50,78,62);c.lineTo(-78,62);c.bezierCurveTo(-84,50,-116,40,-118,2);c.fill();
 c.beginPath();c.roundRect(-130,-10,260,18,7);c.fill();c.fillStyle='#0002';c.fillRect(-122,7,244,4);
 const b=c.createLinearGradient(-44,18,44,44);b.addColorStop(0,'#b98a35');b.addColorStop(.45,'#f7e19a');b.addColorStop(1,'#a87927');c.fillStyle=b;c.beginPath();c.roundRect(-50,20,100,26,5);c.fill();c.fillStyle='#3a2a10';c.font='900 15px Nunito,system-ui,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(goal?'stade '+Math.round(goal)+' sur 6':'jeune pousse',0,33.5);
}
function rope(){for(const s of [-1,1]){const x=s*205;if(W<480)continue;c.strokeStyle='#8f2f3b';c.lineWidth=8;c.lineCap='round';c.beginPath();c.moveTo(x,12);c.quadraticCurveTo(x+s*62,62,x+s*124,12);c.stroke();for(const p of [x,x+s*124]){const q=c.createLinearGradient(p-5,0,p+5,0);q.addColorStop(0,'#9c7327');q.addColorStop(.4,'#fbe9ac');q.addColorStop(1,'#8d641e');c.fillStyle=q;c.fillRect(p-4,4,8,74);c.beginPath();c.arc(p,2,8,0,TAU);c.fill();c.beginPath();c.ellipse(p,80,18,6,0,0,TAU);c.fill()}}}

/* ---------- L'arbre ---------- */
function tree(){
 const wood=[],tones=[new Path2D(),new Path2D(),new Path2D(),new Path2D()],flowers=[];tips=[];const wind=calm.matches?0:Math.sin(t*.9)*.6+Math.sin(t*2.1)*.25;
 const cluster=(x,y,r,id)=>{const n=Math.round(5+r*.55);for(let i=0;i<n;i++){const a=hash(id*7.3+i)*TAU,d=Math.sqrt(hash(id*3.1+i*1.7))*r,lx=x+Math.cos(a)*d*1.15,ly=y+Math.sin(a)*d*.85,k=(ly-y)/r-(lx-x)/r*.35,tone=clamp(Math.round(1.5-k*1.5+hash(i+id)*1.2-.6),0,3),s=(4.4+hash(i*2+id)*3.6)*(.7+Math.min(r,24)/60),ro=a+wind*.25+Math.sin(t*1.7+i)*.06*(calm.matches?0:1),p=tones[tone];p.moveTo(lx+Math.cos(ro)*s*1.5,ly+Math.sin(ro)*s*1.5);p.ellipse(lx,ly,s*1.5,s*.8,ro,0,TAU)}if(goal>=5&&hash(id*1.9)>.9)flowers.push([x+(hash(id)-.5)*r,y+(hash(id+4)-.5)*r])};
 (function grow(x,y,a,len,w,depth,id){
  const l=smooth((G-depth*.62)/1.3);if(l<=.02||depth>6)return;
  const an=a+wind*.012*(depth+1)*(1+depth*.4),L=len*l,x2=x+Math.cos(an)*L,y2=y+Math.sin(an)*L,bend=(hash(id*5.7)-.5)*L*.3;
  wood.push([x,y,x+Math.cos(an)*L*.5-Math.sin(an)*bend,y+Math.sin(an)*L*.5+Math.cos(an)*bend,x2,y2,w*l,depth]);
  const next=smooth((G-(depth+1)*.62)/1.3);
  if(depth>=2||G<2.4){const r=(7+G*2.5)*(.45+.55*l)*(depth>=2?1:.8);cluster(x2,y2,r,id);if(depth>=3)cluster(x+(x2-x)*.5,y+(y2-y)*.5,r*.7,id+.5);if(depth>=2||G<2.4)tips.push([x2,y2,id,next])}
  const kids=depth===0?3:hash(id*2.3)>.62?3:2;for(let i=0;i<kids;i++){const spread=(i-(kids-1)/2)*(depth===0?.62:.66)+(hash(id*9.1+i)-.5)*.28;grow(x2,y2,a+spread-(a+spread+Math.PI/2)*.06,len*(.74+hash(id+i*3.3)*.12),w*.64,depth+1,id*3+i+1)}
 })(0,-4,-Math.PI/2+.03,40+10*Math.max(1,G),6+4*G,0,1);
 c.lineCap='round';for(const [col,k,o] of [['#3b2519',1,0],['#7a5236',.72,-.12],['#a67c52',.22,-.24]]){c.strokeStyle=col;for(const b of wood){const w=b[6]*k;if(w<.5)continue;c.lineWidth=w;const d=b[6]*o;c.beginPath();c.moveTo(b[0]+d,b[1]);c.quadraticCurveTo(b[2]+d,b[3],b[4]+d*.7,b[5]);c.stroke()}}
 c.save();c.shadowColor='#0b241966';c.shadowBlur=14;c.shadowOffsetY=6*dpr;c.fillStyle=TONES[0][0];c.fill(tones[0]);c.restore();for(let i=1;i<4;i++){c.fillStyle=TONES[1][i];c.fill(tones[i])}
 for(const [x,y] of flowers){c.fillStyle='#fff6d6';for(let i=0;i<5;i++){const a=i/5*TAU;c.beginPath();c.arc(x+Math.cos(a)*3.6,y+Math.sin(a)*3.6,2.9,0,TAU);c.fill()}c.fillStyle='#f3b83f';c.beginPath();c.arc(x,y,2.4,0,TAU);c.fill()}
}
function soil(){c.fillStyle='#4b3021';c.beginPath();c.ellipse(0,-7,112,11,0,0,TAU);c.fill();c.fillStyle='#2f1d13';c.beginPath();c.ellipse(0,-6,80,6,0,0,TAU);c.fill();c.fillStyle='#5f9a52';for(let i=0;i<26;i++){const x=(hash(i)-.5)*200;c.beginPath();c.ellipse(x,-9+hash(i+3)*4,5+hash(i+8)*5,3,0,0,TAU);c.fill()}}
function can(){if(pour<=0)return;const p=1-pour,a=smooth(p/.25)*smooth((1-p)/.18),x=-150+20*a,y=-190;c.save();c.globalAlpha=a;c.translate(x,y);c.rotate(.62*a);c.lineWidth=5;c.strokeStyle='#25282a';c.lineJoin='round';c.fillStyle='#f3da63';c.beginPath();c.moveTo(34,8);c.lineTo(88,-26);c.lineTo(94,-16);c.lineTo(34,30);c.fill();c.stroke();c.beginPath();c.moveTo(84,-36);c.lineTo(103,-9);c.lineTo(95,-4);c.lineTo(78,-31);c.closePath();c.fill();c.stroke();c.beginPath();c.roundRect(-34,-26,70,62,9);c.fill();c.stroke();c.beginPath();c.arc(-36,4,24,Math.PI*.55,Math.PI*1.45);c.stroke();c.beginPath();c.ellipse(1,-26,30,14,0,Math.PI,TAU);c.stroke();c.restore();
 if(a>.6)for(let i=0;i<3;i++)drops.push({x:x+88+Math.random()*16,y:y+44+Math.random()*10,vx:34+Math.random()*34,vy:40,t:0})}
function draw(dt){
 c.setTransform(1,0,0,1,0,0);c.drawImage(scenery,0,0);c.setTransform(dpr*S,0,0,dpr*S,dpr*W/2,dpr*H*.8);
 rope();soil();tree();planter();can();
 for(const d of drops){d.t+=dt;d.vy+=560*dt;d.x+=d.vx*dt;d.y+=d.vy*dt;c.fillStyle='#bfe6f5';c.beginPath();c.ellipse(d.x,d.y,2.2,5,-.15,0,TAU);c.fill()}drops=drops.filter(d=>d.y<-8);
 if(!calm.matches&&G>2&&falling.length<7&&Math.random()<dt*.35&&tips.length){const q=tips[Math.floor(Math.random()*tips.length)];falling.push({x:q[0],y:q[1],t:Math.random()*9})}
 for(const f of falling){f.t+=dt;f.y+=26*dt;f.x+=Math.sin(f.t*2.2)*24*dt;c.save();c.translate(f.x,f.y);c.rotate(Math.sin(f.t*2.2)*.9);c.fillStyle='#83c169';c.beginPath();c.ellipse(0,0,7,3.6,0,0,TAU);c.fill();c.restore()}falling=falling.filter(f=>f.y<50);
 const q=c.createRadialGradient(-60,-330,10,-60,-260,330);q.addColorStop(0,'#fff3c52e');q.addColorStop(1,'#fff3c500');c.fillStyle=q;c.fillRect(-W/S,-H/S,2*W/S,2*H/S);
 if(fruit&&!fruit.hidden&&tips.length){if(!anchor||!tips.some(k=>k[2]===anchor)){const low=[...tips].sort((a,b)=>Math.abs(a[0]-58-G*7)+Math.abs(a[1]+90+G*17)-Math.abs(b[0]-58-G*7)-Math.abs(b[1]+90+G*17));anchor=low[0][2]}const k=tips.find(k=>k[2]===anchor);fruit.style.left=clamp(W/2+k[0]*S,50,W-50)+'px';fruit.style.top=H*.8+k[1]*S+'px'}else anchor=null;
}
function size(){if(!cv)return;const r=cv.parentElement;W=r.clientWidth;H=r.clientHeight;if(!W||!H)return;dpr=Math.min(2,devicePixelRatio||1);cv.width=W*dpr;cv.height=H*dpr;S=Math.min(H/500,W/440);decor();draw(0)}
function loop(now){raf=0;if(!on||document.hidden||!W)return;const dt=Math.min(.05,(now-last)/1000);last=now;t+=dt;G+=(pousse(goal)-G)*(1-Math.exp(-dt*(pour>0?.2:1.5)));if(pour>0)pour=Math.max(0,pour-dt/2.4);draw(dt);raf=requestAnimationFrame(loop)}
function wake(){if(!raf&&on&&!document.hidden){last=performance.now();raf=requestAnimationFrame(loop)}}
const pousse=n=>n?.95+n*.842:.75;
window.v51Arbre={
 mount(stage,button){cv=document.createElement('canvas');cv.setAttribute('role','img');cv.setAttribute('aria-label','Ton arbre à vacres dans la verrière du musée');c=cv.getContext('2d');stage.prepend(cv);fruit=button;button.innerHTML=FRUIT;new ResizeObserver(size).observe(stage);new IntersectionObserver(e=>{on=e[e.length-1].isIntersecting;wake()}).observe(stage);document.addEventListener('visibilitychange',wake)},
 stage(n){goal=clamp(Number(n)||0,0,6);if(first||calm.matches){first=false;G=calm.matches?pousse(goal):pousse(goal)*.55;if(W)draw(0)}},
 water(){if(!calm.matches){pour=1;wake()}},
 async pick(){if(calm.matches||!fruit?.animate)return;await fruit.animate([{translate:'0 0',scale:1},{translate:'0 -14px',scale:1.18,offset:.3},{translate:'0 180px',scale:.5,opacity:0}],{duration:620,easing:'ease-in'}).finished.catch(()=>{})}
};
})();
