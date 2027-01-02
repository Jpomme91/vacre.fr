/* VACRE 4.6.4 — Musée immersif, vitrines, salles et sol en parquet.
   Ajout progressif non destructif : conserve les cartes et actions historiques. */
(function () {
'use strict';
const $=id=>document.getElementById(id);
const style=document.createElement('style');
style.id='v464-museum-styles';
style.textContent=window.v51MuseeCSS||'';
document.head.append(style);
const roomData=[
 ['all','','grand hall'],['common','','communs'],['rare','','rares'],['epic','','épiques'],
 ['legendary','','légendaires'],['mythic','','mythiques'],['special','','spéciales']
];
let room='all',ownedOnly=false,evolOnly=false,ready=false;
/* Assez d'exemplaires pour monter de niveau (un exemplaire est toujours gardé). */

function peutEvoluer(name,rarity,n){const l=vacreNiv.de(name),c=vacreNiv.cout(rarity,l);return !!c&&l<4&&n>c}
function element(tag,klass,text){
 const el=document.createElement(tag);
 if(klass)el.className=klass;
 if(text!=null)el.textContent=text;
 return el;
}
function normal(s){return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()}
function refresh(){
 if(!ready)return;
 const grid=$('collection-grid');if(!grid)return;
 const query=normal($('v36-search')?.value.trim());
 let shown=0,evol=0;const tuiles=[...grid.querySelectorAll(':scope > .collection-card')].map(tile=>{const rarity=tile.dataset.v464Rarity||['special','mythic','legendary','epic','rare','common'].find(x=>tile.classList.contains(x))||'unknown',name=tile.dataset.v464Name||tile.querySelector('strong')?.textContent||'',n=Number(tile.dataset.v464Qty||0),up=peutEvoluer(name,rarity,n);if(up)evol++;return {tile,rarity,name,n,up}});
 if(!evol)evolOnly=false;const be=$('v52-evol');if(be){be.disabled=!evol;be.setAttribute('aria-pressed',String(evolOnly));be.textContent=evol?'évolutions possibles : '+evol:'aucune évolution possible'}
 const byRarity={};
 for(const {tile,rarity,name,n,up} of tuiles){
  const match=(room==='all'||rarity===room)&&(!ownedOnly||n>0)&&(!evolOnly||up)&&(!query||(window.vacreCherche?window.vacreCherche(name,query):normal(name).includes(query)));
  tile.style.removeProperty('display');
  tile.hidden=!match;
  if(match){shown++;byRarity[rarity]=(byRarity[rarity]||0)+1}
 }
 for(const title of grid.querySelectorAll(':scope > .v361-rarity-heading')){
  const r=roomData.find(x=>title.classList.contains('v361-rarity-'+x[0]));
  title.hidden=!!r&&!byRarity[r[0]];
  if(title.dataset.n)title.hidden=![...grid.children].slice(1,1+Number(title.dataset.n)).some(t=>!t.hidden);
 }
 const count=$('v464-room-count');if(count)count.textContent=String(shown);
 const roomName=$('v464-scene-room');if(roomName)roomName.textContent=room==='all'?'grande galerie':'salle des '+(roomData.find(x=>x[0]===room)?.[2]||'vacres');
 const mus=$('collection');if(mus)mus.dataset.salle=room;
}
/* Passer d'une salle à l'autre : onglets, portes, flèches, ou glisser le doigt. */
const voisine=d=>roomData[(roomData.findIndex(x=>x[0]===room)+d+roomData.length)%roomData.length];
function portes(){for(const [k,d] of [['g',-1],['d',1]])for(const b of document.querySelectorAll('#collection [data-porte='+k+']')){b.querySelector('span').textContent=voisine(d)[2];b.setAttribute('aria-label','Aller dans la salle : '+voisine(d)[2])}}
function goRoom(id,sens){
 if(id===room)return;const a=roomData.findIndex(x=>x[0]===room),b=roomData.findIndex(x=>x[0]===id),dir=sens||(b>a?1:-1);room=id;
 for(const n of document.querySelectorAll('#collection .v464-room')){const on=n.dataset.room===room;n.setAttribute('aria-pressed',String(on));if(on){const p=n.parentElement;p.scrollTo({left:n.offsetLeft-p.clientWidth/2+n.offsetWidth/2,behavior:'smooth'})}}
 refresh();portes();const s=document.querySelector('#collection .v464-scene');if(!s)return;
 const doux=matchMedia('(prefers-reduced-motion:reduce)').matches,y=s.getBoundingClientRect().top;if(y<0||y>innerHeight*.7)window.scrollTo({top:scrollY+y-80,behavior:'instant'});
 if(!doux)for(const n of s.querySelectorAll('.v464-scene-top,#collection-grid'))n.animate([{transform:'translateX('+dir*90+'px)',opacity:0},{transform:'none',opacity:1}],{duration:380,easing:'cubic-bezier(.2,.8,.3,1)'});
}
function porte(k){const b=element('button','v51-fleche');b.type='button';b.dataset.porte=k;b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+(k==='g'?'M15 5l-7 7 7 7':'M9 5l7 7-7 7')+'"/></svg><span></span>';b.addEventListener('click',()=>{const d=k==='g'?-1:1;goRoom(voisine(d)[0],d)});return b}
function makeMuseum(){
 if(ready)return;
 const section=$('collection'),grid=$('collection-grid');
 if(!section||!grid)return;
 ready=true;section.classList.add('v464-museum');
 const entrance=element('div','v464-entrance');
 entrance.append(element('div','v464-kicker','RÉPUBLIQUE VACRIENNE · GALERIE NATIONALE'),element('div','v464-emblem',''));
 const h2=section.querySelector('h2');if(h2)h2.textContent='le musée des vacres';
 if(h2)entrance.append(h2);
 entrance.append(element('p',null,'Une vitrine pour chaque découverte. Explore les galeries, admire tes trésors et fais évoluer tes œuvres.'));
 entrance.insertAdjacentHTML('afterbegin',window.v51Colonnes||'');
 section.insertBefore(entrance,section.firstChild);
 const curator=element('div','v464-curator');
 const sort=section.querySelector('.v24-sort-label'),search=section.querySelector('.v36-search-label');
 if(sort)curator.append(sort);if(search)curator.append(search);
 const owned=element('label','v464-only-owned');
 const check=document.createElement('input');check.type='checkbox';check.setAttribute('aria-label','Afficher uniquement les Vacres possédés');
 check.addEventListener('change',()=>{ownedOnly=check.checked;refresh()});
 owned.append(check,document.createTextNode(' Uniquement possédés'));curator.append(owned);
 const be=element('button','v52-evol','aucune évolution possible');be.type='button';be.id='v52-evol';be.disabled=true;be.onclick=()=>{evolOnly=!evolOnly;if(evolOnly&&room!=='all')goRoom('all');refresh()};curator.append(be);
 grid.parentElement.insertBefore(curator,grid);
 const nav=element('nav','v464-rooms');nav.setAttribute('aria-label','Salles du musée');
 for(const [id,emoji,name] of roomData){
  const button=element('button','v464-room',name);
  button.type='button';button.dataset.room=id;button.setAttribute('aria-pressed',String(room===id));
  button.addEventListener('click',()=>{
   goRoom(id);
  });
  nav.append(button);
 }
 curator.after(nav);
 const note=element('div','v464-curatorial-label');
 note.append(document.createTextNode('✦ '));
 const count=element('span',null,'0');count.id='v464-room-count';
 note.append(count,document.createTextNode(' vitrines visibles · Les vitrines éclairées sont les œuvres de ta collection ✦'));
 nav.after(note);
 const scene=element('div','v464-scene');
 const top=element('div','v464-scene-top');
 const name=element('strong');name.id='v464-scene-room';name.textContent='grande galerie';
 top.append(porte('g'),name,porte('d'));
 const floor=element('div','v464-floor');floor.setAttribute('aria-hidden','true');floor.innerHTML=window.v51Sol||'';
 scene.append(top);
 let sx=null,sy=0;scene.addEventListener('pointerdown',e=>{/* Sur téléphone, glisser change d'onglet (v68-glisser.js) ; les salles gardent leurs boutons et leurs flèches. */sx=e.pointerType==='touch'&&!window.v68Actif?.()?e.clientX:null;sy=e.clientY});scene.addEventListener('pointerup',e=>{if(sx===null)return;const dx=e.clientX-sx,dy=e.clientY-sy;sx=null;if(Math.abs(dx)>70&&Math.abs(dx)>Math.abs(dy)*1.8){const d=dx<0?1:-1;goRoom(voisine(d)[0],d)}});
 grid.parentNode.insertBefore(scene,grid);scene.append(grid,floor);const pg=porte('g'),pd=porte('d');pg.className='v51-porte v51-pg';pd.className='v51-porte v51-pd';floor.removeAttribute('aria-hidden');floor.append(pg,pd);portes();
 section.append(element('small','v464-footnote','Pour examiner une œuvre, touche sa vitrine. Les évolutions conservent un exemplaire et rapportent des Urabucks.'));
 grid.addEventListener('input',()=>refresh());
 $('v36-search')?.addEventListener('input',()=>refresh());
 $('v24-own-sort')?.addEventListener('change',()=>queueMicrotask(refresh));
 new MutationObserver(()=>refresh()).observe(grid,{childList:true});
 refresh();
}
window.v464MuseumRefresh=refresh;
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',makeMuseum);
else makeMuseum();
const oldNav=window.v2Navigate;
if(typeof oldNav==='function')window.v2Navigate=function(page,...args){
 const result=oldNav.call(this,page,...args);
 if(page==='collection')queueMicrotask(refresh);
 return result;
};
})();
