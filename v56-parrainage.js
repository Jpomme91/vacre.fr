/* VACRE 5.6 — Parrainage : un ticket à partager, et un God Pack de 15 cartes pour chacun quand le filleul a vraiment joué. */
(function(){
'use strict';
const root=document.getElementById('p56');if(!root)return;
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e},bouton=(x,f,c)=>{const b=el('button',c,x);b.type='button';b.onclick=f;return b};
const moi=()=>{try{return currentUser}catch(e){return null}},rpc=async(n,a={})=>{const {data,error}=await supabaseClient.rpc(n,a);if(error)throw error;return data};
const lire=k=>{try{return localStorage.getItem(k)}catch(e){return null}},ecrire=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){}};
const propre=x=>{const c=String(x||'').trim().toUpperCase();return /^[A-Z2-9]{6}$/.test(c)?c:''};

/* ---------- Arrivée par un lien d'invitation : vacre.fr/?p=CODE ---------- */
const champ=document.getElementById('signup-parrain');
{const u=new URL(location.href),c=propre(u.searchParams.get('p'));if(u.searchParams.has('p')){u.searchParams.delete('p');history.replaceState(history.state,'',u.pathname+u.search+u.hash)}if(c)ecrire('vacre-parrain',c)}
let invite=propre(lire('vacre-parrain'));if(champ&&invite)champ.value=invite;
window.v56Code=()=>{const c=propre(champ?.value);return c?{parrain:c}:null};
const mot=el('section','p56-invite');mot.hidden=true;
mot.append(el('p',null,'Un ami t’a invité. Inscris-toi, joue un peu, et vous gagnez chacun 15 cartes légendaires et mythiques.'),bouton('créer mon compte',()=>{toggleAccount(true);showAccountForm('signup')},'s54-plein'));
document.querySelector('#ouvrir .open-inner')?.before(mot);

/* ---------- Première connexion : le code donné à l'inscription est enregistré ---------- */
async function rattacher(u){
 const c=propre(u.user_metadata?.parrain)||propre(lire('vacre-parrain')),k='vacre-parrain-'+u.id;if(!c||lire(k))return;
 try{const e=await rpc('vacre_56_etat');if(!e?.peut_rejoindre){ecrire(k,'1');ecrire('vacre-parrain',null);return}
  await rpc('vacre_56_rejoindre',{p_code:c});ecrire(k,'1');ecrire('vacre-parrain',null)}
 catch(e){if(e.code==='P0001'){ecrire(k,'1');ecrire('vacre-parrain',null)}else console.warn('Parrainage :',e.message)}
}

