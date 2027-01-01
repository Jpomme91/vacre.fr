/* VACRE 5.4 — Onglet modération, visible des seuls modérateurs. Le serveur vérifie, pas la page. */
(function(){
'use strict';
const root=document.getElementById('m54'),entree=document.getElementById('m54-entree');if(!root||!entree)return;
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const moi=()=>{try{return currentUser}catch(e){return null}};
const jour=d=>new Date(d).toLocaleDateString('fr-FR',{day:'numeric',month:'long'});
let tour=0,envoi=null;
async function charger(){
 const u=moi(),t=++tour;if(!u){entree.hidden=true;root.replaceChildren();if(document.body.dataset.v2Page==='moderation')v2Navigate('accueil');return}
 const {data:d,error}=await supabaseClient.rpc('vacre_54_moderation');if(t!==tour||moi()?.id!==u.id)return;
 if(error){if(!entree.hidden)root.replaceChildren(el('p','m54-doux','Impossible de charger la page pour le moment.'));return}
 entree.hidden=!d;if(!d){root.replaceChildren();if(document.body.dataset.v2Page==='moderation')v2Navigate('accueil');return}
 if(document.body.dataset.v2Page!=='moderation')return;
 await window.v52Photos?.([...d.moderateurs,...d.joueurs].map(x=>x.id));if(t!==tour)return;
 const ligne=(x,sous)=>{const l=el('li'),p=el('p');p.append(el('strong',null,x.nom),el('small',null,sous));l.append(window.v52Avatar?.(x.id)||el('div'),p);return l};
 const bloc=(titre,sous,l)=>{const s=el('section'),u=el('ul');u.append(...l);s.append(el('h3',null,titre),el('p','m54-doux',sous),u);return s};
 const oui=d.joueurs.filter(x=>x.appareils),non=d.joueurs.filter(x=>!x.appareils),n=oui.length;
 const g=el('div','m54-grille');
 g.append(bloc('Modérateurs',d.moderateurs.length>1?'Ils voient cet onglet et les signalements, et peuvent envoyer une annonce.':'La seule personne à voir cet onglet, les signalements et l’envoi d’annonces.',d.moderateurs.map(x=>ligne(x,x.id===u.id?'c’est toi':''))));
 const s=bloc('Notifications activées',n+' joueur'+(n>1?'s':'')+' sur '+d.joueurs.length,oui.map(x=>ligne(x,'depuis le '+jour(x.depuis)+(x.appareils>1?', sur '+x.appareils+' appareils':''))));
 if(non.length){const h=el('h4',null,'Pas encore activées'),l=el('ul');l.append(...non.map(x=>ligne(x,'')));s.append(h,l)}
 g.append(s);envoi||=window.v53Annonce?.();const leg=window.v82Liste?.(),fixes=[envoi,leg].filter(Boolean);for(const n of [...root.children])if(!fixes.includes(n))n.remove();fixes.forEach((n,i)=>{if(root.children[i]!==n)root.insertBefore(n,root.children[i]||null)});root.append(g);/* le brouillon reste en place */
}
const aller=window.v2Navigate;window.v2Navigate=function(p,...a){const r=aller.call(this,p,...a);if(document.body.dataset.v2Page==='moderation')charger();return r};
supabaseClient.auth.onAuthStateChange(ev=>{if(ev==='INITIAL_SESSION'||ev==='SIGNED_IN'||ev==='SIGNED_OUT')setTimeout(charger,1200)});
})();
