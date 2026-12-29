/* VACRE 5.5 — Choix du thème. Gardé sur l'appareil. La lune de l'en-tête passe de Nuit au dernier thème clair. */
(function(){
'use strict';
const T=[['creme','Crème','#fbf8ee','#25282a','#f3da63','#fffdf7'],['nuit','Nuit','#1b1d1f','#111314','#f3da63','#2f3335'],['aero','Frutiger Aero','','#0a4672','#a9e34b','#ffffffd9'],['bonbon','Bonbon','#fff1f6','#5a2145','#ff9ec4','#fff'],['console','Console','#c9d3a5','#1f2b1a','#a3b84c','#dbe3bd']];
const lire=k=>{try{return localStorage.getItem(k)}catch(e){return null}},ecrire=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
const btn=document.getElementById('vacre-theme-toggle');let actuel='creme';
function mettre(t,garder){
 if(!T.some(x=>x[0]===t))t='creme';actuel=t;const b=document.body;b.classList.toggle('vacre-dark',t==='nuit');if(t==='creme'||t==='nuit')delete b.dataset.theme;else b.dataset.theme=t;
 if(btn){btn.textContent=t==='nuit'?'☀':'☾';btn.setAttribute('aria-pressed',String(t==='nuit'));btn.setAttribute('aria-label',t==='nuit'?'Revenir au thème clair':'Passer en thème nuit')}
 if(garder){ecrire('vacre-theme',t);if(t!=='nuit')ecrire('vacre-theme-clair',t)}
 document.querySelectorAll('.v55-themes input').forEach(i=>i.checked=i.value===t);
}
/* La Nuit des Morts : il fait nuit pour tous, puis chacun retrouve son thème */
window.v55Nuit=on=>mettre(on?'nuit':lire('vacre-theme')||(lire('vacre-theme-v21')==='dark'?'nuit':'creme'));
mettre(lire('vacre-theme')||(lire('vacre-theme-v21')==='dark'?'nuit':'creme'));
btn?.addEventListener('click',()=>mettre(actuel==='nuit'?lire('vacre-theme-clair')||'creme':'nuit',true));
/* Une mini-page VACRE aux couleurs du thème */
const apercu=([k,,fond,encre,accent,carte])=>`<svg viewBox="0 0 150 96" aria-hidden="true">${k==='aero'?'<image href="theme-aero.svg" width="150" height="96" preserveAspectRatio="xMidYMax slice"/>':`<path fill="${fond}" d="M0 0H150V96H0Z"/>`}<path fill="${encre}" d="M0 0H30V96H0Z"/><rect x="5" y="22" width="20" height="8" rx="${k==='console'?0:4}" fill="${accent}"/><g fill="#fff" opacity=".45"><rect x="6" y="36" width="15" height="3"/><rect x="6" y="46" width="18" height="3"/><rect x="6" y="56" width="12" height="3"/></g><rect x="39" y="12" width="102" height="42" rx="${k==='console'?1:7}" fill="${accent}"/>${k==='aero'?'<path d="M39 19q0-7 7-7h88q7 0 7 7v13H39Z" fill="#fff" opacity=".5"/>':''}<rect x="46" y="21" width="46" height="8" rx="2" fill="${encre}"/><rect x="46" y="37" width="28" height="9" rx="${k==='console'?0:4}" fill="${encre}"/><rect x="39" y="62" width="47" height="24" rx="${k==='console'?1:6}" fill="${carte}"/><rect x="94" y="62" width="47" height="24" rx="${k==='console'?1:6}" fill="${carte}"/></svg>`;
window.v55Themes=()=>{const f=document.createElement('fieldset');f.className='v55-themes';f.setAttribute('aria-label','Thème du site');
 for(const t of T){const l=document.createElement('label');l.innerHTML=`<input type="radio" name="v55-theme" value="${t[0]}">${apercu(t)}<span></span>`;l.querySelector('span').textContent=t[1];const i=l.querySelector('input');i.checked=t[0]===actuel;i.onchange=()=>mettre(t[0],true);f.append(l)}return f};
})();
