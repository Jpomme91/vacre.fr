/* VACRE 5.2 — Casino : la roulette. Le serveur tire le numéro et paie ; ici on fait tourner la roue. Monnaie fictive. */
(function(){
'use strict';
const root=document.getElementById('casino'),top=root?.querySelector('.v50-top');if(!top)return;
const INK='#25282a',calme=matchMedia('(prefers-reduced-motion:reduce)'),fmt=n=>Number(n).toLocaleString('fr-FR',{maximumFractionDigits:0});
const ORDRE=[0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26],ROUGE=new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);
const coul=n=>n===0?'vert':ROUGE.has(n)?'rouge':'noir',HEX={rouge:'#c9353f',noir:'#22262a',vert:'#23875c'},RAR={common:'commune',rare:'rare',epic:'épique',legendary:'légendaire',mythic:'mythique'},COL={common:'#9aa5ad',rare:'#4a9ce8',epic:'#ac70f0',legendary:'#efb92f',mythic:'#e4505c'},PLAFOND={common:36,rare:20,epic:10,legendary:5,mythic:3};
const JETONS=[[10,'#e9e2cc',INK],[50,'#d1434d','#fff'],[100,'#3f7fc4','#fff'],[500,'#7e52c2','#fff'],[1000,'#25282a','#f3da63']];
const jeton=(v,bg,fg,t)=>`<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30" fill="${bg}" stroke="#0006" stroke-width="2"/><circle cx="32" cy="32" r="26" fill="none" stroke="#fffdf6" stroke-width="7" stroke-dasharray="13.6 13.6"/><circle cx="32" cy="32" r="20" fill="${bg}" stroke="#fffdf6" stroke-width="1.6"/><text x="32" y="38" text-anchor="middle" font-family="Nunito,system-ui,sans-serif" font-weight="900" font-size="${String(t||v).length>3?14:17}" fill="${fg}">${t||v}</text></svg>`;
const P=(r,a)=>[r*Math.sin(a),-r*Math.cos(a)].map(x=>x.toFixed(2)).join(' '),PAS=Math.PI*2/37;
/* Une vraie roue : bois, piste de la bille, numéros, cases, cône et tourelle. */
function roue(){
 let s='';ORDRE.forEach((n,i)=>{const a=(i-.5)*PAS,b=(i+.5)*PAS;s+=`<path d="M${P(158,a)}A158 158 0 0 1 ${P(158,b)}L${P(92,b)}A92 92 0 0 0 ${P(92,a)}Z" fill="${HEX[coul(n)]}" stroke="#d9b45a" stroke-width="1.3"/><text transform="rotate(${i*360/37}) translate(0 -139)" text-anchor="middle" dominant-baseline="central" font-size="15" font-weight="900" fill="#fff">${n}</text>`});
 return `<svg viewBox="-200 -200 400 400" role="img" aria-label="Roue de roulette"><defs><radialGradient id="r52b"><stop offset=".8" stop-color="#6d3d1c"/><stop offset=".9" stop-color="#a3642f"/><stop offset="1" stop-color="#4f2a12"/></radialGradient><radialGradient id="r52p"><stop offset=".84" stop-color="#4b2a14"/><stop offset="1" stop-color="#8a5328"/></radialGradient><radialGradient id="r52c" cx=".4" cy=".35"><stop offset="0" stop-color="#b97a40"/><stop offset="1" stop-color="#5b3216"/></radialGradient><radialGradient id="r52o" cx=".35" cy=".3"><stop offset="0" stop-color="#fff3c0"/><stop offset=".5" stop-color="#e0b84d"/><stop offset="1" stop-color="#94701f"/></radialGradient></defs>
 <circle r="198" fill="url(#r52b)"/><circle r="184" fill="url(#r52p)" stroke="#d9b45a" stroke-width="1.5"/>${[...Array(8)].map((_,i)=>`<path transform="rotate(${i*45+22}) translate(0 -173)" d="M0-6 4 0 0 6-4 0Z" fill="#e6c469"/>`).join('')}
 <g id="r52-rotor" font-family="Nunito,system-ui,sans-serif"><circle r="161" fill="#d9b45a"/>${s}<circle r="121" fill="none" stroke="#d9b45a" stroke-width="1.6"/><circle r="92" fill="url(#r52c)" stroke="#d9b45a" stroke-width="3"/>${[...Array(8)].map((_,i)=>`<path d="M0 0V-88" transform="rotate(${i*45})" stroke="#0002" stroke-width="2"/>`).join('')}${[0,90,180,270].map(a=>`<g transform="rotate(${a})"><path d="M-4 0-2.500-52H2.500L4 0Z" fill="url(#r52o)"/><circle cy="-54" r="7.500" fill="url(#r52o)"/></g>`).join('')}<circle r="21" fill="url(#r52o)" stroke="#8d6a1d"/><circle r="9" fill="#fff0b8"/></g>
 <g id="r52-bille" style="display:none"><circle r="7.500" fill="#0005" cx="2" cy="3"/><circle r="7.500" fill="#fdfdf8" stroke="#9b9b92"/><circle r="2.200" cx="-2.500" cy="-2.500" fill="#fff"/></g><g id="r52-passager" style="display:none"></g></svg>`.replace(/(\d)\.([25])00/g,'$1.$2');
}
const nums=[...Array(37).keys()];
const nav=document.createElement('div');nav.className='r52-choix';nav.setAttribute('role','group');nav.setAttribute('aria-label','Choisir une table');nav.innerHTML='<button type="button" data-t="blackjack" aria-pressed="true">blackjack</button><button type="button" data-t="roulette" aria-pressed="false">roulette</button><button type="button" data-t="machine" aria-pressed="false">machine à sous</button>';top.after(nav);
const page=document.createElement('div');page.className='r52';page.innerHTML=`<div class="r52-table"><div class="r52-gauche"><div class="r52-roue">${roue()}</div></div>
<div class="r52-droite"><div class="r52-haut"><div id="r52-pet"></div><div id="r52-dit" role="status"></div><output id="r52-num" hidden></output></div>
<div id="r52-ura"><div class="v50-jetons">${JETONS.map(c=>`<button type="button" data-j="${c[0]}" aria-pressed="${c[0]===100}" aria-label="Prendre un jeton de ${c[0]}">${jeton(...c)}</button>`).join('')}</div><div class="v50-ligne r52-mise"><label>Mise <input id="r52-prise" type="number" inputmode="numeric" min="10" step="1" value="100"> U</label><button type="button" id="r52-max" class="v50-max">max</button><button type="button" id="r52-hasard">somme aléatoire</button></div></div>
<div class="r52-tapis" role="group" aria-label="Tapis de jeu">${nums.map(n=>`<button type="button" class="${coul(n)}" data-on="${n}" style="--c:${Math.ceil(n/3)+1};--l:${n?3-(n-1)%3:1};--mc:${n?(n-1)%3+1:1};--ml:${Math.ceil(n/3)+1}">${n}</button>`).join('')}<button type="button" class="rouge r52-r" data-on="rouge">rouge</button><button type="button" class="noir r52-n" data-on="noir">noir</button></div>
<div class="r52-derniers" aria-label="Derniers numéros" id="r52-derniers"></div></div></div>
<div class="v50-panneau"><div class="v50-ligne" id="r52-co"><strong>Connecte-toi pour jouer au casino.</strong><button type="button" class="v50-or" id="r52-login">se connecter</button></div>
<div id="r52-jeu" hidden><div class="v50-onglets" role="group" aria-label="Type de mise"><button type="button" data-rk="ura" aria-pressed="true">urabucks</button><button type="button" data-rk="card" aria-pressed="false">cartes</button></div>
<div id="r52-cartes" hidden><p id="r52-aide"></p><div class="v50-liste" id="r52-liste"></div><div class="v50-ligne"><button type="button" id="r52-moins" aria-label="Un exemplaire de moins">−</button><strong id="r52-qte"></strong><button type="button" id="r52-plus" aria-label="Un exemplaire de plus">+</button><span id="r52-der"></span></div></div>
<div class="v50-ligne r52-outils"><button type="button" id="r52-zero">tout enlever</button><button type="button" id="r52-meme" hidden>remettre la même mise</button><span id="r52-solde"></span></div>
<p class="v61-gain" id="r52-gain"></p><button type="button" class="v50-or v50-large" id="r52-go">lancer la bille</button></div><p id="r52-msg" class="v50-msg" role="alert"></p></div>
<div class="v50-bas"><details><summary>Les règles</summary><p>La roue a 37 cases : 18 rouges, 18 noires et un zéro vert. Si ta couleur sort, tu récupères 2 fois ta mise. Si ton numéro sort, 36 fois. Quand le zéro tombe, les mises sur rouge et noir sont perdues. Mise ce que tu veux à partir de 10 urabucks : chaque appui sur une case y ajoute la mise choisie.</p><p>Avec une carte, tu gagnes des exemplaires de la même carte. Sur une couleur, tu en mises jusqu’à 10 et tu les doubles. Sur un numéro, tu en mises un seul et tu en récupères 36 pour une commune, 20 pour une rare, 10 pour une épique, 5 pour une légendaire, 3 pour une mythique.</p></details><p>Monnaie fictive : les urabucks ne s’achètent pas et ne valent pas d’argent réel.</p></div>`;
nav.after(page);
const $=id=>document.getElementById('r52-'+id),souris=matchMedia('(hover:hover) and (pointer:fine)');
const user=()=>{try{return currentUser}catch(e){return null}},rpc=async(n,a={})=>{const {data,error}=await supabaseClient.rpc(n,a);if(error)throw error;return data};
let etat=null,mises=new Map(),avant=null,sorte='ura',prise=100,choix=null,qte=1,occupe=false,demande=null,charge=null,angle=0;
const dire=t=>{$('dit').textContent=t};
function croupier(triste){if(window.v48Pet)$('pet').innerHTML=window.v48Pet.creature({shape:'ovale',color:'#8ec7e8',eyes:triste?'ronds':'endormis',mustache:'fine',beard:'bouc',hair:'aucun',equipped:[],fun:triste?5:90})}
const court=(v,u)=>{const x=v/u;return x>=100?String(Math.floor(x)):String(Math.floor(x*10)/10).replace('.',',')};
/* ce que rapporte la meilleure case, mise comprise */
function gains(c){if(!mises.size)return '';if(sorte==='card')return c?'Gain potentiel : '+([...mises.keys()].some(k=>k!=='rouge'&&k!=='noir')?PLAFOND[c.rarity]:qte*2)+' exemplaires':'';
 const t=[...Array(37)].map((_,n)=>(mises.get(String(n))||0)*36+(n?(mises.get(coul(n))||0)*2:0)),m=Math.max(...t);return 'Gain potentiel : '+fmt(m)+' U'+(mises.size>1?' <small>au mieux, si '+t.map((v,n)=>v===m?n:-1).filter(n=>n>=0).slice(0,3).join(' ou ')+(t.filter(v=>v===m).length>3?'… sort':' sort')+'</small>':'')}
const somme=()=>[...mises.values()].reduce((a,b)=>a+b,0),maCarte=()=>etat?.cards?.find(c=>c.name===choix);
function peindre(){
 const co=!!user();$('co').hidden=co;$('jeu').hidden=!co;
 page.querySelectorAll('[data-rk]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.rk===sorte)));page.querySelectorAll('[data-j]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.j)===prise)));
 $('ura').hidden=sorte!=='ura';$('cartes').hidden=sorte!=='card';
 const c=maCarte(),num=[...mises.keys()].some(k=>k!=='rouge'&&k!=='noir');if(!c)choix=null;qte=num?1:Math.max(1,Math.min(qte,10,c?.quantity||1));if(sorte==='card'&&mises.size)mises.set([...mises.keys()][0],qte);
 $('aide').textContent=c?'Touche une seule case. Sur un numéro, '+c.name+' rapporte '+PLAFOND[c.rarity]+' exemplaires. Si tu perds, ta mise disparaît.':souris.matches?'Attrape une carte et glisse-la sur une case du tapis.':'Choisis une carte, puis une case du tapis.';
 $('qte').textContent=qte+' exemplaire'+(qte>1?'s':'');$('moins').disabled=occupe||qte<2;$('plus').disabled=occupe||!c||num||qte>=Math.min(10,c.quantity);$('der').textContent=c&&qte===c.quantity?'Attention, tu mises tous tes exemplaires.':'';
 $('liste').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.n===choix)));
 page.querySelectorAll('[data-on]').forEach(b=>{const v=mises.get(b.dataset.on),o=b.querySelector('i');if(o)o.remove();const nom=b.dataset.on;b.setAttribute('aria-label',v?nom+', mise de '+v:nom);b.disabled=occupe;if(v){const i=document.createElement('i');if(sorte==='card'){i.className='r52-mini';i.style.setProperty('--k',COL[c?.rarity]||'#9aa5ad');i.textContent=(c?.symbol||'')+(v>1?'×'+v:'')}else{const j=JETONS.filter(x=>x[0]<=v).pop()||JETONS[0];i.innerHTML=jeton(j[0],j[1],j[2],v>=1e9?court(v,1e9)+'Md':v>=1e6?court(v,1e6)+'M':v>=1000?court(v,1e3)+'k':v)}b.append(i)}});
 const s=somme(),b=Number(etat?.balance||0);$('solde').textContent=etat?'Tu as '+fmt(Math.floor(b))+' U':'';$('zero').disabled=occupe||!mises.size;$('meme').hidden=!avant||avant.k!==sorte||occupe||!!mises.size;
 $('gain').innerHTML=gains(c);
 const ok=etat&&mises.size&&(sorte==='ura'?s<=b:!!c);$('go').disabled=occupe||!ok;
 $('go').textContent=occupe?'rien ne va plus':!mises.size?(sorte==='card'&&!c?'choisis une carte':'pose ta mise sur le tapis'):sorte==='ura'?(s>b?'pas assez d’urabucks':'lancer la bille pour '+fmt(s)+' U'):'lancer la bille pour '+qte+' × '+choix;
}
function liste(){const l=$('liste');l.replaceChildren();for(const c of etat?.cards||[]){const b=document.createElement('button');b.type='button';b.dataset.n=c.name;b.style.setProperty('--c',COL[c.rarity]);for(const [t,x] of [['b',c.symbol],['span',c.name],['small',RAR[c.rarity]+', ×'+c.quantity]]){const e=document.createElement(t);e.textContent=x;b.append(e)}b.onclick=()=>{if(occupe)return;choix=c.name;qte=1;demande=null;peindre()};l.append(b)}if(!l.childNodes.length)l.textContent='Tu n’as pas encore de carte à miser. Ouvre des boosters !'}
function derniers(){$('derniers').replaceChildren(...(etat?.last||[]).map(n=>{const e=document.createElement('span');e.className=coul(n);e.textContent=n;return e}))}
/* La roue tourne dans un sens, la bille dans l'autre, puis elle tombe et rebondit dans la case tirée. */
const rotor=()=>$('rotor'),bille=()=>$('bille');
let passager=false;/* le croupier a pris la place de la bille */
function place(a,r,p=1){if(passager){const g=$('passager');g.style.display='';g.setAttribute('transform',`rotate(${a}) translate(0 ${-(108+(r-106)*.6)}) rotate(${-1980*Math.pow(1-p,1.5)})`);return}
bille().style.display='';bille().setAttribute('transform',`rotate(${a}) translate(0 ${-r})`)}
function tourner(n){
 const i=ORDRE.indexOf(n)*360/37,fin=angle+430;if(calme.matches){angle=fin%360;rotor().setAttribute('transform',`rotate(${angle})`);place(angle+i,106);return Promise.resolve()}
 return new Promise(ok=>{const D=5600,a0=angle,bf=fin+i,b0=bf+360*7;let t0=0;const f=t=>{t0||=t;const p=Math.min(1,(t-t0)/D),w=1-Math.pow(1-p,2.2),b=1-Math.pow(1-Math.min(1,p/.93),2.4);angle=a0+430*w;
   const chute=Math.max(0,(p-.66)/.27),q=Math.min(1,chute),r=172-66*q*q+(q>0&&q<1?Math.abs(Math.sin(q*Math.PI*3.5))*13*(1-q):0);
   rotor().setAttribute('transform',`rotate(${angle})`);place(p>=.93?angle+i:b0+(bf-b0)*b-(fin-angle)*Math.max(0,(p-.66)/.27),r,p);
   if(p<1)requestAnimationFrame(f);else{angle%=360;ok()}};requestAnimationFrame(f)});
}
async function lancer(){
 if(occupe)return;occupe=true;$('msg').textContent='';$('num').hidden=true;const m=[...mises].map(([on,amount])=>({on,amount}));croupier();dire('Rien ne va plus !');peindre();
 try{
  const g=await rpc('vacre_52_roulette_play',{p_kind:sorte,p_bets:m,p_request_id:demande||(demande=crypto.randomUUID()),p_card:sorte==='card'?choix:null});demande=null;
  if(etat)etat.balance=Number(etat.balance)-(sorte==='ura'?g.stake:0);const rw=page.querySelector('.r52-roue'),rb=rw.getBoundingClientRect();if(rb.top<70||rb.bottom>innerHeight-(innerWidth<900?70:0))rw.scrollIntoView({behavior:calme.matches?'auto':'smooth',block:'center'});
  await tourner(g.number);
  const o=$('num'),gain=g.payout>0,u=g.kind==='ura'?' U':' × '+g.card;o.className=coul(g.number);o.replaceChildren();const b=document.createElement('b'),s=document.createElement('span');b.textContent=g.number;const net=g.payout-g.stake;s.textContent=net>0?'+'+fmt(net)+u:net===0?'mise rendue':gain?'−'+fmt(-net)+u:'perdu';o.append(b,s);o.hidden=false;
  if(!calme.matches)o.animate([{scale:.3},{scale:1.12,offset:.7},{scale:1}],{duration:360,easing:'ease-out'});
  const plein=m.some(x=>x.on===String(g.number));croupier(gain);dire(plein?'En plein sur le '+g.number+' ? Je démissionne.':gain?'Le '+g.number+', '+coul(g.number)+'. Bien vu.':g.number===0?'Zéro. La maison dit merci.':'Le '+g.number+', '+coul(g.number)+'. Raté !');
  avant={k:g.kind,m:new Map(mises),c:choix,q:qte};mises.clear();await synchro();await Promise.allSettled([loadMarketWallet(),window.v23RefreshInventory?.()]);window.v311Coins?.();
 }catch(e){$('msg').textContent=e.message||'Connexion perdue, réessaie : ta mise ne sera comptée qu’une fois.'}
 finally{occupe=false;peindre()}
}
async function synchro(){etat=await rpc('vacre_52_roulette_state');liste();derniers()}
async function ouvrir(){const id=user()?.id||null;if(occupe)return;if(id!==charge){charge=id;etat=null;avant=null;mises.clear();demande=null}peindre();if(id)try{await synchro()}catch(e){$('msg').textContent='Roulette indisponible : '+e.message}peindre()}
page.querySelectorAll('[data-on]').forEach(b=>b.onclick=()=>{if(occupe||!user())return;const k=b.dataset.on;demande=null;$('num').hidden=true;
 if(sorte==='card'){if(!maCarte()){$('msg').textContent='Choisis d’abord une carte à miser.';return}const deja=mises.has(k);mises.clear();if(!deja)mises.set(k,qte)}
 else{const reste=Math.floor(Number(etat?.balance||0))-somme(),v=Math.min(prise,reste);if(prise<10){$('msg').textContent='La mise minimum est de 10 urabucks.';return}if(v<10){$('msg').textContent='Tu n’as plus assez d’urabucks pour ajouter une mise.';return}mises.set(k,(mises.get(k)||0)+v)}$('msg').textContent='';peindre()});
