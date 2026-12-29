/* VACRE 5.1 — Roue de fête foraine qu'on lance au doigt. Le serveur choisit le lot ; la roue s'arrête dessus. */
(function(){
'use strict';
const $=id=>document.getElementById(id),area=document.querySelector('#roue .wheel-area'),btn=$('spin-button'),out=$('wheel-result');
if(!area||!btn||!out||typeof wheelRewards==='undefined')return;
const TAU=Math.PI*2,rad=d=>d*Math.PI/180,mod=(a,n)=>((a%n)+n)%n,clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),calm=matchMedia('(prefers-reduced-motion:reduce)'),INK='#25282a';
const style=document.createElement('style');style.textContent=`@layer interface{
#roue .wheel-inner{background:radial-gradient(ellipse at 50% 46%,#3f4a63,#232a3d 62%,#191e2d)!important;color:#fbf3da!important;overflow:hidden!important;position:relative!important}
#roue .wheel-title{color:#fbf3da!important}#roue .wheel-description{color:#d9d5c6!important;margin:0 auto!important;max-width:46ch!important}
#roue #wheel-result{color:#fbf3da!important;font-size:20px!important;font-weight:900!important;min-height:32px!important;margin:6px 0 0!important}
#roue .wheel-area{width:min(520px,100%)!important;aspect-ratio:1/1.12!important;margin:8px auto 0!important;filter:none!important}
#roue :is(.wheel-pointer,.wheel-center,#wheel){display:none!important}#roue #spin-button{position:absolute!important;width:1px!important;height:1px!important;min-height:0!important;padding:0!important;overflow:hidden!important;clip-path:inset(50%)!important}
#roue .v51-roue{position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:grab;border-radius:24px}#roue .v51-roue:active{cursor:grabbing}#roue .v51-roue.v51-off{cursor:default}
}`;document.head.append(style);
btn.tabIndex=-1;btn.setAttribute('aria-hidden','true');
const cv=document.createElement('canvas');cv.className='v51-roue';cv.tabIndex=0;cv.setAttribute('role','button');cv.setAttribute('aria-label','Lancer la roue : fais-la tourner avec le doigt, ou appuie sur Entrée');area.append(cv);const c=cv.getContext('2d');
const logo=new Image();logo.src='vacre-logo-45.svg';
const COL=['#f3da63','#e4574f','#fbf3da','#3f8fbf','#f3da63','#6cae6b','#fbf3da','#9a6cc9'],DARKTXT=[1,0,1,0,1,0,1,0];
let rot=0,vel=0,mode='idle',held=null,W=0,dpr=1,t=0,last=0,raf=0,on=false,flap=0,peg=0,face=null,plan=null,bits=[],glow=0;
const ready=()=>{try{return !!currentUser&&wheelReady&&wheelCanSpin&&!wheelSpinning}catch(e){return false}};

function coin(g,x,y,r){g.fillStyle='#b98216';g.beginPath();g.arc(x,y+r*.12,r,0,TAU);g.fill();g.fillStyle='#ffd447';g.beginPath();g.arc(x,y,r,0,TAU);g.fill();g.strokeStyle=INK;g.lineWidth=r*.16;g.stroke();g.fillStyle=INK;g.font=`900 ${r*1.15}px Nunito,system-ui,sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText('U',x,y+r*.06)}
function pack(g,x,y,h){const w=h*.68;g.save();g.translate(x,y);g.fillStyle='#ffe272';g.strokeStyle=INK;g.lineWidth=h*.06;g.lineJoin='round';g.beginPath();g.moveTo(-w/2,-h/2);for(let i=0;i<=6;i++)g.lineTo(-w/2+w*i/6,-h/2+(i%2?-h*.05:0));g.lineTo(w/2,h/2);for(let i=6;i>=0;i--)g.lineTo(-w/2+w*i/6,h/2+(i%2?h*.05:0));g.closePath();g.fill();g.stroke();g.fillStyle=INK;g.fillRect(-w/2,-h*.14,w,h*.36);g.strokeStyle='#ffe272';g.lineWidth=h*.07;g.lineCap='round';g.beginPath();g.moveTo(-w*.17,-h*.05);g.lineTo(0,h*.14);g.lineTo(w*.17,-h*.05);g.stroke();g.restore()}
const low=l=>l==='U'?l:l.toLowerCase();
function paint(){ // disque dessiné une fois, puis tourné
 face=document.createElement('canvas');const n=Math.round(860);face.width=face.height=n;const g=face.getContext('2d');g.translate(n/2,n/2);const R=n/2-4;
 for(let i=0;i<8;i++){g.save();g.rotate(rad(i*45-90));g.fillStyle=COL[i];g.beginPath();g.moveTo(0,0);g.arc(0,0,R*.9,0,rad(45));g.fill();const q=g.createRadialGradient(0,0,R*.2,0,0,R*.9);q.addColorStop(0,'#0000');q.addColorStop(1,'#0002');g.fillStyle=q;g.fill();g.strokeStyle=INK;g.lineWidth=6;g.stroke();g.restore();
  g.save();g.rotate(rad((i+.5)*45));const lines=wheelRewards[i].short.map(String),txt=lines.join(' '),jack=/jack/i.test(txt),b=jack||/boost/i.test(txt),u=jack||/\bU\b/i.test(txt);
  if(b&&u){coin(g,-30,-R*.72,24);pack(g,28,-R*.72,62)}else if(b)pack(g,0,-R*.71,82);else coin(g,0,-R*.71,34);
  g.fillStyle=DARKTXT[i]?INK:'#fff';g.textAlign='center';g.textBaseline='middle';lines.forEach((l,j)=>{let s=j||lines.length===1?25:31;g.font=`900 ${s}px Nunito,system-ui,sans-serif`;while(g.measureText(low(l)).width>R*(.4-j*.07)&&s>13){s--;g.font=`900 ${s}px Nunito,system-ui,sans-serif`}g.fillText(low(l),0,-R*.53+j*29)});g.restore()}
 g.strokeStyle=INK;g.lineWidth=R*.115;g.beginPath();g.arc(0,0,R*.94,0,TAU);g.stroke();g.strokeStyle='#d99a2b';g.lineWidth=R*.075;g.stroke();g.strokeStyle='#ffe59a';g.lineWidth=3;g.beginPath();g.arc(0,0,R*.968,0,TAU);g.stroke();
 for(let i=0;i<16;i++){const a=rad(i*22.5-90);g.fillStyle='#fff8e0';g.strokeStyle=INK;g.lineWidth=4;g.beginPath();g.arc(Math.cos(a)*R*.94,Math.sin(a)*R*.94,i%2?6:10,0,TAU);g.fill();g.stroke()}
}
function draw(){
 const s=W/520;c.setTransform(dpr*s,0,0,dpr*s,0,0);c.clearRect(0,0,520,584);const cx=260,cy=268,R=222;
 // Pied
 c.fillStyle='#0005';c.beginPath();c.ellipse(cx,566,165,13,0,0,TAU);c.fill();c.strokeStyle=INK;c.lineWidth=6;c.lineJoin='round';for(const d of [-1,1]){c.fillStyle='#d1434d';c.beginPath();c.moveTo(cx+d*8,cy);c.lineTo(cx+d*44,cy);c.lineTo(cx+d*134,556);c.lineTo(cx+d*92,556);c.closePath();c.fill();c.stroke()}c.fillStyle='#f3da63';c.beginPath();c.roundRect(cx-158,546,316,20,9);c.fill();c.stroke();
 // Couronne d'ampoules
 c.fillStyle='#d1434d';c.beginPath();c.arc(cx,cy,R+26,0,TAU);c.fill();c.stroke();for(let i=0;i<24;i++){const a=i/24*TAU-Math.PI/2,x=cx+Math.cos(a)*(R+13),y=cy+Math.sin(a)*(R+13),lit=calm.matches||(mode==='idle'?Math.floor(t*2)%2===i%2:mode==='won'?Math.floor(t*9)%2===i%2:mod(i-Math.floor(t*22),6)<3);if(lit){const q=c.createRadialGradient(x,y,1,x,y,17);q.addColorStop(0,'#fff2b0cc');q.addColorStop(1,'#fff2b000');c.fillStyle=q;c.fillRect(x-17,y-17,34,34)}c.fillStyle=lit?'#fff6cf':'#a06a3a';c.beginPath();c.arc(x,y,5.6,0,TAU);c.fill()}
 c.save();c.translate(cx,cy);c.rotate(rad(rot));c.drawImage(face,-R,-R,R*2,R*2);c.restore();
 if(glow>.01&&plan){c.save();c.translate(cx,cy);c.rotate(rad(rot+plan.i*45-90));c.globalAlpha=glow*(.55+.45*Math.sin(t*9));c.strokeStyle='#fff';c.lineWidth=9;c.beginPath();c.moveTo(0,0);c.arc(0,0,R*.9,0,rad(45));c.closePath();c.stroke();c.restore()}
 // Moyeu et languette
 c.fillStyle='#d99a2b';c.strokeStyle=INK;c.lineWidth=6;c.beginPath();c.arc(cx,cy,47,0,TAU);c.fill();c.stroke();c.save();c.beginPath();c.arc(cx,cy,37,0,TAU);c.fillStyle='#000';c.fill();c.clip();if(logo.complete&&logo.naturalWidth)c.drawImage(logo,cx-47,cy-49.5,103,103);c.restore();
 c.save();c.translate(cx,20);c.rotate(flap);c.fillStyle='#fbf3da';c.beginPath();c.moveTo(-19,-8);c.quadraticCurveTo(0,-22,19,-8);c.lineTo(3,46);c.quadraticCurveTo(0,51,-3,46);c.closePath();c.fill();c.stroke();c.fillStyle='#d1434d';c.beginPath();c.arc(0,0,7.5,0,TAU);c.fill();c.stroke();c.restore();
 // Invitation : une main qui montre le geste
 if(mode==='idle'&&ready()&&!calm.matches){const p=(t*.42)%1.35;if(p<1){const e=p*p*(3-2*p),a=rad(-28+e*92),x=cx+Math.cos(a-.9)*172,y=cy+Math.sin(a-.9)*172;c.globalAlpha=Math.sin(p*Math.PI);c.strokeStyle='#fff';c.lineWidth=9;c.lineCap='round';c.beginPath();c.arc(cx,cy,172,rad(-28)-.9,a-.9);c.stroke();c.fillStyle='#fff';c.strokeStyle=INK;c.lineWidth=4;c.beginPath();c.arc(x,y,17,0,TAU);c.fill();c.stroke();c.globalAlpha=1}}
 for(const b of bits){c.save();c.globalAlpha=clamp((1-b.t)*2,0,1);c.translate(b.x,b.y);c.rotate(b.a);c.scale(1,Math.cos(b.a*2));c.fillStyle=b.c;c.fillRect(-6,-4,12,8);c.restore()}
}
function tick(now){
 raf=0;if(!on||document.hidden)return;const dt=Math.min(.04,(now-last)/1000);last=now;t+=dt;const before=rot;
 if(mode==='wait')rot+=vel*dt;
 else if(mode==='stop'){plan.t=Math.min(plan.T,plan.t+dt);const k=plan.t/plan.T;rot=plan.from+plan.D*(2*k-k*k);if(plan.t>=plan.T){rot=plan.from+plan.D;mode='won';plan.done()}}
 else if(mode==='free'){rot+=vel*dt;vel*=Math.exp(-dt*2.6);if(Math.abs(vel)<4)mode='idle'}
 const k=Math.floor(rot/22.5);if(k!==peg){flap=clamp(-(rot-before)/Math.max(dt,.008)*.0011,-.55,.55)||flap;peg=k}else flap*=Math.exp(-dt*13);
 if(mode==='won')glow=Math.min(1,glow+dt*3);else glow*=Math.exp(-dt*5);
 for(const b of bits){b.t+=dt/2.4;b.vy+=300*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.a+=b.w*dt}bits=bits.filter(b=>b.t<1);
 cv.classList.toggle('v51-off',!ready()&&mode==='idle');draw();raf=requestAnimationFrame(tick);
}
const wake=()=>{if(!raf&&on&&!document.hidden){last=performance.now();raf=requestAnimationFrame(tick)}};
new ResizeObserver(()=>{W=area.clientWidth;if(!W)return;dpr=Math.min(2,devicePixelRatio||1);cv.width=W*dpr;cv.height=W*1.12*dpr;if(!face)paint();draw()}).observe(area);
new IntersectionObserver(e=>{on=e[e.length-1].isIntersecting;wake()}).observe(area);document.addEventListener('visibilitychange',wake);
document.fonts?.ready.then(()=>{paint()});logo.onload=()=>W&&draw();

/* ---------- Le geste ---------- */
const angle=e=>{const r=cv.getBoundingClientRect(),s=r.width/520;return Math.atan2(e.clientY-r.top-268*s,e.clientX-r.left-260*s)*180/Math.PI};
cv.addEventListener('pointerdown',e=>{if(!['idle','free','won'].includes(mode))return;const r=cv.getBoundingClientRect(),s=r.width/520;if(Math.hypot(e.clientX-r.left-260*s,e.clientY-r.top-268*s)>255*s)return;e.preventDefault();try{cv.setPointerCapture(e.pointerId)}catch(_){}mode='drag';held={a:angle(e),log:[[performance.now(),0]],sum:0,ok:ready()}});
cv.addEventListener('pointermove',e=>{if(mode!=='drag'||!held)return;const a=angle(e);let d=a-held.a;d=mod(d+180,360)-180;held.a=a;held.sum+=d;rot+=held.ok?d:d*.12;const n=performance.now();held.log.push([n,held.sum]);while(held.log.length>2&&n-held.log[0][0]>110)held.log.shift()});
const drop=()=>{if(mode!=='drag'||!held)return;const h=held,n=performance.now(),f=h.log[0],l=h.log[h.log.length-1];held=null;vel=n-l[0]>90?0:(l[1]-f[1])/Math.max(.016,(l[0]-f[0])/1000);
 if(!h.ok){mode='free';vel=clamp(vel*.1,-50,50);if(typeof currentUser!=='undefined'&&!currentUser)out.textContent='Connecte-toi pour tourner la roue.';return}
 if(Math.abs(vel)<170){mode='free';if(Math.abs(h.sum)>6)out.textContent='Un peu plus fort ! Lance-la d’un coup de doigt.';return}
 launch(clamp(Math.abs(vel),620,1500)*Math.sign(vel))};
cv.addEventListener('pointerup',drop);cv.addEventListener('pointercancel',drop);
cv.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&!e.repeat){e.preventDefault();if(ready()&&mode!=='drag')launch(900)}});

async function launch(speed){
 if(!ready())return;wheelSpinning=true;updateWheelButton();vel=speed;mode='wait';plan=null;out.textContent='La roue tourne…';wake();
 try{
  const {data,error}=await supabaseClient.rpc('vacre_wheel_spin');if(error)throw error;
  const i=Number(data.reward_index);if(!Number.isInteger(i)||i<0||i>=wheelRewards.length)throw Error('Récompense inconnue.');wheelCanSpin=false;
  await stopOn(i,speed);
  const coins=Number(data.uracoin_awarded||0),boosters=Number(data.boosters_awarded||0),prizes=[];if(coins)prizes.push(coins.toLocaleString('fr-FR',{maximumFractionDigits:2})+' urabucks');if(boosters)prizes.push(boosters+' booster'+(boosters>1?'s':''));
  out.textContent='Tu gagnes '+(prizes.join(' et ')||'ta récompense')+' !';
  if(!calm.matches)for(let k=0;k<90;k++)bits.push({x:260+(Math.random()-.5)*120,y:40,vx:(Math.random()-.5)*520,vy:-Math.random()*220,a:Math.random()*6,w:(Math.random()-.5)*14,t:0,c:COL[k%8]});
  await window.v23RefreshInventory?.();await Promise.allSettled([loadMarketWallet(),refreshServerBoosters()]);
 }catch(e){mode='free';out.textContent='Impossible de tourner la roue : '+e.message}
 finally{wheelSpinning=false;wheelReady=true;updateWheelButton()}
}
function stopOn(i,speed){return new Promise(done=>{
 const dir=Math.sign(speed),v=Math.abs(speed),goal=360-(i+.5)*45+(Math.random()-.5)*28;
 if(calm.matches||!on||document.hidden){rot=goal;plan={i};mode='won';draw();return done()}
 let D=mod(dir*(goal-rot),360);while(D<v*2.1)D+=360;plan={i,from:rot,D:dir*D,T:2*D/v,t:0,done};mode='stop';
 setTimeout(()=>{if(mode==='stop'){rot=plan.from+plan.D;mode='won';draw();done()}},plan.T*1000+2500)})}
window.spinWheel=()=>{if(ready())launch(900)};
const hint=()=>{if(ready()&&/disponible/.test(out.textContent))out.textContent=out.textContent.replace(/^Un tour disponible !.*?(\(.*\))?$/,(m,p)=>'Lance la roue avec ton doigt ! '+(p||''))};
new MutationObserver(hint).observe(out,{childList:true,characterData:true,subtree:true});hint();
})();
