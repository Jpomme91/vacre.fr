/* VACRE 7.3 — Market. Le cours sur un tableau à palettes : la courbe se lit au doigt et c'est le tableau qui affiche le prix du moment touché. */
(function(){
'use strict';
const $=id=>document.getElementById(id),M=$('market');if(!M)return;
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const calme=matchMedia('(prefers-reduced-motion:reduce)'),FIN=.01;
const nb=(n,d=2)=>Number(n).toLocaleString('fr-FR',{minimumFractionDigits:d,maximumFractionDigits:d});
/* Un prix ou une somme qui tient toujours : deux décimales tant qu'elles comptent, puis « 1,42 M », « 62,4 Md ». */
const court=n=>{const a=Math.abs(n);return a>=1e9?nb(n/1e9,a>=1e11?0:1)+' Md':a>=1e7?nb(n/1e6,1)+' M':nb(n,a>=1e5?0:2)};
const signe=n=>(n<0?'−':'+')+court(Math.abs(n)),pourcent=n=>(n<0?'−':'+')+(Math.abs(n)>=1000?nb(Math.abs(n),0):nb(Math.abs(n)))+' %';
const pl=(n,mot)=>Number(n).toLocaleString('fr-FR')+' '+mot+(n>1?'s':'');
const connecte=()=>{try{return !!currentUser}catch(e){return false}},ici=()=>document.body.dataset.v2Page==='market';
const K=()=>window.v61?.k||.00025,FRAIS=()=>window.v61?.frais??.007;
const NOMS={'20m':'en 20 min','1h':'en 1 h','6h':'en 6 h','24h':'en 24 h','7d':'en 7 jours','30d':'en 30 jours',all:'depuis le début',custom:'sur ces dates'};

/* ---------- Le tableau à palettes ---------- */
const prix=$('v73-prix');let cases=[],affiche='';
function palettes(texte,anime){
 if(texte===affiche)return;affiche=texte;const L=[...texte];
 if(cases.length!==L.length||cases.some((c,i)=>c.classList.contains('p')!==/[\d–]/.test(L[i]))){prix.replaceChildren();cases=L.map(c=>{const s=el('span',/[\d–]/.test(c)?'p':'s',c);prix.append(s);return s});prix.append(el('span','u','U'));prix.style.setProperty('--n',L.reduce((s,c)=>s+(/[\d–]/.test(c)?1:.42),1.1));return}
 L.forEach((c,i)=>{const s=cases[i];if(s.textContent===c)return;
  if(!anime||calme.matches||!s.animate){s.textContent=c;return}
  s.animate([{transform:'none'},{transform:'rotateX(-88deg)'}],{duration:90,delay:i*28,easing:'ease-in',fill:'backwards'}).onfinish=()=>{s.textContent=[...affiche][i]??c;s.animate([{transform:'rotateX(88deg)'},{transform:'none'}],{duration:150,easing:'cubic-bezier(.2,.9,.3,1)'})}});
}

/* ---------- La courbe ---------- */
const boite=$('v73-graphe'),NS='http://www.w3.org/2000/svg';let C=null,lecture=false,derniers=[],rang=null,ordres=null;
const serie=()=>{const s=window.v245Series().slice();if(s.length&&v245Period!=='custom'&&Date.now()-s[s.length-1].date>20000)s.push({date:new Date(),value:liveMarketPrice});return s};
/* Garde le plus haut et le plus bas de chaque tranche : aucun pic ne disparaît. */
function alleger(s,n){if(s.length<=n*2)return s;const pas=Math.ceil(s.length/n),r=[];for(let i=0;i<s.length;i+=pas){const t=s.slice(i,i+pas);let a=t[0],b=t[0];for(const p of t){if(p.value<a.value)a=p;if(p.value>b.value)b=p}r.push(...(a===b?[a]:a.date<b.date?[a,b]:[b,a]))}if(r[0]!==s[0])r.unshift(s[0]);if(r[r.length-1]!==s[s.length-1])r.push(s[s.length-1]);return r}
const heure=(d,duree)=>duree<=864e5*1.1?d.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'}):d.toLocaleDateString('fr-FR',duree>864e5*300?{month:'short',year:'numeric'}:{day:'numeric',month:'short'});
function courbe(){
 const W=boite.clientWidth,H=boite.clientHeight;if(!W||!H)return;
 if(!connecte()){C=null;boite.innerHTML='<p>Connecte-toi pour voir le cours et sa courbe.</p>';return}
 const brut=serie();if(brut.length<2){C=null;const attend=(v245Period==='all'||v245Period==='custom')?$('v45-market-status')?.textContent||'':'';boite.replaceChildren(el('p',null,!v245MarketLoaded||/Chargement/.test(attend)?'La courbe arrive…':'Pas encore de cotation sur cette période.'));return}
 const s=alleger(brut,Math.max(80,Math.round(W/3))),g=0,d=W-16,h=34,b=H-52;
 let bas=s[0],haut=s[0];for(const p of s){if(p.value<bas.value)bas=p;if(p.value>haut.value)haut=p}
 const log=haut.value/Math.max(FIN,bas.value)>30,f=v=>log?Math.log(Math.max(FIN,v)):v,a=f(bas.value),z=f(haut.value),ec=z-a||Math.max(.01,Math.abs(z)*.01);
 const t0=+s[0].date,t1=+s[s.length-1].date,x=t=>g+(t-t0)/Math.max(1,t1-t0)*(d-g),y=v=>z===a?(h+b)/2:b-(f(v)-a)/ec*(b-h);
 const pts=s.map(p=>x(+p.date).toFixed(1)+','+y(p.value).toFixed(1)).join(' '),monte=s[s.length-1].value>=s[0].value;
 M.querySelector('.v73-tableau').dataset.sens=monte?'haut':'bas';
 const etiq=(p,dessus)=>{const px=x(+p.date),an=px<70?'start':px>W-76?'end':'middle';return `<text class="e" x="${an==='start'?Math.max(12,px-6):an==='end'?Math.min(W-12,px+6):px}" y="${y(p.value)+(dessus?-12:23)}" text-anchor="${an}">${court(p.value)}</text>`};
 const n=W<520?3:5;let temps='';for(let i=0;i<n;i++){const t=t0+(t1-t0)*i/(n-1),px=x(t);temps+=`<text class="t" x="${i?i===n-1?W-12:px:12}" y="${H-10}" text-anchor="${i?i===n-1?'end':'middle':'start'}">${i===n-1&&v245Period!=='custom'?'maintenant':heure(new Date(t),t1-t0)}</text>`}
 const val=t=>{let i=0,j=s.length-1;while(i<j){const m=(i+j)>>1;+s[m].date<t?i=m+1:j=m}const q=s[i],p=s[Math.max(0,i-1)],k=+q.date===+p.date?1:(t-p.date)/(q.date-p.date);return y(p.value)+(y(q.value)-y(p.value))*Math.min(1,Math.max(0,k))};
 const miens=(ordres||[]).filter(o=>{const t=+new Date(o.created_at);return o.quantity&&t>=t0&&t<=t1+6e4}).slice(0,30).map(o=>{const t=Math.min(t1,+new Date(o.created_at));return `<circle class="o ${o.side==='buy'?'a':'v'}" cx="${x(t).toFixed(1)}" cy="${val(t).toFixed(1)}" r="4.5"/>`}).join('');
 const fx=x(t1),fy=y(s[s.length-1].value);
 boite.innerHTML=`<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true"><defs><linearGradient id="v73-voile" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--ligne)" stop-opacity=".3"/><stop offset="1" stop-color="var(--ligne)" stop-opacity="0"/></linearGradient></defs><line class="d" x1="0" x2="${W}" y1="${y(s[0].value)}" y2="${y(s[0].value)}"/><polygon points="${g},${H-34} ${pts} ${fx},${H-34}" fill="url(#v73-voile)"/><polyline class="c" points="${pts}"/>${miens}${haut!==bas?etiq(haut,true)+etiq(bas,false):''}<circle class="f" cx="${fx}" cy="${fy}" r="5"/>${temps}<g class="l" hidden><line x1="0" x2="0" y1="0" y2="${H-34}"/><circle r="6.5"/></g></svg>`;
 C={s,x,y,t0,t1,g,d,l:boite.querySelector('.l'),svg:boite.firstChild};if(lecture&&rang!=null)lire(Math.min(rang,s.length-1));
}
function variation(v,base,quand){const p=(v-base)/Math.max(1e-6,base)*100,b=$('v73-var');b.textContent=(p<0?'▼ ':'▲ ')+signe(v-base)+' U ('+pourcent(p)+')';b.dataset.sens=p<0?'bas':'haut';$('v73-quand').textContent=quand}
function repos(anime){
 lecture=false;rang=null;if(C)C.l.setAttribute('hidden','');M.querySelector('.v73-tableau').classList.remove('lit');
 if(!connecte()){palettes('–––,––');$('v73-var').textContent='';$('v73-quand').textContent='';return}
 palettes(v245MarketLoaded?court(liveMarketPrice):'–––,––',anime);const s=window.v245Series();if(!v245MarketLoaded||!s.length){$('v73-var').textContent='';$('v73-quand').textContent='';return}
 const fin=v245Period==='custom'?s[s.length-1].value:liveMarketPrice;variation(fin,s[0].value,NOMS[v245Period]);
 boite.setAttribute('aria-valuetext',court(liveMarketPrice)+' urabucks, maintenant');
}
function lire(i){
 if(!C)return;i=Math.max(0,Math.min(C.s.length-1,i));rang=i;lecture=true;const p=C.s[i],px=C.x(+p.date);
 C.l.removeAttribute('hidden');C.l.firstChild.setAttribute('transform','translate('+px+' 0)');C.l.lastChild.setAttribute('transform','translate('+px+' '+C.y(p.value)+')');
 M.querySelector('.v73-tableau').classList.add('lit');palettes(court(p.value));
 const q=p.date.toLocaleString('fr-FR',{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',...(Date.now()-p.date>3e10?{year:'numeric'}:{})});variation(p.value,C.s[0].value,q);
 boite.setAttribute('aria-valuetext',court(p.value)+' urabucks, '+q);
}
const sous=e=>{const r=boite.getBoundingClientRect(),t=C.t0+(e.clientX-r.left-C.g)/(C.d-C.g)*(C.t1-C.t0);let i=0,j=C.s.length-1;while(i<j){const m=(i+j)>>1;+C.s[m].date<t?i=m+1:j=m}return i&&t-C.s[i-1].date<C.s[i].date-t?i-1:i};
boite.addEventListener('pointerdown',e=>{if(!C)return;try{boite.setPointerCapture(e.pointerId)}catch(x){}lire(sous(e))});
boite.addEventListener('pointermove',e=>{if(C&&(e.pointerType==='mouse'||lecture))lire(sous(e))});
for(const n of ['pointerup','pointercancel','pointerleave'])boite.addEventListener(n,e=>{if(e.pointerType==='mouse'&&n==='pointerup')return;repos();courbe()});
boite.addEventListener('keydown',e=>{const k={ArrowLeft:-1,ArrowRight:1,PageUp:-10,PageDown:10}[e.key];if(!C||(!k&&e.key!=='Home'&&e.key!=='End'))return;e.preventDefault();lire(e.key==='Home'?0:e.key==='End'?C.s.length-1:(rang??C.s.length-1)+k)});
boite.addEventListener('blur',()=>{if(lecture){repos();courbe()}});
boite.setAttribute('aria-valuemin','0');boite.setAttribute('aria-valuemax','100');boite.setAttribute('aria-valuenow','100');

/* ---------- La phrase du jour ---------- */
const MOTS={crash:['Le Vacre vient de trébucher dans les escaliers de la Bourse.','Le ministère du Vacre conseille de ne pas regarder la courbe.'],surge:['Le Vacre décolle. La NASA réclame des explications.','Ça monte si vite que les ascenseurs portent plainte.'],bull:['Le Vacre grimpe. Les économistes vérifient si la gravité existe.','Les détenteurs de Vacres envisagent de racheter la Lune.'],bear:['Le Vacre descend. Même les escaliers trouvent ça excessif.','La courbe plonge : un économiste a demandé une bouée.'],stable:['Le marché hésite. Même les voyants n’osent plus rien prédire.','Le Vacre réfléchit très fort, mais personne ne sait à quoi.']};
function flash(){
 const f=$('v73-flash');if(!connecte()||!v245MarketLoaded){f.textContent='';return}
 const s=window.v245Series(),p=s.length?(liveMarketPrice/Math.max(FIN,s[0].value)-1)*100:0,ev=v26Mood.event_kind,k=ev==='crash'?'crash':ev==='surge'?'surge':Math.abs(p)<.05?'stable':p>0?'bull':'bear';
 f.dataset.ev=ev==='crash'||ev==='surge'?ev:'';const t=(ev==='crash'?'Krach en cours. ':ev==='surge'?'Envolée en cours. ':'')+MOTS[k][Math.floor(Date.now()/6e4)%2];if(f.textContent!==t)f.textContent=t;
}

/* ---------- Passer un ordre ---------- */
const O=$('v73-ordre');let cote='buy',sur=false,occupe=false,mot=null;
O.innerHTML='<div class="v73-cote" role="group" aria-label="Acheter ou vendre"><button type="button" data-c="buy">acheter</button><button type="button" data-c="sell">vendre</button></div><label class="v73-label" for="trade-amount">Combien de Vacres ?</label><div class="v73-nombre"><button type="button" data-p="-1" aria-label="Un de moins">−</button><input id="trade-amount" type="text" inputmode="numeric" pattern="[0-9 ]*" maxlength="13" value="1"><button type="button" data-p="1" aria-label="Un de plus">+</button></div><div class="v73-parts"><button type="button" data-f=".25">un quart</button><button type="button" data-f=".5">la moitié</button><button type="button" data-f="1">le max</button></div><p class="v73-total"><span></span><strong></strong></p><dl class="v73-detail"></dl><div class="v73-valider"><button type="button" class="v73-non" hidden>annuler</button><button type="submit" class="v73-oui"></button></div><p class="v73-retour" role="status"></p>';
const Q=$('trade-amount'),oq=s=>O.querySelector(s),qte=()=>Number(Q.value.replace(/\D/g,''))||0,ecrire=n=>{Q.value=n?n.toLocaleString('fr-FR'):''};
/* Même calcul que le serveur : chaque Vacre fait bouger le prix du suivant. */
function devis(c,n){const p=Number(liveMarketPrice),k=K(),fr=FRAIS();if(c==='buy'){const s=p*Math.expm1(k*n)/k;return {total:s*(1+fr),frais:s*fr,moyen:s/n,apres:p*Math.exp(k*n)}}
 const m=Math.max(0,Math.log(Math.max(1,p/FIN))/k),s=n<=m?-p*Math.expm1(-k*n)/k:(p-FIN)/k+(n-m)*FIN;return {total:s*(1-fr),frais:s*fr,moyen:s/n,apres:Math.max(FIN,p*Math.exp(-k*n))}}
function maximum(c){if(c==='sell')return Math.floor(ownedVacre);const p=Math.max(FIN,liveMarketPrice),k=K(),f=1+FRAIS(),arg=Math.max(0,uracoin);let n=Math.max(0,Math.min(2147483647,Math.floor(Math.log1p(arg*k/(p*f))/k)));while(n>0&&devis('buy',n).total>arg)n--;return n}
function ordre(){
 const ok=connecte()&&walletReady&&v245MarketLoaded,n=qte(),a=cote==='buy',max=ok?maximum(cote):0;
 for(const b of O.querySelectorAll('[data-c]'))b.setAttribute('aria-pressed',String(b.dataset.c===cote));O.dataset.cote=cote;
 const d=n&&ok?devis(cote,n):null,bouton=oq('.v73-oui'),D=oq('.v73-detail');let pb='';
 if(!connecte())pb='connecte-toi pour jouer';else if(!ok)pb='un instant…';else if(!n)pb='choisis une quantité';else if(a&&!(d.total<=uracoin))pb=d.total<1e13?'il te manque '+court(d.total-uracoin)+' U':'beaucoup trop pour toi';else if(!a&&n>ownedVacre)pb=ownedVacre>=1?'tu n’as que '+pl(Math.floor(ownedVacre),'Vacre'):'tu n’as aucun Vacre à vendre';
 if(pb)sur=false;
 oq('.v73-total span').textContent=a?'tu paies':'tu reçois';oq('.v73-total strong').textContent=d&&d.total<1e13?court(d.total)+' U':'—';
 const L=d&&d.total<1e13?[['prix moyen',court(d.moyen)+' U'],['dont frais ('+nb(FRAIS()*100,FRAIS()<.001?2:1)+' %)',court(d.frais)+' U'],['le cours passera à',court(d.apres)+' U ('+pourcent((d.apres/liveMarketPrice-1)*100)+')'],...(pb?[]:[['il te restera',court(uracoin+(a?-d.total:d.total))+' U et '+pl(Math.floor(ownedVacre+(a?n:-n)),'Vacre')]])]:[];
 D.replaceChildren(...L.map(([k,v])=>{const r=el('div');r.append(el('dt',null,k),el('dd',null,v));return r}));
 bouton.disabled=!!pb||occupe;bouton.textContent=occupe?'ordre en cours…':pb||(sur?'confirmer : '+(a?'−':'+')+court(d.total)+' U':(a?'acheter ':'vendre ')+pl(n,'Vacre'));oq('.v73-non').hidden=!sur||occupe;
 for(const b of O.querySelectorAll('[data-f]'))b.disabled=!max||occupe;Q.disabled=occupe;
 const r=oq('.v73-retour'),panne=/indisponible/.test($('trade-message').textContent)?$('trade-message').textContent:'';r.textContent=mot?.t||panne;r.dataset.k=mot?.ok?'ok':'non';
}
const change=()=>{sur=false;mot=null;ordre()};
O.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||occupe)return;
 if(b.dataset.c){cote=b.dataset.c;change()}
 else if(b.dataset.p){ecrire(Math.max(1,qte()+Number(b.dataset.p)));change()}
 else if(b.dataset.f){ecrire(Math.max(1,Math.floor(maximum(cote)*Number(b.dataset.f))));change()}
 else if(b.classList.contains('v73-non'))change()});
Q.addEventListener('input',()=>{const fin=Q.value.length-(Q.selectionEnd??Q.value.length);ecrire(Math.min(2147483647,qte()));const p=Math.max(0,Q.value.length-fin);try{Q.setSelectionRange(p,p)}catch(e){}change()});
Q.addEventListener('focus',()=>Q.select());
O.addEventListener('submit',async e=>{e.preventDefault();if(oq('.v73-oui').disabled)return;if(!sur){sur=true;mot=null;Q.blur();ordre();return}
 const n=qte(),a=cote==='buy';occupe=true;sur=false;ordre();
 try{const {data,error}=await supabaseClient.rpc('vacre_market_trade',{p_side:cote,p_quantity:n});if(error)throw error;
  const ret=Number(data.fiscal_withheld||0);mot={ok:true,t:(a?'Acheté : ':'Vendu : ')+pl(n,'Vacre')+' pour '+court(Number(data.total))+' U.'+(ret>0?' Dont '+court(ret)+' U retenus pour ta dette fiscale.':'')};ecrire(1);
  await Promise.allSettled([refreshWorldMarket(),loadMarketWallet(),mesOrdres()]);
 }catch(x){mot={t:'Ordre refusé : '+x.message};await loadMarketWallet()}finally{occupe=false;ordre()}
});

/* ---------- Ce que tu as ---------- */
function avoir(){
 const A=$('v73-avoir');if(!connecte()){A.replaceChildren();return}
 const n=Math.floor(ownedVacre),t=n?devis('sell',n).total:0,pret=walletReady&&v245MarketLoaded,v=(x)=>pret?x:'…';
 const L=[['tes Vacres',v(n.toLocaleString('fr-FR'))],['au cours actuel',v(court(ownedVacre*liveMarketPrice)+' U')],['tout vendre rapporte',v(court(t)+' U')],['ton argent',v(court(uracoin)+' U')]];
 const s=JSON.stringify(L);if(A.dataset.s===s)return;A.dataset.s=s;A.replaceChildren(...L.map(([k,x,p])=>{const r=el('div'),dt=el('dt',null,k);if(p)dt.append(el('small',null,' '+p));r.append(dt,el('dd',null,x));return r}));
}
/* ---------- Ce qui fait bouger le cours ---------- */
const CAUSES=[['buy','achats'],['sell','ventes'],['carte','nouvelles cartes'],['doublon','doublons'],['sort','sortilèges'],['minute','hasard']];
function causes(){
 const S=$('v73-causes'),m=window.v73Mouvements;if(!connecte()||!m||m.length<2){S.hidden=true;return}S.hidden=false;
 const c={};for(let i=1;i<m.length;i++)c[m[i].reason]=(c[m[i].reason]||0)+Number(m[i].price)-Number(m[i-1].price);
 const L=CAUSES.map(([k,n])=>[n,c[k]||0]).filter(x=>Math.abs(x[1])>=.005).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])),max=Math.max(...L.map(x=>Math.abs(x[1])),.01),s=JSON.stringify(L.map(x=>[x[0],x[1].toFixed(2)]));if(S.dataset.s===s)return;S.dataset.s=s;
 const u=el('ul');for(const [n,v] of L){const li=el('li');li.dataset.sens=v<0?'bas':'haut';li.style.setProperty('--l',Math.max(.02,Math.abs(v)/max));li.append(el('span',null,n),el('i'),el('b',null,signe(v)+' U'));u.append(li)}
 S.replaceChildren(el('h3',null,'ce qui a fait bouger le cours'),el('p',null,L.length?'sur les dernières 24 heures':'Rien n’a bougé depuis 24 heures.'),u);
}
/* ---------- Tes ordres ---------- */
let tout=false;
async function mesOrdres(){if(!connecte()){ordres=null;peindreOrdres();return}const u=currentUser.id;try{const {data,error}=await supabaseClient.rpc('vacre_52_market_historique');if(error)throw error;if(currentUser?.id===u)ordres=data||[]}catch(e){console.warn('Ordres du Market :',e.message)}peindreOrdres();if(!lecture)courbe()}
function peindreOrdres(){
 const S=$('v73-ordres');if(!connecte()||!ordres){S.hidden=true;return}S.hidden=false;const u=el('ul');
 for(const o of ordres.slice(0,tout?100:5)){const a=o.side==='buy',li=el('li'),g=el('span');li.dataset.c=a?'a':'v';g.append(el('b',null,(a?'acheté ':'vendu ')+(o.quantity?pl(o.quantity,'Vacre'):'des Vacres')),el('small',null,new Date(o.created_at).toLocaleString('fr-FR',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})+(o.quantity?' · '+court(o.total/o.quantity)+' U pièce':'')));li.append(el('i'),g,el('strong',null,(a?'−':'+')+court(Number(o.total))+' U'));u.append(li)}
 S.replaceChildren(el('h3',null,'tes ordres'),el('p',null,ordres.length?'les points sur la courbe, ce sont eux':'Aucun ordre pour l’instant. Ton premier apparaîtra ici et sur la courbe.'),u);
 if(ordres.length>5){const b=el('button','v73-plus',tout?'voir moins':'voir les '+ordres.length+' derniers');b.type='button';b.setAttribute('aria-expanded',String(tout));b.onclick=()=>{tout=!tout;peindreOrdres()};S.append(b)}
}

