/* VACRE 4.7 — accueil, navigation et barre du bas.
   Affichage uniquement : aucune écriture dans la base, aucun calcul de jeu. */
(function(){
'use strict';
const $=id=>document.getElementById(id);
/* Icônes Lucide (licence ISC) */
const ICONES={"accueil": "<path d=\"M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8\" /> <path d=\"M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z\" />", "boutique": "<path d=\"M16 10a4 4 0 0 1-8 0\" /> <path d=\"M3.103 6.034h17.794\" /> <path d=\"M3.4 5.467a2 2 0 0 0-.4 1.2V20a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6.667a2 2 0 0 0-.4-1.2l-2-2.667A2 2 0 0 0 17 2H7a2 2 0 0 0-1.6.8z\" />", "collection": "<path d=\"M7 2h10\" /> <path d=\"M5 6h14\" /> <rect width=\"18\" height=\"12\" x=\"3\" y=\"10\" rx=\"2\" />", "journal": "<path d=\"M15 12h-5\" /> <path d=\"M15 8h-5\" /> <path d=\"M19 17V5a2 2 0 0 0-2-2H4\" /> <path d=\"M8 21h12a2 2 0 0 0 2-2v-1a1 1 0 0 0-1-1H11a1 1 0 0 0-1 1v1a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v2a1 1 0 0 0 1 1h3\" />", "market": "<path d=\"M3 3v16a2 2 0 0 0 2 2h16\" /> <path d=\"m19 9-5 5-4-4-3 3\" />", "v34-bank": "<path d=\"M10 18v-7\" /> <path d=\"M11.119 2.205a2 2 0 0 1 1.762 0l7.84 3.846A.5.5 0 0 1 20.5 7h-17a.5.5 0 0 1-.22-.949z\" /> <path d=\"M14 18v-7\" /> <path d=\"M18 18v-7\" /> <path d=\"M3 22h18\" /> <path d=\"M6 18v-7\" />", "roue": "<circle cx=\"12\" cy=\"12\" r=\"2\" /> <path d=\"M12 2v4\" /> <path d=\"m6.8 15-3.5 2\" /> <path d=\"m20.7 7-3.5 2\" /> <path d=\"M6.8 9 3.3 7\" /> <path d=\"m20.7 17-3.5-2\" /> <path d=\"m9 22 3-8 3 8\" /> <path d=\"M8 22h8\" /> <path d=\"M18 18.7a9 9 0 1 0-12 0\" />", "vacrerie": "<path d=\"M14 2v6a2 2 0 0 0 .245.96l5.51 10.08A2 2 0 0 1 18 22H6a2 2 0 0 1-1.755-2.96l5.51-10.08A2 2 0 0 0 10 8V2\" /> <path d=\"M6.453 15h11.094\" /> <path d=\"M8.5 2h7\" />", "arbre": "<path d=\"M8 19a4 4 0 0 1-2.24-7.32A3.5 3.5 0 0 1 9 6.03V6a3 3 0 1 1 6 0v.04a3.5 3.5 0 0 1 3.24 5.65A4 4 0 0 1 16 19Z\" /> <path d=\"M12 19v3\" />", "amis": "<path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2\" /> <path d=\"M16 3.128a4 4 0 0 1 0 7.744\" /> <path d=\"M22 21v-2a4 4 0 0 0-3-3.87\" /> <circle cx=\"9\" cy=\"7\" r=\"4\" />", "assemblee": "<path d=\"M16 10a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 14.286V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z\" /> <path d=\"M20 9a2 2 0 0 1 2 2v10.286a.71.71 0 0 1-1.212.502l-2.202-2.202A2 2 0 0 0 17.172 19H10a2 2 0 0 1-2-2v-1\" />", "profil": "<circle cx=\"12\" cy=\"8\" r=\"5\" /> <path d=\"M20 21a8 8 0 0 0-16 0\" />", "parametres": "<path d=\"M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915\" /> <circle cx=\"12\" cy=\"12\" r=\"3\" />", "mentions": "<path d=\"M12 3v18\" /> <path d=\"m19 8 3 8a5 5 0 0 1-6 0zV7\" /> <path d=\"M3 7h1a17 17 0 0 0 8-2 17 17 0 0 0 8 2h1\" /> <path d=\"m5 8 3 8a5 5 0 0 1-6 0zV7\" /> <path d=\"M7 21h10\" />", "vacre-pet": "<path d=\"M12 2C8 2 4 8 4 14a8 8 0 0 0 16 0c0-6-4-12-8-12\" />"};
const icone=p=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(ICONES[p]||'')+'</svg>';
const NOMS={accueil:'accueil',boutique:'boutique',collection:'collection',journal:'quêtes',market:'market','v34-bank':'banque',roue:'roue',vacrerie:'vacrerie',arbre:'arbre à vacres',amis:'social',assemblee:'communauté',profil:'profil',parametres:'paramètres',mentions:'mentions légales','vacre-pet':'vacre pet',convertisseur:'convertisseur',surprise:'surprise'};
const texte=id=>($(id)?.textContent||'').trim();
const poser=(el,t)=>{if(el&&el.textContent!==t)el.textContent=t};

/* Menu : une icône par entrée */
const cible=b=>(b.getAttribute('onclick')||'').match(/v2Navigate\(['"]([^'"]+)/)?.[1]||b.dataset.v47Page||'';
function habillerMenu(){
 document.querySelectorAll('.v2-drawer-links button').forEach(b=>{
  let p=cible(b);
  if(!p&&/arbre/i.test(b.textContent))p='arbre';
  if(!p)return;
  b.dataset.v47Page=p;
  if(!b.querySelector('svg'))b.insertAdjacentHTML('afterbegin',icone(p));
  const nom=[...b.childNodes].find(n=>n.nodeType===3&&n.textContent.trim());
  if(nom&&nom.textContent.trim()!==NOMS[p])nom.textContent=NOMS[p]+' ';
  b.querySelectorAll(':scope>span').forEach(s=>{if(s.textContent.trim()==='↗')s.remove()});
 });
}

/* Barre du bas sur téléphone */
const barre=document.createElement('nav');barre.className='v47-onglets';barre.setAttribute('aria-label','Accès rapide');
for(const p of ['accueil','boutique','collection','journal','market']){
 const b=document.createElement('button');b.type='button';b.dataset.v47Page=p;b.innerHTML=icone(p)+'<span>'+NOMS[p]+'</span>';
 b.addEventListener('click',()=>window.v2Navigate(p));barre.append(b);
}
document.body.append(barre);

/* Titre de la page dans l'en-tête sur ordinateur */
const titre=document.createElement('span');titre.className='v47-titre';titre.setAttribute('aria-hidden','true');
document.querySelector('.v2-header-inner')?.prepend(titre);

/* Accueil : le booster à toucher */
const zone=document.querySelector('#ouvrir .open-inner');
const paquet=document.createElement('button');paquet.type='button';paquet.className='v47-paquet';paquet.setAttribute('aria-label','Ouvrir un booster');
paquet.innerHTML='<i></i><i></i><i><b>vacre</b><img src="vacre-logo-45.svg" alt=""><small>10 cartes</small></i>';
paquet.addEventListener('click',()=>$('open-one')?.click());
zone?.append(paquet);

/* À l'ouverture, amener la carte révélée à l'écran */
let vu=false;
new MutationObserver(()=>{let o=false;try{o=opening}catch(e){}
 if(o&&!vu){vu=true;$('opening-title').scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})}
 if(!o)vu=false;}).observe($('opening-title'),{childList:true,characterData:true,subtree:true});

/* Accueil : ce qu'il y a à faire maintenant */
const tuiles=document.createElement('div');tuiles.className='v47-tuiles';
const T={};
for(const [p,nom] of [['roue','roue du Vacre'],['journal','quêtes'],['collection','collection'],['market','cours du Vacre']]){
 const b=document.createElement('button');b.type='button';b.innerHTML=icone(p)+'<strong></strong><span></span>';
 b.lastChild.textContent=nom;b.addEventListener('click',()=>window.v2Navigate(p));tuiles.append(b);T[p]=b;
}
$('ouvrir')?.after(tuiles);
const actus=$('v23-news-card');if(actus)tuiles.after(actus);

let lu=false;
function actualiser(){
 let connecte=false;try{connecte=!!currentUser}catch(e){}
 const page=document.body.dataset.v2Page||'accueil';
 document.querySelectorAll('[data-v47-page]').forEach(b=>{
  if(b.dataset.v47Page===page)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
 });
 poser(titre,NOMS[page]||'');
 const un=$('open-one');
 let stock=0;try{stock=Number(boosterStock)||0}catch(e){}
 paquet.disabled=!!un?.disabled||(connecte&&stock<1);
 const total=texte('v24-total'),eu=texte('collection-count');
 poser(T.collection.querySelector('strong'),(eu||'0')+' / '+total+' Vacres');
 const sous=document.querySelector('.v47-total');poser(sous,total);
 if(!connecte){lu=false;
  poser(T.roue.querySelector('strong'),'Connecte-toi pour jouer');poser(T.journal.querySelector('strong'),'Connecte-toi pour jouer');poser(T.market.querySelector('strong'),'Connecte-toi pour le voir');
  T.roue.classList.remove('v47-actif');T.journal.classList.remove('v47-actif');
 }else{
  const spin=$('spin-button'),dispo=!!spin&&!spin.disabled;
  poser(T.roue.querySelector('strong'),dispo?'Un tour disponible':'Déjà tournée');T.roue.classList.toggle('v47-actif',dispo);
  if(!lu){lu=true;try{Promise.resolve(window.v38Refresh?.()).catch(()=>{})}catch(e){}try{Promise.resolve(refreshWorldMarket()).then(actualiser).catch(()=>{})}catch(e){}}
  const dot=$('v38-journal-dot'),gain=!!dot&&!dot.hidden,pret=!!document.querySelector('.v38-mission');
  poser(T.journal.querySelector('strong'),gain?'Récompense à prendre':pret?'Niveau '+texte('v38-level'):'Voir tes quêtes');T.journal.classList.toggle('v47-actif',gain);
  const prix=texte('market-price'),va=texte('market-change').replace(/\s*·.*$/,'');
  let charge=false;try{charge=v245MarketLoaded}catch(e){}
  poser(T.market.querySelector('strong'),charge?prix+' U':'Chargement…');
  poser(T.market.lastChild,'cours du Vacre'+(charge&&va?' · '+va:''));
 }
 for(const [p,id] of [['journal','v38-journal-dot'],['collection','v311-collection-dot']]){
  const b=barre.querySelector('[data-v47-page="'+p+'"]'),on=!!$(id)&&!$(id).hidden;
  const pt=b.querySelector('i');if(on&&!pt)b.append(document.createElement('i'));if(!on&&pt)pt.remove();
 }
}

/* Musée : seulement les cartes possédées au départ, choix mémorisé */
function musee(){
 const c=document.querySelector('.v464-only-owned input');if(!c||c.dataset.v47)return;c.dataset.v47='1';
 let v=null;try{v=localStorage.getItem('vacre-musee-possedes')}catch(e){}
 if(v!=='non'){c.checked=true;c.dispatchEvent(new Event('change'))}
 c.addEventListener('change',()=>{try{localStorage.setItem('vacre-musee-possedes',c.checked?'oui':'non')}catch(e){}});
}

const avant=window.v2Navigate;
window.v2Navigate=function(...a){const r=avant.apply(this,a);actualiser();return r};
function tout(){const pied=document.querySelector('body>footer');if(pied&&pied.nextElementSibling!==barre)barre.before(pied);habillerMenu();musee();actualiser()}
tout();window.addEventListener('load',tout);
setTimeout(tout,1500);setInterval(actualiser,1000);
})();
