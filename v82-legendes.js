/* Les légendes des Vacres : lues par tous dans la fiche d'une carte, écrites par les modérateurs depuis la fiche ou l'onglet modération. Le serveur vérifie les droits (vacre_82_legende). */
(function(){
'use strict';
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e},moi=()=>{try{return currentUser}catch(e){return null}},beau=n=>typeof vacreBotDisplayName==='function'?vacreBotDisplayName(n):n,MAX=600;
const RAR=[['common','communes'],['rare','rares'],['epic','épiques'],['legendary','légendaires'],['mythic','mythiques'],['special','spéciales']],COUL={common:'#9aa5ad',rare:'#4a9ce8',epic:'#ac70f0',legendary:'#efb92f',mythic:'#e4505c',special:'#3aa893'};
let L={},modo=false,quand=0,qui,enCours=null;const brouillons=new Map();
function lire(force){const id=moi()?.id||null;if(id!==qui){qui=id;quand=0;modo=false}if(enCours)return enCours;if(!force&&Date.now()-quand<60000)return Promise.resolve();
 return enCours=supabaseClient.rpc('vacre_82_legendes').then(({data,error})=>{if(error)throw error;if((moi()?.id||null)===id){L=data.legendes||{};modo=!!data.modo;quand=Date.now()}}).catch(()=>{}).finally(()=>{enCours=null})}
async function garder(nom,texte){const {data,error}=await supabaseClient.rpc('vacre_82_legende',{p_card:nom,p_texte:texte,p_avant:L[nom]||null});if(error)throw error;if(data)L[nom]=data;else delete L[nom];brouillons.delete(nom);return data}
/* Zone d'écriture libre, la même partout. Volontairement ni <form> ni <textarea> : les téléphones y proposaient l'adresse de la personne au lieu du correcteur. Le brouillon survit à une fermeture de la fiche. */
function champ(nom,nomBouton,apres,autres=[]){
 const f=el('div','l82-champ'),t=el('div','l82-ecrit'),n=el('span','l82-nb'),dit=el('p','l82-dit'),b=el('button','l82-oui',nomBouton),bas=el('div','l82-bas');let pris=false;dit.setAttribute('role','status');b.type='button';
 t.setAttribute('contenteditable','plaintext-only');if(t.contentEditable!=='plaintext-only')t.setAttribute('contenteditable','true');
 for(const [k,v] of Object.entries({role:'textbox','aria-multiline':'true','aria-label':'Légende de '+beau(nom),'data-vide':'Il était une fois un Vacre…',lang:'fr',spellcheck:'true',autocorrect:'on',autocapitalize:'sentences'}))t.setAttribute(k,v);
 t.textContent=brouillons.get(nom)??L[nom]??'';
 /* chaque navigateur range les retours à la ligne à sa façon : \n, <br> ou <div> */
 const suivre=(n,o)=>{for(const c of n.childNodes){if(c.nodeType===3)o.x+=c.data;else if(c.nodeName==='BR'){if(c.nextSibling||n===t)o.x+='\n'}else{const bloc=/^(DIV|P)$/.test(c.nodeName);if(bloc&&c.previousSibling&&c.previousSibling.nodeName!=='BR')o.x+='\n';suivre(c,o)}}return o.x};
 const texte=()=>suivre(t,{x:''}).replace(/\r/g,'').replace(/\u00a0/g,' '),dire=()=>{const x=texte(),k=x.trim().length;n.textContent=k+' sur '+MAX;n.classList.toggle('trop',k>MAX);b.disabled=pris||k>MAX||x.trim()===(L[nom]||'');t.classList.toggle('vide',!x.replace(/\n/g,''))};
 t.addEventListener('input',()=>{const x=texte();x.trim()===(L[nom]||'')?brouillons.delete(nom):brouillons.set(nom,x);dit.textContent='';dire()});
 t.addEventListener('paste',e=>{e.preventDefault();document.execCommand('insertText',false,(e.clipboardData?.getData('text/plain')||'').replace(/\r/g,''))});t.addEventListener('drop',e=>e.preventDefault());
 const envoyer=async()=>{if(b.disabled)return;pris=true;dire();try{await garder(nom,texte());apres()}catch(x){dit.textContent=x.message;quand=0;pris=false;dire()}};b.onclick=envoyer;
 t.addEventListener('keydown',e=>{if(e.key==='Escape')e.stopPropagation();if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();envoyer()}});
 bas.append(b,...autres,n);f.append(t,el('p','l82-aide','Écris @ puis le nom d’un Vacre pour faire un lien vers sa fiche.'),bas,dit);dire();return {f,t}}

