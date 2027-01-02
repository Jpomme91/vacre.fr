/* VACRE 6.0 — Vacrerie : on glisse ses cartes dans le chaudron. Le chaudron lui-même vit dans v48-chaudron.js.
   Règles du serveur : 3 cartes de même rareté donnent 1 carte de la rareté au-dessus ; la 4e, débloquée par le cadre, est gardée et réduit le prix de 25 %. */
(function(){
'use strict';
const root=document.getElementById('vacrerie'),$=id=>document.getElementById(id),page=root?.querySelector('.v60');if(!page)return;
const RAR=['common','rare','epic','legendary','mythic'],UN=['commune','rare','épique','légendaire','mythique'],PRIX=[15,40,100,250],COUL=['#9aa5ad','#4a9ce8','#a56fe6','#efb92f','#e4505c'];
const lab=root.querySelector('.vx-lab'),pot=$('vx-pot'),cuillere=$('vx-spoon'),liste=$('v60-cartes'),onglets=$('v60-raretes'),dedans=$('v60-dedans'),go=$('v60-go'),dit=$('v60-dit'),cherche=$('v60-cherche'),doubl=$('v60-doublons');
const calme=matchMedia('(prefers-reduced-motion:reduce)'),dodo=ms=>new Promise(f=>setTimeout(f,ms)),el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const user=()=>{try{return currentUser}catch(e){return null}},rpc=async(n,a={})=>{const {data,error}=await supabaseClient.rpc(n,a);if(error)throw error;return data};
const beau=n=>typeof vacreBotDisplayName==='function'?vacreBotDisplayName(n):n,simple=x=>String(x).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase(),infos=n=>cards.find(c=>c.name===n),u=n=>Number(n).toLocaleString('fr-FR',{maximumFractionDigits:2})+' U';
let inv={},choix=[],rar=0,occupe=false,attente=null,demande=null,sort=null,sur=false,surT=0,gratuit=false,bons=0,charge=null;
const reste=n=>Number(inv[n]||0)-choix.filter(x=>x===n).length,max=()=>window.v44VacrerieUnlocked?4:3,rang=n=>RAR.indexOf(infos(n)?.rarity);
const dire=t=>{dit.textContent=t};

function mini(n,q){const c=infos(n)||{symbol:'?',rarity:'common'},e=el('div','s54-carte');e.style.setProperty('--c',COUL[RAR.indexOf(c.rarity)]||COUL[0]);e.append(el('b',null,c.symbol||'✦'),el('span',null,beau(n)));if(q!=null)e.append(el('i',null,'×'+q));return e}
/* ce que donne le contenu du chaudron */
function melange(){const n=choix.length;if(!n)return {vide:true};const r=choix.map(rang),i=r[0],pareil=r.every(x=>x===i);return {n,i,pareil,ok:pareil&&i<4&&n>=3}}

/* ---------- Dessin ---------- */
function peindreOnglets(){onglets.replaceChildren(...RAR.map((r,i)=>{const t=cards.reduce((s,c)=>s+(c.rarity===r?Math.max(0,reste(c.name)):0),0),b=el('button');b.type='button';b.setAttribute('role','tab');b.setAttribute('aria-selected',String(i===rar));b.style.setProperty('--c',COUL[i]);b.append(el('span',null,UN[i]),el('small',null,t));b.onclick=()=>{rar=i;peindreOnglets();peindreListe(true)};return b}))}
function peindreListe(debut){
 const q=simple(cherche.value.trim()),l=cards.filter(c=>c.rarity===RAR[rar]&&Number(inv[c.name]||0)>(doubl.checked?1:0)&&(!q||simple(beau(c.name)+' '+c.name).includes(q))).sort((a,b)=>Number(inv[b.name])-Number(inv[a.name])||a.name.localeCompare(b.name));
 const x=liste.scrollLeft,y=liste.scrollTop;liste.replaceChildren(...l.map(c=>{const b=el('button');b.type='button';b.dataset.n=c.name;b.setAttribute('aria-label',beau(c.name)+', mettre dans le chaudron');b.append(mini(c.name,0));return b}));
 if(!l.length)liste.append(el('p','v60-rien',!user()?'Connecte-toi pour voir tes cartes.':q?'Aucune carte '+UN[rar]+' ne porte ce nom.':doubl.checked?'Aucun doublon dans cette rareté.':'Tu n’as aucune carte '+UN[rar]+'.'));
 liste.scrollLeft=debut?0:x;liste.scrollTop=debut?0:y;quantites()}
function quantites(){for(const b of liste.querySelectorAll('button')){const r=reste(b.dataset.n)-(doubl.checked?1:0);b.querySelector('i').textContent='×'+Math.max(0,r);b.classList.toggle('finie',r<1)}}
function peindre(){
 const m=melange(),spell=sort?.available;dedans.replaceChildren();
 for(let i=0;i<4;i++){const n=choix[i],b=el('button',i===3?'bonus':'');b.type='button';
  if(n){b.append(mini(n));b.setAttribute('aria-label','Reprendre '+beau(n));b.disabled=occupe||!!attente;b.onclick=()=>{choix.splice(i,1);change()}}
  else if(i===3&&!window.v44VacrerieUnlocked){b.classList.add('ferme');b.setAttribute('aria-label','Quatrième place, à débloquer');b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3M5 11h14v9H5Z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/></svg>';const pret=window.v44Pret?.('vacrerie');if(pret){b.classList.add('pret');b.setAttribute('aria-label','Quatrième place, prête à débloquer')}b.onclick=()=>pret?window.v44Ouvrir('vacrerie'):dire('Trouve les 4 morceaux du cadre de la Vacrerie dans les boosters pour ouvrir cette place : elle fait baisser le prix de 25 %.')}
  else {b.classList.add('libre');b.disabled=true;b.setAttribute('aria-label','Place libre');if(i===3)b.append(el('small',null,'−25 %'))}
  const pl=el('div','v60-place'),o=el('button','v60-oter','enlever');o.type='button';o.hidden=!n;if(n){o.setAttribute('aria-label','Enlever '+beau(n)+' du chaudron');o.disabled=b.disabled;o.onclick=b.onclick}pl.append(b,o);dedans.append(pl)}
 /* ce que le chaudron observe : la couleur du bouillon et le nombre de cartes */
 const k=m.vide?Math.min(rar,3):Math.min(m.i<0?0:m.i,3);$('vx-rarity').replaceChildren(...[0,1,2,3].map(i=>el('button',i===k?'active':'')));$('vx-slots').replaceChildren(...choix.map(()=>{const d=el('div');d.append(el('span'));return d}));
 const prix=m.ok?(gratuit||bons>0?0:PRIX[m.i]*(m.n===4?.75:1)):0,bloque=sort?.recognized&&!spell;
 go.disabled=occupe||!!attente||!user()||!(spell||m.ok&&!bloque);
 go.textContent=sur?'oui, je suis sûr':occupe?'ça mijote…':spell?'lancer le sortilège':m.ok?'mélanger, '+(prix?u(prix):'gratuit'):m.vide?'mélanger':m.pareil&&m.i<4?'encore '+(3-m.n)+' '+UN[m.i]+(3-m.n>1?'s':''):'mélanger';
 $('v60-remplir').disabled=occupe||!!attente||!user();peindreOnglets();quantites();
}
function parler(){
 const m=melange();if(!user())return dire('Connecte-toi pour te servir du chaudron.');if(attente)return dire('Ta carte est prête : touche-la pour la voir.');
 if(sort?.available)return dire('Le chaudron frémit… c’est un sortilège ! Les cartes seront consommées, et il ne marche qu’une fois.');
 if(sort?.used)return dire('Ce sortilège est déjà dans ton grimoire, il ne marche qu’une fois.');
 if(m.vide)return dire(gratuit?'Glisse 3 cartes de la même rareté dans le chaudron. Le premier mélange du jour est gratuit.':bons>0?'Glisse 3 cartes de la même rareté dans le chaudron. Il te reste '+bons+(bons>1?' mélanges offerts.':' mélange offert.'):'Glisse 3 cartes de la même rareté dans le chaudron.');
 if(!m.pareil)return dire('Raretés mélangées : ça ne donne rien, sauf si tu tombes sur un sortilège.');
 if(m.i===4)return dire('Une mythique ne monte pas plus haut. Elle peut servir pour un sortilège.');
 if(!m.ok)return dire('Tu obtiendras 1 carte '+UN[m.i+1]+' au hasard.');
 dire('3 '+UN[m.i]+'s contre 1 '+UN[m.i+1]+' au hasard.'+(m.n===4?' « '+beau(choix[3])+' » te sera rendue.':''))}
let tour=0;
function change(){demande=null;sort=null;sur=false;clearTimeout(surT);peindre();parler();if(choix.length>1){const t=++tour,s=choix.join('|');rpc('vacre_35_check_spell',{p_cards:choix}).then(d=>{if(t!==tour||s!==choix.join('|'))return;sort=d?.recognized?d:null;peindre();parler()}).catch(()=>{})}else tour++}

/* ---------- Mettre une carte dans le chaudron ---------- */
function refus(n){if(occupe)return 'Attends, ça mijote.';if(attente)return 'Regarde d’abord la carte qui t’attend dans le chaudron.';if(choix.length>=max())return 'Le chaudron est plein. Enlève une carte pour en mettre une autre.';if(reste(n)<1)return 'Tu n’en as plus.';return ''}
/* centre du bouillon à l'écran, avec le même calcul que la scène */
function bouillon(){const b=lab.getBoundingClientRect(),W=lab.clientWidth,H=lab.clientHeight,S=Math.min(W/430,H/470,1.3);return {x:b.left+W/2,y:b.top+Math.min(H-190*S,H*.5+70*S),S}}
const plouf=x=>lab.dispatchEvent(new CustomEvent('vacre:plouf',{detail:{x}}));
function tomber(f,x,y,arc){const b=bouillon(),px=Math.max(-62,Math.min(62,(x-b.x)/b.S))*(arc?.3:1),X=b.x+px*b.S;if(calme.matches){f.remove();plouf(px);return}
 const h=Math.min(y,b.y)-70*b.S,k=.62*b.S,pos=(a,c,r,s)=>`translate(${a}px,${c}px) translate(-50%,-50%) rotate(${r}deg) scale(${s})`,suite=arc?[{transform:pos(x,y,0,1)},{transform:pos((x+X)/2,h,-8,.9),easing:'ease-in',offset:.5},{transform:pos(X,b.y+4,14,k)}]:[{transform:pos(x,y,f._r||0,1),easing:'cubic-bezier(.5,0,.9,.6)'},{transform:pos(X,b.y+4,(f._r||0)+16,k)}];
 f.animate(suite,{duration:arc?460:Math.max(130,Math.min(340,130+(b.y-y)*.7)),fill:'forwards'}).onfinish=()=>{f.remove();plouf(px);navigator.vibrate?.(10)}}
function fantome(n,l){const f=el('div','v60-vol');f.style.width=l+'px';f.append(mini(n));document.body.append(f);return f}
function mettre(n,x,y,f,arc){const r=refus(n);if(r){dire(r);return false}choix.push(n);tomber(f||fantome(n,76),x,y,arc);change();return true}
function depuis(n,b){const r=(b||onglets).getBoundingClientRect();return mettre(n,r.left+r.width/2,r.top+r.height/2,null,true)}

/* Glisser. Au doigt, le sens de la liste reste le défilement : on tire la carte vers le chaudron, dans l'autre sens. */
let vol=null;
liste.addEventListener('pointerdown',e=>{const b=e.target.closest('button[data-n]');if(!b||e.button||vol)return;vol={id:e.pointerId,n:b.dataset.n,b,x0:e.clientX,y0:e.clientY,x:e.clientX,y:e.clientY,f:null,r:0,doigt:e.pointerType!=='mouse'};
 addEventListener('pointermove',bouger,{passive:false});addEventListener('pointerup',lacher);addEventListener('pointercancel',annuler);addEventListener('keydown',echap,true)});
liste.addEventListener('dragstart',e=>e.preventDefault());
function bouger(e){const v=vol;if(!v||e.pointerId!==v.id)return;const dx=e.clientX-v.x;v.x=e.clientX;v.y=e.clientY;
 if(!v.f){if(Math.hypot(v.x-v.x0,v.y-v.y0)<7)return;const r=refus(v.n);if(r){dire(r);fin();return}
  v.f=fantome(v.n,v.b.getBoundingClientRect().width);v.b.classList.add('partie');document.body.classList.add('v60-glisse');lab.classList.add('attend')}
 e.preventDefault();getSelection()?.removeAllRanges();v.r=calme.matches?0:Math.max(-16,Math.min(16,v.r*.8+dx*.6));v.f._r=v.r;const haut=v.doigt?46:0;v.yf=v.y-haut;v.f.style.transform=`translate(${v.x}px,${v.yf}px) translate(-50%,-50%) rotate(${v.r}deg) scale(1.06)`;
 v.dessus=sur2(v);lab.classList.toggle('vise',v.dessus)}
function sur2(v){const r=lab.getBoundingClientRect();return v.x>r.left-14&&v.x<r.right+14&&v.yf>r.top-30&&v.yf<r.bottom+6}
function fin(){const v=vol;vol=null;removeEventListener('pointermove',bouger);removeEventListener('pointerup',lacher);removeEventListener('pointercancel',annuler);removeEventListener('keydown',echap,true);if(!v)return null;v.b.classList.remove('partie');document.body.classList.remove('v60-glisse');lab.classList.remove('attend','vise');
 if(v.f){const stop=e=>{e.stopPropagation();e.preventDefault()};addEventListener('click',stop,true);setTimeout(()=>removeEventListener('click',stop,true),0)}return v}
function rentrer(v){if(!v?.f)return;const r=v.b.getBoundingClientRect(),f=v.f;if(calme.matches)return f.remove();f.animate([{transform:f.style.transform},{transform:`translate(${r.left+r.width/2}px,${r.top+r.height/2}px) translate(-50%,-50%) scale(1)`}],{duration:220,easing:'cubic-bezier(.2,.8,.3,1)'}).onfinish=()=>f.remove()}
function annuler(e){if(e?.pointerId!=null&&vol&&e.pointerId!==vol.id)return;rentrer(fin())}
function echap(e){if(e.key==='Escape'){e.preventDefault();e.stopPropagation();annuler()}}
function lacher(e){if(!vol||e.pointerId!==vol.id)return;const v=fin();if(!v.f)return;/* simple appui : le clic s'en charge */if(!v.dessus||!mettre(v.n,v.x,v.yf,v.f,false))rentrer(v)}
liste.addEventListener('click',e=>{const b=e.target.closest('button[data-n]');if(b)depuis(b.dataset.n,b)});

/* Remplir tout seul : seulement des doublons, en gardant toujours un exemplaire de chaque. */
$('v60-remplir').onclick=async()=>{
 const m=melange();let i=!m.vide&&m.pareil&&m.i<4?m.i:-1;const libres=r=>cards.filter(c=>c.rarity===RAR[r]&&reste(c.name)>1).flatMap(c=>Array(reste(c.name)-1).fill(c.name)),manque=3-(i<0?0:choix.length);
 if(i<0)i=[rar,0,1,2,3].find(r=>r<4&&libres(r).length>=3)??-1;const l=i<0?[]:libres(i);
 if(manque<1)return dire('Il y a déjà ce qu’il faut dans le chaudron.');if(l.length<manque)return dire('Tu n’as pas assez de doublons pour remplir le chaudron.');
 if(!m.vide&&!m.pareil||m.i===4){choix=[];change()}
 if(rar!==i){rar=i;peindreOnglets();peindreListe(true)}l.sort((a,b)=>reste(b)-reste(a));/* ceux que tu as le plus en trop d'abord */
 for(let k=0;k<manque;k++){const n=l.splice(0,1)[0];if(!depuis(n,[...liste.querySelectorAll('button')].find(b=>b.dataset.n===n)))break;await dodo(calme.matches?0:170)}
};
cherche.oninput=()=>peindreListe(true);doubl.onchange=()=>peindreListe(true);

/* ---------- Mélanger ---------- */
async function touiller(ms,classe){cuillere.classList.add('stir');pot.classList.add('stir',...(classe?[classe]:[]));await dodo(ms);pot.classList.remove('stir','vx35-casting');cuillere.classList.remove('stir')}
go.onclick=async()=>{
 if(occupe||attente||!user())return;const m=melange(),spell=sort?.available,consommees=spell?choix:choix.slice(0,3);if(!spell&&!m.ok)return;
 const derniers=[...new Set(consommees.filter(n=>Number(inv[n]||0)===consommees.filter(x=>x===n).length))];
 if(!sur&&(spell||derniers.length)){sur=true;peindre();dire(spell?'Un sortilège consomme toutes les cartes et ne marche qu’une fois. Tu le lances ?':'Attention, tu n’auras plus '+derniers.map(n=>'« '+beau(n)+' »').join(' ni ')+'. Tu continues ?');clearTimeout(surT);surT=setTimeout(()=>{sur=false;peindre();parler()},7000);return}
 sur=false;clearTimeout(surT);occupe=true;peindre();dire(spell?'Le sortilège prend…':'Le chaudron travaille…');lab.scrollIntoView({block:'nearest',behavior:calme.matches?'auto':'smooth'});
 try{
  if(spell){const d=await rpc('vacre_35_invoke_spell',{p_cards:choix});sort=null;choix=[];await touiller(3100,'vx35-casting');montrerSort(d);dire('Sortilège réussi !');window.v61Effets?.();Promise.allSettled([window.v23RefreshInventory?.(),window.loadMarketWallet?.(),typeof refreshServerBoosters==='function'&&refreshServerBoosters()]).then(()=>window.v311Coins?.());await recharger(false)}
  else{demande=demande||crypto.randomUUID();attente=await rpc(choix.length===4?'vacre_44_vx_transmute':'vacre_vx_transmute',{p_cards:choix,p_request_id:demande});demande=null;if(gratuit)gratuit=window.vxFreeToday=false;else if(bons>0)bons--;await touiller(3700);choix=[];$('vx-cloud').hidden=false;$('vx-result').hidden=true}
 }catch(e){pot.classList.remove('stir','vx35-casting');cuillere.classList.remove('stir');if(e.code)demande=null;occupe=false;await recharger(false);peindre();dire(/^Sort reconnu/.test(e.message)?'C’est bien un sortilège, mais il n’est pas encore terminé. Tes cartes sont gardées.':e.message==='Solde URACOIN insuffisant'?'Il te manque des urabucks.':e.code?e.message:'Connexion perdue. Réessaie : le mélange ne sera pas compté deux fois.');return}
 occupe=false;peindre();parler();if(!attente)dire('Sortilège réussi ! Il est dans ton grimoire.');
};
function montrerSort(d){const t=el('div','v60-sort');t.append(el('strong',null,d.title),el('p',null,d.description));$('vx-result-titre').textContent='sortilège découvert';$('vx-result-card').replaceChildren(t);$('vx-cloud').hidden=true;$('vx-result').hidden=false}
async function reveler(){if(!attente)return;const n=attente.card_name;$('vx-cloud').hidden=true;$('vx-result-titre').textContent='voilà ta carte';const t=mini(n);t.classList.add('v60-gain');$('vx-result-card').replaceChildren(t);$('vx-result').hidden=false;dire('Elle est dans ta collection.');
 try{const d=await rpc('vacre_inventory_status'),q=Number((d.items||[]).find(x=>x.name===n)?.quantity||0);if(attente?.card_name===n)$('vx-result-titre').textContent=q===1?'nouvelle carte !':'tu en as maintenant '+q}catch(e){}}
$('vx-cloud').onclick=reveler;$('vx-cloud').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();reveler()}};
$('vx-result-close').onclick=async()=>{const b=$('vx-result-close');b.disabled=true;try{if(attente){await rpc('vacre_vx_ack',{p_id:attente.id});attente=null}$('vx-result').hidden=true;await Promise.allSettled([window.v23RefreshInventory?.(),loadMarketWallet()]);window.v311Coins?.();await recharger()}catch(e){dire('Connexion perdue. Réessaie.')}finally{b.disabled=false}};

/* ---------- Grimoire et chargement ---------- */
async function grimoire(){const g=$('vx35-grimoire-pages');if(!user()){g.replaceChildren(el('p',null,'Connecte-toi pour voir tes découvertes.'));return}try{const l=await rpc('vacre_35_grimoire')||[];g.replaceChildren(...l.map(x=>{const a=el('article'),c=el('div','v60-recette');for(const n of x.ingredients)c.append(mini(n));a.append(el('h4',null,x.title),el('p',null,x.description));if(x.code)a.append(x.code.servi?el('p',null,'Ton code « '+x.code.code+' » a déjà servi.'):el('div','v60-code',x.code.code));a.append(c);return a}));if(!l.length)g.append(el('p',null,'Aucun pour l’instant. Certaines cartes vont très bien ensemble, même de raretés différentes : essaie, tant que tu ne lances rien, tu ne perds rien.'))}catch(e){g.replaceChildren(el('p',null,'Le grimoire ne s’ouvre pas. Réessaie dans un instant.'))}}
async function recharger(tout=true){const id=user()?.id||null;if(id!==charge){charge=id;inv={};choix=[];attente=null;sort=null;sur=false;$('vx-cloud').hidden=$('vx-result').hidden=true}
 if(id&&!occupe||!tout)try{const [a,b]=await Promise.all([rpc('vacre_vx_status'),rpc('vacre_inventory_status')]);if(user()?.id!==id)return;inv=Object.fromEntries((b.items||[]).map(x=>[x.name,Number(x.quantity)]));gratuit=window.vxFreeToday=!!a.free_today;bons=Number(a.bons||0);
  if(!attente&&a.pending&&!occupe){attente=a.pending;choix=[]}if(attente&&$('vx-result').hidden&&!occupe)$('vx-cloud').hidden=false;
  const garde=[];for(const n of choix)if(garde.filter(x=>x===n).length<Number(inv[n]||0))garde.push(n);if(garde.length!==choix.length)choix=garde}catch(e){dire('La Vacrerie ne répond pas. Réessaie dans un instant.');peindre();return}
 peindreListe();peindre();if(tout)parler();grimoire()}
window.v44RedrawVacrerie=()=>{if(!occupe)peindre()};window.vx35RefreshSession=()=>recharger();
const nav=window.v2Navigate;window.v2Navigate=function(p,...a){const r=nav.call(this,p,...a);if(p==='vacrerie')recharger();else if(vol)annuler();return r};
peindreListe();peindre();parler();if(document.body.dataset.v2Page==='vacrerie')recharger();
})();
