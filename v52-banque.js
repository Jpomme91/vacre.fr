/* VACRE 5.2 — La banque : carte, solde, relevé, crédit, impôts. */
(function(){
'use strict';
const root=document.getElementById('v34-bank');if(!root)return;
const $=id=>document.getElementById(id),fmt=(n,d=0)=>Number(n||0).toLocaleString('fr-FR',{minimumFractionDigits:d,maximumFractionDigits:d});
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const rpc=async(n,a={})=>{const {data,error}=await supabaseClient.rpc(n,a);if(error)throw error;return data};
const moi=()=>{try{return currentUser}catch(e){return null}};
const TAUX=[[2500,5],[7500,8],[15000,12],[30000,15],[50000,20]],taux=n=>TAUX.find(t=>n<=t[0])[1];

root.innerHTML=`<h2>banque</h2><p id="b52-non" class="b52-non">Connecte-toi pour ouvrir ton compte.</p>
<div class="b52" id="b52" hidden><div class="b52-g">
 <svg class="b52-cb" viewBox="0 0 340 214" role="img" aria-label="Ta carte de la banque du Vacre"><defs><clipPath id="b52c"><rect width="340" height="214" rx="18"/></clipPath></defs><g clip-path="url(#b52c)"><rect width="340" height="214" fill="#25282a"/><path d="M206-30 284 178 352-44" fill="none" stroke="#f3da63" stroke-width="46" stroke-linejoin="round" stroke-linecap="round"/></g>
  <g transform="translate(26 74)"><rect width="44" height="33" rx="6" fill="#d9cfae"/><path d="M0 11H14V22H0M44 11H30V22H44M14 0V33M30 0V33" fill="none" stroke="#8c8261" stroke-width="1.6"/></g>
  <g font-family="Nunito,system-ui,sans-serif" fill="#fbf8ee"><text x="26" y="42" font-size="21" font-weight="900" letter-spacing="-.6">banque du vacre</text><text id="b52-nom" x="26" y="162" font-size="19" font-weight="800"></text><text id="b52-num" x="26" y="185" font-size="14" fill="#c9c5b7"></text></g></svg>
 <div class="b52-solde"><span>Solde</span><strong id="b52-solde"></strong><p id="b52-mois"></p></div>
 <section class="b52-credit" id="b52-credit"></section>
 <details class="b52-impots"><summary><span>Impôts</span><b id="b52-isv"></b></summary><section id="v45-bank-isv"></section></details>
</div><div class="b52-d">
 <figure class="b52-courbe" id="b52-courbe"><svg preserveAspectRatio="none" viewBox="0 0 600 120" aria-hidden="true"></svg><figcaption></figcaption></figure>
 <div class="b52-filtres" role="group" aria-label="Filtrer les opérations"><button type="button" data-f="0" aria-pressed="true">tout</button><button type="button" data-f="1" aria-pressed="false">entrées</button><button type="button" data-f="-1" aria-pressed="false">sorties</button><button type="button" data-f="achats" aria-pressed="false">mes achats</button></div>
 <p id="b52-total" hidden></p><div id="b52-ops"></div><button type="button" id="b52-plus" hidden>voir plus d’opérations</button>
</div></div>`;

let ops=[],achats=null,filtre=0,montre=innerWidth<900?8:25,tour=0,qui=null;
/* Une mise et son gain, ou un achat et sa taxe, sont écrits à la même seconde : une seule ligne. */
function regrouper(l){
 const o=[];for(const r of l){const d=o[o.length-1],t=new Date(r.created_at).getTime(),n=Number(r.delta);
  if(d&&d.label===r.label&&d.detail===r.detail&&Math.abs(d.t-t)<1500){d.delta+=n;d.t=t}else o.push({t,date:new Date(r.created_at),label:r.label,detail:r.detail,delta:n,balance:Number(r.balance)})}
 return o;
}
const jour=d=>{const a=new Date();a.setHours(0,0,0,0);const n=Math.round((a-new Date(d).setHours(0,0,0,0))/864e5);return n===0?'Aujourd’hui':n===1?'Hier':d.toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'})};
function liste(){
 const z=$('b52-ops'),ach=filtre==='achats',tt=$('b52-total'),l=ach?(Array.isArray(achats)?achats:[]):ops.filter(o=>!filtre||Math.sign(o.delta)===filtre);z.replaceChildren();let j='',ul=null;
 tt.hidden=!ach||!l.length;
 if(!tt.hidden){const s=l.reduce((a,o)=>a+(o.prix||0),0),sans=l.filter(o=>o.prix==null).length;tt.replaceChildren(el('strong',null,fmt(s)+' U'),' dépensés en '+fmt(l.length)+' achat'+(l.length>1?'s':'')+(sans?'. Le prix de '+sans+' ancien'+(sans>1?'s':'')+' achat'+(sans>1?'s':'')+' n’a pas été gardé.':'.'))}
 if(ach&&typeof achats==='string'){z.append(el('p','b52-non','Achats indisponibles : '+achats));$('b52-plus').hidden=true;return}
 for(const o of l.slice(0,montre)){const k=jour(o.date);if(k!==j){j=k;z.append(el('h3',null,k));ul=el('ul');z.append(ul)}
  const li=el('li'),g=el('div');g.append(el('strong',null,o.label));if(o.detail)g.append(el('span',null,o.detail));
  const n=ach?o.prix:Math.abs(o.delta),v=n==null?'prix inconnu':(ach?'':o.delta>0?'+':o.delta<0?'−':'')+fmt(n,Number.isInteger(n)?0:2)+(ach?' U':'');
  li.append(g,el('time',null,o.date.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})),el('b',n==null?'flou':!ach&&o.delta>0?'plus':'',v));ul.append(li)}
 if(!l.length)z.append(el('p','b52-non',ach?(achats?'Tu n’as encore rien acheté.':'Chargement de tes achats…'):ops.length?'Aucune opération de ce type.':'Ton relevé est vide. Ouvre un booster, tourne la roue, et les premières lignes arriveront.'));
 const b=$('b52-plus');b.hidden=l.length<=montre;b.textContent=ach?'voir plus d’achats':'voir plus d’opérations';
}
function courbe(solde){
 const f=$('b52-courbe'),pts=ops.slice(0,120).map(o=>o.balance).reverse();f.hidden=pts.length<3;if(f.hidden)return;pts.push(solde);
 const mi=Math.min(...pts),ma=Math.max(...pts),e=ma-mi||1,x=i=>i/(pts.length-1)*600,y=v=>108-(v-mi)/e*96;let d='M0 '+y(pts[0]);for(let i=1;i<pts.length;i++)d+=`H${x(i).toFixed(1)}V${y(pts[i]).toFixed(1)}`;
 f.firstChild.innerHTML=`<path d="${d}V120H0Z" fill="var(--jaune)" opacity=".38"/><path d="${d}" fill="none" stroke="var(--texte)" stroke-width="2" vector-effect="non-scaling-stroke"/>`;
 const c=f.lastChild;c.replaceChildren(el('span',null,'depuis '+jour(ops[Math.min(119,ops.length-1)].date).toLowerCase()),el('span',null,'plus haut : '+fmt(ma)+' U'));
}
function credit(d){
 const z=$('b52-credit'),l=d.loan,msg=el('p','b52-msg');msg.setAttribute('role','alert');z.replaceChildren(el('h3',null,'Crédit'));
 const faire=async(b,a)=>{b.disabled=true;msg.textContent='';try{await rpc('vacre_34_action',{p_amount:null,p_card:null,p_quantity:null,...a});await Promise.allSettled([window.loadMarketWallet?.(),window.v23RefreshInventory?.()]);await charger()}catch(e){msg.textContent=e.message;b.disabled=false}};
 if(l){
  const du=Number(l.due),paye=Number(l.paid),reste=Number(l.remaining),fin=new Date(new Date(l.started_at).getTime()+1728e5);
  z.append(el('p',null,l.seized?'Interdit bancaire : tes gains servent d’abord à rembourser.':l.late?'En retard : la dette grossit de 5 points par jour, jusqu’à 30 %.':'À rendre avant le '+fin.toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'})+' à '+fin.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})+'.'));
  const bar=el('div','b52-barre'),i=el('i');i.style.width=Math.min(100,paye/du*100)+'%';bar.append(i);z.append(el('strong','b52-reste',fmt(Math.ceil(reste))+' U à rendre'),bar);
  const f=el('form','b52-ligne'),n=el('input'),b=el('button','b52-or','rembourser');n.type='number';n.min=1;n.step=1;n.value=Math.ceil(reste);n.setAttribute('aria-label','Montant à rembourser');f.append(n,b);f.onsubmit=e=>{e.preventDefault();faire(b,{p_action:'repay',p_amount:Number(n.value)})};z.append(f);
  if(l.late){const g=el('form','b52-ligne'),s=el('select'),q=el('input'),k=el('button',null,'donner ces cartes');s.setAttribute('aria-label','Carte à donner');for(const [nom,x] of Object.entries(v23Inventory||{}).filter(x=>x[1]>0).sort((a,b)=>a[0].localeCompare(b[0],'fr')))s.append(new Option(nom+' (×'+x+')',nom));q.type='number';q.min=1;q.value=1;q.setAttribute('aria-label','Nombre d’exemplaires');let sur=false;g.append(s,q,k);g.onsubmit=e=>{e.preventDefault();if(!sur){sur=true;k.textContent='sûr ? elles seront perdues';return}faire(k,{p_action:'sacrifice',p_card:s.value,p_quantity:Number(q.value)})};z.append(g)}
 }else{
  const max=Math.min(50000,Math.floor(Number(d.bank?.reserve||0)/100)*100);
  if(max<500){z.append(el('p',null,'La banque n’a plus assez de réserves pour prêter.'));return}
  const m=el('output','b52-montant'),r=el('input'),t=el('p'),b=el('button','b52-or','emprunter');b.type='button';r.type='range';r.min=500;r.max=max;r.step=100;r.value=Math.min(2000,max);r.setAttribute('aria-label','Montant du crédit');let sur=false;
  const maj=()=>{const n=Number(r.value),p=taux(n);sur=false;b.textContent='emprunter';m.textContent=fmt(n)+' U';t.textContent='Tu rends '+fmt(n*(1+p/100))+' U sous 48 heures ('+p+' %). Après, la dette augmente.'};r.oninput=maj;maj();
  b.onclick=()=>{if(!sur){sur=true;b.textContent='confirmer '+m.textContent;return}faire(b,{p_action:'borrow',p_amount:Number(r.value)})};z.append(m,r,t,b);
 }
 z.append(msg);
}
async function charger(){
 const u=moi(),t=++tour;if(!u||u.id!==qui){qui=u?.id||null;ops=[];achats=null}$('b52').hidden=!u;$('b52-non').hidden=!!u;if(!u)return;
 $('b52-nom').textContent=(currentProfile?.username||'').slice(0,22);$('b52-num').textContent=currentProfile?.created_at?'client depuis '+new Date(currentProfile.created_at).toLocaleDateString('fr-FR',{month:'long',year:'numeric'}):'';
 const [w,r,c,f,h]=await Promise.allSettled([supabaseClient.from('vacre_market_wallets').select('uracoin').eq('user_id',u.id).maybeSingle(),rpc('vacre_52_releve'),rpc('vacre_34_status'),rpc('vacre_45_tax_status'),rpc('vacre_52_achats')]);
 if(t!==tour||moi()?.id!==u.id)return;
 const solde=Number(w.value?.data?.uracoin||0);$('b52-solde').textContent=fmt(solde,Number.isInteger(solde)?0:2)+' U';$('b52-solde').classList.toggle('neg',solde<0);
 achats=h.status==='fulfilled'?(h.value||[]).map(x=>({date:new Date(x.created_at),label:x.objet,detail:x.lieu,prix:x.prix==null?null:Number(x.prix)})):h.reason.message;
 if(r.status==='fulfilled'){ops=regrouper(r.value||[]);const lim=Date.now()-6048e5,s=ops.filter(o=>o.t>lim),e=s.reduce((a,o)=>a+Math.max(0,o.delta),0),d=s.reduce((a,o)=>a-Math.min(0,o.delta),0);$('b52-mois').textContent=s.length?'Sur 7 jours : '+fmt(e)+' U gagnés, '+fmt(d)+' U dépensés.':'Aucun mouvement cette semaine.';liste();courbe(solde)}
 else{ops=[];if(filtre==='achats')liste();else $('b52-ops').replaceChildren(el('p','b52-non','Relevé indisponible : '+r.reason.message))}
 if(c.status==='fulfilled')credit(c.value);
 if(f.status==='fulfilled')$('b52-isv').textContent=Number(f.value.debt)>0?fmt(f.value.debt)+' U dus':Number(f.value.estimated_isv)>0?fmt(f.value.estimated_isv)+' U lundi':'rien à payer';
}
root.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{filtre=b.dataset.f==='achats'?'achats':Number(b.dataset.f);montre=innerWidth<900?8:25;root.querySelectorAll('[data-f]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));liste()});
$('b52-plus').onclick=()=>{montre+=40;liste()};
let file=0;const demander=async()=>{clearTimeout(file);await new Promise(r=>{file=setTimeout(r,40)});await charger()};
window.v34Refresh=demander;window.v35Refresh=demander;window.v35Tab=()=>demander();
const nav=window.v2Navigate;window.v2Navigate=function(p,...a){const r=nav.call(this,p,...a);if(p==='v34-bank'){demander();window.v45RefreshFiscal?.(true)}return r};
if(document.body.dataset.v2Page==='v34-bank')demander();
})();