/* ---------- Dans la fiche ---------- */
window.v82Legende=(card,box)=>{
 const z=el('div','l82-fiche');z.style.setProperty('--r',COUL[card.rarity]||'#9aa5ad');box.append(z);
 const montrer=()=>{const x=L[card.name],p=el('p',x?'l82-texte':'l82-vide',x||(modo?'Pas encore de légende. À toi de l’écrire !':'Personne n’a encore raconté son histoire.'));const t=x?.length||0;p.dataset.t=t<=45?'g':t<=140?'m':'p';const k=el('div','l82-cartel');k.append(el('small',null,'sa légende'),p);z.replaceChildren(k);z.hidden=!x&&!modo;window.v86Cartel?.(card,k,p);
  if(modo){const b=el('button','l82-lien',x?'modifier la légende':'écrire sa légende');b.type='button';b.onclick=ecrire;z.append(b)}};
 const ecrire=()=>{const a=el('button','l82-lien','annuler');a.type='button';a.onclick=()=>{brouillons.delete(card.name);montrer()};const c=champ(card.name,'enregistrer',()=>{montrer();liste?.maj()},[a]);z.replaceChildren(c.f);c.t.focus({preventScroll:true});c.f.scrollIntoView({block:'nearest'})};
 montrer();if(modo&&brouillons.has(card.name))ecrire();lire().then(()=>{if(z.isConnected&&!z.querySelector('.l82-champ')){montrer();if(modo&&brouillons.has(card.name))ecrire()}})};

/* ---------- Dans l'onglet modération : une carte après l'autre ---------- */
let liste=null;
window.v82Liste=()=>{
 if(liste){lire(true).then(liste.maj);return liste.z}
 const z=el('section','l82-modo'),h=el('h3',null,'Légendes des Vacres'),compte=el('p','m54-doux'),barre=el('div','l82-barre'),outils=el('div','l82-outils'),r=el('input'),s=el('select'),quoi=el('div','l82-quoi'),atelier=el('div','l82-atelier'),ul=el('div','l82-liste');barre.append(el('i'));
 let filtre='vide',cible=null,vus=new Set();r.type='search';r.name='vacre-recherche';r.autocomplete='off';r.placeholder='chercher un Vacre';r.setAttribute('aria-label','Chercher un Vacre');s.setAttribute('aria-label','Rareté');s.append(new Option('toutes les raretés',''),...RAR.map(([k,n])=>new Option(n,k)));
 for(const [k,n] of [['vide','à écrire'],['faite','écrites'],['','toutes']]){const b=el('button',null,n);b.type='button';b.dataset.k=k;b.onclick=()=>{filtre=k;cible=null;vus.clear();maj()};quoi.append(b)}
 const net=t=>t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,''),choix=()=>{const q=net(r.value.trim());return cards.filter(c=>(!s.value||c.rarity===s.value)&&(!filtre||(filtre==='faite')===!!L[c.name])&&(!q||net(beau(c.name)).includes(q)||net(c.name).includes(q)))};
 r.oninput=s.onchange=()=>{cible=null;vus.clear();maj()};
 const suivante=()=>{const l=choix(),i=l.findIndex(c=>c.name===cible);vus.add(cible);return (l.slice(i+1).find(c=>!vus.has(c.name))||l.find(c=>!vus.has(c.name)&&c.name!==cible))?.name||null};
 const vignette=c=>{const b=el('b',null,c.symbol||'✦');b.style.background=COUL[c.rarity];return b};
 function etabli(focus){const c=cards.find(x=>x.name===cible);if(!c){atelier.replaceChildren();atelier.hidden=true;return}atelier.hidden=false;
  const tete=el('div','l82-carte'),n=el('p');n.append(el('strong',null,beau(c.name)),el('small',null,(RAR.find(q=>q[0]===c.rarity)?.[1]||'').replace(/s$/,'')));tete.append(vignette(c),n);
  const p=el('button','l82-lien','passer');p.type='button';p.onclick=()=>{const q=suivante();if(!q)vus.clear();cible=q||suivante();maj(true)};
  const q0=()=>suivante();const f=champ(c.name,'enregistrer et suivant',()=>{const q=q0();cible=q;maj(true)},[p]);atelier.replaceChildren(tete,f.f);if(focus)f.t.focus({preventScroll:true})}
 function maj(focus){
  if(!modo){z.hidden=true;return}z.hidden=false;const fait=cards.filter(c=>L[c.name]).length;compte.textContent=fait+' écrite'+(fait>1?'s':'')+' sur '+cards.length+'. Elles s’affichent dans la fiche de chaque carte, pour tout le monde.';barre.firstChild.style.transform='scaleX('+fait/cards.length+')';quoi.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.k===filtre)));
  const l=choix();if(!cible||!cards.some(c=>c.name===cible))cible=l[0]?.name||null;const actif=atelier.querySelector('.l82-champ');if(focus===true||!actif||atelier.dataset.n!==(cible||'')){etabli(focus===true);atelier.dataset.n=cible||''}
  ul.replaceChildren(...(l.length?l.map(c=>{const b=el('button'),n=el('span');b.type='button';n.append(el('strong',null,beau(c.name)),el('small',null,L[c.name]||(brouillons.has(c.name)?'brouillon en cours':'pas encore de légende')));b.append(vignette(c),n);b.setAttribute('aria-current',String(c.name===cible));b.onclick=()=>{cible=c.name;maj(true);atelier.scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})};return b}):[el('p','m54-doux',filtre==='vide'&&!r.value?'Tout est écrit ici. Bravo !':'Aucun Vacre ne correspond.')]))}
 outils.append(quoi,r,s);z.append(h,compte,barre,outils,atelier,ul);z.hidden=true;liste={z,maj:()=>maj()};lire(true).then(()=>maj());return z};
addEventListener('beforeunload',e=>{if([...brouillons.values()].some(t=>t.trim()))e.preventDefault()});
setTimeout(()=>lire(),2500);
})();
