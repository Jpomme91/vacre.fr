/* VACRE 5.2 — Profils : photo, vitrine, dernière connexion, onglets, modification, compte. */
(function(){
'use strict';
const $=id=>document.getElementById(id),fmt=n=>Number(n||0).toLocaleString('fr-FR',{maximumFractionDigits:0});
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const bouton=(x,f,c)=>{const b=el('button',c,x);b.type='button';b.onclick=f;return b};
const rpc=async(n,a={})=>{const {data,error}=await supabaseClient.rpc(n,a);if(error)throw error;return data};
const moi=()=>{try{return currentUser}catch(e){return null}};
const COUL={common:'#9aa5ad',rare:'#4a9ce8',epic:'#a56fe6',legendary:'#efb92f',mythic:'#e4505c',special:'#4fae86'};

/* ---------- Avatars : la photo, sinon un Vacre dessiné, toujours le même pour un même joueur ---------- */
const photos=new Map();
const pick=(l,n)=>l[n%l.length];
function vacreDe(id){
 let h=7;for(const c of String(id||'vacre'))h=(h*31+c.charCodeAt(0))>>>0;
 if(!window.v48Pet)return '';
 return window.v48Pet.creature({shape:pick(['rond','ovale','carre','triangle'],h>>>2),color:pick(['#f6c453','#8ec7e8','#a8cf7a','#ffabb8','#c9a7ea','#f2a65a'],h>>>5),eyes:pick(['ronds','endormis','joyeux','ronds'],h>>>9),hair:pick(['aucun','houppette','boucle','epi'],h>>>12),mustache:pick(['aucune','aucune','fine','bouclee'],h>>>15),beard:pick(['aucune','aucune','bouc'],h>>>18),equipped:[],fun:90});
}
async function chargerPhotos(ids){
 const l=[...new Set(ids)].filter(Boolean).slice(0,60);if(!l.length||!moi())return;
 try{const d=await rpc('vacre_52_photos_get',{p_users:l});for(const i of l)photos.delete(i);for(const p of d||[])photos.set(p.user_id,p.image)}catch(e){console.warn('Photos :',e.message)}
}
function avatar(id){const a=el('div','p52-photo'),p=photos.get(id);
 if(p){const i=el('img');i.alt='';i.src='data:image/jpeg;base64,'+p;a.append(i)}else a.innerHTML=vacreDe(id);return a}

/* ---------- Dernière connexion ---------- */
function vuIlYA(a){
 if(!a||a.hidden)return a?.hidden?'Dernière connexion masquée':'';
 if(a.is_online)return 'En ligne';if(!a.last_seen_at)return 'Jamais vu en ligne';
 const m=Math.max(1,Math.round((Date.now()-new Date(a.last_seen_at))/6e4)),s=(n,x)=>n+' '+x+(n>1?'s':'');
 return 'Vu il y a '+(m<60?s(m,'minute'):m<1440?s(Math.round(m/60),'heure'):m<43200?s(Math.round(m/1440),'jour'):Math.round(m/43200)+' mois');
}
const rang=(o,t)=>{const p=t?100*o/t:0,l=window.v32Rangs||[];return [...l].reverse().find(x=>p+1e-9>=x.pct)||l[0]||{name:''}};

/* ---------- Une carte comme dans la collection ---------- */
function carte(nom){
 const c=(typeof cards!=='undefined'&&cards.find(x=>x.name===nom))||{symbol:'',rarity:'common'},e=el('div','p52-carte');
 e.style.setProperty('--c',COUL[c.rarity]||COUL.common);
 const s=el('b',null,c.symbol),n=el('span',null,typeof vacreBotDisplayName==='function'?vacreBotDisplayName(nom):nom);
 e.append(s,n,el('small',null,typeof rarityText==='function'?rarityText(c.rarity).toLowerCase():''));return e;
}
/* Le Vacre favori passe devant les trois cartes. */
function favori(nom,propre){
 const f=el('div','v77-favori');if(nom){const c=carte(nom);c.insertAdjacentHTML('afterbegin',window.v77Coeur||'');f.append(el('h4',null,propre?'Mon Vacre favori':'Son Vacre favori'),c)}
 else if(propre){const b=bouton('choisir mon Vacre favori',()=>v2Navigate('collection'),'p52-lien');f.append(b)}return f}
function vitrine(noms,propre,aime){
 const tout=el('div');if(aime||propre)tout.append(favori(aime,propre));if(aime&&noms?.length)tout.append(el('h4','v77-titre',propre?'Ma vitrine':'Sa vitrine'));
 const v=el('div','p52-vitrine');tout.append(v);for(const n of (noms||[]).slice(0,3))v.append(carte(n));
 if(!noms?.length)v.append(el('p','p52-doux',propre?'Choisis trois cartes à montrer dans « modifier mon profil ».':'Ce joueur n’a pas encore choisi ses cartes.'));
 return tout;
}
function entete(id,p,o){
 const h=el('header','p52-tete'),t=el('div','p52-qui'),n=el('h3',null,p.username||'Vacre');
 t.append(n);if(o.rank)t.append(el('p','p52-rang',o.rank));
 if(o.vu){const v=el('p','p52-vu',o.vu);if(o.vu==='En ligne')v.classList.add('la');t.append(v)}
 if(p.bio)t.append(el('p','p52-bio',p.bio));
 h.append(avatar(id),t);return h;
}

/* ---------- Mon profil ---------- */
let ouvert='vitrine',tour=0;const reserve=el('div');reserve.hidden=true;reserve.style.display='none';document.body.append(reserve);
async function mien(){
 const root=$('vp-profile-body'),u=moi();if(!root)return;const t=++tour;
 const [act,rk,niv,w,tx]=await Promise.all([
  rpc('vacre_361_profile_activity',{p_user:u.id}).catch(()=>null),rpc('vacre_32_my_rank').catch(()=>null),
  (typeof v38State!=='undefined'&&v38State.data)?v38State.data:rpc('vacre_38_overview').catch(()=>null),
  supabaseClient.from('vacre_market_wallets').select('uracoin,owned_vacre').eq('user_id',u.id).maybeSingle(),
  supabaseClient.rpc('vacre_52_market_historique'),
  chargerPhotos([u.id])]);
 if(t!==tour||moi()?.id!==u.id)return;
 const deck=$('v41-deck-root'),anniv=$('v43-birthday');reserve.append(...[deck,anniv].filter(Boolean));
 root.replaceChildren();
 const o=rk?Number(rk.owned):0,tot=rk?Number(rk.total):0,p={username:currentProfile?.username,bio:vpOwn?.bio};
 const tete=entete(u.id,p,{rank:rk?rang(o,tot).name:'',vu:vpOwn?.show_last_seen===false?'Dernière connexion masquée aux autres':act?.is_online?'En ligne':vuIlYA(act)});
 tete.append(bouton('modifier mon profil',()=>montrer('modifier'),'p52-modif'));root.append(tete);
 const ch=el('dl','p52-chiffres');for(const [k,v] of [['Collection',o+' sur '+tot],['Niveau',niv?.level?.level||1],['Urabucks',fmt(Math.floor(w.data?.uracoin||0))],['Depuis',currentProfile?.created_at?new Date(currentProfile.created_at).toLocaleDateString('fr-FR',{month:'long',year:'numeric'}):'']]){const d=el('div');d.append(el('dt',null,k),el('dd',null,v));ch.append(d)}
 root.append(ch);
 const nav=el('div','p52-onglets');nav.setAttribute('role','tablist');root.append(nav);const vues={};
 for(const [k,nom] of [['vitrine','vitrine'],['deck','deck'],['boutique','boutique'],['historique','historique'],['modifier','modifier']]){
  const b=bouton(nom,()=>montrer(k));b.setAttribute('role','tab');b.dataset.k=k;nav.append(b);const v=el('section','p52-vue');v.setAttribute('role','tabpanel');v.hidden=true;root.append(v);vues[k]=v;
 }
 function montrer(k){ouvert=k;for(const b of nav.children)b.setAttribute('aria-selected',String(b.dataset.k===k));for(const x in vues)vues[x].hidden=x!==k;if(k==='modifier'&&!vues.modifier.dataset.pret){vues.modifier.dataset.pret='1';modifier(vues.modifier,anniv)}}
 vues.vitrine.append(vitrine(vpOwn?.featured_cards,true,vpOwn?.favori));
 if(deck){vues.deck.append(deck);window.v41Render?.()}
 window.v33Mount?.(vues.boutique,u.id,true);
 historique(vues.historique,tx);
 montrer(vues[ouvert]?ouvert:'vitrine');
}
function historique(v,r){
 const l=r.data||[];if(r.error||!l.length){v.append(el('p','p52-doux',r.error?'Historique indisponible : '+r.error.message:'Aucun achat ni vente sur le Market pour l’instant.'));return}
 const d=el('div','p52-defile'),t=el('table'),h=el('tr');for(const x of ['Date','Opération','Total'])h.append(el('th',null,x));t.append(h);
 for(const x of l){const tr=el('tr');for(const c of [new Date(x.created_at).toLocaleDateString('fr-FR',{day:'numeric',month:'short'}),(x.side==='buy'?'Achat de ':'Vente de ')+(x.quantity??'Vacres'),vpMoney(x.total)+' U'])tr.append(el('td',null,c));t.append(tr)}
 d.append(t);v.append(d);
}

/* ---------- Modifier : photo, bio, cartes, vie privée ---------- */
function modifier(v,anniv){
 const u=moi(),msg=el('p','p52-msg');msg.setAttribute('role','status');
 const ph=el('div','p52-changer'),cad=el('div');cad.append(avatar(u.id));
 const f=el('input');f.type='file';f.accept='image/*';f.hidden=true;f.id='p52-fichier';
 const cote=el('div'),suppr=bouton('retirer ma photo',async()=>{try{await rpc('vacre_52_photo_set',{p_image:null});photos.delete(u.id);mien()}catch(e){msg.textContent=e.message}},'p52-lien');suppr.hidden=!photos.has(u.id);
 cote.append(bouton('choisir une photo',()=>f.click(),'p52-plein'),suppr,el('p','p52-doux','Depuis ta galerie. Elle est visible par les joueurs connectés, et réservée aux 15 ans et plus.'),f);ph.append(cad,cote);
 f.onchange=()=>{const x=f.files[0];f.value='';if(x)recadrer(x,async img=>{await rpc('vacre_52_photo_set',{p_image:img});photos.set(u.id,img);mien()})};
 const bio=el('textarea');bio.rows=4;bio.maxLength=2000;bio.value=vpOwn?.bio||'';bio.id='p52-bio';const lb=el('label',null,'Ta bio');lb.htmlFor='p52-bio';
 const noms=Object.keys(v23Inventory||{}).filter(n=>v23Inventory[n]>0).sort((a,b)=>a.localeCompare(b,'fr')),sel=[],trio=el('div','p52-trio');
 for(let i=0;i<3;i++){const s=el('select');s.setAttribute('aria-label','Carte de vitrine '+(i+1));s.append(new Option('aucune carte',''));for(const n of noms)s.append(new Option(n,n));s.value=(vpOwn?.featured_cards||[])[i]||'';sel.push(s);trio.append(s)}
 const coche=(x,d,on)=>{const l=el('label','p52-coche'),c=el('input'),s=el('span');c.type='checkbox';c.checked=on;s.append(el('strong',null,x),el('small',null,d));l.append(c,s);return [l,c]};
 const [l1,pub]=coche('Profil visible par les autres','Sinon, seul toi peux le voir.',vpOwn?.is_public!==false),[l2,vu]=coche('Montrer ma dernière connexion','Les autres voient si tu es en ligne.',vpOwn?.show_last_seen!==false);
 const ok=bouton('enregistrer',async()=>{
  const c=sel.map(x=>x.value).filter(Boolean);if(new Set(c).size!==c.length){msg.textContent='Choisis trois cartes différentes.';return}
  ok.disabled=true;const d={user_id:u.id,is_public:pub.checked,show_last_seen:vu.checked,bio:bio.value,avatar:vpOwn?.avatar||'✦',featured_cards:c};
  const {error}=await supabaseClient.from('vacre_profile_settings').upsert(d,{onConflict:'user_id'});ok.disabled=false;
  if(error){msg.textContent='Pas enregistré : '+error.message;return}vpOwn={...vpOwn,...d};ouvert='vitrine';mien();
 },'p52-plein');
 v.append(ph,lb,bio,el('h4',null,'Les trois cartes de ta vitrine'),trio,l1,l2,ok,msg);if(anniv)v.append(anniv);
}

/* L'iPhone glisse un bloc Exif même dans une image redessinée, et le serveur le refuse. On ne garde que l'image et ses couleurs. */
function sansInfos(b64){
 const o=Uint8Array.from(atob(b64),c=>c.charCodeAt(0));if(o[0]!==255||o[1]!==216)return b64;
 const garde=[o.subarray(0,2)];let i=2;
 while(i+4<=o.length&&o[i]===255&&o[i+1]!==218){const t=o[i+1],n=2+o[i+2]*256+o[i+3];if(!((t>=225&&t<=239&&t!==226&&t!==238)||t===254))garde.push(o.subarray(i,i+n));i+=n}
 garde.push(o.subarray(i));let r='';for(const g of garde)for(let k=0;k<g.length;k+=8192)r+=String.fromCharCode(...g.subarray(k,k+8192));return btoa(r);
}

/* ---------- Recadrage : glisser et zoomer dans le rond. L'image est redessinée, donc sans lieu ni date. ---------- */
async function recadrer(fichier,envoyer){
 const url=URL.createObjectURL(fichier),im=new Image();
 const d=el('dialog','p52-cadre'),c=el('canvas'),z=el('input'),m=el('p','p52-msg'),T=280;c.width=c.height=T*2;z.type='range';z.min='1';z.max='4';z.step='.01';z.value='1';z.setAttribute('aria-label','Zoom');m.setAttribute('role','status');
 const fin=()=>{URL.revokeObjectURL(url);d.close();d.remove()};
 const ok=bouton('utiliser cette photo',async()=>{ok.disabled=true;m.textContent='Envoi…';const s=document.createElement('canvas');s.width=s.height=320;dessine(s.getContext('2d'),320);let q=.86,b;do{b=sansInfos(s.toDataURL('image/jpeg',q).split(',')[1]);q-=.12}while(b.length>88000&&q>.2);try{await envoyer(b);fin()}catch(e){m.textContent=e.message;ok.disabled=false}},'p52-plein');
 const pied=el('div','p52-pied');pied.append(bouton('annuler',fin),ok);d.append(el('h3',null,'Place ta photo'),c,z,m,pied);
 let x=0,y=0;const g=c.getContext('2d'),borne=()=>{const k=Math.max(1/im.width,1/im.height)*z.value,w=(im.width*k-1)/2,h=(im.height*k-1)/2;x=Math.min(w,Math.max(-w,x));y=Math.min(h,Math.max(-h,y));return k};
 function dessine(g,S){const k=borne();g.fillStyle='#fff';g.fillRect(0,0,S,S);g.imageSmoothingQuality='high';g.drawImage(im,S*(.5+x-im.width*k/2),S*(.5+y-im.height*k/2),im.width*k*S,im.height*k*S)}
 const voir=()=>dessine(g,T*2);z.oninput=voir;
 c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);let px=e.clientX,py=e.clientY;c.onpointermove=e=>{const r=c.clientWidth;x+=(e.clientX-px)/r;y+=(e.clientY-py)/r;px=e.clientX;py=e.clientY;voir()}};c.onpointerup=c.onpointercancel=()=>{c.onpointermove=null};
 d.addEventListener('cancel',e=>{e.preventDefault();fin()});
 im.onload=()=>{$('profil').append(d);d.showModal();voir()};im.onerror=()=>{URL.revokeObjectURL(url);const p=document.querySelector('#profil .p52-msg');if(p)p.textContent='Cette image ne s’ouvre pas. Essaie avec une photo JPEG ou PNG.'};im.src=url;
}

