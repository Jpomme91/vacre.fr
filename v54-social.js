/* VACRE 5.4 — Onglet social : ce que tu as reçu, tes amis, leur fiche, les échanges et les cadeaux. */
(function(){
'use strict';
const page=document.getElementById('s54');if(!page)return;
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const bouton=(x,f,c)=>{const b=el('button',c,x);b.type='button';b.onclick=f;return b};
const rpc=async(n,a={})=>{const {data,error}=await supabaseClient.rpc(n,a);if(error)throw error;return data};
const moi=()=>{try{return currentUser}catch(e){return null}};
const COUL={common:'#9aa5ad',rare:'#4a9ce8',epic:'#a56fe6',legendary:'#efb92f',mythic:'#e4505c',special:'#4fae86'},RANGS=['mythic','legendary','epic','rare','common','special'];
const RUBANS={rose:['#f39ab6','#c94f78'],bleu:['#8ec7e8','#2f79ad'],vert:['#a8cf7a','#4f8a35'],violet:['#c9a7ea','#7a4db0'],jaune:['#f3da63','#c9942a']};
const infos=n=>(typeof cards!=='undefined'&&cards.find(c=>c.name===n))||{name:n,symbol:'?',rarity:'common'};
const beau=n=>typeof vacreBotDisplayName==='function'?vacreBotDisplayName(n):n;
const large=matchMedia('(min-width:901px)');
const sansAccent=x=>String(x).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();

page.innerHTML='<div class="s54-recu" hidden></div><div class="s54-corps"><div class="s54-gauche"><input id="s54-chercher" type="search" maxlength="30" placeholder="Chercher un joueur" aria-label="Chercher un joueur" autocomplete="off" autocapitalize="none" spellcheck="false" enterkeyhint="search"><div class="s54-liste"></div></div><div class="s54-fiche" tabindex="-1"></div></div><p class="s54-dit" role="status"></p>';
const $=c=>page.querySelector('.s54-'+c),recu=$('recu'),liste=$('liste'),fiche=$('fiche'),champ=page.querySelector('#s54-chercher');
let donnees=null,signature='',choisi=null,occupe=false,resultats=null,ditT=0;
function dire(t){const d=$('dit');d.textContent=t;d.classList.add('vu');clearTimeout(ditT);ditT=setTimeout(()=>d.classList.remove('vu'),4200)}

/* ---------- Le paquet cadeau, à la couleur choisie par celui qui l'offre ---------- */
const paquet=c=>{const [a,b]=RUBANS[c]||RUBANS.jaune;return `<svg viewBox="0 0 96 96" aria-hidden="true"><g stroke="#25282a" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path d="M14 44h68v40a5 5 0 0 1-5 5H19a5 5 0 0 1-5-5Z" fill="${a}"/><path d="M8 30h80v16H8Z" fill="${a}"/><path d="M41 30h14v59H41Z" fill="${b}"/><path d="M48 29C36 30 22 26 24 15c2-9 18-7 24 14ZM48 29c12 1 26-3 24-14-2-9-18-7-24 14Z" fill="${b}"/></g></svg>`};
const sachet='<svg viewBox="0 0 96 96" aria-hidden="true"><g stroke="#25282a" stroke-width="4" stroke-linejoin="round"><path d="M22 12h52l4 72H18Z" fill="#f3da63"/><path d="M22 12h52l1 12H21Z" fill="#fbf8ee"/><path d="M36 42l12 26 12-26" fill="none" stroke-width="7" stroke-linecap="round"/></g></svg>';
function mini(nom,n){const c=infos(nom),e=el('div','s54-carte');e.style.setProperty('--c',COUL[c.rarity]||COUL.common);e.append(el('b',null,c.symbol),el('span',null,beau(nom)));if(n>1)e.append(el('i',null,'×'+n));return e}

/* ---------- Chargement : un seul appel, et on ne redessine que ce qui a changé ---------- */
async function charger(){
 const u=moi();
 if(!u){donnees=null;signature='';choisi=null;recu.hidden=true;page.classList.remove('ouverte');fiche.replaceChildren();champ.hidden=true;const p=el('div','s54-vide');p.append(el('p',null,'Connecte-toi pour retrouver tes amis, échanger des cartes et ouvrir leurs cadeaux.'),bouton('me connecter',()=>toggleAccount(true),'s54-plein'));liste.replaceChildren(p);return}
 let d;try{d=await rpc('vacre_54_social')}catch(e){if(!donnees)liste.replaceChildren(el('p','s54-doux','Impossible de charger tes amis pour le moment.'));return}
 if(!d||moi()?.id!==u.id)return;champ.hidden=false;const s=JSON.stringify(d,(k,v)=>k==='vu'&&v?vu({vu:v}):v);if(s===signature)return;
 const premier=!donnees;donnees=d;signature=s;
 await window.v52Photos?.([...d.amis,...d.recues,...d.envoyees].map(x=>x.id));
 if(moi()?.id!==u.id)return;dessiner();
 if(premier&&large.matches&&!choisi&&d.amis.length)ouvrir(trier(d.amis)[0],true);else if(choisi)actions();
}
function dessiner(){dessinerRecu();dessinerListe()}
const visible=()=>document.body.dataset.v2Page==='amis'&&document.visibilityState==='visible';

function vu(a){
 if(a.la)return 'en ligne';if(a.cache)return '';if(!a.vu)return '';
 const m=Math.max(1,Math.round((Date.now()-new Date(a.vu))/6e4));
 return m<60?'vu il y a '+m+' min':m<1440?'vu il y a '+Math.round(m/60)+' h':m<43200?'vu il y a '+Math.round(m/1440)+' j':'vu il y a longtemps';
}
const trier=l=>[...l].sort((a,b)=>(b.la-a.la)||(new Date(b.vu||0)-new Date(a.vu||0))||a.nom.localeCompare(b.nom,'fr'));

/* ---------- Ce qui attend une réponse ---------- */
function dessinerRecu(){
 const d=donnees,tout=[];
 for(const r of d.recues){const b=el('div','s54-lot');b.append(window.v52Avatar?.(r.id)||el('div'),texte(r.nom,'veut être ton ami'),duo(['accepter',()=>ami(r,'accepter',r.nom+' est maintenant ton ami.'),'s54-plein'],['refuser',()=>ami(r,'refuser','Demande refusée.')]));tout.push(b)}
 const par=new Map();for(const b of d.boosters)(par.get(b.qui)||par.set(b.qui,[]).get(b.qui)).push(b);
 for(const l of par.values()){const b=el('div','s54-lot'),im=el('div','s54-objet');im.innerHTML=sachet;b.append(im,texte(l[0].nom,l.length>1?'t’offre '+l.length+' boosters':'t’offre un booster'),duo(['ouvrir',e=>ouvrirBooster(l[0],e.currentTarget),'s54-plein']));tout.push(b)}
 for(const t of d.transferts.filter(t=>!t.mien&&t.genre==='gift')){const b=el('div','s54-lot'),im=el('div','s54-objet');im.innerHTML=paquet(t.couleur);b.append(im,texte(t.nom,'t’a fait un cadeau'),duo(['ouvrir',e=>repondre(t,true,e.currentTarget),'s54-plein'],['refuser',e=>repondre(t,false,e.currentTarget)]));tout.push(b)}
 for(const t of d.transferts.filter(t=>!t.mien&&t.genre==='trade')){
  const b=el('div','s54-lot s54-troc'),ai=Number(v23Inventory?.[t.veut]||0),manque=ai<t.n2,acc=['accepter',e=>repondre(t,true,e.currentTarget),'s54-plein'];
  b.append(troc(t.donne,t.n1,'tu reçois',t.veut,t.n2,'tu donnes'),texte(t.nom,manque?'te propose un échange, mais il te manque sa carte':'te propose un échange'),manque?duo(['refuser',e=>repondre(t,false,e.currentTarget)]):duo(acc,['refuser',e=>repondre(t,false,e.currentTarget)]));tout.push(b)}
 const miens=d.transferts.filter(t=>t.mien&&t.genre==='trade');
 recu.replaceChildren();recu.hidden=!tout.length&&!miens.length;
 if(tout.length){recu.append(el('h3',null,'Pour toi'));const g=el('div','s54-lots');g.append(...tout);recu.append(g)}
 if(miens.length){recu.append(el('h3',null,'En attente de réponse'));const g=el('div','s54-lots');for(const t of miens){const b=el('div','s54-lot s54-troc');b.append(troc(t.donne,t.n1,'tu donnes',t.veut,t.n2,'tu reçois'),texte(t.nom,t.n1>1?'n’a pas encore répondu. Tes cartes sont mises de côté.':'n’a pas encore répondu. Ta carte est mise de côté.'),duo(['annuler et reprendre ma carte',async e=>{const x=e.currentTarget;x.disabled=true;try{await rpc('vacre_54_echange_annuler',{p_id:t.id});dire('Ta carte est revenue dans ta collection.');v23RefreshInventory()}catch(err){dire(err.message)}charger()}]));g.append(b)}recu.append(g)}
}
const texte=(a,b)=>{const p=el('p');p.append(el('strong',null,a),' '+b);return p};
const duo=(...l)=>{const d=el('div','s54-duo');for(const [x,f,c] of l)d.append(bouton(x,f,c));return d};
function troc(a,n,la,b,m,lb){const t=el('div','s54-face'),g=(nom,q,l)=>{const d=el('figure');d.append(mini(nom,q),el('figcaption',null,l));return d};const f=el('div','s54-fleche');f.innerHTML='<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M5 11h20l-5-5M27 21H7l5 5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';t.append(g(a,n,la),f,g(b,m,lb));return t}

async function repondre(t,oui,b){
 if(occupe)return;occupe=true;b.disabled=true;
 try{
  if(oui&&t.genre==='gift'&&!(await window.v461GiftIntro('UN CADEAU DE '+t.nom,t.couleur)))return;
  const r=await rpc('vacre_answer_transfer',{p_id:t.id,p_accept:oui});
  if(oui&&t.genre==='gift')await window.v461GiftReveal(r,t.couleur);else dire(oui?'Échange fait. '+beau(t.donne)+' est dans ta collection.':t.genre==='gift'?'Cadeau refusé.':'Échange refusé.');
  await v23RefreshInventory();
 }catch(e){dire(e.message)}finally{occupe=false;b.disabled=false;charger();window.v243RefreshBadges?.()}
}
/* la scène d'ouverture vit dans la page boosters : on l'emprunte le temps du cadeau */
async function scene(titre,l){
 const place=document.getElementById('v28-gift-reveal'),pris=['opening-title','reveal-stage','reveal-counter','pack-results'].map(i=>{const n=document.getElementById(i);return {n,p:n.parentNode,s:n.nextSibling}});
 pris.forEach(x=>place.append(x.n));document.getElementById('opening-title').textContent=titre;
 try{await revealSequence(l)}finally{pris.forEach(({n,p,s})=>s&&s.parentNode===p?p.insertBefore(n,s):p.append(n))}
}
window.v54Scene=scene;
async function ouvrirBooster(g,b){
 if(occupe)return;occupe=true;b.disabled=true;
 try{
  if(!(await v28PackIntro('UN CADEAU DE '+g.nom)))return;
  window.v243PreCounts={...v23Inventory};window.v23PreviouslyOwned=new Set(Object.keys(v23Inventory).filter(n=>v23Inventory[n]>0));
  const d=await rpc('vacre_28_open_gift',{p_id:g.id}),l=(d.cards||[]).map(c=>cards.find(x=>x.name===c.name)||c);if(Array.isArray(d.collection))collection=d.collection;
  await scene('LE BOOSTER DE '+g.nom.toUpperCase(),l);
  await v23RefreshInventory();window.v28Completion?.();
 }catch(e){dire(e.message)}finally{occupe=false;b.disabled=false;charger();window.v243RefreshBadges?.()}
}
async function ami(x,action,mot){
 if(occupe)return;occupe=true;
 try{const r=await rpc('vacre_54_ami',{p_user:x.id,p_action:action});if(mot)dire(action==='demander'&&r==='ami'?x.nom+' est maintenant ton ami.':mot);
  if(action==='retirer'){choisi=null;fermer()}}catch(e){dire(e.message)}
 occupe=false;await charger();if(resultats)dessinerListe();window.v243RefreshBadges?.();
}

/* ---------- La liste, et la recherche dans le même champ ---------- */
const lien=id=>donnees?.amis.some(a=>a.id===id)?'ami':donnees?.recues.some(a=>a.id===id)?'recue':donnees?.envoyees.some(a=>a.id===id)?'envoyee':'';
function rangee(x,sous,fin){
 const r=el('div','s54-rang'),b=bouton('',()=>ouvrir(x)),t=el('span','s54-nom');b.dataset.id=x.id;if(choisi?.id===x.id)b.setAttribute('aria-current','true');
 t.append(el('strong',null,x.nom));if(sous)t.append(el('small',x.la?'la':null,sous));b.append(window.v52Avatar?.(x.id)||el('div'),t);r.append(b);if(fin)r.append(fin);return r;
}
function dessinerListe(){
 const actif=document.activeElement?.dataset?.id;liste.replaceChildren();if(!donnees)return;
 if(resultats){
  if(resultats.attente)liste.append(el('p','s54-doux','Recherche…'));
  else if(!resultats.l.length)liste.append(el('p','s54-doux','Aucun joueur ne s’appelle comme ça.'));
  else for(const x of resultats.l){const k=lien(x.id);liste.append(rangee({...x,...donnees.amis.find(a=>a.id===x.id)},k==='ami'?'ton ami':k==='envoyee'?'demande envoyée':k==='recue'?'veut être ton ami':'',k===''||k==='recue'?bouton(k?'accepter':'ajouter',()=>ami(x,k?'accepter':'demander',k?x.nom+' est maintenant ton ami.':'Demande envoyée à '+x.nom+'.'),'s54-plein'):null))}
 }else{
  if(donnees.amis.length)for(const a of trier(donnees.amis))liste.append(rangee(a,vu(a)));
  else{const v=el('div','s54-vide');v.append(el('p',null,'Tu n’as pas encore d’ami ici. Cherche le pseudo de quelqu’un juste au-dessus et envoie-lui une demande.'),bouton('chercher un joueur',()=>champ.focus()));liste.append(v)}
  if(donnees.envoyees.length){liste.append(el('h4',null,'Demandes envoyées'));for(const a of donnees.envoyees)liste.append(rangee(a,'pas encore de réponse',bouton('annuler',()=>ami(a,'annuler','Demande annulée.'),'s54-lien')))}
 }
 if(actif)liste.querySelector('[data-id="'+actif+'"]')?.focus({preventScroll:true});
}
let chT=0,chN=0;
champ.oninput=()=>{clearTimeout(chT);const q=champ.value.trim(),n=++chN;if(q.length<2){resultats=null;dessinerListe();return}
 if(!resultats){resultats={attente:true,l:[]};dessinerListe()}
 chT=setTimeout(async()=>{let l=[];try{l=(await rpc('vacre_search_players',{search_text:q})||[]).map(p=>({id:p.user_id,nom:p.username}));await window.v52Photos?.(l.map(x=>x.id))}catch(e){dire(e.message)}if(n!==chN)return;resultats={l};dessinerListe()},280)};

/* ---------- La fiche d'un joueur. Elle ne bouge plus tant que tu ne changes pas de joueur. ---------- */
let tour=0,barre=null,montrer=null;
async function ouvrir(x,discret){
 const t=++tour;choisi=x;for(const b of liste.querySelectorAll('[data-id]'))b.toggleAttribute('aria-current',b.dataset.id===x.id),b.dataset.id===x.id&&b.setAttribute('aria-current','true');
 if(!discret)page.classList.add('ouverte');
 const retour=bouton('mes amis',fermer,'s54-retour'),corps=el('div');barre=el('div','s54-actions');corps.append(el('p','s54-doux','Chargement…'));fiche.replaceChildren(retour,corps);
 if(!discret&&!large.matches){scrollTo({top:0,behavior:'instant'});fiche.focus({preventScroll:true})}
 const [f,p]=await Promise.all([window.v52Fiche(x.id,x.nom).catch(e=>null),rpc('vacre_77_pet',{p_user:x.id}).catch(()=>null)]);if(t!==tour)return;if(f)f.pet=p;
 if(!f){corps.replaceChildren(el('p','s54-doux','Ce profil ne répond pas. Réessaie dans un instant.'));return}
 const tete=f.tete||(()=>{const h=el('header','p52-tete'),q=el('div','p52-qui');q.append(el('h3',null,x.nom),el('p',null,'Ce joueur garde son profil privé.'));h.append(window.v52Avatar(x.id),q);return h})();
 const nav=el('div','p52-onglets'),vues={};nav.setAttribute('role','tablist');corps.replaceChildren(tete,barre,nav);actions();
 const faire={vitrine:v=>v.append(f.vitrine),'vacre pet':v=>window.v66Visite(v,f.pet,x.nom),collection:v=>collectionDe(x,v),deck:async v=>{await v41ShowPublicDeck(x.id,v);if(!v.querySelector('.v41-public'))v.append(el('p','s54-doux',x.nom+' ne montre pas son deck.'))},boutique:async v=>{await window.v33Mount?.(v,x.id,false);const h=v.querySelector('h3');if(h)h.textContent='Sa boutique'}};
 const onglets=[];if(f.vitrine)onglets.push('vitrine');const pet=f.pet;if(pet)onglets.push('vacre pet');if(lien(x.id)==='ami')onglets.push('collection');if(f.vitrine)onglets.push('deck','boutique');
 montrer=k=>{for(const b of nav.children)b.setAttribute('aria-selected',String(b.dataset.k===k));for(const o in vues)vues[o].hidden=o!==k;if(vues[k]&&!vues[k].dataset.pret){vues[k].dataset.pret='1';faire[k](vues[k])}};
 for(const k of onglets){const b=bouton(k,()=>montrer(k));b.setAttribute('role','tab');b.dataset.k=k;nav.append(b);const v=el('section');v.setAttribute('role','tabpanel');v.hidden=true;vues[k]=v;corps.append(v)}
 nav.hidden=onglets.length<2;if(onglets[0])montrer(onglets[0]);
 const bas=el('div','s54-bas');if(f.signaler)bas.append(f.signaler);corps.append(bas);
 if(lien(x.id)==='ami'){let sur=0;const b=bouton('retirer de mes amis',()=>{if(!sur){sur=1;b.textContent='appuie encore pour confirmer';setTimeout(()=>{sur=0;b.textContent='retirer de mes amis'},3500);return}ami(x,'retirer',x.nom+' n’est plus dans tes amis.')},'s54-lien');bas.append(b)}
}
function actions(){
 if(!barre||!choisi)return;const x=choisi,k=lien(x.id);if(barre.dataset.k===k)return;const avant=barre.dataset.k;barre.dataset.k=k;barre.replaceChildren();
 if(k==='ami')barre.append(bouton('échanger',()=>composer(x,'trade'),'s54-plein'),bouton('offrir',()=>composer(x,'gift')));
 else if(k==='envoyee')barre.append(bouton('annuler ma demande',()=>ami(x,'annuler','Demande annulée.')));
 else if(k==='recue')barre.append(bouton('accepter sa demande',()=>ami(x,'accepter',x.nom+' est maintenant ton ami.'),'s54-plein'));
 else barre.append(bouton('ajouter en ami',()=>ami(x,'demander','Demande envoyée à '+x.nom+'.'),'s54-plein'));
 if(avant!=null&&(avant==='ami')!==(k==='ami'))ouvrir(x,!page.classList.contains('ouverte'));
}
function fermer(){const id=choisi?.id;page.classList.remove('ouverte');if(!large.matches||!choisi){tour++;choisi=null;barre=null;fiche.replaceChildren()}dessinerListe();if(id)liste.querySelector('[data-id="'+id+'"]')?.focus({preventScroll:true})}

/* ---------- Sa collection : on touche une carte pour la demander ---------- */
const stock=new Map();
async function inventaire(id){if(!stock.has(id)){const d=await rpc('vacre_friend_inventory_v24',{p_friend:id});stock.set(id,Object.fromEntries((d?.items||[]).filter(i=>i.quantity>0).map(i=>[i.name,i.quantity])))}return stock.get(id)}
const ordonner=l=>l.sort((a,b)=>RANGS.indexOf(infos(a).rarity)-RANGS.indexOf(infos(b).rarity)||a.localeCompare(b,'fr'));
async function collectionDe(x,v){
 v.append(el('p','s54-doux','Chargement…'));let inv;stock.delete(x.id);try{inv=await inventaire(x.id)}catch(e){v.replaceChildren(el('p','s54-doux',e.message));return}
 let q='',f='toutes';const noms=Object.keys(inv),g=el('div','s54-grille'),h=el('div','s54-filtres'),c=el('input'),n=el('p','s54-doux');
 c.type='search';c.placeholder='Chercher une carte';c.setAttribute('aria-label','Chercher une carte');
 const s=el('select');s.setAttribute('aria-label','Filtrer');for(const [k,t] of [['toutes','toutes ses cartes'],['manque','celles que je n’ai pas'],['double','ses doubles'],['plus','celles que j’ai et pas lui']])s.append(new Option(t,k));
 const peindre=()=>{const plus=f==='plus',miens=v23Inventory||{},l=ordonner((plus?Object.keys(miens).filter(k=>miens[k]>0&&!(inv[k]>0)):noms).filter(k=>sansAccent(beau(k)).includes(sansAccent(q))&&(plus||f==='toutes'||(f==='manque'?!(v23Inventory?.[k]>0):inv[k]>1))));n.textContent=l.length?l.length+' carte'+(l.length>1?'s':'')+'. '+(plus?'Touche une carte pour la lui proposer en échange.':'Touche une carte pour proposer un échange.'):plus?'Il a déjà toutes tes cartes.':'Aucune carte ici.';g.replaceChildren(...l.map(k=>{const b=bouton('',()=>plus?composer(x,'trade',null,k):composer(x,'trade',k));b.append(mini(k,plus?miens[k]:inv[k]));b.setAttribute('aria-label',(plus?'Proposer ':'Demander ')+beau(k));return b}))};
 c.oninput=()=>{q=c.value.trim();peindre()};s.onchange=()=>{f=s.value;peindre()};h.append(c,s);v.replaceChildren(h,n,g);peindre();
}

/* ---------- Composer un échange ou un cadeau ---------- */
async function composer(x,genre,voulue,offerte){
 if(!moi()||document.querySelector('.s54-boite'))return;
 const d=el('dialog','s54-boite'),tete=el('header'),titre=el('h3'),scene=el('div','s54-scene'),choix=el('div','s54-choix'),pied=el('footer'),msg=el('p','s54-doux'),ok=bouton('',envoyer,'s54-plein'),fin=()=>{d.close();d.remove()};
 msg.setAttribute('role','status');const croix=bouton('',fin,'s54-croix');croix.setAttribute('aria-label','Fermer');croix.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>';
 titre.id='s54-titre';d.setAttribute('aria-labelledby','s54-titre');tete.append(titre,croix);pied.append(msg,ok);d.append(tete,scene,choix,pied);document.getElementById('amis').append(d);
 d.addEventListener('cancel',e=>{e.preventDefault();if(!ok.disabled||!ok.dataset.envoi)fin()});d.addEventListener('click',e=>{if(e.target===d)fin()});
 let sorte=genre==='trade'?'trade':'carte',place=voulue||genre!=='trade'?'don':'veut',couleur='jaune',nb=1,q='';const pris={don:offerte||null,veut:voulue||null},qte={don:1,veut:1};let mien=v23Inventory||{},sien={};
 choix.append(el('p','s54-doux','Chargement…'));d.showModal();
 try{const [,s]=await Promise.all([v23RefreshInventory(),genre==='trade'?inventaire(x.id):null]);mien=v23Inventory;if(s)sien=s;if(genre==='gift')await refreshServerBoosters().catch(()=>{})}catch(e){choix.replaceChildren(el('p','s54-doux',e.message));return}
 const inv=p=>p==='don'?mien:sien,boosters=()=>{try{return Math.min(10,Math.floor(Number(boosterStock)||0))}catch(e){return 0}};
 const compteur=(v,max,f)=>{const c=el('div','s54-compte'),m=bouton('−',()=>f(v-1)),p=bouton('+',()=>f(v+1));m.setAttribute('aria-label','Un de moins');p.setAttribute('aria-label','Un de plus');m.disabled=v<=1;p.disabled=v>=max;c.append(m,el('output',null,String(v)),p);return c};
 function socle(p,t){
  const b=el('div','s54-socle'),c=bouton('',()=>{place=p;q='';peindre()});if(place===p)c.setAttribute('aria-current','true');
  if(pris[p])c.append(mini(pris[p],1));else c.append(el('span','s54-trou',p==='don'?'choisis ta carte':'choisis sa carte'));
  b.append(el('strong',null,t),c);if(pris[p]){const max=Math.min(15,inv(p)[pris[p]]||1);b.append(max>1?compteur(qte[p],max,n=>{qte[p]=n;peindre(true)}):el('small',null,'1 exemplaire'))}return b;
 }
 function peindre(garde){
  titre.textContent=genre==='trade'?'Échanger avec '+x.nom:'Offrir à '+x.nom;scene.replaceChildren();scene.className='s54-scene '+sorte;msg.textContent='';
  if(genre==='gift'){const o=el('div','s54-sortes');for(const [k,t] of [['carte','une carte'],['boosters','des boosters']]){const b=bouton(t,()=>{sorte=k;peindre()});b.setAttribute('aria-pressed',String(sorte===k));o.append(b)}scene.append(o)}
  if(sorte==='trade'){const f=el('div','s54-fleche');f.innerHTML='<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M5 11h20l-5-5M27 21H7l5 5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';scene.append(socle('don','Tu donnes'),f,socle('veut','Tu reçois'));ok.textContent='proposer l’échange';ok.disabled=!pris.don||!pris.veut;if(!ok.disabled)msg.textContent='Ta carte est mise de côté jusqu’à sa réponse. Tu peux annuler avant.'}
  else if(sorte==='carte'){
   const p=el('div','s54-emballe'),im=el('div','s54-objet'),r=el('div','s54-rubans');im.innerHTML=paquet(couleur);
   for(const k in RUBANS){const b=bouton('',()=>{couleur=k;peindre(true)});b.style.setProperty('--r',RUBANS[k][0]);b.setAttribute('aria-label','Papier '+k);b.setAttribute('aria-pressed',String(k===couleur));r.append(b)}
   p.append(im,r);scene.append(socle('don','Dans le paquet'),p);ok.textContent='envoyer le cadeau';ok.disabled=!pris.don;msg.textContent='La carte reste secrète jusqu’à l’ouverture.';
  }else{const m=boosters(),im=el('div','s54-objet');im.innerHTML=sachet;nb=Math.max(1,Math.min(nb,m||1));scene.append(im);if(m){scene.append(compteur(nb,m,n=>{nb=n;peindre()}));msg.textContent='Tu en as '+boosterStock+' en stock.'}else msg.textContent='Tu n’as plus de booster en stock.';ok.textContent=nb>1?'offrir '+nb+' boosters':'offrir un booster';ok.disabled=!m}
  choix.hidden=sorte==='boosters';if(choix.hidden||garde)return;
  const l=inv(place),noms=Object.keys(l).filter(n=>l[n]>0),c=el('input'),g=el('div','s54-grille');c.type='search';c.placeholder=place==='don'?'Chercher dans tes cartes':'Chercher dans ses cartes';c.setAttribute('aria-label',c.placeholder);c.value=q;
  const grille=()=>{const v=ordonner(noms.filter(n=>sansAccent(beau(n)).includes(sansAccent(q))));g.replaceChildren(...v.map(n=>{const b=bouton('',()=>{pris[place]=n;qte[place]=1;if(sorte==='trade'){const autre=place==='don'?'veut':'don';if(!pris[autre]){place=autre;q='';peindre();return}}peindre(true);for(const k of g.children)k.setAttribute('aria-pressed',String(k===b))});b.append(mini(n,l[n]));b.setAttribute('aria-pressed',String(pris[place]===n));b.setAttribute('aria-label',beau(n)+', '+l[n]+' en stock');return b}));if(!v.length)g.append(el('p','s54-doux',noms.length?'Aucune carte à ce nom.':place==='don'?'Tu n’as pas encore de carte.':x.nom+' n’a pas encore de carte.'))};
  c.oninput=()=>{q=c.value.trim();grille()};choix.replaceChildren(c,g);grille();
 }
 async function envoyer(){
  ok.disabled=true;ok.dataset.envoi='1';
  try{
   if(sorte==='boosters'){const r=await rpc('vacre_361_gift_boosters',{p_friend:x.id,p_quantity:nb});boosterStock=Number(r.stock);updateBoosterStock(false);refreshServerBoosters().catch(()=>{});dire(nb>1?nb+' boosters envoyés à '+x.nom+'.':'Booster envoyé à '+x.nom+'.')}
   else{await rpc('vacre_send_transfer',{p_friend:x.id,p_kind:sorte==='trade'?'trade':'gift',p_offer:pris.don,p_request:sorte==='trade'?pris.veut:null,p_color:sorte==='trade'?'rose':couleur,p_offer_quantity:qte.don,p_request_quantity:sorte==='trade'?qte.veut:1});v23RefreshInventory();dire(sorte==='trade'?'Échange proposé à '+x.nom+'.':'Cadeau envoyé à '+x.nom+'.')}
   fin();charger();
  }catch(e){msg.textContent=e.message;ok.disabled=false;delete ok.dataset.envoi}
 }
 peindre();
}

/* ---------- Les anciennes entrées mènent toutes ici ---------- */
const siVisible=async()=>{if(document.body.dataset.v2Page==='amis'||!moi())await charger()};
window.refreshVACREFriends=siVisible;window.v23LoadTransfers=siVisible;window.v28Gifts=siVisible;
window.v23Offer=(id,nom,genre)=>composer({id,nom},genre==='trade'?'trade':'gift');
window.v32OpenFriendProfile=(id,nom)=>{v2Navigate('amis');return ouvrir({id,nom})};
const nav=window.v2Navigate;window.v2Navigate=function(p,...a){const r=nav.call(this,p,...a);if(document.body.dataset.v2Page==='amis'){if(!large.matches)fermer();charger()}return r};
setInterval(()=>{if(visible()&&!occupe)charger()},20000);document.addEventListener('visibilitychange',()=>{if(visible())charger()});
supabaseClient.auth.onAuthStateChange(ev=>{if(ev==='SIGNED_OUT'||ev==='SIGNED_IN')setTimeout(()=>{const u=moi()?.id||null;if(u!==page.dataset.u){page.dataset.u=u;donnees=null;signature='';choisi=null;stock.clear();fiche.replaceChildren();page.classList.remove('ouverte');siVisible()}},600)});
setTimeout(()=>{if(document.body.dataset.v2Page==='amis')charger()},1500);
})();
