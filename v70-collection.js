/* VACRE 7.0 — Collection remise en ordre : en haut, où j'en suis et ce que je peux faire ; dans la salle, tout ce qui sert à ranger les cartes. */
(function(){
'use strict';
const C=document.getElementById('collection');if(!C)return;
const q=s=>C.querySelector(s),el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const ico=d=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+d+'</svg>';
const calme=matchMedia('(prefers-reduced-motion:reduce)');
let fait=false,scene,barre;
function habiller(b,dessin,nom){b.className='v70-action';b.innerHTML=ico(dessin)+'<span></span>';b.querySelector('span').textContent=nom;return b}
function monter(){
 if(fait)return true;
 const tete=q('.v464-entrance'),progres=q('.collection-progress'),outils=q('.v29-collection-tools'),tresors=document.getElementById('vt44-open'),doublons=outils?.querySelector('button:not(#vt44-open)');
 const cur=q('.v464-curator'),salles=q('.v464-rooms'),evo=q('.v61-evo'),tri=q('.v24-sort-label'),cherche=q('.v36-search-label'),miennes=q('.v464-only-owned'),pretes=document.getElementById('v52-evol');scene=q('.v464-scene');
 if(!(tete&&progres&&tresors&&doublons&&cur&&salles&&tri&&cherche&&miennes&&pretes&&scene))return false;
 fait=true;C.classList.add('v70');
 /* 1. Où j'en suis */
 tete.querySelector('p')?.remove();tete.querySelectorAll('.v51-col').forEach(x=>x.remove());tete.querySelector('h2').textContent='ma collection';tete.append(progres);
 /* 2. Ce que je peux faire */
 habiller(tresors,'<path d="M6 4h12l3 5-9 11L3 9Z"/><path d="M3 9h18M9 9l3 11 3-11"/>','mes trésors');
 habiller(doublons,'<path d="M4 9h13l-3.5-3.5M20 15H7l3.5 3.5"/>','mes doublons');
 const monteB=habiller(el('button'),'<path d="M12 19V5M6 11l6-6 6 6"/>','faire évoluer');monteB.type='button';monteB.id='v70-monter';const n=el('b');monteB.append(n);
 outils.replaceChildren(tresors,doublons,monteB);
 const panneau=el('div','v70-panneau');panneau.id='v70-panneau';panneau.hidden=true;monteB.setAttribute('aria-controls','v70-panneau');monteB.setAttribute('aria-expanded','false');
 /* v61-sortileges pose ses boutons juste après .v464-curator, parfois bien plus tard (à la connexion). */
 panneau.append(el('p',null,'Monte d’un coup toutes les cartes prêtes d’une rareté :'),cur);if(evo)panneau.append(evo);panneau.append(pretes);outils.after(panneau);
 monteB.onclick=()=>{panneau.hidden=!panneau.hidden;monteB.setAttribute('aria-expanded',String(!panneau.hidden))};
 pretes.addEventListener('click',()=>setTimeout(()=>{etat();if(pretes.getAttribute('aria-pressed')==='true')haut(true)}));
 /* 3. Ranger les cartes, dans la salle */
 barre=el('div','v70-barre');const ligne=el('div','v70-ligne'),range=el('div','v70-range');
 for(const l of [cherche,tri])for(const x of [...l.childNodes])if(x.nodeType===3)x.remove();tri.querySelector(':scope>span')?.remove();
 const champ=cherche.querySelector('input'),liste=tri.querySelector('select');champ.placeholder='chercher';champ.type='search';champ.enterKeyHint='search';champ.setAttribute('aria-label','Chercher une carte');liste.setAttribute('aria-label','Trier les cartes');
 cherche.insertAdjacentHTML('afterbegin',ico('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>'));
 const m=miennes.querySelector('input');for(const x of [...miennes.childNodes])if(x.nodeType===3)x.remove();miennes.append(el('span',null,'les miennes'));m.setAttribute('aria-label','Montrer seulement mes cartes');
 for(const o of liste.options)o.textContent=({rarity:'par rareté',niveau:'par niveau',alpha:'par nom',obtention:'par date d’obtention',recent:'dernières tirées'})[o.value]||o.textContent;
 const filtre=el('button','v70-filtre','prêtes à évoluer ✕');filtre.type='button';filtre.hidden=true;filtre.setAttribute('aria-label','Enlever le filtre : prêtes à évoluer');filtre.onclick=()=>pretes.click();
 ligne.append(cherche,miennes);range.append(tri,filtre);barre.append(ligne,salles,range);scene.prepend(barre);
 const vide=q('.v47-vide');if(vide)barre.after(vide);
 for(const b of salles.children)if(b.dataset.room==='all')b.textContent='toutes';
 // Un nouveau rangement se regarde depuis le début.
 liste.addEventListener('change',()=>haut());document.getElementById('v68-sens').addEventListener('click',()=>haut());
 etat();new MutationObserver(etat).observe(pretes,{childList:true,attributes:true,attributeFilter:['aria-pressed','disabled']});
 return true;
}
function haut(force){const y=scene.getBoundingClientRect().top;if(force||y<40)scrollTo({top:scrollY+y-70,behavior:force&&!calme.matches?'smooth':'instant'})}
function etat(){
 const p=document.getElementById('v52-evol'),k=p.disabled?0:Number((p.textContent.match(/\d+/)||[0])[0]),on=p.getAttribute('aria-pressed')==='true',b=C.querySelector('#v70-monter b');
 b.textContent=k||'';b.hidden=!k;C.querySelector('.v70-filtre').hidden=!on;
 const t=k?(on?'revoir toutes les cartes':k>1?'voir les '+k+' cartes prêtes':'voir la carte prête'):'aucune carte prête pour l’instant';if(p.dataset.t!==t){p.dataset.t=t;p.style.setProperty('--t','"'+t+'"');p.setAttribute('aria-label',t)}
}
if(!monter()){const t=setInterval(()=>{if(monter())clearInterval(t)},150);setTimeout(()=>clearInterval(t),20000)}
})();
