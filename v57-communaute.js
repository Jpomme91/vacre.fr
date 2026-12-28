/* VACRE 5.7 — Communauté : messages, demandes de cartes, Vacres rêvés de la semaine et idées pour le jeu. */
(function(){
'use strict';
const page=document.getElementById('c57');if(!page)return;
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const bouton=(x,f,c)=>{const b=el('button',c,x);b.type='button';b.onclick=f;return b};
const rpc=async(n,a={})=>{const {data,error}=await supabaseClient.rpc(n,a);if(error)throw error;return data};
const moi=()=>{try{return currentUser}catch(e){return null}};
const COUL={common:'#9aa5ad',rare:'#4a9ce8',epic:'#a56fe6',legendary:'#efb92f',mythic:'#e4505c',special:'#4fae86'},NOMS={common:'commun',rare:'rare',epic:'épique',legendary:'légendaire',mythic:'mythique'};
const infos=n=>(typeof cards!=='undefined'&&cards.find(c=>c.name===n))||{name:n,symbol:'?',rarity:'common'},beau=n=>typeof vacreBotDisplayName==='function'?vacreBotDisplayName(n):n;
const sansAccent=x=>String(x).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const ONGLETS={mur:'messages',demandes:'demandes',vacres:'Vacres rêvés',idees:'idées'};
const fleche='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4 21 14h-5.500v6h-7v-6H3Z" fill="var(--f,none)" stroke="currentColor" stroke-width="2.200" stroke-linejoin="round"/></svg>';
let d=null,sign='',onglet='mur',occupe=false,ouvert=null,recherche=null,n=1,ditT=0;const brouillons=new Map(),deplies=new Set();

page.innerHTML='<div class="p52-onglets" role="tablist"></div><div class="c57-ecrire"></div><div class="c57-liste"></div><p class="s54-dit" role="status"></p>';
const nav=page.querySelector('.p52-onglets'),haut=page.querySelector('.c57-ecrire'),liste=page.querySelector('.c57-liste');
for(const k in ONGLETS){const b=bouton(ONGLETS[k],()=>montrer(k));b.dataset.k=k;b.setAttribute('role','tab');nav.append(b)}
function dire(t){const x=page.querySelector('.s54-dit');x.textContent=t;x.classList.add('vu');clearTimeout(ditT);ditT=setTimeout(()=>x.classList.remove('vu'),4200)}
const quand=x=>{const m=Math.floor((Date.now()-new Date(x))/6e4);return m<1?'à l’instant':m<60?m+' min':m<1440?Math.floor(m/60)+' h':m<2880?'hier':m<10080?Math.floor(m/1440)+' j':new Date(x).toLocaleDateString('fr-FR',{day:'numeric',month:'long'})};

/* ---------- Chargement ---------- */
async function charger(){
 const u=moi();if(!u){d=null;sign='';haut.replaceChildren();const v=el('div','s54-vide');v.append(el('p',null,'Connecte-toi pour lire les messages, demander une carte ou proposer un Vacre.'),bouton('me connecter',()=>toggleAccount(true),'s54-plein'));liste.replaceChildren(v);return}
 let r;try{r=await rpc('vacre_57_communaute')}catch(e){if(!d)liste.replaceChildren(el('p','s54-doux','La communauté ne répond pas. Réessaie dans un instant.'));return}
 if(!r||moi()?.id!==u.id)return;const s=JSON.stringify(r);if(s===sign)return;
 /* on ne redessine pas sous les doigts de quelqu'un qui écrit */
 if(d&&liste.contains(document.activeElement)&&/TEXTAREA|INPUT/.test(document.activeElement.tagName))return;
 const premier=!d;d=r;sign=s;const ids=new Set([u.id]);for(const k in ONGLETS)for(const x of r[k]){ids.add(x.qui);for(const y of x.reponses||[])ids.add(y.qui)}
 await window.v52Photos?.([...ids]);if(moi()?.id!==u.id)return;if(premier||!haut.childNodes.length)composer();dessiner();
}
function montrer(k){onglet=k;recherche=null;ouvert=null;if(d){composer();dessiner()}else peindreNav();if(k==='vacres')window.v242VoteNotifications?.(true)}
function peindreNav(){for(const b of nav.children)b.setAttribute('aria-selected',String(b.dataset.k===onglet))}
/* une action : on attend le serveur, on recharge, et l'erreur s'affiche en bas */
async function agir(b,f,mot){if(occupe)return false;occupe=true;if(b)b.disabled=true;let ok=false;try{await f();ok=true}catch(e){dire(e.message)}occupe=false;if(b)b.disabled=false;if(ok){document.activeElement?.blur?.();await charger();if(mot)dire(mot)}return ok}

/* ---------- Pièces communes ---------- */
const profil=x=>window.v32OpenFriendProfile?.(x.qui,x.nom);
function tete(x){const b=bouton('',()=>x.qui===moi()?.id?v2Navigate('profil'):profil(x),'c57-tete');b.setAttribute('aria-label','Voir le profil de '+x.nom);b.append(window.v52Avatar?.(x.qui)||el('span'));return b}
function signature(x){const p=el('p','c57-qui'),b=bouton(x.nom,()=>x.qui===moi()?.id?v2Navigate('profil'):profil(x));const t=el('time',null,quand(x.date));t.dateTime=x.date;t.title=new Date(x.date).toLocaleString('fr-FR',{dateStyle:'long',timeStyle:'short'});p.append(b,t);return p}
/* retirer ce qu'on a publié : deux appuis, pas de fenêtre */
function retirer(f,mot='supprimer',fait='C’est retiré.'){let sur=0;const b=bouton(mot,()=>{if(!sur){sur=1;b.textContent='sûr ?';setTimeout(()=>{sur=0;b.textContent=mot},3000);return}agir(b,f,fait)},'c57-petit');return b}
const VOTER={mur:(i,v)=>rpc('vacre_471_post_vote',{p_post:i,p_choice:v}),vacres:(i,v)=>rpc('vacre_set_suggestion_vote',{p_id:i,p_choice:v}),idees:(i,v)=>rpc('vacre_36_vote',{p_proposal:i,p_vote:v===1})};
function votes(x,genre,contre=true){
 const g=el('div','c57-votes');
 const voter=async v=>{if(occupe)return;occupe=true;const a=Number(x.mon_vote),s=Number(x.score);x.mon_vote=a===v?0:v;x.score=s-a+x.mon_vote;refaire();try{await VOTER[genre](x.id,x.mon_vote)}catch(e){x.mon_vote=a;x.score=s;refaire();dire(e.message)}occupe=false;charger()};
 const faire=(v,nom)=>{const b=bouton('',()=>voter(v),v<0?'bas':'');b.innerHTML=fleche;b.setAttribute('aria-label',nom);b.setAttribute('aria-pressed',String(Number(x.mon_vote)===v));return b};
 const c=el('output',null,x.score),h=faire(1,'Voter pour'),b=contre?faire(-1,'Voter contre'):null;
 const refaire=()=>{c.textContent=x.score;h.setAttribute('aria-pressed',String(x.mon_vote===1));b?.setAttribute('aria-pressed',String(x.mon_vote===-1))};
 g.append(h,c);if(b)g.append(b);return g}
function mini(nom,q){const c=infos(nom),e=el('div','s54-carte');e.style.setProperty('--c',COUL[c.rarity]||COUL.common);e.append(el('b',null,c.symbol),el('span',null,beau(nom)));if(q>1)e.append(el('i',null,'×'+q));return e}
/* la carte d'un Vacre qui n'existe pas encore : une silhouette */
function reve(titre,rarete){const e=el('div','s54-carte c57-reve');e.style.setProperty('--c',COUL[rarete]||COUL.common);const b=el('b');b.innerHTML='<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M14 54V28C14 15 21 8 32 8s18 7 18 20v26l-6-5-6 5-6-5-6 5-6-5Z" fill="var(--c)" stroke="#25282a" stroke-width="3" stroke-linejoin="round"/><path d="M27 24c0-7 10-7 10 0 0 5-5 5-5 10M32 40.500v.1" fill="none" stroke="#25282a" stroke-width="4" stroke-linecap="round"/></svg>';e.append(b,el('span',null,titre));return e}
function zone(max,place,lignes=1){const t=el('textarea');t.maxLength=max;t.rows=lignes;t.placeholder=place;t.setAttribute('aria-label',place);const g=()=>{t.style.setProperty('height','auto','important');t.style.setProperty('height',Math.min(260,t.scrollHeight+4)+'px','important')};t.addEventListener('input',g);t.grandir=()=>requestAnimationFrame(g);return t}

/* ---------- Le haut de chaque onglet : écrire, demander, inventer, proposer ---------- */
function composer(){
 haut.replaceChildren();peindreNav();const u=moi();if(!u)return;
 if(onglet==='mur'){
  const f=el('div','c57-saisie'),t=zone(500,'Un message pour tout le monde'),b=bouton('publier',()=>agir(b,()=>rpc('vacre_community_post',{p_body:t.value.trim()})).then(ok=>{if(ok){t.value='';brouillons.delete('mur');t.grandir()}pret()}),'s54-plein'),pret=()=>{b.disabled=t.value.trim().length<2};
  t.value=brouillons.get('mur')||'';t.addEventListener('input',()=>{brouillons.set('mur',t.value);pret()});pret();t.grandir();f.append(window.v52Avatar?.(u.id)||el('span'),t,b);haut.append(f);return}
 if(onglet==='demandes'){
  const boite=el('div','c57-demande');haut.append(boite);
  if(!recherche){
   const i=el('input');i.type='search';i.placeholder='Quelle carte cherches-tu ?';i.setAttribute('aria-label',i.placeholder);i.autocomplete='off';const r=el('div','c57-trouves');
   i.oninput=()=>{const q=sansAccent(i.value.trim());r.replaceChildren();if(!q)return;const l=cards.filter(c=>c.rarity!=='special'&&sansAccent(beau(c.name)+' '+c.name).includes(q)).slice(0,6);
    if(!l.length)r.append(el('p','s54-doux','Aucune carte ne porte ce nom.'));for(const c of l){const b=bouton('',()=>{recherche=c.name;n=1;composer();haut.querySelector('.s54-plein')?.focus({preventScroll:true})});b.setAttribute('aria-label','Demander '+beau(c.name));b.append(mini(c.name));r.append(b)}};
   boite.append(i,r);return}
  const l=el('div','c57-choix'),dr=el('div'),c=el('div','s54-compte'),o=el('output',null,n),b=bouton('demander',()=>agir(b,()=>rpc('vacre_community_request',{p_card:recherche,p_quantity:n}),'Ta demande est en ligne.').then(ok=>{if(ok){recherche=null;composer()}}),'s54-plein');
  const pas=(x,s)=>{const k=bouton(x,()=>{n=Math.max(1,Math.min(100,n+s));o.textContent=n});k.setAttribute('aria-label',s>0?'Un de plus':'Un de moins');return k};
  c.append(pas('−',-1),o,pas('+',1));const a=el('div','s54-duo');a.append(b,bouton('changer de carte',()=>{recherche=null;composer();haut.querySelector('input').focus()},'s54-lien'));dr.append(el('p',null,'Combien de «\u00a0'+beau(recherche)+'\u00a0»\u00a0?'),c,a);l.append(mini(recherche),dr);boite.append(l);return}
 if(onglet==='vacres'){
  const br=brouillons.get('vacres')||{t:'',r:'common'},l=el('div','c57-choix'),ap=el('div','c57-apercu'),dr=el('div'),i=el('input');i.maxLength=70;i.placeholder='Le nom de ton Vacre';i.setAttribute('aria-label',i.placeholder);i.value=br.t;i.autocomplete='off';
  const rs=el('div','c57-raretes');rs.setAttribute('role','group');rs.setAttribute('aria-label','Rareté');
  const b=bouton('proposer ce Vacre',()=>agir(b,()=>rpc('vacre_suggest',{p_title:br.t.trim(),p_rarity:br.r}),'Ton Vacre est dans la course.').then(ok=>{if(ok){brouillons.delete('vacres');composer()}else vue()}),'s54-plein');
  const vue=()=>{brouillons.set('vacres',br);ap.replaceChildren(reve(br.t.trim()||'?',br.r));for(const k of rs.children)k.setAttribute('aria-pressed',String(k.dataset.r===br.r));b.disabled=br.t.trim().length<2};
  for(const r in NOMS){const k=bouton(NOMS[r],()=>{br.r=r;vue()});k.dataset.r=r;k.style.setProperty('--c',COUL[r]);rs.append(k)}
  i.oninput=()=>{br.t=i.value;vue()};vue();dr.append(i,rs,b);l.append(ap,dr);haut.append(l);return}
 if(ouvert!=='idee'){haut.append(bouton('proposer une idée',()=>{ouvert='idee';composer();haut.querySelector('input').focus()},'s54-plein'));return}
 const br=brouillons.get('idees')||{t:'',d:''},f=el('div','c57-idee'),i=el('input'),t=zone(2000,'Explique comment ça marcherait',4),a=el('div','s54-duo');i.maxLength=120;i.placeholder='Ton idée en une phrase';i.setAttribute('aria-label',i.placeholder);i.value=br.t;t.value=br.d;t.grandir();
 const b=bouton('envoyer',()=>agir(b,()=>rpc('vacre_36_propose',{p_title:br.t.trim(),p_description:br.d.trim()}),'Ton idée est en ligne.').then(ok=>{if(ok){brouillons.delete('idees');ouvert=null;composer()}else pret()}),'s54-plein'),pret=()=>{brouillons.set('idees',br);b.disabled=br.t.trim().length<5||br.d.trim().length<10};
 i.oninput=()=>{br.t=i.value;pret()};t.addEventListener('input',()=>{br.d=t.value;pret()});pret();a.append(b,bouton('annuler',()=>{ouvert=null;composer()},'s54-lien'));f.append(i,t,a);haut.append(f);
}

/* ---------- Les listes ---------- */
const vide=t=>liste.append(el('p','s54-doux c57-vide',t));
function dessiner(){
 if(!d)return;peindreNav();liste.replaceChildren();liste.className='c57-liste '+onglet;const u=moi()?.id;
 if(onglet==='mur'){if(!d.mur.length)vide('Personne n’a encore écrit. À toi l’honneur.');for(const p of d.mur)liste.append(message(p,u))}
 else if(onglet==='demandes'){if(!d.demandes.length)vide('Personne ne cherche de carte en ce moment.');for(const r of d.demandes)liste.append(demande(r,u))}
 else if(onglet==='vacres'){
  const lundi=new Date();lundi.setHours(24,0,0,0);lundi.setDate(lundi.getDate()+(8-lundi.getDay())%7);const j=Math.max(1,Math.ceil((lundi-Date.now())/864e5));
  const p=el('p','s54-doux c57-note',(d.vacres.length?'Les plus aimés passent devant. ':'Aucun Vacre proposé cette semaine : la place de premier est libre. ')+(j>1?'On repart de zéro lundi, dans '+j+' jours.':'On repart de zéro cette nuit.'));liste.append(p);
  if(d.vacres.length){const g=el('div','c57-grille');for(const x of d.vacres){const f=el('figure');f.append(reve(x.titre,x.rarete),votes(x,'vacres'));const c=el('figcaption');c.append(x.qui===u?el('span',null,'le tien'):bouton('par '+x.nom,()=>profil(x),'c57-petit'));if(x.qui===u)c.append(retirer(()=>rpc('vacre_57_retirer',{p_genre:'vacre',p_id:x.id}),'retirer'));f.append(c);g.append(f)}liste.append(g)}}
 else{if(!d.idees.length)vide('Aucune idée pour l’instant.');for(const x of d.idees){const a=el('article','c57-prop'),t=el('div');t.append(el('h3',null,x.titre),el('p','c57-texte',x.texte),signature(x));if(x.qui===u)t.querySelector('.c57-qui').append(retirer(()=>rpc('vacre_57_retirer',{p_genre:'idee',p_id:x.id}),'retirer'));a.append(votes(x,'idees',false),t);liste.append(a)}}
}
function message(p,u){
 const a=el('article','c57-message'),c=el('div','c57-corps'),act=el('div','c57-actions'),fil=el('div','c57-fil');
 const rep=bouton('répondre',()=>{ouvert=ouvert===p.id?null:p.id;dessiner();if(ouvert)liste.querySelector('[data-fil="'+p.id+'"] textarea')?.focus()},'c57-petit');rep.setAttribute('aria-expanded',String(ouvert===p.id));
 act.append(votes(p,'mur'),rep);
 if(p.qui===u)act.append(retirer(()=>rpc('vacre_community_delete',{p_post:p.id}),'supprimer','Message supprimé.'));
 else{let sur=0;const b=bouton('signaler',()=>{if(!sur){sur=1;b.textContent='confirmer le signalement ?';setTimeout(()=>{sur=0;b.textContent='signaler'},3500);return}agir(b,()=>rpc('vacre_community_report',{p_post:p.id}),'Merci, un modérateur va regarder.')},'c57-petit c57-discret');act.append(b)}
 fil.dataset.fil=p.id;const l=p.reponses,tout=deplies.has(p.id)||ouvert===p.id||l.length<=3;
 if(!tout)fil.append(bouton('voir les '+l.length+' réponses',()=>{deplies.add(p.id);dessiner()},'c57-petit'));
 for(const r of tout?l:l.slice(-2)){const x=el('div','c57-reponse'),t=el('div'),s=signature(r);if(r.qui===u)s.append(retirer(()=>rpc('vacre_471_post_reply_delete',{p_id:r.id}),'supprimer','Réponse supprimée.'));t.append(s,el('p','c57-texte',r.texte));x.append(tete(r),t);fil.append(x)}
 if(ouvert===p.id){const f=el('div','c57-saisie'),t=zone(500,'Répondre à '+(p.qui===u?'ton message':p.nom)),b=bouton('envoyer',()=>agir(b,()=>rpc('vacre_471_post_reply',{p_post:p.id,p_body:t.value.trim()})).then(ok=>{if(ok){brouillons.delete(p.id);ouvert=null;deplies.add(p.id);dessiner()}}),'s54-plein'),pret=()=>{b.disabled=!t.value.trim()};
  t.value=brouillons.get(p.id)||'';t.addEventListener('input',()=>{brouillons.set(p.id,t.value);pret()});pret();t.grandir();f.append(t,b);fil.append(f)}
 c.append(signature(p),el('p','c57-texte',p.texte),act);if(fil.childNodes.length)c.append(fil);a.append(tete(p),c);return a;
}
function demande(r,u){
 const a=el('article','c57-cherche'),t=el('div'),ai=Number(v23Inventory?.[r.carte]||0),mien=r.qui===u;t.append(signature(r),el('p','c57-texte',(mien?'Tu cherches ':'cherche ')+(r.nombre>1?r.nombre+' exemplaires de ':'')+beau(r.carte)+'.'));
 if(mien)t.append(retirer(()=>rpc('vacre_57_retirer',{p_genre:'demande',p_id:r.id}),'annuler ma demande','Demande annulée.'));
 else if(ai<r.nombre)t.append(el('p','s54-doux',ai?'Tu en as '+ai+', il en faut '+r.nombre+'.':'Tu ne l’as pas.'));
 else{let sur=0;const nom=r.nombre>1?'lui en donner '+r.nombre:'lui donner la mienne',b=bouton(nom,()=>{if(!sur){sur=1;b.textContent=ai===r.nombre?'il ne t’en restera plus, confirmer ?':'confirmer ?';setTimeout(()=>{sur=0;b.textContent=nom},3500);return}agir(b,async()=>{await rpc('vacre_community_gift',{p_request:r.id});await window.v23RefreshInventory?.()},'C’est envoyé à '+r.nom+'. Beau geste.')},'s54-plein');t.append(b,el('small','c57-reste','tu en as '+ai))}
 a.append(mini(r.carte,r.nombre),t);return a;
}

/* ---------- Entrées ---------- */
const visible=()=>document.body.dataset.v2Page==='assemblee';
const suite=window.v2Navigate;window.v2Navigate=function(p,...a){const r=suite.call(this,p,...a);if(visible()){if(p==='suggestions')montrer('vacres');else peindreNav();charger()}return r};
setInterval(()=>{if(visible()&&document.visibilityState==='visible'&&!occupe)charger()},25000);document.addEventListener('visibilitychange',()=>{if(visible()&&document.visibilityState==='visible')charger()});
supabaseClient.auth.onAuthStateChange(ev=>{if(ev==='SIGNED_OUT'||ev==='SIGNED_IN')setTimeout(()=>{const u=moi()?.id||'';if(u!==(page.dataset.u||'')){page.dataset.u=u;d=null;sign='';brouillons.clear();if(visible())charger()}},600)});
peindreNav();setTimeout(()=>{if(visible())charger()},1500);
})();
