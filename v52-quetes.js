/* VACRE 5.2 — Les quêtes : chaque étape est un objet qu'on remplit, un chemin de niveaux, des tampons pour les succès. */
(function(){
'use strict';
const root=document.getElementById('journal');if(!root||typeof v38State==='undefined')return;
const $=id=>document.getElementById(id),INK='#25282a',el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const D={ /* dessins 32 × 32 ; la couleur --f se remplit quand l'étape est faite */
 booster:'<path d="M7 5 10 3 13 5 16 3 19 5 22 3 25 5V27L22 29 19 27 16 29 13 27 10 29 7 27Z"/><path d="M12 12 16 21 20 12" fill="none"/>',
 pet:'<path d="M16 27C5 20 4 14 5.5 10.5 8 6 13.5 7 16 11.5 18.5 7 24 6 26.5 10.5 28 14 27 20 16 27Z"/>',
 craft:'<path d="M13 4H19V12L26 25Q27 28 24 28H8Q5 28 6 25L13 12Z"/><path d="M10 20H22M12 4H20" fill="none"/>',
 evolve:'<path d="M16 4 27 15H20V28H12V15H5Z"/>',
 new_card:'<rect x="7" y="4" width="18" height="24" rx="3"/><path d="M16 11 19 16 16 21 13 16Z" fill="none"/>',
 gift:'<path d="M5 13H27V28H5ZM3 8H29V13H3Z"/><path d="M16 8V28M16 8C9 8 9 2 13 3 15 3.5 16 6 16 8 16 6 17 3.5 19 3 23 2 23 8 16 8Z" fill="none"/>',
 pet_hatch:'<path d="M16 3C22 3 26 12 26 18 26 25 22 29 16 29S6 25 6 18C6 12 10 3 16 3Z"/><path d="M6 18 11 15 15 19 20 14 26 18" fill="none"/>',
 bot:'<rect x="6" y="10" width="20" height="16" rx="4"/><path d="M16 10V4M12 17V19M20 17V19M12 23H20" fill="none"/>',
 mythic_10:'<path d="M16 3 20 12 29 13 22 19 24 28 16 23 8 28 10 19 3 13 12 12Z"/>',
 level3_5:'<path d="M5 25V11L11 16 16 7 21 16 27 11V25Z"/>'
};
const pic=k=>`<svg viewBox="0 0 32 32" aria-hidden="true"><g fill="var(--f)" stroke="var(--s)" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">${D[k]||D.new_card}</g></svg>`;
const T={booster:['Le collectionneur','Ouvre 6 boosters'],pet:['Le compagnon fidèle','Occupe-toi 5 fois de ton Vacre Pet'],craft:['L’alchimiste','Prépare 2 mélanges à la Vacrerie'],evolve:['La grande évolution','Fais évoluer 3 cartes'],new_card:['L’explorateur','Découvre 10 nouvelles cartes'],gift:['Le cœur sur la main','Réponds à 3 demandes de cartes'],pet_hatch:['Première naissance','Fais éclore ton premier Vacre Pet'],bot:['La machine ultime','Active l’Urabot'],mythic_10:['Collectionneur mythique','Possède 10 mythiques différents'],level3_5:['Maître de l’évolution','Monte 5 cartes au niveau 3']};
const ALLER={booster:'accueil',pet:'vacre-pet',craft:'vacrerie',evolve:'collection',new_card:'accueil',gift:'assemblee'};
const lot=r=>[r?.coins?Number(r.coins).toLocaleString('fr-FR',{maximumFractionDigits:2})+' U':'',r?.boosters?r.boosters+' booster'+(r.boosters>1?'s':''):'',r?.xp?r.xp+' XP':''].filter(Boolean).join(', ');

root.innerHTML=`<h2>quêtes</h2><p id="q52-non" class="b52-non"></p><div id="q52" hidden>
<section class="q52-chemin"><div class="q52-niv"><strong id="v38-level-title">Niveau <b id="v38-level">1</b></strong><span id="v38-level-xp"></span></div><div class="q52-xp"><i id="v38-level-bar"></i></div><div class="q52-piste" id="q52-piste" tabindex="0" aria-label="Récompenses de niveau"></div></section>
<section><div class="q52-titre"><h3>Aujourd’hui</h3><span id="q52-j"></span></div><div id="q52-daily"></div></section>
<section><div class="q52-titre"><h3>Cette semaine</h3><span id="q52-s"></span></div><div id="q52-weekly"></div></section>
<section><div class="q52-titre"><h3>Succès</h3></div><div id="q52-achievement" class="q52-tampons"></div></section></div><p id="v38-status" class="q52-etat" role="status" aria-live="polite"></p>`;

const prend=(m,x)=>{const b=el('button','q52-prendre',x||'récupérer');b.type='button';b.disabled=v38State.busy;b.onclick=()=>v38Claim(m.kind,m.key,m.period);return b};
function quete(m){
 const p=Math.min(Number(m.progress||0),m.target),n=Number(m.target),fini=p>=n,a=el('article','q52-q'+(m.claimed?' faite':fini?' prete':'')),g=el('div','q52-txt'),[t,d]=T[m.key]||[m.key,''];
 g.append(el('h4',null,t),el('p',null,m.previous?d+' (mission du '+new Date(m.period+'T12:00').toLocaleDateString('fr-FR',{day:'numeric',month:'long'})+')':d));
 const s=el('div','q52-pas');s.setAttribute('role','img');s.setAttribute('aria-label',p+' sur '+n);for(let i=0;i<n;i++){const x=el('i',i<p?'ok':'');x.innerHTML=pic(m.key);s.append(x)}
 const f=el('div','q52-fin');f.append(el('span',null,lot(m.reward)));
 if(m.claimed)f.append(el('em',null,'récupérée'));else if(fini)f.append(prend(m));else{const b=el('button','q52-aller','y aller');b.type='button';b.onclick=()=>v2Navigate(ALLER[m.key]||'accueil');f.append(b)}
 a.append(g,s,f);return a;
}
function tampon(m){
 const p=Math.min(Number(m.progress||0),m.target),fini=p>=m.target,a=el('article','q52-t'+(fini?' ok':'')),[t,d]=T[m.key]||[m.key,''],r=el('div','q52-rond');r.innerHTML=pic(m.key);
 a.append(r,el('h4',null,t),el('p',null,d));if(m.claimed)a.append(el('em',null,'obtenu'));else if(fini)a.append(prend(m));else a.append(el('span',null,m.target>1?p+' sur '+m.target:lot(m.reward)));return a;
}
function piste(l,pris){
 const z=$('q52-piste'),avant=z.scrollLeft,vide=!z.childNodes.length;z.replaceChildren();
 for(let n=5;n<=100;n+=5){const boost=n%10===0,m={kind:'level',key:String(n),period:null},o=el('div','q52-borne'+(l>=n?' ok':'')),r={coins:boost?0:200+n*20,boosters:boost?(n===100?10:n/10):0};
  const ic=el('div','q52-prix');ic.innerHTML=boost?pic('booster'):'<svg viewBox="0 0 32 32" aria-hidden="true"><g fill="var(--f)" stroke="var(--s)" stroke-width="2.4"><circle cx="16" cy="16" r="12"/><path d="M12 11V17Q12 21 16 21T20 17V11" fill="none" stroke-linecap="round"/></g></svg>';
  o.append(ic,el('b',null,n),el('span',null,lot(r)));if(l>=n&&!pris.has(n))o.append(prend(m,'prendre'));else if(pris.has(n))o.append(el('em',null,'pris'));z.append(o)}
 if(vide){const c=[...z.children].find((x,i)=>!pris.has((i+1)*5));if(c)z.scrollLeft=Math.max(0,c.offsetLeft-60)}else z.scrollLeft=avant;
}
window.v38Paint=function(){
 const s=v38State.data;$('q52').hidden=!s;$('q52-non').hidden=!!s;const dot=$('v38-journal-dot');if(!s){if(dot)dot.hidden=true;return}
 const l=s.level||{},n=Number(l.level||1),pris=new Set((s.claimed_levels||[]).map(Number));
 $('v38-level').textContent=n;$('v38-level-xp').textContent=n>=100?'niveau maximum':Number(l.xp_in_level||0).toLocaleString('fr-FR')+' / '+Number(l.xp_next||0).toLocaleString('fr-FR')+' XP';$('v38-level-bar').style.width=(l.xp_next?Math.min(100,l.xp_in_level/l.xp_next*100):100)+'%';
 for(const k of ['daily','weekly','achievement'])$('q52-'+k).replaceChildren(...(s.missions||[]).filter(m=>m.kind===k).map(k==='achievement'?tampon:quete));
 piste(n,pris);
 if(dot)dot.hidden=!(s.missions||[]).some(m=>Number(m.progress)>=Number(m.target)&&!m.claimed)&&![...Array(20)].some((_,i)=>(i+1)*5<=n&&!pris.has((i+1)*5));
 horloge();
};
function horloge(){
 const p=new Date(new Date().toLocaleString('en-US',{timeZone:'Europe/Paris'})),m=1440-p.getHours()*60-p.getMinutes(),j=(8-(p.getDay()||7))-1,h=Math.floor(m/60);
 $('q52-j').textContent='encore '+(h?h+' h ':'')+(m%60)+' min';$('q52-s').textContent=j?'encore '+j+' jour'+(j>1?'s':'')+(h?' et '+h+' h':''):'encore '+(h?h+' h ':'')+(m%60)+' min';
}
setInterval(()=>{if(document.body.dataset.v2Page==='journal')horloge()},30000);
v38Paint();if(moi())v38Refresh();function moi(){try{return currentUser}catch(e){return null}}
})();
