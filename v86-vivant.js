/* Les fiches vivantes : certains Vacres se comportent comme leur nom. v42-evolution.js appelle v86Vie à l'ouverture d'une fiche et v86Fin à sa fermeture ; v82-legendes.js appelle v86Cartel quand la légende est posée. */
(function(){
'use strict';
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e},calme=matchMedia('(prefers-reduced-motion:reduce)'),al=(a,b)=>a+Math.random()*(b-a),moi=()=>{try{return currentUser}catch(e){return null}};
const M=()=>document.getElementById('v42-info-modal'),B=()=>document.querySelector('#v42-info-modal .v42-info-panel');
let fins=[],actif=null,gratte=false;
const attendre=(f,ms)=>{const t=setTimeout(f,ms);fins.push(()=>clearTimeout(t))},ecrit=()=>!!B()?.querySelector('.l82-champ');
function couche(c){const n=el('div','v86-couche '+c);n.setAttribute('aria-hidden','true');M().append(n);fins.push(()=>n.remove());return n}
function boucle(f){let id,t0=performance.now();const tour=t=>{if(f((t-t0)/1000)===false)return;id=requestAnimationFrame(tour)};id=requestAnimationFrame(tour);fins.push(()=>cancelAnimationFrame(id))}
/* Secousse : force(t) donne l'amplitude en pixels, ou null pour arrêter. */
function secouer(force,tourne=.08,fin){const m=M();m.classList.add('v86-secoue');const net=()=>{m.style.transform='';m.classList.remove('v86-secoue')};fins.push(net);
 boucle(t=>{const a=force(t);if(a==null){net();fin?.();return false}m.style.transform=ecrit()?'':`translate(${al(-a,a).toFixed(1)}px,${al(-a,a).toFixed(1)}px) rotate(${al(-a*tourne,a*tourne).toFixed(2)}deg)`})}
const vibrer=p=>{try{navigator.vibrate?.(p)}catch(e){}};

/* ---------- fun et festif : les ballons ---------- */
function ballons(){
 const z=couche('v86-ballons'),C=['#e4505c','#f3da63','#4a9ce8','#3aa893','#ac70f0','#f08a3c'];
 for(let i=0;i<(innerWidth<600?22:38);i++){const c=C[i%C.length],b=el('div','v86-ballon'),l=al(44,92);b.style.cssText=`left:${al(-4,96)}%;width:${l}px;--d:${al(3.4,6.2)}s;--r:${al(0,2.6)}s;--b:${al(-40,40)}px;--o:${al(1.3,2.2)}s`;
  b.innerHTML=`<svg viewBox="0 0 60 130"><path d="M30 76q-7 14 0 26t-2 26" fill="none" stroke="#fbf3da" stroke-width="1.6"/><path d="M30 72C10 62 3 46 3 30a27 27 0 0 1 54 0c0 16-7 32-27 42Z" fill="${c}"/><path d="M25 77l5-6 5 6Z" fill="${c}"/><path d="M14 20q4-10 13-12" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="4" stroke-linecap="round"/><path d="M21 27l9 20 9-20" fill="none" stroke="#25282a" stroke-opacity=".75" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;z.append(b)}
 attendre(()=>z.remove(),9500);
}

/* ---------- troll : la pétition ---------- */
function petition(){
 const ancre=B().querySelector('.l82-fiche'),z=el('section','v86-petition'),h=el('h4',null,'Pétition pour supprimer le VACRE TROLL du jeu'),n=el('p','v86-nb','…'),s=el('p','v86-noms'),b=el('button','v86-signer','je signe'),dit=el('p','v86-dit');b.type='button';b.disabled=true;dit.setAttribute('role','status');z.append(h,n,s,b,dit);ancre.after(z);
 let d=null,esquives=0;
 const poser=x=>{d=x;n.textContent=x.n?x.n.toLocaleString('fr-FR')+' signature'+(x.n>1?'s':''):'Aucune signature. Sois la première personne à oser.';s.replaceChildren(...(x.derniers||[]).map(y=>el('span',null,y)));b.disabled=false;b.textContent=!moi()?'se connecter pour signer':x.moi?'retirer ma signature':'je signe';b.classList.toggle('fait',!!x.moi)};
 const appel=async(f,a)=>{b.disabled=true;try{const {data,error}=await supabaseClient.rpc(f,a);if(error)throw error;if(z.isConnected)poser(data);return true}catch(e){dit.textContent=e.message;b.disabled=!d;return false}};
 /* C'est le Troll, quand même : le bouton se sauve deux fois sous le doigt ou la souris. Au clavier, il reste sage. */
 const fuir=e=>{if(!d||d.moi||!moi()||esquives>1||calme.matches)return;e.preventDefault();esquives++;const l=z.clientWidth-b.offsetWidth-36,x=esquives===1?l:0;b.style.transform=`translate(${Math.max(0,x)}px,${esquives===1?-6:0}px) rotate(${esquives===1?6:0}deg)`;dit.textContent=esquives===1?'Raté.':'Encore raté. Bon, vas-y, signe.';b.dataset.fuite='1';setTimeout(()=>{delete b.dataset.fuite},380)};
 b.addEventListener('pointerdown',fuir);
 b.onclick=async()=>{if(b.dataset.fuite)return;if(!moi()){document.querySelector('.v42-info-close')?.click();toggleAccount(true);return}const oui=!d.moi;if(await appel('vacre_86_petition_signer',{p_oui:oui}))dit.textContent=oui?'Signé. Le Troll l’a mal pris.':'Signature retirée. Le Troll ricane.'};
 appel('vacre_86_petition_etat');
}

/* ---------- occupé : la porte ---------- */
function porte(deja){
 const b=B(),fermer=b.querySelector('.v42-info-close'),p=el('button','v86-porte'),pan=el('span','v86-battant'),e=el('span','v86-ecriteau','occupé');p.type='button';pan.append(e,el('i','v86-poignee'));p.append(pan);b.append(p);b.classList.add('v86-chambre');fins.push(()=>{b.classList.remove('v86-chambre')});
 const mots=['occupé','encore toi ?','j’ai dit occupé','toque, au moins','c’est long, oui','il y en a d’autres, des Vacres'];let k=0,t=0;
 const tailler=()=>{const d=[...b.children].filter(c=>c!==p).pop(),h=Math.max(b.clientHeight,d.offsetTop+d.offsetHeight+18);p.style.height=h+'px';p.style.setProperty('--vue',b.clientHeight+'px')};tailler();const ro=new ResizeObserver(tailler);ro.observe(b);for(const c of b.children)if(c!==p)ro.observe(c);fins.push(()=>ro.disconnect());
 const autres=o=>{for(const c of b.children)if(c!==p&&c!==fermer)c.inert=!o};
 const clore=()=>{if(ecrit()){attendre(clore,1500);return}p.classList.remove('ouverte');autres(false);k=(k+1)%mots.length;e.textContent=mots[k];p.setAttribute('aria-label','Porte fermée, '+mots[k]+'. Ouvrir');b.scrollTo({top:0});attendre(()=>{b.classList.add('v86-claque');vibrer(40);attendre(()=>b.classList.remove('v86-claque'),260)},calme.matches?0:230)};
 const ouvrir=()=>{p.classList.add('ouverte');autres(true);p.setAttribute('aria-label','Porte ouverte');attendre(clore,3000+(calme.matches?0:500))};
 p.onclick=()=>{if(!p.classList.contains('ouverte'))ouvrir()};p.setAttribute('aria-label','Porte fermée, occupé. Ouvrir');
 if(deja)ouvrir();else{autres(false);attendre(()=>autres(p.classList.contains('ouverte')),900)}
}

/* ---------- gros : il gonfle ---------- */
function gros(){
 const b=B(),h=b.querySelector('.v42-info-heading'),s=b.querySelector('.v42-info-symbol');h.classList.add('v86-gros');s.setAttribute('role','button');s.tabIndex=0;s.setAttribute('aria-label','Nourrir le gros vacre');
 const L=[0,1,2,3,4];let k=0;const mettre=n=>{k=n;s.style.setProperty('--g',n/4);b.style.setProperty('--g',n/4);if(!calme.matches)s.animate([{transform:'scale(1)'},{transform:'scale(1.07,.94)'},{transform:'scale(.97,1.05)'},{transform:'none'}],{duration:420,easing:'ease-out'})};fins.push(()=>b.style.removeProperty('--g'));
 for(const n of L.slice(1))attendre(()=>mettre(n),220+n*430);
 const manger=()=>mettre(k>=4?0:k+1);s.onclick=manger;s.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();manger()}};
}

/* ---------- mystérieux : à gratter ---------- */
function grattage(k){
 const c=el('canvas','v86-gratter');c.setAttribute('aria-hidden','true');k.append(c);const poser=()=>{
  const l=k.clientWidth,h=k.clientHeight;if(!l)return;const r=Math.min(2,devicePixelRatio||1),g=c.getContext('2d');c.width=l*r;c.height=h*r;g.scale(r,r);const d=g.createLinearGradient(0,0,l,h);d.addColorStop(0,'#8d969c');d.addColorStop(.45,'#dfe5e8');d.addColorStop(.55,'#c4ccd1');d.addColorStop(1,'#87919a');g.fillStyle=d;g.fillRect(0,0,l,h);
  g.fillStyle='#25282a22';g.font='900 26px Nunito,system-ui';for(let y=0,i=0;y<h+30;y+=34,i++)for(let x=i%2?-10:12;x<l;x+=44)g.fillText('?',x,y);
  g.fillStyle='#25282a';g.textAlign='center';g.textBaseline='middle';g.font='900 22px Nunito,system-ui';g.fillText('gratte pour savoir',l/2,h/2);g.globalCompositeOperation='destination-out';g.lineCap=g.lineJoin='round';g.lineWidth=34;
  let px=null;const pt=e=>{const q=c.getBoundingClientRect();return [(e.clientX-q.left)*l/q.width,(e.clientY-q.top)*h/q.height]},trait=e=>{const q=pt(e);g.beginPath();g.moveTo(...(px||q));g.lineTo(q[0]+.1,q[1]);g.stroke();px=q};
  c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);px=null;trait(e)};c.onpointermove=e=>{if(!c.hasPointerCapture(e.pointerId))return;trait(e)};
  c.onpointerup=c.onpointercancel=()=>{px=null;const d=g.getImageData(0,0,c.width,c.height).data;let v=0,n=0;for(let i=3;i<d.length;i+=164){n++;if(d[i]<90)v++}if(v/n>.5){gratte=true;c.classList.add('parti');setTimeout(()=>c.remove(),450)}};
 };requestAnimationFrame(poser);
}

/* ---------- super : l'entrée du héros ---------- */
function hero(){
 const m=M(),b=B(),f=el('div','v86-rayons');f.setAttribute('aria-hidden','true');m.prepend(f);fins.push(()=>f.remove());if(calme.matches)return;
 const z=couche('v86-ciel'),v=el('div','v86-vol');v.innerHTML='<svg viewBox="0 0 220 120"><path class="v86-cape" d="M118 34C84 20 50 30 6 18c14 20 8 34 20 48-10 12-6 24-18 36 46-2 78-6 112-22Z" fill="#e4505c" stroke="#25282a" stroke-width="5" stroke-linejoin="round"/><g transform="rotate(78 150 58)"><rect x="118" y="12" width="64" height="88" rx="10" fill="#f3da63" stroke="#25282a" stroke-width="6"/><path d="M135 40l15 34 15-34" fill="none" stroke="#25282a" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/></g></svg>';
 const mot=el('div','v86-bam','EXCEPTIONNEL !');z.append(v,mot);
 b.animate([{transform:'translateY(-120vh) rotate(-7deg)',opacity:1,easing:'cubic-bezier(.55,0,.9,.5)'},{transform:'translateY(0) scale(1.05,.93)',offset:.62,easing:'ease-out'},{transform:'translateY(-16px) scale(.98,1.03)',offset:.8},{transform:'none'}],{duration:760,delay:780,fill:'backwards'});
 attendre(()=>{vibrer(60);secouer(t=>t>.45?null:11*(1-t/.45),.05)},1250);attendre(()=>z.remove(),3600);
}

/* ---------- sismo : le tremblement de terre ---------- */
function seisme(){
 const b=B(),z=couche('v86-sismo'),c=el('canvas');z.append(c);const r=Math.min(2,devicePixelRatio||1),l=Math.min(innerWidth,700),g=c.getContext('2d');c.width=l*r;c.height=70*r;c.style.width=l+'px';g.scale(r,r);
 const force=t=>t<.5?1.5:t<2.6?15*Math.sin(Math.min(1,(t-.5)/.5)*Math.PI/2)*(1-(t-.5)/2.6):t<3.1?.8:t<4.3?9*(1-(t-3.1)/1.2):t<4.8?.4:t<5.4?4*(1-(t-4.8)/.6):null;let x=0,y=35;
 g.strokeStyle='#e4505c';g.lineWidth=2.5;g.lineJoin='round';
 boucle(t=>{const a=force(t);if(a==null){z.classList.add('parti');return false}const nx=t/5.4*l;g.beginPath();g.moveTo(x,y);y=35+al(-a,a)*2.1;g.lineTo(nx,y);g.stroke();x=nx});
 vibrer([500,80,900,400,500,300,250]);secouer(force,.05,()=>{for(const n of b.querySelectorAll('.v42-info-row,.l82-cartel,.v42-info-symbol'))n.style.rotate=al(-2.6,2.6).toFixed(1)+'deg'});
}

/* ---------- 404 : le bug ---------- */
function bug(){
 const b=B(),T=[...b.querySelectorAll('.v42-info-heading h3,.v42-info-subtitle,.v42-info-row span,.v42-info-row strong,.v88-evo')].map(n=>[n,n.textContent]),faux=['undefined','NaN','null','[object Vacre]','erreur 404','introuvable','0x0404','???','vacre.exe'],S='█▓▒░#/\\<>_¦01';
 b.classList.add('v86-bug');fins.push(()=>{b.classList.remove('v86-bug');b.style.transform=b.style.clipPath=''});
 const casser=t=>[...t].map(c=>c!==' '&&Math.random()<.45?S[Math.floor(Math.random()*S.length)]:c).join('');
 const rendre=()=>{for(const [n,t] of T)n.textContent=t;b.style.transform=b.style.clipPath=''};
 if(calme.matches){for(const [n] of T.filter((_,i)=>i%3===2))n.textContent=faux[Math.floor(Math.random()*faux.length)];return}
 const salve=(n,suite)=>{if(ecrit()){rendre();suite();return}if(!n){rendre();for(const [q] of T)if(q.matches('.v42-info-row strong')&&Math.random()<.35)q.textContent=faux[Math.floor(Math.random()*faux.length)];suite();return}
  for(const [q,t] of T)if(Math.random()<.5)q.textContent=Math.random()<.3?faux[Math.floor(Math.random()*faux.length)]:casser(t);const h=al(5,85);b.style.transform=`translateX(${al(-14,14).toFixed(0)}px) skewX(${al(-3,3).toFixed(1)}deg)`;b.style.clipPath=`polygon(0 0,100% 0,100% ${h}%,97% ${h}%,97% ${h+7}%,100% ${h+7}%,100% 100%,3% 100%,3% ${h+12}%,0 ${h+12}%)`;attendre(()=>salve(n-1,suite),110)};
 const encore=()=>attendre(()=>salve(Math.floor(al(2,5)),encore),al(900,2400));salve(11,encore);
}

/* ---------- négatif ---------- */
function negatif(){const ok=CSS.supports('backdrop-filter','invert(1)')||CSS.supports('-webkit-backdrop-filter','invert(1)');if(ok)couche('v86-negatif');else{M().style.filter='invert(1)';fins.push(()=>{M().style.filter=''})}}

/* ---------- instable : il finit par exploser ---------- */
function instable(card){
 const m=M(),b=B(),D=8;if(calme.matches)return;const s=b.querySelector('.v42-info-symbol');s.classList.add('v86-alarme');
 const t0=performance.now();vibrer([0,1500,60,0,1500,120,0,1500,300]);
 secouer(t=>{s.style.setProperty('--a',Math.min(1,t/D));b.style.setProperty('--a',Math.min(1,t/D));return t>=D?null:.3+Math.pow(t/D,2.4)*17},.07,()=>{if(ecrit())return;exploser(card)});b.classList.add('v86-chauffe');fins.push(()=>{b.classList.remove('v86-chauffe');b.style.removeProperty('--a')});
}
function exploser(card){
 const m=M(),b=B(),r=b.getBoundingClientRect(),z=couche('v86-eclats'),haut=b.scrollTop,X=4,Y=6,P=[];vibrer([200,40,400]);
 for(let j=0;j<=Y;j++){P.push([]);for(let i=0;i<=X;i++)P[j].push([i===0?0:i===X?100:i*100/X+al(-8,8),j===0?0:j===Y?100:j*100/Y+al(-5,5)])}
 const clones=[];for(let j=0;j<Y;j++)for(let i=0;i<X;i++){const c=b.cloneNode(true);c.inert=true;c.style.cssText=`position:absolute;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;max-height:none;margin:0;overflow:hidden;clip-path:polygon(${[P[j][i],P[j][i+1],P[j+1][i+1],P[j+1][i]].map(q=>q[0].toFixed(1)+'% '+q[1].toFixed(1)+'%').join(',')})`;const cx=(i+.5)/X,cy=(j+.5)/Y;c.style.transformOrigin=cx*100+'% '+cy*100+'%';z.append(c);clones.push([c,cx-.5,cy-.5])}
 for(const [c] of clones)c.scrollTop=haut;const souffle=el('div','v86-souffle');z.append(souffle);b.style.visibility='hidden';fins.push(()=>{b.style.visibility=''});
 for(const [c,x,y] of clones){const q=al(.8,1.5),dx=x*innerWidth*1.9*q+al(-60,60),dy=y*innerHeight*1.5*q-al(40,220);c.animate([{transform:'none',opacity:1},{transform:`translate(${dx*.75}px,${dy}px) rotate(${al(-200,200)}deg)`,opacity:1,offset:.45,easing:'cubic-bezier(.4,0,.9,.6)'},{transform:`translate(${dx}px,${dy+innerHeight*1.1}px) rotate(${al(-420,420)}deg)`,opacity:1}],{duration:al(1100,1700),easing:'cubic-bezier(.1,.8,.4,1)',fill:'forwards'})}
 secouer(t=>t>.7?null:20*(1-t/.7),.04);
 attendre(()=>{z.remove();const f=el('div','v86-apres'),a=el('button',null,'recoller les morceaux'),c=el('button','v86-partir','fermer');f.setAttribute('role','alert');a.type=c.type='button';f.append(el('strong',null,'On t’avait prévenu.'),a,c);m.append(f);fins.push(()=>f.remove());a.onclick=()=>{recolle=true;v42ShowCardInfo(card)};c.onclick=()=>b.querySelector('.v42-info-close')?.click();a.focus({preventScroll:true})},1650);
}
let recolle=false;

/* ---------- parti en fumée ---------- */
function fumee(){if(calme.matches)return;const z=couche('v86-fumee');for(let i=0;i<16;i++){const n=el('i');n.style.cssText=`left:${al(5,80)}%;top:${al(25,80)}%;--t:${al(120,260)}px;--r:${al(0,.35)}s;--x:${al(-60,60)}px`;z.append(n)}B().animate([{opacity:0,filter:'blur(18px)'},{opacity:1,filter:'none'}],{duration:900,easing:'ease-out'});attendre(()=>z.remove(),2200)}

const VIES={'vacre fun':ballons,'vacre festif':ballons,'vacre fou':()=>{vibrer([300,50,300,50,300,50,600]);secouer(t=>t>3?null:13*Math.min(1,(3-t)*2),.16)},'sismovacre':seisme,'SuperVacre':hero,'vacre parti en fumée':fumee};
const SANS_CALME=new Set(['vacre parti en fumée','SuperVacre']);
window.v86Fin=()=>{for(const f of fins.splice(0).reverse())try{f()}catch(e){console.warn(e)}vibrer(0);actif=null};
window.v86Vie=(card,mot)=>{
 const n=card.name,r=recolle;recolle=false;actif=n;gratte=false;
 if(n==='VACRE TROLL')petition();else if(n==='vacre occupé')porte(!!mot);else if(n==='le gros vacre')gros();else if(n==='Vacre Négatif')negatif();else if(n==='Vacre 404')bug();
 else if(n==='Vacre Instable'){if(!mot&&!r)instable(card)}
 else if(VIES[n]&&!mot&&(!calme.matches||SANS_CALME.has(n)))VIES[n]();
};

/* Dans une légende, « @nom d'un Vacre » devient un lien vers sa fiche. Le nom le plus long gagne. */
const plat=t=>t.toLowerCase().replace(/[’‘]/g,'\'');
window.v86Cartel=(card,k,p)=>{
 const t=p.textContent;if(t.includes('@')){const noms=cards.map(c=>[c,plat(c.name),plat(typeof vacreBotDisplayName==='function'?vacreBotDisplayName(c.name):c.name)]).sort((a,b)=>b[1].length-a[1].length),bas=plat(t),o=[];let i=0,d=0;
  while((i=t.indexOf('@',i))>=0){const r=noms.map(([c,x,y])=>[c,[x,y].find(q=>bas.startsWith(q,i+1)&&!/[\p{L}\p{N}]/u.test(t[i+1+q.length]||''))]).find(x=>x[1]);if(r){const b=el('button','v86-lien',t.slice(i+1,i+1+r[1].length));b.type='button';b.onclick=()=>v42ShowCardInfo(r[0]);o.push(t.slice(d,i),b);i+=1+r[1].length;d=i}else i++}
  if(d){o.push(t.slice(d));p.replaceChildren(...o)}}
 if(card.name==='vacre mystérieux'&&!gratte&&p.classList.contains('l82-texte'))grattage(k);
};
})();
