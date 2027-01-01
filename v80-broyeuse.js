/* La broyeuse : les cartes en trop deviennent des urabucks. Le serveur compte et garde toujours un exemplaire (vacre_80_broyer). */
(function(){
'use strict';
const S=document.getElementById('convertisseur');if(!S)return;
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e},calme=matchMedia('(prefers-reduced-motion:reduce)'),fmt=n=>Number(n).toLocaleString('fr-FR',{maximumFractionDigits:0}),dodo=ms=>new Promise(r=>setTimeout(r,ms));
const user=()=>{try{return currentUser}catch(e){return null}},rpc=async(n,a={})=>{const {data,error}=await supabaseClient.rpc(n,a);if(error)throw error;return data},beau=n=>typeof vacreBotDisplayName==='function'?vacreBotDisplayName(n):n,pl=(n,t)=>fmt(n)+' '+t+(n>1?'s':'');
const RAR=[['common','communes',2,'#9aa5ad'],['rare','rares',5,'#4a9ce8'],['epic','épiques',10,'#ac70f0'],['legendary','légendaires',30,'#efb92f'],['mythic','mythiques',70,'#e4505c']],COUL=Object.fromEntries(RAR.map(r=>[r[0],r[3]])),INK='#25282a';
S.innerHTML=`<h2>la broyeuse</h2><p class="b80-intro">Tes cartes en trop deviennent des urabucks. Il te reste toujours au moins un exemplaire de chaque.</p>
<div class="b80"><div class="b80-machine"><canvas role="img" aria-label="La broyeuse à cartes"></canvas><div class="b80-compte"><strong>0 U</strong><span></span></div>
<button type="button" class="b80-go"><i></i><span>maintenir pour broyer</span></button><p class="b80-dit" role="status"></p></div>
<div class="b80-choix"><label class="b80-garde"><input type="checkbox" role="switch"><span><b>garder de quoi évoluer</b><small></small></span></label>
<div class="b80-tete"><h3>mes cartes en trop</h3><button type="button" class="b80-tout">tout prendre</button></div><div class="b80-rangs"></div></div></div>`;
const $=s=>S.querySelector(s),cv=$('canvas'),x=cv.getContext('2d'),go=$('.b80-go'),garde=$('.b80-garde input'),rangs=$('.b80-rangs');
let conv=1,choix=new Map(),ouvert='',etat=null,charge=null,occupe=false,demande=null,sur=false,signature='';
try{garde.checked=localStorage.getItem('vacre-broyeuse')!=='1'}catch(e){garde.checked=true}

/* ---------- Ce qui est en trop ---------- */
const qte=n=>{try{return Number(v23Inventory[n]||0)}catch(e){return 0}};
const reste=c=>garde.checked&&vacreNiv.de(c.name)<vacreNiv.max?vacreNiv.cout(c.rarity,vacreNiv.de(c.name))+1:1;
const trop=c=>Math.max(0,qte(c.name)-reste(c));
const cartesDe=r=>cards.filter(c=>c.rarity===r&&qte(c.name)>1);
const prix=r=>RAR.find(q=>q[0]===r)[2]*conv;
/* Sur téléphone, plus bas dans la liste : un rappel du total, qui ramène au bouton. */
const ra=el('button','b80-rappel');ra.type='button';ra.hidden=true;S.append(ra);let vu=true;ra.onclick=()=>$('.b80-machine').scrollIntoView({block:'start',behavior:calme.matches?'auto':'smooth'});
const rappel=()=>{const {n,u}=total();ra.hidden=vu||!n||occupe;ra.textContent='broyer pour '+fmt(u)+' U'};
new IntersectionObserver(e=>{vu=e[e.length-1].isIntersecting||go.getBoundingClientRect().top>innerHeight/2;rappel()},{rootMargin:'-64px 0px 0px'}).observe(go);
const de=n=>cards.find(c=>c.name===n);
function total(){let n=0,u=0;for(const [nom,q] of choix){const c=de(nom);if(c){n+=q;u+=q*RAR.find(z=>z[0]===c.rarity)[2]}}return {n,u:Math.floor(u*conv)}}
function borner(){for(const [nom,q] of [...choix]){const c=de(nom),m=c?trop(c):0;if(!m)choix.delete(nom);else if(q>m)choix.set(nom,m)}}
const prendre=(r,oui)=>{for(const c of cartesDe(r)){const m=trop(c);oui&&m?choix.set(c.name,m):choix.delete(c.name)}};

function compter(){
 const {n,u}=total();$('.b80-compte strong').textContent=fmt(u)+' U';$('.b80-compte span').textContent=n?'pour '+pl(n,'carte')+(conv>1?', bonus ×'+String(conv).replace('.',','):''):conv>1?'Bonus en ce moment : ×'+String(conv).replace('.',','):'Choisis des cartes';
 go.disabled=occupe||!n||!user();const t=RAR.reduce((a,[r])=>a+cartesDe(r).reduce((b,c)=>b+trop(c),0),0),b=$('.b80-tout');b.hidden=!t;b.textContent=n&&n===t?'tout enlever':'tout prendre';b.disabled=occupe;garde.disabled=occupe;
 for(const g of rangs.children){const r=g.dataset.r;if(!r)continue;let m=0,p=0;for(const c of cartesDe(r)){m+=trop(c);p+=choix.get(c.name)||0}const k=g.querySelector('.b80-case');k.checked=!!m&&p===m;k.indeterminate=p>0&&p<m;k.disabled=!m||occupe;g.classList.toggle('pris',p>0);g.querySelector('.b80-val').textContent=p?'+'+fmt(Math.floor(p*prix(r)))+' U':'';
  g.querySelector('small').textContent=m?(p&&p<m?fmt(p)+' sur '+fmt(m):fmt(m)+' en trop')+', '+String(Math.round(prix(r)*100)/100).replace('.',',')+' U pièce':'rien en trop'}
 rappel();preparer();lancer();
}
function lignes(r,boite){
 const l=cartesDe(r).filter(c=>trop(c)).sort((a,b)=>trop(b)-trop(a)||a.name.localeCompare(b.name,'fr'));boite.replaceChildren(...l.map(c=>{const m=trop(c),li=el('div','b80-carte'),nom=el('span','b80-nom',beau(c.name)),info=el('small'),b=el('b',null,c.symbol||'✦'),s=el('input');s.type='range';s.min=0;s.max=m;s.step=1;s.value=choix.get(c.name)||0;s.setAttribute('aria-label','Exemplaires de '+beau(c.name)+' à broyer');
  const dire=()=>{const v=Number(s.value);info.textContent=v?fmt(v)+' à broyer, il en reste '+fmt(qte(c.name)-v):'×'+fmt(qte(c.name))+', niveau '+vacreNiv.de(c.name);s.style.setProperty('--p',v/m*100+'%');li.classList.toggle('pris',v>0);s.setAttribute('aria-valuetext',v+' sur '+m)};
  s.oninput=()=>{const v=Number(s.value);v?choix.set(c.name,v):choix.delete(c.name);dire();compter()};for(const e of ['touchstart','touchmove','touchend'])s.addEventListener(e,q=>q.stopPropagation(),{passive:true});
  b.style.background=COUL[r];li.append(b,nom,info,s);dire();return li}))}
function peindre(){
 borner();$('.b80-garde small').textContent=garde.checked?'Les exemplaires utiles au prochain niveau restent chez toi.':'Attention : il ne te restera qu’un exemplaire de chaque.';
 if(!user()){rangs.replaceChildren(el('p','b80-vide','Connecte-toi pour broyer tes doublons.'));compter();return}
 rangs.replaceChildren(...RAR.map(([r,nom,,col])=>{const g=el('div','b80-rang');g.dataset.r=r;g.style.setProperty('--c',col);const h=el('div','b80-ligne'),k=el('input','b80-case'),b=el('button','b80-plus'),t=el('span');k.type='checkbox';k.setAttribute('aria-label','Prendre toutes les '+nom+' en trop');k.onchange=()=>{prendre(r,k.checked);if(ouvert===r)lignes(r,d);compter()};
  const m=cartesDe(r).some(c=>trop(c));t.append(el('b',null,nom),el('small'));b.type='button';b.append(t,el('em','b80-val'));b.insertAdjacentHTML('beforeend','<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9.5l6 6 6-6"/></svg>');b.disabled=!m;const d=el('div','b80-cartes');d.id='b80-'+r;d.hidden=ouvert!==r||!m;b.setAttribute('aria-controls',d.id);b.setAttribute('aria-expanded',String(!d.hidden));if(!d.hidden)lignes(r,d);
  b.onclick=()=>{const o=d.hidden;ouvert=o?r:'';for(const q of rangs.querySelectorAll('.b80-cartes'))q.hidden=true;for(const q of rangs.querySelectorAll('.b80-plus'))q.setAttribute('aria-expanded','false');if(o){lignes(r,d);d.hidden=false;b.setAttribute('aria-expanded','true')}};h.append(k,b);g.append(h,d);return g}));
 compter();if(!occupe&&!$('.b80-dit').textContent&&!RAR.some(([r])=>cartesDe(r).some(c=>trop(c))))dire(RAR.some(([r])=>cartesDe(r).length)&&garde.checked?'Tous tes doublons peuvent encore servir à évoluer. Décoche « garder de quoi évoluer » pour les broyer quand même.':'Aucun doublon pour l’instant. La machine s’ennuie.');
}
const dire=t=>{$('.b80-dit').textContent=t.replace(/ ([!?:»])/g,'\u00a0$1').replace(/« /g,'«\u00a0')};
garde.onchange=()=>{try{localStorage.setItem('vacre-broyeuse',garde.checked?'0':'1')}catch(e){}dire('');peindre()};
$('.b80-tout').onclick=()=>{const oui=$('.b80-tout').textContent==='tout prendre';for(const [r] of RAR)prendre(r,oui);peindre()};

/* ---------- La machine ---------- */
const L=420,H=330;let ech=1,raf=0,avant=0,t=0,p=0,tient=false,pile=[],bandes=[],pieces=[],tas=null,haut=0,angle=0,vit=0,secoue=0,plateau=0;
const toiles=new Map();
function sprite(c){let k=toiles.get(c.name);if(k)return k;k=document.createElement('canvas');k.width=168;k.height=232;const g=k.getContext('2d');g.scale(3,3);const rr=(a,b,l,h,r,f,s,w)=>{g.beginPath();g.roundRect(a,b,l,h,r);if(f){g.fillStyle=f;g.fill()}if(s){g.strokeStyle=s;g.lineWidth=w;g.stroke()}};
 rr(3,3,50,71,7,'#fbf8ee',INK,3);rr(8,8,40,42,4,COUL[c.rarity]);g.fillStyle='#fffdf6';g.font='900 23px Nunito,system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(c.symbol||'✦',28,30,34);rr(9,55,38,5,2.5,'#25282a50');rr(14,63,28,4,2,'#25282a30');toiles.set(c.name,k);return k}
/* Jusqu'à sept cartes dépassent de l'entonnoir. */
function preparer(){const s=[...choix].map(q=>q.join()).join('|');if(s===signature||occupe)return;signature=s;const l=[...choix.keys()].map(de).filter(Boolean),o=RAR.map(r=>r[0]);l.sort((a,b)=>o.indexOf(b.rarity)-o.indexOf(a.rarity));const n=Math.min(7,l.length),q=[];for(let i=0;i<n;i++)q.push(l[Math.floor(i*l.length/n)]);
 const vieux=new Map(pile.map(z=>[z.c.name,z.y]));pile=q.map((c,i)=>({c,x:(i-(n-1)/2)*Math.min(30,150/n),r:(i-(n-1)/2)*.07,d:i%2*13,y:vieux.get(c.name)??-90}))}
function rr(a,b,l,h,r,f,s=INK,w=5){x.beginPath();x.roundRect(a,b,l,h,r);if(f){x.fillStyle=f;x.fill()}if(s){x.strokeStyle=s;x.lineWidth=w;x.stroke()}}
function rouleau(a,b,s){x.save();x.translate(a,b);x.rotate(s*angle);x.fillStyle='#aeb6ba';x.strokeStyle=INK;x.lineWidth=3.5;x.lineJoin='round';x.beginPath();for(let i=0;i<20;i++){const q=i/20*Math.PI*2,r=i%2?25:33;x.lineTo(Math.cos(q)*r,Math.sin(q)*r)}x.closePath();x.fill();x.stroke();x.beginPath();x.arc(0,0,9,0,7);x.fillStyle='#f3da63';x.fill();x.stroke();x.restore()}
function dessin(){
 x.setTransform(ech,0,0,ech,0,0);x.clearRect(0,0,L,H);x.save();x.translate(secoue&&!calme.matches?Math.sin(t*90)*secoue:0,0);x.lineJoin=x.lineCap='round';
 x.fillStyle='#00000018';x.beginPath();x.ellipse(210,318,178,9,0,0,7);x.fill();
 // cartes dans l'entonnoir : elles descendent dans les rouleaux
 x.save();x.beginPath();x.rect(40,-20,300,170);x.clip();for(const z of pile){x.save();x.translate(180+z.x*(1-p*.35),54-z.d+z.y+p*165);x.rotate(z.r*(1-p*.6));x.drawImage(sprite(z.c),-28,-38,56,77);x.restore()}x.restore();
 // entonnoir
 x.fillStyle='#d1434d';x.strokeStyle=INK;x.lineWidth=5;x.beginPath();x.moveTo(64,76);x.lineTo(296,76);x.lineTo(262,126);x.lineTo(98,126);x.closePath();x.fill();x.stroke();x.fillStyle='#ffffff30';x.beginPath();x.moveTo(78,82);x.lineTo(110,82);x.lineTo(126,120);x.lineTo(106,120);x.fill();rr(54,66,252,15,7,'#e4666a');
 // corps
 rr(66,124,228,186,14,'#3d6f8e');rr(84,138,192,76,12,'#1c2226');x.save();x.beginPath();x.roundRect(86.5,140.5,187,71,10);x.clip();
 if(p>.25||occupe)for(const z of pile){const q=(p-.25)/.75;if(q>0){x.globalAlpha=Math.min(1,q*2);x.fillStyle=COUL[z.c.rarity];x.fillRect(180+z.x*.3-5,136,10,34)}}x.globalAlpha=1;
 rouleau(150,178,1);rouleau(210,178,-1);x.restore();rr(84,138,192,76,12,null);
 // bac transparent
 rr(84,226,192,72,10,'#e9f3f5');x.save();x.beginPath();x.roundRect(86.5,228.5,187,67,8);x.clip();if(tas)x.drawImage(tas,86,228,188,68);for(const b of bandes){x.save();x.translate(b.x,b.y);x.rotate(b.r);x.fillStyle=b.c;x.fillRect(-2.5,-9,5,18);x.restore()}x.fillStyle='#ffffff55';x.beginPath();x.moveTo(104,226);x.lineTo(126,226);x.lineTo(106,300);x.lineTo(84,300);x.fill();x.restore();rr(84,226,192,72,10,null);
 // voyant, vis
 x.fillStyle=tient||occupe?(Math.sin(t*16)>0||calme.matches?'#7edba3':'#3f8c62'):choix.size?'#f3da63':'#8b9499';x.beginPath();x.arc(285,148,5,0,7);x.fill();x.lineWidth=2.5;x.stroke();
 // goulotte et coupelle
 x.fillStyle='#3d6f8e';x.lineWidth=5;x.beginPath();x.moveTo(292,196);x.lineTo(334,214);x.lineTo(334,240);x.lineTo(292,232);x.closePath();x.fill();x.stroke();
 for(const m of pieces)if(!m.pose)piece(m.x,m.y,m.a);x.fillStyle='#f3da63';if(plateau>0){const n=Math.min(26,Math.ceil(plateau));for(let i=0;i<n;i++){const e=Math.floor(i/9),k=i%9;piece(322+k*8+e*4,294-e*7,.35)}}
 x.fillStyle='#d1434d';x.beginPath();x.moveTo(304,290);x.lineTo(410,290);x.lineTo(398,312);x.lineTo(316,312);x.closePath();x.fill();x.stroke();x.restore();
}
function piece(a,b,k){x.fillStyle='#ffb02e';x.strokeStyle=INK;x.lineWidth=2.5;x.beginPath();x.ellipse(a,b,8,Math.max(2.4,8*Math.abs(k)),0,0,7);x.fill();x.stroke()}
function tasser(c){if(!tas){tas=document.createElement('canvas');tas.width=376;tas.height=136}const g=tas.getContext('2d');haut=Math.min(104,haut+.55);g.save();g.translate(Math.random()*376,136-Math.random()*Math.max(8,haut));g.rotate(Math.random()*6.3);g.fillStyle=c;g.fillRect(-5,-17,10,34);g.restore()}
function tour(m){raf=0;if(document.body.dataset.v2Page!=='convertisseur'||document.hidden){avant=0;return}
 const dt=avant?Math.min(.04,(m-avant)/1000):0;avant=m;t+=dt;
 const marche=tient||occupe;if(!occupe){p=Math.max(0,Math.min(1,p+(tient?dt/1.35:-dt*2.6)));go.style.setProperty('--p',p)}
 vit+=((marche?9:p>0?-7:0)-vit)*(1-Math.exp(-dt*7));angle+=vit*dt;secoue=marche?1.4:secoue*.8<.05?0:secoue*.8;
 let bouge=marche||p>0||Math.abs(vit)>.05;
 for(const z of pile)if(z.y<-.3){z.y+=(0-z.y)*(1-Math.exp(-dt*11));bouge=true}
 if(!calme.matches&&marche&&p>.35&&pile.length&&Math.random()<dt*70)bandes.push({x:150+Math.random()*60,y:222,vy:40,r:Math.random()*6,w:(Math.random()-.5)*9,c:Math.random()<.3?'#fbf8ee':COUL[pile[Math.floor(Math.random()*pile.length)].c.rarity]});
 for(const b of bandes){b.vy+=420*dt;b.y+=b.vy*dt;b.r+=b.w*dt;if(b.y>290-haut*.45){b.fin=true;tasser(b.c)}}bandes=bandes.filter(b=>!b.fin);
 for(const q of pieces){if(q.delai>0){q.delai-=dt;continue}q.vy+=760*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.a=Math.cos(t*14+q.k);if(q.y>286){q.pose=true;plateau++}}pieces=pieces.filter(q=>!q.pose);if(bandes.length||pieces.length)bouge=true;
 dessin();if(tient&&p>=1)broyer();if(bouge)raf=requestAnimationFrame(tour);else avant=0}
const lancer=()=>{if(!raf)raf=requestAnimationFrame(tour)};
function taille(){const l=cv.clientWidth;if(!l)return;const r=Math.min(3,devicePixelRatio||1);cv.width=Math.round(l*r);cv.height=Math.round(l*H/L*r);ech=cv.width/L;dessin()}new ResizeObserver(taille).observe(cv);

/* ---------- Maintenir pour broyer ---------- */
const debut=()=>{if(go.disabled||occupe)return;sur=false;tient=true;plateau=0;go.classList.add('tient');dire('');lancer();navigator.vibrate?.(12)};
const fin=()=>{if(!tient)return;tient=false;go.classList.remove('tient');if(!occupe&&p<1)dire(p>.12?'Ouf, elle a tout recraché. Maintiens jusqu’au bout pour broyer.':'Reste appuyé pour broyer.');lancer()};
go.addEventListener('pointerdown',e=>{if(e.button)return;try{go.setPointerCapture(e.pointerId)}catch(_){}debut()});for(const k of ['pointerup','pointercancel','lostpointercapture'])go.addEventListener(k,fin);
go.addEventListener('contextmenu',e=>e.preventDefault());
go.addEventListener('keydown',e=>{if(e.key!==' '&&e.key!=='Enter')return;e.preventDefault();if(!e.repeat)debut()});go.addEventListener('keyup',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();fin()}});go.addEventListener('blur',fin);
/* Un lecteur d'écran ne peut pas maintenir : deux activations suffisent. */
go.addEventListener('click',e=>{if(e.detail||go.disabled||occupe||tient)return;if(!sur){sur=true;dire('Active encore une fois pour broyer '+pl(total().n,'carte')+'.');return}sur=false;p=1;broyer()});

