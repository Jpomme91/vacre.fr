/* VACRE 7.7 — Mon Vacre favori : un seul, choisi dans la collection, montré sur le profil. */
(function(){
'use strict';
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const COEUR='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5C5 15.6 2.5 12.2 2.5 8.6A4.9 4.9 0 0 1 12 6.8a4.9 4.9 0 0 1 9.5 1.8c0 3.6-2.5 7-9.5 11.9Z"/></svg>';
const moi=()=>{try{return currentUser}catch(e){return null}},beau=n=>typeof vacreBotDisplayName==='function'?vacreBotDisplayName(n):n,carte=n=>cards.find(c=>c.name===n);
window.v77Coeur=COEUR;let pour=null,bande=null,vitrine=[],vu='';
/* En tête de la collection : le favori, puis les cartes de la vitrine, dans l'ordre choisi. */
window.v85Epingles=()=>{if(!moi())return [];let v=vitrine;try{if(vpOwn?.user_id===moi().id)v=vpOwn.featured_cards||[]}catch(_){}return [...new Set([window.v77Nom,...v])].filter(n=>n&&Number(v23Inventory?.[n]||0)>0&&carte(n))};
function epingler(){const s=window.v85Epingles().join('|');if(s!==vu){vu=s;window.v24RenderOwn?.()}}
function poser(nom){
 window.v77Nom=nom||null;for(const t of document.querySelectorAll('#collection-grid [data-v464-name]'))t.classList.toggle('v77-aime',!!nom&&t.dataset.v464Name===nom);
 if(!bande){const o=document.querySelector('#collection .v464-entrance');if(!o)return;bande=el('button','v77-bande');bande.type='button';bande.onclick=()=>{const n=window.v77Nom;if(n)v42ShowCardInfo(carte(n))};o.append(bande)}
 bande.hidden=!moi();const c=nom&&carte(nom);bande.disabled=!c;bande.innerHTML=COEUR;bande.append(el('span',null,c?'mon favori : '+beau(nom):'choisis ton Vacre favori'));
}
async function lire(){const u=moi();if(!u){pour=null;poser(null);return}if(pour===u.id){poser(window.v77Nom);epingler();return}pour=u.id;const {data,error}=await supabaseClient.from('vacre_profile_settings').select('favori,featured_cards').eq('user_id',u.id).maybeSingle();if(error){pour=null;return}if(moi()?.id===u.id){vitrine=data?.featured_cards||[];poser(data?.favori);epingler()}}
/* Le bouton vit dans la fiche de la carte, sous « évoluer ». */
window.v77Choisir=(tuile,c,qte)=>{
 if(!moi()||!(qte>0))return;const b=el('button','v77-coeur');b.type='button';
 const peindre=()=>{const a=window.v77Nom===c.name;b.innerHTML=COEUR;b.append(el('span',null,a?'mon favori':'en faire mon favori'));b.setAttribute('aria-pressed',String(a))};peindre();
 b.onclick=async e=>{e.stopPropagation();if(b.disabled)return;b.disabled=true;const neuf=window.v77Nom===c.name?null:c.name;
  try{const {error}=await supabaseClient.rpc('vacre_77_favori',{p_card:neuf});if(error)throw error;pour=moi().id;poser(neuf);try{if(vpOwn)vpOwn.favori=neuf}catch(_){}peindre();epingler();if(neuf&&!matchMedia('(prefers-reduced-motion:reduce)').matches)b.firstChild.animate([{transform:'scale(1)'},{transform:'scale(1.6)'},{transform:'scale(1)'}],{duration:380,easing:'cubic-bezier(.2,1.4,.4,1)'})}
  catch(x){b.querySelector('span').textContent=x.message}finally{b.disabled=false}};
 tuile.append(b);
};
const nav=window.v2Navigate;window.v2Navigate=function(p,...a){const r=nav.call(this,p,...a);if(p==='collection')lire();return r};
if(document.body.dataset.v2Page==='collection')setTimeout(lire,1800);
supabaseClient.auth.onAuthStateChange(()=>setTimeout(()=>{if((moi()?.id||null)!==pour){pour=null;if(document.body.dataset.v2Page==='collection')lire();else window.v77Nom=null}},700));
})();