page.querySelectorAll('[data-j]').forEach(b=>b.onclick=()=>{prise=Number(b.dataset.j);$('prise').value=prise;peindre()});
$('prise').oninput=()=>{prise=Math.max(0,Math.floor(Number($('prise').value)||0));peindre()};
$('hasard').onclick=()=>{if(occupe)return;prise=window.v50Hasard(Number(etat?.balance||0)-somme());$('prise').value=prise;peindre()};
$('max').onclick=()=>{prise=Math.max(0,Math.floor(Number(etat?.balance||0))-somme());$('prise').value=prise;peindre()};
page.querySelectorAll('[data-rk]').forEach(b=>b.onclick=()=>{if(occupe)return;sorte=b.dataset.rk;mises.clear();demande=null;peindre();if(sorte==='card'&&souris.matches)cadrer()});
/* ---------- À la souris : glisser une carte de la liste vers le tapis, ou d'une case à l'autre ---------- */
/* Le tapis et la liste doivent être visibles ensemble. */
function cadrer(){const t=page.querySelector('.r52-tapis').getBoundingClientRect(),l=$('liste').getBoundingClientRect(),haut=76,bas=innerHeight-12;if(t.top>=haut&&l.bottom<=bas)return;scrollBy({top:Math.min(t.top-haut,Math.max(0,l.bottom-bas)||t.top-haut),behavior:calme.matches?'auto':'smooth'})}
let vol=null;
function saisir(e,nom,origine){
 if(e.pointerType!=='mouse'||e.button!==0||occupe||sorte!=='card'||!user())return;const c=etat?.cards?.find(x=>x.name===nom);if(!c)return;
 const de=e.currentTarget.getBoundingClientRect();vol={c,origine,x0:e.clientX,y0:e.clientY,x:e.clientX,y:e.clientY,de,fantome:null,cible:null,cadre:0};
 addEventListener('pointermove',bouger);addEventListener('pointerup',lacher);addEventListener('pointercancel',annuler);addEventListener('blur',annuler);addEventListener('keydown',touche,true);
}
function bouger(e){
 const v=vol;if(!v)return;const dx=e.clientX-v.x;v.x=e.clientX;v.y=e.clientY;
 if(!v.fantome){if(Math.hypot(v.x-v.x0,v.y-v.y0)<6)return;
  const f=v.fantome=document.createElement('div'),b=document.createElement('b'),n=document.createElement('span');f.className='r52-vol';f.style.setProperty('--k',COL[v.c.rarity]);b.textContent=v.c.symbol;n.textContent=v.c.name;f.append(b,n);document.body.append(f);document.body.classList.add('r52-glisse');page.classList.add('glisse');v.pente=0;defiler()}
 e.preventDefault();getSelection()?.removeAllRanges();v.pente=calme.matches?0:Math.max(-14,Math.min(14,v.pente*.8+dx*.5));suivre();
}
function suivre(){const v=vol;v.fantome.style.transform=`translate(${v.x}px,${v.y}px) translate(-50%,-4%) rotate(${v.pente}deg)`;const k=document.elementFromPoint(v.x,v.y)?.closest('.r52-tapis [data-on]')||null;if(k!==v.cible){v.cible?.classList.remove('vise');k?.classList.add('vise');v.cible=k}}
/* Près du haut ou du bas de l'écran, la page défile toute seule. */
function defiler(){const v=vol;if(!v?.fantome)return;const h=v.y<120?-(120-v.y)/7:v.y>innerHeight-60?(v.y-innerHeight+60)/5:0;if(h){scrollBy({top:h,behavior:'instant'});suivre()}v.pente*=.9;v.cadre=requestAnimationFrame(defiler)}
function finir(){const v=vol;vol=null;removeEventListener('pointermove',bouger);removeEventListener('pointerup',lacher);removeEventListener('pointercancel',annuler);removeEventListener('blur',annuler);removeEventListener('keydown',touche,true);if(!v)return null;cancelAnimationFrame(v.cadre);v.cible?.classList.remove('vise');page.classList.remove('glisse');document.body.classList.remove('r52-glisse');
 if(v.fantome){const stop=e=>{e.stopPropagation();e.preventDefault()};addEventListener('click',stop,true);setTimeout(()=>removeEventListener('click',stop,true),0)}return v}