async function broyer(){
 if(occupe)return;const u=user(),{n}=total();if(!u||!n){tient=false;return}occupe=true;tient=false;go.classList.remove('tient');go.classList.add('marche');const liste=[...choix].map(([nom,q])=>({n:nom,q}));compter();dire('');navigator.vibrate?.([20,40,20,40,20]);lancer();
 try{
  const [r]=await Promise.all([rpc('vacre_80_broyer',{p_request_id:demande||(demande=crypto.randomUUID()),p_cartes:liste}),dodo(calme.matches?0:900)]);demande=null;if(user()?.id!==u.id)return;
  etat=r;conv=Number(r.conv)||1;for(const q of liste)v23Inventory[q.n]=Math.max(1,qte(q.n)-q.q);choix.clear();
  const nb=Math.min(26,4+Math.round(Math.sqrt(r.gain)));if(calme.matches)plateau=nb;else for(let i=0;i<nb;i++)pieces.push({x:330,y:222,vx:20+Math.random()*48,vy:-60-Math.random()*70,k:i,a:1,delai:i*.045});
  pile=[];signature='';p=0;dire(pl(r.cartes,'carte')+' broyée'+(r.cartes>1?'s':'')+', '+fmt(r.gain)+' U pour toi.'+(Number(r.broyees)>r.cartes?' Ça fait '+fmt(r.broyees)+' en tout.':''));
  Promise.allSettled([window.v23RefreshInventory?.(),window.loadMarketWallet?.()]).then(()=>{window.v311Coins?.();if(!occupe)peindre()});
 }catch(e){if(e.code==='P0001'){demande=null;dire(e.message);window.v23RefreshInventory?.().then?.(()=>{if(!occupe)peindre()})}else dire('La connexion a coupé. Réessaie : rien ne sera broyé deux fois.')}
 finally{occupe=false;p=0;go.style.setProperty('--p',0);go.classList.remove('marche');peindre();lancer()}
}

/* ---------- Ouverture ---------- */
async function ouvrir(){const id=user()?.id||null;if(occupe)return;if(id!==charge){charge=id;choix.clear();demande=null;dire('')}taille();peindre();if(!id)return;
 const [r]=await Promise.allSettled([rpc('vacre_80_broyeuse'),window.v23RefreshInventory?.(),window.v37FetchLevels?.()]);if(user()?.id!==id||occupe)return;if(r.status==='fulfilled'){etat=r.value;conv=Number(etat.conv)||1}peindre()}
const nav=window.v2Navigate;window.v2Navigate=function(q,...a){const r=nav.call(this,q,...a);if(q==='convertisseur')ouvrir();return r};
if(document.body.dataset.v2Page==='convertisseur')setTimeout(ouvrir,1200);
supabaseClient.auth.onAuthStateChange(()=>setTimeout(()=>{if(document.body.dataset.v2Page==='convertisseur'&&(user()?.id||null)!==charge)ouvrir()},700));
document.addEventListener('visibilitychange',()=>{if(document.hidden)fin();else lancer()});
window.v80={get choix(){return choix},get occupe(){return occupe},get p(){return p}};
})();