/* ---------- Profil d'un autre joueur : les morceaux, assemblés par l'onglet social ---------- */
window.v52Fiche=async(id,nom)=>{
 const [p,act,rk]=await Promise.all([rpc('vacre_profile_view_v28',{p_user:id}),rpc('vacre_361_profile_activity',{p_user:id}).catch(()=>null),rpc('vacre_32_public_rank',{p_user:id}).catch(()=>null),chargerPhotos([id])]);
 if(!p)return {};
 const f={tete:entete(id,p,{rank:rk?rang(Number(rk.owned),Number(rk.total)).name+', '+rk.owned+' cartes sur '+rk.total:'',vu:vuIlYA(act)}),vitrine:vitrine(p.featured_cards,false,p.favori)};
 if(photos.has(id)){const s=bouton('signaler cette photo',async()=>{s.disabled=true;try{await rpc('vacre_52_photo_report',{p_user:id});s.textContent='photo signalée, merci'}catch(e){s.textContent=e.message}},'s54-lien');f.signaler=s}
 return f;
};

/* ---------- Réglages : mes données, suppression, modération ---------- */
async function reglages(){
 const root=$('vp-settings-body');if(!root||!moi())return;$('p52-compte')?.remove();$('p52-modo')?.remove();
 const b=el('div','vp-card v31-panel');b.id='p52-compte';const msg=el('p','p52-msg');msg.setAttribute('role','status');
 b.append(el('h3',null,'Mes données'),el('p','vp-muted','Récupère une copie de tout ce que VACRE garde sur toi, ou efface ton compte pour de bon.'));
 const l=el('div','p52-pied');
 l.append(bouton('télécharger mes données',async()=>{msg.textContent='Préparation…';try{const d=await rpc('vacre_52_mes_donnees'),a=el('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(d,null,1)],{type:'application/json'}));a.download='vacre-mes-donnees.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);msg.textContent='Fichier prêt.'}catch(e){msg.textContent=e.message}}));
 const zone=el('div','p52-fin');zone.hidden=true;const n=el('input');n.setAttribute('aria-label','Ton pseudo');n.placeholder=currentProfile?.username||'';n.autocomplete='off';
 const oui=bouton('effacer définitivement',async()=>{oui.disabled=true;try{await rpc('vacre_52_supprimer_compte',{p_pseudo:n.value});await supabaseClient.auth.signOut({scope:'local'}).catch(()=>{});activateGuest();v2Navigate('accueil')}catch(e){msg.textContent=e.message;oui.disabled=false}},'p52-danger');
 zone.append(el('p',null,'Ton compte, tes cartes, tes urabucks et tes messages seront effacés tout de suite, sans retour possible. Pour confirmer, écris ton pseudo.'),n,oui);
 l.append(bouton('supprimer mon compte',()=>{zone.hidden=!zone.hidden;if(!zone.hidden)n.focus()},'p52-danger'));b.append(l,zone,msg);root.append(b);
 const m=await rpc('vacre_52_moderation').catch(()=>null);if(!m?.admin)return;
 const c=el('div','vp-card v31-panel');c.id='p52-modo';c.append(el('h3',null,'Signalements'));
 const ligne=(x,k)=>{const r=el('div','p52-signal'),t=el('div');if(k==='photo'){const i=el('img');i.alt='Photo de '+x.username;i.src='data:image/jpeg;base64,'+x.image;r.append(i)}t.append(el('strong',null,x.username||'Joueur'),el('p',null,(x.body?x.body+' — ':'')+x.reports+' signalement'+(x.reports>1?'s':'')));const agir=r2=>async()=>{try{await rpc('vacre_52_moderate',{p_kind:k,p_id:String(x.id),p_remove:r2});r.remove()}catch(e){t.append(el('p',null,e.message))}};r.append(t,bouton('garder',agir(false)),bouton('retirer',agir(true),'p52-danger'));return r};
 for(const x of m.photos)c.append(ligne(x,'photo'));for(const x of m.posts)c.append(ligne(x,'post'));if(!m.photos.length&&!m.posts.length)c.append(el('p','vp-muted','Rien à vérifier.'));root.append(c);
}

window.vpRenderOwn=async()=>{if(moi())await mien()};window.v38ProfileUpdate=()=>{};
const vieux=window.vpRenderSettings;window.vpRenderSettings=function(...a){const r=vieux.apply(this,a);const ed=$('v31-profile-editor'),premier=$('vp-settings-body')?.querySelector('.vp-card button');if(ed)ed.remove();if(premier){premier.textContent='modifier mon profil';premier.onclick=()=>{ouvert='modifier';v2Navigate('profil')}}reglages();return r};
window.v52Avatar=avatar;window.v52Photos=chargerPhotos;
})();