function retour(v){if(!v?.fantome)return;const f=v.fantome,x=v.de.left+v.de.width/2,y=v.de.top+v.de.height/2;if(calme.matches){f.remove();return}f.animate([{transform:f.style.transform,opacity:1},{transform:`translate(${x}px,${y}px) translate(-50%,-50%) scale(.8)`,opacity:.2}],{duration:220,easing:'cubic-bezier(.2,.8,.3,1)'}).onfinish=()=>f.remove()}
function annuler(){retour(finir())}
function touche(e){if(e.key==='Escape'){e.preventDefault();e.stopPropagation();annuler()}}
function lacher(){
 const v=finir();if(!v?.fantome)return;const k=v.cible?.dataset.on;
 if(!k){if(v.origine){mises.clear();demande=null;v.fantome.remove();peindre()}else retour(v);return}
 v.fantome.remove();$('num').hidden=true;$('msg').textContent='';demande=null;
 const encore=choix===v.c.name&&mises.has(k)&&!v.origine;if(choix!==v.c.name)qte=1;else if(encore)qte++;/* la même carte sur la même case : un exemplaire de plus */
 choix=v.c.name;mises.clear();mises.set(k,qte);peindre();
}
$('liste').addEventListener('pointerdown',e=>{const b=e.target.closest('button[data-n]');if(b)saisir({pointerType:e.pointerType,button:e.button,clientX:e.clientX,clientY:e.clientY,currentTarget:b},b.dataset.n,null)});
page.querySelector('.r52-tapis').addEventListener('pointerdown',e=>{const b=e.target.closest('[data-on]');if(b&&mises.has(b.dataset.on)&&choix)saisir({pointerType:e.pointerType,button:e.button,clientX:e.clientX,clientY:e.clientY,currentTarget:b},choix,b.dataset.on)});
$('zero').onclick=()=>{mises.clear();demande=null;peindre()};$('meme').onclick=()=>{choix=avant.c;qte=avant.q;mises=new Map(avant.m);if(sorte==='card'&&!maCarte())mises.clear();demande=null;peindre()};
$('moins').onclick=()=>{qte--;demande=null;peindre()};$('plus').onclick=()=>{qte++;demande=null;peindre()};$('go').onclick=lancer;$('login').onclick=()=>document.getElementById('account-button')?.click();
/* ---------- Secret : le croupier se laisse attraper et jeter dans la roue. Rien n'est misé, rien n'est gagné. ---------- */
const corps=()=>window.v48Pet?.creature({shape:'ovale',color:'#8ec7e8',eyes:'ronds',mustache:'fine',beard:'bouc',hair:'aucun',equipped:[],fun:5})||'',auHasard=l=>l[Math.floor(Math.random()*l.length)],attendre=ms=>new Promise(f=>setTimeout(f,ms));
let rapt=null;
function dedans(x,y){const b=page.querySelector('.r52-roue').getBoundingClientRect();return Math.hypot(x-b.left-b.width/2,y-b.top-b.height/2)<b.width/2}
$('pet').addEventListener('pointerdown',e=>{
 if(e.button||occupe||rapt||$('pet').style.overflow==='hidden'||!window.v48Pet)return;const p=$('pet'),v=rapt={id:e.pointerId,x0:e.clientX,y0:e.clientY,x:e.clientX,y:e.clientY,f:null,pente:0,sur:false};
 const bouge=e=>{if(e.pointerId!==v.id)return;const dx=e.clientX-v.x;v.x=e.clientX;v.y=e.clientY;
  if(!v.f){if(Math.hypot(v.x-v.x0,v.y-v.y0)<10)return;const b=p.getBoundingClientRect(),f=v.f=document.createElement('div');f.className='r52-rapt';f.style.width=b.width+'px';f.style.height=b.height+'px';f.innerHTML=corps();document.body.append(f);p.classList.add('parti');document.body.classList.add('r52-glisse');dire(auHasard(['Hé ! Repose-moi !','Lâche ma chemise !','On avait dit : on ne touche pas.']));pas()}
  e.preventDefault();v.pente=calme.matches?0:Math.max(-28,Math.min(28,v.pente*.8+dx*.9));suis()};
 const suis=()=>{const sur=dedans(v.x,v.y);if(sur!==v.sur){v.sur=sur;dire(sur?'Non. Pas la roue. PAS LA ROUE.':'Ouf.')}v.f.style.transform=`translate(${v.x}px,${v.y}px) translate(-50%,-22%) rotate(${v.pente}deg) scale(${sur?.72:1})`};
 const pas=()=>{if(!v.f||rapt!==v)return;const h=v.y<110?-(110-v.y)/8:v.y>innerHeight-110?(v.y-innerHeight+110)/8:0;if(h)scrollBy({top:h,behavior:'instant'});v.pente*=.92;suis();requestAnimationFrame(pas)};
 const fin=async(e,garde)=>{if(e?.pointerId!=null&&e.pointerId!==v.id)return;rapt=null;removeEventListener('pointermove',bouge);removeEventListener('pointerup',lache);removeEventListener('pointercancel',rate);removeEventListener('keydown',echap,true);document.body.classList.remove('r52-glisse');
  if(!v.f)return;if(garde&&dedans(v.x,v.y)&&!occupe){v.f.remove();await manege();return}dire(auHasard(['Merci. Ma dignité est intacte.','Je préfère être ici.','On n’en parle plus.']));await rentrer(v.f)};
 const lache=e=>fin(e,true),rate=e=>fin(e,false),echap=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();fin(null,false)}};
 addEventListener('pointermove',bouge,{passive:false});addEventListener('pointerup',lache);addEventListener('pointercancel',rate);addEventListener('keydown',echap,true);
});
/* Il revient à sa place depuis l'endroit où il se trouve. */
async function rentrer(f){
 const b=$('pet').getBoundingClientRect(),fini=`translate(${b.left+b.width/2}px,${b.top+b.height*.22}px) translate(-50%,-22%)`;
 if(!calme.matches)await f.animate([{transform:f.style.transform},{transform:fini+' rotate(0deg) scale(1)'}],{duration:420,easing:'cubic-bezier(.3,.9,.4,1)'}).finished.catch(()=>{});
 f.remove();$('pet').classList.remove('parti');
}
async function manege(){
 occupe=true;peindre();$('go').textContent='le croupier est dans la roue';$('num').hidden=true;const g=$('passager'),rw=page.querySelector('.r52-roue');
 try{
  g.innerHTML=corps();const s=g.querySelector('svg');s.setAttribute('x','-33');s.setAttribute('y','-40');s.setAttribute('width','66');s.setAttribute('height','80');s.style.cssText='width:66px;height:80px;max-width:none;filter:none;margin:0;overflow:visible';
  bille().style.display='none';passager=true;const n=Math.floor(Math.random()*37),rb=rw.getBoundingClientRect();if(rb.top<70||rb.bottom>innerHeight-(innerWidth<900?70:0))rw.scrollIntoView({behavior:calme.matches?'auto':'smooth',block:'center'});
  dire('AAAAAAAH !');const cris=[1500,3200].map((t,i)=>setTimeout(()=>dire(['C’est la BILLE qu’on lance !','Je vois mes ancêtres…'][i]),t));
  await tourner(n);cris.forEach(clearTimeout);
  dire(auHasard(['Le '+n+'. Je l’ai vu de très près.','Numéro '+n+'. Mon dos confirme.',n+'… et une côte.'])+(mises.size?' Ta mise n’a pas bougé.':''));await attendre(1900);
  const c=g.getBoundingClientRect(),b=$('pet').getBoundingClientRect(),f=document.createElement('div');f.className='r52-rapt';f.style.width=b.width+'px';f.style.height=b.height+'px';f.innerHTML=corps();f.style.transform=`translate(${c.left+c.width/2}px,${c.top+c.height/2}px) translate(-50%,-50%) scale(.5)`;document.body.append(f);g.style.display='none';g.replaceChildren();passager=false;croupier(true);
  await rentrer(f);if(!calme.matches)$('pet').querySelector('svg')?.animate([0,-13,11,-9,7,-4,0].map(a=>({transform:`rotate(${a}deg)`})),{duration:2200,easing:'ease-in-out'});
  dire(auHasard(['Tout tourne. Tout. Même toi.','Je veux une prime de risque.','Plus jamais. Enfin… c’était rapide.']));setTimeout(()=>{if(!occupe&&!rapt)croupier()},2600);
 }finally{passager=false;g.style.display='none';g.replaceChildren();$('pet').classList.remove('parti');occupe=false;peindre()}
}
function table(t){root.dataset.table=t;nav.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.t===t)));if(t==='roulette')ouvrir();if(t==='machine')window.v58Ouvrir?.()}
nav.querySelectorAll('button').forEach(b=>b.onclick=()=>table(b.dataset.t));top.querySelector('p').textContent='Quatre jeux, un seul conseil : ne mise jamais ta carte préférée.';
const nv=window.v2Navigate;window.v2Navigate=function(p,...a){const r=nv.call(this,p,...a);if(p==='casino'&&root.dataset.table==='roulette')ouvrir();if(p==='casino'&&root.dataset.table==='machine')window.v58Ouvrir?.();return r};
croupier();dire('Prends un jeton et pose-le sur une case.');table('blackjack');peindre();
})();