/* ---------- Le ticket ---------- */
const ticket=code=>`<svg viewBox="0 0 520 210" role="img" aria-label="Ticket de parrainage, code ${code.split('').join(' ')}"><path d="M20 6H500a14 14 0 0 1 14 14V78a27 27 0 0 0 0 54v58a14 14 0 0 1-14 14H20A14 14 0 0 1 6 190V132a27 27 0 0 0 0-54V20A14 14 0 0 1 20 6Z" fill="var(--jaune)" stroke="#25282a" stroke-width="5"/><path d="M386 18V192" stroke="#25282a" stroke-width="4" stroke-dasharray="2 13" stroke-linecap="round"/><text x="44" y="62" class="p56-t1">vacre.</text><text x="44" y="136" class="p56-t2" textLength="304" lengthAdjust="spacingAndGlyphs">${code}</text><text x="44" y="176" class="p56-t3">15 cartes pour toi, 15 pour ton ami</text><g transform="translate(450 105) rotate(-8)" stroke="#25282a" stroke-width="4" stroke-linejoin="round"><path d="M-30-42 -20-50-10-42 0-50 10-42 20-50 30-42 34 42 24 50 14 42 4 50-6 42-16 50-26 42-34 48Z" fill="#25282a"/><path d="M-14-14 0 18 14-14" fill="none" stroke="#f3da63" stroke-width="8" stroke-linecap="round"/></g></svg>`;
const barre=(x)=>{const d=el('div','p56-avance');for(const [n,max,t] of [[x.boosters,20,'boosters'],[x.jours,3,'jours']]){const l=el('div');l.append(el('small',null,n+' / '+max+' '+t));const b=el('i');b.style.setProperty('--p',n/max*100+'%');l.append(b);d.append(l)}return d};
let sign='',occupe=false,tour=0;
async function charger(force){
 const u=moi(),t=++tour;if(!u){sign='';root.replaceChildren();return}
 let e;try{e=await rpc('vacre_56_etat')}catch(x){return}if(!e?.code||t!==tour||moi()?.id!==u.id)return;const s=JSON.stringify(e);if(s===sign&&!force)return;sign=s;
 await window.v52Photos?.([...e.filleuls.map(x=>x.id),...(e.parrain?[e.parrain.id]:[])]);if(t!==tour)return;
 const prets=[...e.filleuls.filter(x=>x.valide&&!x.ouvert).map(x=>({f:x.id,nom:x.nom,texte:'a bien joué grâce à toi. Ton God Pack est prêt.',av:x.id}))];if(e.parrain?.valide&&!e.parrain.ouvert)prets.unshift({f:u.id,nom:e.parrain.nom,texte:'t’a parrainé, et tu as bien joué. Ton God Pack est prêt.',av:e.parrain.id});
 root.replaceChildren();root.classList.toggle('pret',!!prets.length);
 for(const p of prets){const l=el('div','p56-pret'),x=el('p');x.append(el('strong',null,p.nom),' '+p.texte);l.append(window.v52Avatar?.(p.av)||el('div'),x,bouton('ouvrir le God Pack',ev=>ouvrir(p,ev.currentTarget),'s54-plein'));root.append(l)}
 const lien='https://vacre.fr/?p='+e.code,g=el('div','p56-grille'),tk=el('div','p56-ticket'),d=el('div'),dit=el('p','s54-doux');dit.setAttribute('role','status');tk.innerHTML=ticket(e.code);
 const act=el('div','p56-actions');
 if(navigator.share)act.append(bouton('envoyer l’invitation',()=>navigator.share({title:'VACRE',text:'Viens collectionner des Vacres. Avec mon lien, on gagne chacun 15 cartes légendaires et mythiques.',url:lien}).catch(()=>{}),'s54-plein'));
 act.append(bouton('copier le lien',async()=>{try{await navigator.clipboard.writeText(lien);dit.textContent='Lien copié.'}catch(x){dit.textContent=lien}},navigator.share?'':'s54-plein'));
 d.append(el('h3',null,'Invite un ami'),el('p',null,'Il s’inscrit avec ton lien ou ton code. Quand il a ouvert 20 boosters, sur 3 jours différents, vous gagnez chacun un God Pack : 7 légendaires, 7 mythiques et une carte surprise.'),act,dit);
 g.append(tk,d);root.append(g);
 if(e.peut_rejoindre){const f=el('form','p56-code'),i=el('input'),m=el('p','s54-doux');m.setAttribute('role','status');i.maxLength=6;i.placeholder='Code d’un ami';i.setAttribute('aria-label','Code de parrainage d’un ami');i.autocomplete='off';i.autocapitalize='characters';const b=bouton('valider');b.type='submit';f.append(i,b,m);f.onsubmit=async ev=>{ev.preventDefault();if(!propre(i.value)){m.textContent='Un code fait 6 caractères.';return}b.disabled=true;try{await rpc('vacre_56_rejoindre',{p_code:i.value});await charger(true)}catch(x){m.textContent=x.message;b.disabled=false}};root.append(f)}
 const suivi=e.filleuls.filter(x=>!(x.valide&&!x.ouvert));
 if(e.parrain&&!e.parrain.valide){const l=el('div','p56-moi'),x=el('p');x.append('Parrainé par ',el('strong',null,e.parrain.nom),'. Ton God Pack arrive.');l.append(x,barre(e.parrain));root.append(l)}
 if(suivi.length){root.append(el('h4',null,suivi.length>1?'Tes filleuls':'Ton filleul'));const l=el('ul');for(const x of suivi){const li=el('li'),n=el('strong',null,x.nom);li.append(window.v52Avatar?.(x.id)||el('div'),n,x.ouvert?el('small',null,'God Pack ouvert'):barre(x));l.append(li)}root.append(l)}
}
async function ouvrir(p,b){
 if(occupe)return;occupe=true;b.disabled=true;
 try{
  window.v243PreCounts={...v23Inventory};window.v23PreviouslyOwned=new Set(Object.keys(v23Inventory).filter(n=>v23Inventory[n]>0));
  const d=await rpc('vacre_56_ouvrir',{p_filleul:p.f}),l=d.cards.map(c=>cards.find(x=>x.name===c.name)||c);if(Array.isArray(d.collection))collection=d.collection;
  scrollTo({top:0,behavior:'instant'});await window.v54Scene('LE GOD PACK DE PARRAINAGE',l);await v23RefreshInventory();window.v28Completion?.();
 }catch(e){const m=el('p','s54-doux',e.message);b.after(m)}finally{occupe=false;b.disabled=false;charger(true);window.v243RefreshBadges?.()}
}
const nav=window.v2Navigate;window.v2Navigate=function(p,...a){const r=nav.call(this,p,...a);if(document.body.dataset.v2Page==='amis')charger();return r};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&document.body.dataset.v2Page==='amis')charger()});
supabaseClient.auth.onAuthStateChange((ev,ses)=>{if(ev==='INITIAL_SESSION'||ev==='SIGNED_IN'||ev==='SIGNED_OUT')setTimeout(async()=>{const u=ses?.user;mot.hidden=!!u||!invite;if(u)await rattacher(u);if(document.body.dataset.v2Page==='amis')charger()},900)});
})();
