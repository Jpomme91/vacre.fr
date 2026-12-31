/* VACRE 7.5 — Le deck de combat : le deck en haut, toute la collection en dessous, on touche une carte pour l'y mettre. */
(function(){
'use strict';
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const RAR={common:['commune',2],rare:['rare',7],epic:['épique',12],legendary:['légendaire',17],mythic:['mythique',23]},ORDRE=['mythic','legendary','epic','rare','common'];
const racine=()=>document.getElementById('v41-deck-root'),info=n=>cards.find(c=>c.name===n);
const niv=n=>vacreNiv.de(n),force=c=>(RAR[c.rarity]?.[1]||0)+vacreNiv.degats(niv(c.name)),stock=n=>Number(v23Inventory?.[n]||0);
/* On garde toujours un exemplaire si on peut : chaque attaque en consomme un. */
const combien=n=>Math.max(1,Math.min(10,stock(n)-1));
let deck=[],publique=false,rarete='',cherche='',choisie=null,ouverte=null,charge=false,file=Promise.resolve(),V=null;

function carte(c,o={}){ // une carte, partout pareille : deck, collection, combat
 const b=el('button','v75-carte');b.type='button';b.dataset.r=c.rarity;b.dataset.n=niv(c.name);if([...String(c.symbol)].length>2)b.dataset.long='';
 const f=el('span','face');f.append(el('i',null,c.symbol),el('em',null,'niv. '+niv(c.name)));b.append(f);if(o.n!=null)b.append(el('span','nb','×'+o.n));
 b.append(el('b',null,c.name),el('small',null,force(c)+' dégâts'));b.setAttribute('aria-label',c.name+', '+RAR[c.rarity][0]+', niveau '+niv(c.name)+', '+force(c)+' dégâts'+(o.n!=null?', '+o.n+' exemplaire'+(o.n>1?'s':''):''));return b}
window.v75Carte=carte;window.v75Force=force;

function garder(){ // enregistre tout le deck d'un coup ; en cas de refus on recharge le vrai
 const p=deck.map((d,i)=>d&&{slot:i+1,name:d.name,amount:d.amount}).filter(Boolean);
 file=file.then(async()=>{const {error}=await supabaseClient.rpc('vacre_75_deck',{p_deck:p});if(error)throw error;dire('Deck enregistré.')}).catch(async e=>{dire('Pas enregistré : '+e.message);await lire();peindre()});
}
const dire=t=>{if(V)V.dit.textContent=t};
async function lire(){const [{data,error}]=await Promise.all([supabaseClient.rpc('vacre_41_get_deck'),v37FetchLevels()]);if(error)throw error;deck=[null,null,null,null,null];for(const c of data.cards||[])if(info(c.name)&&c.slot>=1&&c.slot<=5)deck[c.slot-1]={name:c.name,amount:c.amount};publique=!!data.public}
function mettre(n,i){deck[i]={name:n,amount:combien(n)};choisie=null;ouverte=null;garder();peindre();V.cases.children[i]?.animate?.([{transform:'scale(.8)'},{transform:'scale(1.06)'},{transform:'none'}],{duration:260,easing:'ease-out'})}
function toucher(n){const i=deck.findIndex(d=>d?.name===n);if(i>=0){ouverte=ouverte===i?null:i;choisie=null;peindre();return}const v=deck.indexOf(null);if(v>=0){mettre(n,v);return}choisie=choisie===n?null:n;ouverte=null;peindre()}
function meilleures(){ // les plus fortes, d'abord celles qu'on a en double pour ne pas perdre la dernière
 const L=cards.filter(c=>RAR[c.rarity]&&stock(c.name)>0).sort((a,b)=>(stock(b.name)>1)-(stock(a.name)>1)||force(b)-force(a)||stock(b.name)-stock(a.name)).slice(0,5);
 return [0,1,2,3,4].map(i=>L[i]?{name:L[i].name,amount:combien(L[i].name)}:null)}
function auto(){deck=meilleures();choisie=ouverte=null;garder();peindre()}

function monter(){
 const R=racine();R.className='v75-deck';R.replaceChildren();V={};
 const h=el('div','v75-dtete');h.append(el('h3',null,'mon deck'));const a=el('button','v75-auto','remplir tout seul');a.type='button';a.onclick=auto;h.append(a);
 const fixe=el('div','v75-dfixe');V.cases=el('div','v75-cases');V.regle=el('div','v75-reglage');fixe.append(V.cases,V.regle);
 V.dit=el('p','v75-dit');V.dit.setAttribute('role','status');
 const f=el('div','v75-filtres'),q=el('input');q.type='search';q.placeholder='chercher';q.setAttribute('aria-label','Chercher une carte');q.oninput=()=>{cherche=q.value.trim().toLocaleLowerCase('fr');grille()};
 const s=el('select');s.setAttribute('aria-label','Rareté');for(const [v,t] of [['','toutes'],...ORDRE.map(r=>[r,RAR[r][0]+'s'])]){const o=el('option',null,t);o.value=v;s.append(o)}s.onchange=()=>{rarete=s.value;grille()};f.append(q,s);q.value=cherche;s.value=rarete;
 V.grille=el('div','v75-grille');
 const l=el('label','v75-public'),k=el('input');k.type='checkbox';k.checked=publique;k.onchange=async()=>{k.disabled=true;try{const {error}=await supabaseClient.rpc('vacre_41_set_visibility',{p_public:k.checked});if(error)throw error;publique=k.checked;dire(publique?'Ton deck est visible sur ton profil.':'Ton deck est caché.')}catch(e){k.checked=!k.checked;dire('Erreur : '+e.message)}finally{k.disabled=false}};l.append(k,el('span',null,'montrer mon deck aux autres joueurs'));
 R.append(h,fixe,V.dit,f,V.grille,l);
}
function peindre(){
 if(!V)return;const C=V.cases;C.replaceChildren();C.classList.toggle('remplace',!!choisie);
 deck.forEach((d,i)=>{let b;if(d){b=carte(info(d.name),{n:Math.min(d.amount,Math.max(0,stock(d.name)))});if(!stock(d.name))b.classList.add('vide');b.setAttribute('aria-pressed',String(ouverte===i));b.onclick=()=>{if(choisie)mettre(choisie,i);else{ouverte=ouverte===i?null:i;peindre()}}}else{b=el('button','v75-carte libre');b.type='button';b.append(el('span','face','+'));b.setAttribute('aria-label','Case '+(i+1)+' libre');b.onclick=()=>{V.grille.scrollIntoView({block:'center',behavior:'smooth'})}}C.append(b)});
 const g=V.regle;g.replaceChildren();
 if(choisie)g.append(el('p',null,'Touche la carte à remplacer par '+choisie+'.'),bt('annuler',()=>{choisie=null;peindre()}));
 else if(ouverte!=null&&deck[ouverte]){const d=deck[ouverte],max=Math.min(10,Math.max(1,stock(d.name))),n=el('div','v75-nb');const m=bt('−',()=>{d.amount--;garder();peindre()},'Un exemplaire de moins'),p=bt('+',()=>{d.amount++;garder();peindre()},'Un exemplaire de plus');m.disabled=d.amount<=1;p.disabled=d.amount>=max;n.append(m,el('b',null,d.amount+' à jouer'),p);const i=ouverte;g.append(el('p',null,d.name+', tu en as '+stock(d.name)),n,bt('retirer',()=>{deck[i]=null;ouverte=null;garder();peindre()}))}
 else{const n=deck.filter(Boolean).length;g.append(el('p',null,n?n===5?'Touche une carte du deck pour la régler ou la retirer.':'Encore '+(5-n)+' case'+(5-n>1?'s':'')+' : touche une carte en dessous.':'Touche une carte en dessous pour la mettre dans ton deck.'))}
 grille();
}
function bt(t,f,a){const b=el('button',null,t);b.type='button';b.onclick=f;if(a)b.setAttribute('aria-label',a);return b}
function grille(){
 const L=cards.filter(c=>RAR[c.rarity]&&stock(c.name)>0&&(!rarete||c.rarity===rarete)&&(!cherche||c.name.toLocaleLowerCase('fr').includes(cherche))).sort((a,b)=>force(b)-force(a)||a.name.localeCompare(b.name,'fr'));
 const F=document.createDocumentFragment();for(const c of L){const b=carte(c,{n:stock(c.name)}),d=deck.some(x=>x?.name===c.name);b.classList.toggle('pris',d);b.classList.toggle('choisie',choisie===c.name);b.setAttribute('aria-pressed',String(d||choisie===c.name));b.onclick=()=>toucher(c.name);F.append(b)}
 V.grille.replaceChildren(F);if(!L.length)V.grille.append(el('p',null,cherche||rarete?'Aucune carte ne correspond.':'Ouvre des boosters pour avoir des cartes à mettre ici.'));
}
window.v41Render=async function(){
 const R=racine();if(!R||!currentUser||charge)return;charge=true;
 try{await Promise.all([v23RefreshInventory(),file]);await lire();monter();peindre()}catch(e){V=null;R.className='v75-deck';R.textContent='Deck indisponible : '+e.message}finally{charge=false}
};

/* Pour le combat : remplit le deck sans ouvrir le profil */
window.v75DeckAuto=async()=>{await v23RefreshInventory();await file;await lire();const L=meilleures();deck=L;garder();await file;if(V)peindre()};
})();
