/* VACRE 7.7 — La tirelire : un cochon qui mange les centimes du solde. Plein, on le casse. Les règles sont côté serveur (vacre_77_tirelire). */
(function(){
'use strict';
const avant=document.getElementById('b52-credit');if(!avant)return;
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e},moi=()=>{try{return currentUser}catch(e){return null}},calme=matchMedia('(prefers-reduced-motion:reduce)'),dodo=ms=>new Promise(r=>setTimeout(r,ms));
const K='#292719',ROSE='#f2a3b3',OMBRE='#dd8296';
const z=el('section','v77-tire');z.innerHTML=`<h3>Tirelire</h3><div class="v77-cochon"><svg viewBox="0 0 320 210" aria-hidden="true"><defs><clipPath id="v77ventre"><path d="M52 108C52 62 98 40 156 40S262 64 262 110 220 176 156 176 52 154 52 108Z"/></clipPath></defs>
<ellipse cx="158" cy="196" rx="112" ry="9" fill="#00000022"/><g class="v77-corps" stroke="${K}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">
<path d="M258 98Q286 84 282 104T300 112" fill="none" stroke-width="14"/><path d="M258 98Q286 84 282 104T300 112" fill="none" stroke="${OMBRE}" stroke-width="5"/><path d="M92 158V192H118V168ZM198 168V192H224V158Z" fill="${OMBRE}"/>
<path d="M52 108C52 62 98 40 156 40S262 64 262 110 220 176 156 176 52 154 52 108Z" fill="${ROSE}"/>
<g clip-path="url(#v77ventre)" stroke="none"><g class="v77-plein"><rect x="40" y="0" width="240" height="160" fill="#f3da63"/><g fill="#d9a92e">${Array.from({length:46},(_,i)=>`<circle cx="${50+(i*61+i%3*17)%216}" cy="${8+Math.floor(i/6)*19+i%5*3}" r="5"/>`).join('')}</g></g><path d="M60 130Q150 190 258 128V190H60Z" fill="#00000014"/></g>
<path d="M52 108C52 62 98 40 156 40S262 64 262 110 220 176 156 176 52 154 52 108Z" fill="none"/><path d="M76 62 72 26 110 44Z" fill="${OMBRE}"/><path d="M26 104Q26 84 46 84T66 104 46 124 26 104Z" fill="${OMBRE}"/><path d="M39 98V109M52 98V109" stroke-width="5"/>
<circle cx="88" cy="86" r="5.5" fill="${K}" stroke="none"/><path class="v77-bouche" d="M70 128Q82 138 94 130" fill="none"/><path d="M138 46H190" stroke-width="9"/><path d="M214 66Q238 82 240 108" stroke="#fff" stroke-opacity=".55" stroke-width="7" fill="none"/></g>
<g class="v77-fissures" fill="none" stroke="${K}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M164 44 154 74 172 94 158 120"/><path d="M172 94 204 104 214 130M154 74 124 88"/><path d="M158 120 132 138 138 168M204 104 236 92"/></g></svg><div class="v77-pieces"></div></div><p class="v77-dit" role="status"></p><p class="v77-lot" hidden></p><button type="button" class="b52-or"></button>`;
avant.before(z);
const q=s=>z.querySelector(s),b=q('button'),dit=q('.v77-dit'),lot=q('.v77-lot'),cochon=q('.v77-cochon'),corps=q('.v77-corps');let e=null,pris=false,coups=0,qui=null;
const cent=n=>n+' centime'+(n>1?'s':''),rpc=async a=>{const {data,error}=await supabaseClient.rpc('vacre_77_tirelire',{p_action:a});if(error)throw error;return data};
function peindre(){
 if(!e)return;const p=e.centimes/e.plein,plein=p>=1;cochon.style.setProperty('--v',p);cochon.dataset.coups=coups;z.classList.toggle('plein',plein);
 if(plein){dit.textContent=coups?'Encore '+(3-coups)+' coup'+(coups<2?'s':'')+' !':'Elle est pleine. Trois coups de marteau et elle est à toi.';b.textContent='donner un coup de marteau';b.disabled=pris;return}
 dit.textContent=cent(e.centimes)+' sur '+e.plein+'. '+(e.repas>=e.repas_max?'Le cochon a bien mangé, il aura faim demain.':e.poche?'Il mange les centimes qui traînent sur ton compte, '+(e.repas_max-e.repas)+' fois encore aujourd’hui.':'Tu n’as pas de centimes sur ton compte. Une vente au Market en laisse souvent.');
 b.textContent=e.poche&&e.repas<e.repas_max?'lui donner mes '+cent(e.poche):'lui donner mes centimes';b.disabled=pris||!e.poche||e.repas>=e.repas_max;
}
async function charger(){const u=moi()?.id||null;z.hidden=!u;if(!u)return;if(u!==qui){qui=u;e=null;coups=0;lot.hidden=true}try{const d=await rpc('voir');if(!pris&&moi()?.id===u){e=d;z.hidden=false;peindre()}}catch(x){z.hidden=true}}
const bouge=(n,k,o)=>calme.matches?Promise.resolve():n.animate(k,o).finished.catch(()=>{});
b.onclick=async()=>{
 if(pris||!e)return;pris=true;b.disabled=true;
 try{
  if(e.centimes>=e.plein){
   coups++;navigator.vibrate?.(30);cochon.dataset.coups=coups;await bouge(corps,[{transform:'none'},{transform:'translate(-7px,2px) rotate(-3deg)'},{transform:'translate(6px,0) rotate(3deg)'},{transform:'translate(-3px,0)'},{transform:'none'}],{duration:300});
   if(coups>=3){const d=await rpc('casser');cochon.classList.add('casse');
    if(!calme.matches){const zone=q('.v77-pieces');for(let i=0;i<34;i++){const m=el('i',i%4===0?'tesson':'');zone.append(m);const a=Math.random()*6.28,r=60+Math.random()*130;m.animate([{transform:'none',opacity:1},{transform:`translate(${Math.cos(a)*r*.7}px,${Math.sin(a)*r*.6-60}px) rotate(200deg)`,opacity:1,offset:.45},{transform:`translate(${Math.cos(a)*r}px,${130+Math.random()*40}px) rotate(520deg)`,opacity:0}],{duration:900+Math.random()*600,easing:'ease-in-out'}).finished.then(()=>m.remove(),()=>m.remove())}await dodo(900)}
    lot.textContent=d.lot.carte?'Dedans, il y avait une légendaire : '+d.lot.carte+' !':'Dedans, il y avait '+d.lot.boosters+' boosters !';lot.hidden=false;coups=0;e=d;cochon.classList.remove('casse');
    await Promise.allSettled([window.v23RefreshInventory?.(),typeof refreshServerBoosters==='function'?refreshServerBoosters():null]);
   }
  }else{
   lot.hidden=true;const d=await rpc('nourrir');
   if(!calme.matches){const zone=q('.v77-pieces');for(let i=0;i<Math.min(9,2+Math.ceil(d.mange/14));i++){const m=el('i');zone.append(m);m.animate([{transform:`translate(${(Math.random()-.5)*50}px,-150px)`,opacity:0},{transform:`translate(${(Math.random()-.5)*24}px,-110px)`,opacity:1,offset:.3},{transform:'translate(0,-52px) scaleY(.5)',opacity:1}],{duration:420,delay:i*90,easing:'ease-in',fill:'both'}).finished.then(()=>m.remove(),()=>m.remove())}await dodo(500);bouge(corps,[{transform:'none'},{transform:'scale(1.04,.95)'},{transform:'scale(.98,1.03)'},{transform:'none'}],{duration:360,iterations:2})}
   e=d;await Promise.allSettled([window.loadMarketWallet?.(),window.v34Refresh?.()]);window.v311Coins?.();
  }
 }catch(x){coups=0;dit.textContent=x.message;pris=false;b.disabled=false;return}
 pris=false;peindre();
};
const nav=window.v2Navigate;window.v2Navigate=function(p,...a){const r=nav.call(this,p,...a);if(p==='v34-bank')charger();return r};
if(document.body.dataset.v2Page==='v34-bank')setTimeout(charger,1200);
supabaseClient.auth.onAuthStateChange(()=>setTimeout(()=>{if((moi()?.id||null)!==qui&&document.body.dataset.v2Page==='v34-bank')charger()},700));
})();
