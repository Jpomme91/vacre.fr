/* VACRE 5.4 — Virements : envoyer des urabucks à un joueur, tout de suite. */
(function(){
'use strict';
const root=document.getElementById('v34-bank'),solde=root?.querySelector('.b52-solde');if(!solde)return;
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const bouton=(x,f,c)=>{const b=el('button',c,x);b.type='button';b.onclick=f;return b};
const rpc=async(n,a={})=>{const {data,error}=await supabaseClient.rpc(n,a);if(error)throw error;return data};
const moi=()=>{try{return currentUser}catch(e){return null}};
const U=n=>{n=Number(n||0);return n.toLocaleString('fr-FR',{minimumFractionDigits:Number.isInteger(n)?0:2,maximumFractionDigits:2})+'\u00a0U'},calme=matchMedia('(prefers-reduced-motion:reduce)');
const uuid=()=>crypto.randomUUID?crypto.randomUUID():'10000000-1000-4000-8000-100000000000'.replace(/[018]/g,c=>(c^crypto.getRandomValues(new Uint8Array(1))[0]&15>>c/4).toString(16));
const PIECE='<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21" fill="#f3da63" stroke="#25282a" stroke-width="4"/><path d="M15 16l9 17 9-17" fill="none" stroke="#25282a" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const porte=el('div','v54v-porte');porte.append(bouton('faire un virement',()=>ouvrir(),'b52-or'));solde.after(porte);

let boite=null;
async function ouvrir(vers){
 if(!moi()||boite)return;
 const d=boite=el('dialog','v54v'),tete=el('header'),titre=el('h3',null,'Faire un virement'),corps=el('div','v54v-corps'),dit=el('p','v54v-dit');let envoi=false;
 const fin=()=>{if(envoi)return;boite=null;d.close();d.remove()},croix=bouton('',fin,'v54v-croix');croix.setAttribute('aria-label','Fermer');croix.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>';
 titre.id='v54v-titre';d.setAttribute('aria-labelledby','v54v-titre');dit.setAttribute('role','status');tete.append(titre,croix);d.append(tete,corps,dit);root.append(d);
 d.addEventListener('cancel',e=>{e.preventDefault();fin()});d.addEventListener('click',e=>{if(e.target===d)fin()});
 corps.append(el('p','v54v-doux','Chargement…'));d.showModal();
 let etat;try{etat=await rpc('vacre_54_virement_etat');await window.v52Photos?.([moi()?.id,...etat.amis.map(a=>a.id),vers?.id])}catch(e){corps.replaceChildren(el('p','v54v-doux','La banque ne répond pas. Réessaie dans un instant.'));return}
 if(boite!==d)return;
 if(etat.frein){corps.replaceChildren(el('p','v54v-frein',etat.frein));return}
 const visage=id=>window.v52Avatar?.(id)||el('div');

 /* 1. À qui */
 function choisir(){
  titre.textContent='Faire un virement';dit.textContent='';let n=0,t=0;
  const c=el('input'),l=el('div','v54v-gens');c.type='search';c.maxLength=30;c.placeholder='Chercher un joueur';c.setAttribute('aria-label','Chercher un joueur');c.autocomplete='off';c.spellcheck=false;c.autocapitalize='none';
  const poser=(gens,vide,nom)=>{l.replaceChildren();if(nom&&gens.length)l.append(el('h4',null,nom));for(const g of gens){const b=bouton('',()=>montant(g));b.append(visage(g.id),el('span',null,g.nom));l.append(b)}if(!gens.length)l.append(el('p','v54v-doux',vide))};
  const amis=()=>poser(etat.amis,'Écris le pseudo du joueur à qui tu veux envoyer de l’argent.','Tes amis');
  c.oninput=()=>{clearTimeout(t);const q=c.value.trim(),k=++n;if(q.length<2){amis();return}t=setTimeout(async()=>{try{const r=(await rpc('vacre_search_players',{search_text:q})||[]).map(p=>({id:p.user_id,nom:p.username}));await window.v52Photos?.(r.map(x=>x.id));const am=new Set(etat.amis.map(a=>a.id));if(k===n)poser(r.sort((a,b)=>am.has(b.id)-am.has(a.id)),'Aucun joueur ne s’appelle comme ça.')}catch(e){if(k===n)poser([],'La recherche ne répond pas.')}},280)};
  corps.replaceChildren(c,l);amis();if(matchMedia('(pointer:fine)').matches)c.focus();
 }

 /* 2. Combien, puis on confirme avec le nom et le montant écrits en toutes lettres */
 function montant(g){
  titre.textContent='Virement à '+g.nom;dit.textContent='';
  const dispo=Math.max(0,Math.floor(Number(etat.solde)||0)),ami=etat.amis.some(a=>a.id===g.id),frais=n=>etat.impose?Math.ceil(n*.02):0,max=etat.impose?Math.floor(dispo/1.02):dispo;
  const f=el('form'),ligne=el('div','v54v-ligne'),fil=el('div','v54v-fil'),piece=el('div','v54v-piece'),q1=el('div'),q2=el('div');piece.innerHTML=PIECE;fil.append(piece);q1.append(visage(moi().id),el('span',null,'toi'));q2.append(visage(g.id),el('span',null,g.nom));ligne.append(q1,fil,q2);
  const s=el('div','v54v-somme'),i=el('input'),un=el('span',null,'U'),lab=el('label',null,'Montant');i.id='v54v-n';lab.htmlFor=i.id;i.inputMode='numeric';i.autocomplete='off';i.placeholder='0';i.maxLength=15;i.enterKeyHint='done';s.append(i,un);
  const aide=el('p','v54v-doux'),mot=el('input');mot.maxLength=80;mot.placeholder='Un petit mot (facultatif)';mot.setAttribute('aria-label','Un petit mot, facultatif');mot.enterKeyHint='done';
  const ok=el('button','b52-or','envoyer'),autre=bouton('changer de joueur',choisir,'v54v-lien'),pied=el('div','v54v-pied');pied.append(autre,ok);
  let sur=false,cle=uuid();const val=()=>Number(i.value.replace(/\D/g,''))||0;
  const maj=()=>{const n=val();sur=false;pied.classList.remove('sur');dit.textContent='';cle=uuid();i.value=n?n.toLocaleString('fr-FR'):'';i.style.setProperty('--l',Math.max(1,i.value.length)*.6+.3+'em');ok.textContent='envoyer';ok.disabled=!n||n>max;aide.classList.toggle('non',n>max);
   aide.textContent=n>max?'Tu peux envoyer jusqu’à '+U(max)+'.':n?(frais(n)?'Impôt de 2 % : '+U(frais(n))+'. ':'')+'Il te restera '+U(etat.solde-n-frais(n))+'.':'Tu as '+U(etat.solde)+'.'};
  i.oninput=maj;mot.oninput=()=>{sur=false;pied.classList.remove('sur');dit.textContent='';ok.textContent='envoyer'};maj();s.onclick=()=>i.focus();
  f.append(ligne,lab,s,aide);if(ami)f.append(mot);f.append(pied);
  f.onsubmit=async e=>{e.preventDefault();if(ok.disabled||envoi)return;const n=val();
   if(!sur){sur=true;pied.classList.add('sur');ok.textContent='confirmer : '+U(n)+' à '+g.nom;dit.textContent='Un virement part tout de suite et ne s’annule pas.';ok.focus();return}
   envoi=true;ok.disabled=true;ok.textContent='envoi…';dit.textContent='';for(const x of [i,mot,autre])x.disabled=true;
   try{
    const r=await rpc('vacre_54_virer',{p_to:g.id,p_amount:n,p_request:cle,p_mot:ami?mot.value:null});etat.solde=r.solde;
    window.v34Refresh?.();window.loadMarketWallet?.();
    if(!calme.matches&&piece.animate){const L=fil.clientWidth;await piece.animate([{transform:'translate(0,0) scale(.4)',opacity:0},{transform:'translate(0,-6px) scale(1)',opacity:1,offset:.18},{transform:`translate(${(L-40)/2}px,-24px) rotate(200deg)`,offset:.55},{transform:`translate(${L-40}px,0) rotate(360deg)`,opacity:1,offset:.9},{transform:`translate(${L-28}px,0) rotate(360deg) scale(.3)`,opacity:0}],{duration:780,easing:'cubic-bezier(.45,.05,.35,1)'}).finished.catch(()=>{});q2.firstChild.animate?.([{transform:'scale(1)'},{transform:'scale(1.09)'},{transform:'scale(1)'}],{duration:260,easing:'ease-out'})}
    envoi=false;fait(g,n,r,ligne);
   }catch(e){envoi=false;/* la même clé est gardée : si la réponse s'est perdue en route, réessayer n'envoie pas deux fois */dit.textContent=e.message;for(const x of [i,mot,autre])x.disabled=false;ok.disabled=false;ok.textContent='réessayer'}
  };
  corps.replaceChildren(f);i.focus();
 }
 function fait(g,n,r,ligne){
  titre.textContent='C’est envoyé';dit.textContent='';ligne.classList.add('fait');const p=el('div','v54v-pied');p.append(bouton('nouveau virement',choisir,'v54v-lien'),bouton('fermer',fin,'b52-or'));
  corps.replaceChildren(ligne,el('p','v54v-recu',U(n)),el('p','v54v-phrase',g.nom+' a déjà l’argent sur son compte.'+(r.frais?' '+U(r.frais)+' d’impôt en plus.':'')+' Il te reste '+U(r.solde)+'.'),p);p.lastChild.focus();
 }
 vers?.id?montant({id:vers.id,nom:vers.nom}):choisir();
}
window.v54Virement=vers=>{if(document.body.dataset.v2Page!=='v34-bank')window.v2Navigate('v34-bank');return ouvrir(vers)};
})();