/* ---------- Tenir l'écran à jour ---------- */
let avantPrix=0;
function rendre(){
 if(!boite.clientWidth)return;
 const bouge=avantPrix&&avantPrix!==liveMarketPrice;avantPrix=v245MarketLoaded&&connecte()?liveMarketPrice:0;
 if(!lecture){repos(bouge);courbe()}
 flash();if(!occupe)ordre();avoir();causes();
}
const base=window.renderMarket;window.renderMarket=function(...a){const r=base.apply(this,a);rendre();return r};
M.querySelector('.v245-periods').addEventListener('click',e=>{const b=e.target.closest('button[data-period]');if(!b)return;for(const x of M.querySelectorAll('.v245-periods button')){x.classList.toggle('active',x===b);x.setAttribute('aria-pressed',String(x===b))}lecture=false;setTimeout(rendre)});
for(const x of M.querySelectorAll('.v245-periods button'))x.setAttribute('aria-pressed',String(x.classList.contains('active')));
new ResizeObserver(()=>rendre()).observe(boite);
let qui=null;const nav=window.v2Navigate;window.v2Navigate=function(p,...a){const r=nav.call(this,p,...a);if(p==='market'){rendre();const u=connecte()?currentUser.id:'';if(u!==qui||!ordres){qui=u}mesOrdres()}else{sur=false;mot=null}return r};
$('v73-causes').hidden=$('v73-ordres').hidden=true;repos();ordre();if(ici())mesOrdres();
})();
