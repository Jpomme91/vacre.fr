/* VACRE 4.4.1 — maintenance : quêtes, roue, navigation simplifiée. */
(function(){
 'use strict';
 const $=id=>document.getElementById(id);

 // Libellés de navigation sobres, sans toucher aux badges de notifications.
 const labels={
  accueil:'accueil',boutique:'boutique',collection:'collection',journal:'quête',
  market:'market','v34-bank':'banque',roue:'roue',vacrerie:'vacrerie',casino:'casino',distributeur:'distributeur à assiettes',
  amis:'social',assemblee:'communauté',profil:'profil',parametres:'paramètres',
  mentions:'mentions légales','vacre-pet':'vacre pet',arbre:'arbre à vacres',
  surprise:'surprise',convertisseur:'convertisseur',suggestions:'suggestions',
  vacrebot:'collection'
 };
 function simplifyMenu(){
  document.querySelectorAll('.v2-drawer-links button').forEach(button=>{
   const handler=button.getAttribute('onclick')||'';
   const match=handler.match(/v2Navigate\(['"]([^'"]+)['"]\)/);
   if(!match)return;
   const label=labels[match[1]];
   if(!label)return;
   const first=Array.from(button.childNodes).find(n=>n.nodeType===Node.TEXT_NODE);
   if(first)first.textContent=label+' ';
   else button.prepend(document.createTextNode(label+' '));
   for(const span of button.querySelectorAll(':scope > span')){
    if(span.textContent.trim()==='↗' || span.textContent.trim()==='→')span.remove();
   }
  });
  document.querySelectorAll('.v2-drawer-links .v29-menu-group').forEach(group=>{
   group.textContent=group.textContent.toLocaleLowerCase('fr');
  });
 }
 simplifyMenu();

 // Rafraîchir l'état de la roue en revenant dans son onglet, y compris après minuit.
 const prevNavigate=window.v2Navigate;
 window.v2Navigate=function(page,...args){
  const result=prevNavigate.call(this,page,...args);
  if(page==='roue' && typeof refreshWheelStatus==='function'){
   refreshWheelStatus().catch(e=>console.warn('Roue :',e));
  }
  return result;
 };
 setInterval(()=>{
  if(document.body.dataset.v2Page==='roue' && !wheelSpinning && typeof refreshWheelStatus==='function'){
   refreshWheelStatus().catch(e=>console.warn('Roue :',e));
  }
 },60000);

 // Les scanners et les contaminations ont été retirés en 4.6.5.
 // La navigation reste compatible avec les éléments ajoutés au chargement de la page.
 window.addEventListener('load',simplifyMenu);
})();
