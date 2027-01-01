/* VACRE 6.6 — Vacre Pet : une chambre, un compagnon, cinq gestes. Les règles sont côté serveur (vacre_pet_action). */
(function(){
'use strict';
const racine=document.getElementById('v66'),P=window.v48Pet;if(!racine||!P)return;
const INK='#292719',calme=matchMedia('(prefers-reduced-motion:reduce)'),dodo=ms=>new Promise(f=>setTimeout(f,ms)),alea=l=>l[Math.floor(Math.random()*l.length)],fmt=n=>Number(n).toLocaleString('fr-FR',{maximumFractionDigits:0});
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const bouton=(c,x,f)=>{const b=el('button',c,x);b.type='button';b.onclick=f;return b};
const svg=(vb,corps,c='')=>`<svg class="${c}" viewBox="${vb}" aria-hidden="true">${corps}</svg>`;
const trait=(d,w=4,c=INK)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const plein=(d,c,w=4)=>`<path d="${d}" fill="${c}" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;

let pet=null,moi=null,anciens=[],mode='',occupe=false,pret=0,pose='',tour=0,derniere=0;
const client=()=>typeof supabaseClient!=='undefined'?supabaseClient:window.supabaseClient;
const surPage=()=>document.body.dataset.v2Page==='vacre-pet';
async function rpc(a,d={}){const {data,error}=await client().rpc('vacre_pet_action',{p_action:a,p_data:d});if(error)throw error;derniere=Date.now();return data}

/* ---------- Rendre visite au compagnon d'un autre : on regarde, on le salue, rien ne change chez lui ---------- */
const VISITE={curieux:['T’es qui, toi ?','C’est comment, chez toi ?','Tu viens d’où ?'],calme:['Entre, installe-toi.','Pas de bruit, c’est parfait.'],joueur:['Tu viens jouer ?','Un invité ! Enfin !'],timide:['Oh… bonjour.','Je me cache derrière la lampe.'],tetu:['J’ai pas dit que tu pouvais entrer.','Touche pas à mon tapis.'],affectueux:['Un câlin, même si je te connais pas ?','Reviens quand tu veux !']};
window.v66Visite=(zone,p,hote)=>{
 const s=el('div','c66-scene v77-visite'),d=el('div','c66-decor'),c=el('div','c66-corps'),f=el('div','c66-fx'),b=el('div','c66-bulle'),bas=el('p','v77-visite-mot'),oeuf=p.stage==='egg',parti=p.stage==='dead'||p.stage==='abandoned';
 s.dataset.moment=moment();d.innerHTML=parti?jardin(p.stage==='dead'):chambre();if(!parti)portrait(d,p,oeuf);s.append(d,c,f,b);
 const faim=p.hunger<25,dort=p.energy<12&&!p.disease;
 const poser=q=>{c.innerHTML=oeuf?P.egg():P.creature({...p,pose:q||(dort?'dort':''),sale:p.hygiene<25,eyes:p.energy<25&&p.eyes!=='etoiles'?'endormis':p.eyes})};
 const parler=t=>{b.textContent=t.replace(/ ([!?…])/g,'\u00a0$1');b.hidden=!t};
 if(parti){s.classList.add(p.stage==='dead'?'mort':'libre');b.hidden=true;c.innerHTML=P.creature({...p,disease:null,fun:90,pose:p.stage==='dead'?'joie':''})}
 else{poser();parler(oeuf?'':p.disease?'Je suis malade… préviens '+hote+'.':dort?'Zzz…':faim?'Dis à '+hote+' que j’ai faim.':alea(VISITE[p.temperament]||VISITE.curieux))}
 const j=jours(Date.parse(p.hatch_at),Date.now());bas.append(el('strong',null,p.name),oeuf?' est encore dans son œuf.':p.stage==='dead'?' n’est plus là.':p.stage==='abandoned'?' est parti explorer le monde.':', niveau '+p.level+'. Plutôt '+(HUMEURS[p.temperament]||'curieux')+', '+(j<1?'né aujourd’hui':j===1?'né hier':'né il y a '+j+' jours')+'.');
 zone.replaceChildren(s,bas);if(parti||oeuf)return;
 let pris=false;const saluer=bouton('v77-saluer','faire une caresse',async()=>{if(pris)return;pris=true;poser('joie');parler(alea(['Ça chatouille !','Encore !','T’es sympa, toi.','Hihi.']));
  if(!calme.matches){c.animate([{transform:'none'},{transform:'translateY(-22px) scale(.97,1.04)'},{transform:'none'}],{duration:420,iterations:2,easing:'ease-in-out'});for(let i=0;i<5;i++){const h=el('div','c66-objet coeur');h.innerHTML=svg('0 0 48 48',GESTES.find(g=>g[0]==='cuddle')[4]);f.append(h);const x=(Math.random()-.5)*170;h.animate([{transform:`translate(${x*.6}px,20px) scale(.3)`,opacity:0},{transform:`translate(${x}px,-50px)`,opacity:1,offset:.3},{transform:`translate(${x*1.2}px,-150px) scale(.9)`,opacity:0}],{duration:1300+i*90,easing:'ease-out',fill:'both'}).finished.then(()=>h.remove(),()=>{})}}
  await dodo(1900);poser();pris=false});zone.append(saluer);c.onclick=()=>saluer.click();
};

/* ---------- Ce que l'on peut faire ---------- */
const GESTES=[
 ['feed','nourrir','hunger','faim',plein('M24 14C17 9 7 13 8 24 9 36 17 43 24 40 31 43 39 36 40 24 41 13 31 9 24 14Z','#e2574c',3)+trait('M24 14C24 9 26 6 30 4',3)+'<path d="M26 9C30 4 36 5 38 7 35 12 30 12 26 9Z" fill="#7ab55c"/>'+trait('M14 22C14 19 16 17 19 17',3,'#ffd0c8')],
 ['sleep','coucher','energy','énergie',plein('M31 6A19 19 0 1 0 42 31 15 15 0 0 1 31 6Z','#f3d64f',3)+trait('M33 13H41L33 22H41',3)],
 ['wash','laver','hygiene','propreté',plein('M9 24H39V32Q39 40 31 40H17Q9 40 9 32Z','#8fc4e6',3)+'<circle cx="17" cy="16" r="6" fill="#fff" stroke="#292719" stroke-width="3"/><circle cx="29" cy="12" r="4.5" fill="#fff" stroke="#292719" stroke-width="3"/><circle cx="34" cy="20" r="3" fill="#fff" stroke="#292719" stroke-width="2.5"/>'+trait('M6 24H42',3)],
 ['play','jouer','fun','jeu','<circle cx="24" cy="24" r="17" fill="#fbf8ee" stroke="#292719" stroke-width="3"/><path d="M24 7A17 17 0 0 1 41 24H24Z" fill="#e2574c"/><path d="M24 41A17 17 0 0 1 7 24H24Z" fill="#4d8bb8"/><circle cx="24" cy="24" r="17" fill="none" stroke="#292719" stroke-width="3"/><circle cx="24" cy="24" r="4" fill="#f3d64f" stroke="#292719" stroke-width="2.5"/>'],
 ['cuddle','câliner','affection','affection',plein('M24 40C8 29 5 21 8 14 12 6 21 7 24 14 27 7 36 6 40 14 43 21 40 29 24 40Z','#ee7f8f',3)+trait('M13 18C13 15 15 13 17 13',3,'#fff')]
];
const MAUX={rhume:['un rhume','s’est enrhumé'],fievre:['de la fièvre','a de la fièvre'],fatigue:['un gros coup de fatigue','est épuisé'],allergie:['une allergie','fait une allergie']};
const HUMEURS={curieux:'curieux',calme:'calme',joueur:'joueur',timide:'timide',tetu:'têtu',affectueux:'affectueux'};
const BONJOUR={curieux:['C’est quoi, derrière l’écran ?','Tu faisais quoi, sans moi ?','J’ai compté les lattes du parquet.'],calme:['On est bien, là.','Prends ton temps.','J’écoutais le silence.'],joueur:['On joue ? On joue ?','J’ai caché la balle. Je sais plus où.','Cap ou pas cap ?'],timide:['Oh… salut.','Tu me regardes encore ?','Je suis content que tu sois là.'],tetu:['Je n’irai pas au lit.','C’est moi qui décide.','Non. Enfin, peut-être.'],affectueux:['Tu m’as manqué !','Un câlin ?','Reste encore un peu.']};
const BESOINS={hunger:['J’ai le ventre vide.','Il reste une pomme ?'],energy:['Je tiens plus debout.','Mes yeux se ferment tout seuls.'],hygiene:['Je sens un peu, non ?','Un bain, ce serait pas du luxe.'],fun:['Je m’ennuie.','On fait un truc ?'],affection:['Tu m’as oublié ?','Personne me fait de câlin.']};
const APRES={feed:['Encore une !','Miam.'],sleep:['J’ai rêvé d’un booster géant.','Ça va mieux.'],wash:['Je brille !','Il reste de la mousse dans mon oreille.'],play:['Encore, encore !','C’était ma balle.'],cuddle:['Encore un.','Moi aussi je t’aime bien.'],heal:['Merci, ça va mieux.','Beurk, le sirop.']};
const TOUCHE=['Ça chatouille !','Hé, doucement !','Hihi.','Caresse-moi, plutôt.','Tu as les doigts froids.'];
const ARTICLES=[['casquette','la casquette',1200],['bonnet','le bonnet',1400],['echarpe','l’écharpe',1500],['gants','les gants',1700],['lunettes','les lunettes',2200]];
const LOOK=[
 ['shape','forme',[['rond','ronde'],['ovale','ovale'],['carre','carrée'],['rectangle','large'],['triangle','triangle'],['losange','losange']]],
 ['color','couleur',[['#f6c453','jaune'],['#ffa96b','orange'],['#ffabb8','rose'],['#c5b5ff','violet'],['#a8d5ff','bleu'],['#b7edbb','vert']]],
 ['eyes','yeux',[['ronds','ronds'],['joyeux','joyeux'],['endormis','endormis'],['etoiles','étoiles']]],
 ['hair','cheveux',[['aucun','aucun'],['houppette','houppette'],['boucle','bouclés'],['epi','en épi']]],
 ['mustache','moustache',[['aucune','aucune'],['fine','fine'],['bouclee','bouclée']]],
 ['beard','barbe',[['aucune','aucune'],['bouc','bouc'],['courte','courte']]]
];
const ONGLETS=[['forme',['shape']],['couleur',['color']],['yeux',['eyes']],['cheveux',['hair']],['barbe',['mustache','beard']]];
const hasard=()=>Object.fromEntries(LOOK.map(([k,,l])=>[k,alea(l)[0]]));
let look=null;

/* ---------- Les décors ---------- */
const heure=()=>new Date().getHours(),moment=()=>{const h=heure();return h>=21||h<7?'nuit':h>=18?'soir':h<9?'matin':'jour'};
const CIEL={matin:['#ffd9b0','#bfe0ea'],jour:['#8ecbea','#d8f0f4'],soir:['#e98a6b','#f8cf8e'],nuit:['#1f2a48','#46557f']};
function fenetre(){
 const m=moment(),[a,b]=CIEL[m],astre=m==='nuit'?'<path d="M128 52a20 20 0 1 0 17 30 17 17 0 0 1-17-30Z" fill="#fff4d2"/><g fill="#fff4d2"><circle cx="62" cy="60" r="2.6"/><circle cx="84" cy="88" r="2"/><circle cx="104" cy="44" r="2"/><circle cx="58" cy="106" r="2"/><circle cx="150" cy="112" r="2.4"/></g>'
  :`<circle cx="${m==='jour'?136:m==='matin'?74:128}" cy="${m==='jour'?66:m==='matin'?122:126}" r="19" fill="${m==='soir'?'#ffe2a0':'#ffeaa0'}"/>`+(m==='jour'?'<path d="M50 88q4-15 19-11 8-13 21-3 14-2 13 14Z" fill="#fff"/>':'');
 const v=m==='nuit'?['#2c4a4b','#22393c']:m==='soir'?['#8f8a5a','#6c7a4e']:['#9bc98a','#74ad6b'];
 return svg('0 0 200 230',`<defs><linearGradient id="v66-ciel" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient><clipPath id="v66-vitre"><path d="M36 190V96A64 64 0 0 1 164 96V190Z"/></clipPath></defs>
 <path d="M28 198V96A72 72 0 0 1 172 96V198Z" fill="#fff8e6" stroke="${INK}" stroke-width="5"/><g clip-path="url(#v66-vitre)"><path d="M0 0H200V230H0Z" fill="url(#v66-ciel)"/>${astre}<path d="M20 160Q70 120 118 154T190 146V200H20Z" fill="${v[0]}"/><path d="M20 178Q90 150 190 176V200H20Z" fill="${v[1]}"/></g>
 <path d="M36 190V96A64 64 0 0 1 164 96V190Z" fill="none" stroke="${INK}" stroke-width="4"/><path d="M100 32V190M36 118H164" stroke="${INK}" stroke-width="11"/><path d="M100 34V188M38 118H162" stroke="#fff8e6" stroke-width="5"/>
 ${plein('M12 20C44 32 48 74 30 118 26 150 28 176 24 204H6V20Z','#d9634f',4)}${plein('M188 20C156 32 152 74 170 118 174 150 172 176 176 204H194V20Z','#d9634f',4)}${trait('M20 40C28 60 26 90 18 118M180 40C172 60 174 90 182 118',3,'#b4473a')}
 ${trait('M0 18H200',8)}${trait('M4 18H196',2.5,'#e9b64a')}<rect x="16" y="196" width="168" height="15" rx="4" fill="#fff8e6" stroke="${INK}" stroke-width="4"/>`,'c66-fenetre')}
const cadre=()=>{return svg('0 0 190 210',`<rect x="22" y="14" width="98" height="98" rx="6" fill="#b98146" stroke="${INK}" stroke-width="5"/><rect x="35" y="27" width="72" height="72" fill="#cfe3e0" stroke="${INK}" stroke-width="3.5"/><g class="c66-portrait"></g>
 <rect x="6" y="176" width="178" height="13" rx="4" fill="#b98146" stroke="${INK}" stroke-width="4"/>${trait('M30 190V206M160 190V206',5)}
 ${plein('M22 176V134H36V176Z','#4d8bb8',3.5)}${plein('M36 176V126H48V176Z','#e9b64a',3.5)}${plein('M48 176V140H64V176Z','#d9634f',3.5)}${plein('M67 176L79 137 91 141 80 176Z','#7ab08a',3.5)}
 ${plein('M124 176L120 150H164L160 176Z','#d98a5a',3.5)}${plein('M142 150C126 146 120 130 122 118 136 122 143 134 142 150ZM142 150C140 130 148 114 162 110 166 128 158 146 142 150Z','#6fa568',3.5)}`,'c66-etagere')};
const lampe=()=>svg('0 0 120 250',`<ellipse cx="60" cy="238" rx="34" ry="8" fill="#b98146" stroke="${INK}" stroke-width="4"/>${trait('M60 236V84',9)}${trait('M60 234V86',3,'#e9b64a')}${plein('M34 30H86L106 88H14Z','#f6e3b0',4.5)}${trait('M24 76H96',3,'#d9b867')}`,'c66-lampe');
const panier=()=>svg('0 0 170 90',`${plein('M8 40Q8 82 44 82H126Q162 82 162 40Z','#b98146',4.5)}${trait('M24 58H146M36 72H134',3,'#8d5f31')}${plein('M10 38C14 14 44 24 58 18 76 8 96 10 112 18 130 24 158 14 160 38 140 54 30 54 10 38Z','#fff4d2',4.5)}${trait('M44 32Q84 44 126 32',3,'#dcc991')}`,'c66-panier');
const tapis=()=>svg('0 0 460 96',`<ellipse cx="230" cy="48" rx="224" ry="43" fill="#c94f57" stroke="${INK}" stroke-width="4.5"/><ellipse cx="230" cy="48" rx="196" ry="34" fill="none" stroke="#ffe0a3" stroke-width="5"/><ellipse cx="230" cy="48" rx="164" ry="25" fill="#d9634f"/>`,'c66-tapis');
const chambre=()=>`<div class="c66-mur"></div><div class="c66-lambris"></div><div class="c66-sol"></div><div class="c66-lueur"></div>${fenetre()}${cadre()}${lampe()}${panier()}${tapis()}`;
function jardin(mort){
 const e=[[60,52,2.4],[140,110,2],[212,40,2.6],[300,86,2],[352,34,2],[546,40,2.4],[600,100,2],[676,60,2.8],[760,120,2],[846,44,2.4],[884,150,2],[40,170,2],[470,60,2]].map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#fff4d2"/>`).join('');
 const fleur=(x,y,c,s=1)=>`<g transform="translate(${x} ${y}) scale(${s})">${trait('M0 0V-26',4,'#3f7a5a')}<path d="M0-6Q-12-8-13-18-2-17 0-6Z" fill="#4f9168"/><g fill="${c}" stroke="${INK}" stroke-width="2.5"><circle cy="-38" r="7"/><circle cx="9" cy="-31" r="7"/><circle cx="6" cy="-21" r="7"/><circle cx="-6" cy="-21" r="7"/><circle cx="-9" cy="-31" r="7"/></g><circle cy="-29" r="5.5" fill="#f3d64f" stroke="${INK}" stroke-width="2.5"/></g>`;
 const c=mort?['#1d2744','#4a5688','#33506a','#28465a','#2f5e55']:['#8ecbea','#e4f3ec','#a9cf9f','#8bbd84','#74ad6b'];
 return svg('0 0 900 470',`<defs><linearGradient id="v66-nuit" x2="0" y2="1"><stop stop-color="${c[0]}"/><stop offset="1" stop-color="${c[1]}"/></linearGradient></defs><path d="M0 0H900V470H0Z" fill="url(#v66-nuit)"/>${mort?e+'<g transform="translate(-36 66)"><circle cx="610" cy="84" r="60" fill="#fff4d218"/><circle cx="610" cy="84" r="36" fill="#fff4d2"/></g><g transform="translate(-36 66)" fill="#ecdcae"><circle cx="600" cy="76" r="7"/><circle cx="622" cy="94" r="5"/><circle cx="617" cy="70" r="3.5"/></g>':'<circle cx="575" cy="150" r="34" fill="#ffeaa0"/><path d="M290 170q6-24 32-17 12-20 34-5 24-3 22 22Z" fill="#fff"/>'}
 <g transform="translate(0 -44)"><path d="M0 330Q170 230 380 312T900 268V520H0Z" fill="${c[2]}"/><path d="M0 366Q260 300 520 352T900 330V520H0Z" fill="${c[3]}"/><path d="M0 404Q450 352 900 404V520H0Z" fill="${c[4]}"/>
 ${mort?`<ellipse cx="450" cy="420" rx="112" ry="14" fill="#1b3a3a"/>${plein('M378 418V318A72 66 0 0 1 522 318V418Z','#c9cfca',5)}<path d="M390 414V320A60 55 0 0 1 432 268" fill="none" stroke="#e6eae4" stroke-width="6" stroke-linecap="round"/>${fleur(346,424,'#ee7f8f')}${fleur(322,428,'#f6f0dc',.8)}${fleur(552,424,'#f6f0dc')}${fleur(578,428,'#a8c8ee',.85)}`
  :`<path d="M424 520C414 430 520 400 470 366 440 346 486 332 500 326" fill="none" stroke="#e8d5a4" stroke-width="30" stroke-linecap="round"/>${fleur(300,430,'#ee7f8f')}${fleur(330,436,'#f6f0dc',.8)}${fleur(620,430,'#a8c8ee')}`}</g>`,'c66-jardin').replace('<svg ','<svg preserveAspectRatio="xMidYMax slice" ')}

/* ---------- La scène ---------- */
const scene=el('div','c66-scene'),decor=el('div','c66-decor'),corps=el('div','c66-corps'),fx=el('div','c66-fx'),bulle=el('div','c66-bulle');scene.append(decor,corps,fx,bulle);
const tete=el('header','c66-tete'),sous=el('div','c66-sous'),etat=el('p','c66-etat');etat.setAttribute('role','status');
racine.append(tete,scene,sous);
let bulleT=0;const dire=(t,ms=0)=>{clearTimeout(bulleT);bulle.textContent=t||'';bulle.hidden=!t;if(ms)bulleT=setTimeout(()=>dire(humeur()),ms)};
const note=(t,mal)=>{etat.textContent=t||'';etat.classList.toggle('mal',!!mal)};
const bas=()=>GESTES.map(g=>[g[2],pet[g[2]]]).filter(x=>x[1]<25).sort((a,b)=>a[1]-b[1])[0];
function humeur(){if(!pet||pet.stage!=='alive')return '';if(pet.disease)return 'Je me sens pas bien…';const b=bas();return b?alea(BESOINS[b[0]]):alea(BONJOUR[pet.temperament]||BONJOUR.curieux)}
/* Le petit cadre au mur. */
function portrait(ou,qui,oeuf){
 const g=ou.querySelector('.c66-portrait');if(!g)return;const v=P.visage(qui.shape),q=document.createElementNS('http://www.w3.org/2000/svg','svg');for(const [k,x] of [['x','36.5'],['y','28.5'],['width','69'],['height','69'],['viewBox',oeuf?'20 28 200 212':`40 ${v.face-78} 160 160`]])q.setAttribute(k,x);
 q.innerHTML=(oeuf?P.egg():P.creature({...qui,disease:null,fun:90,equipped:[]})).replace(/^<svg[^>]*>|<\/svg>$/g,'');g.replaceChildren(q)}
function dessiner(){
 if(mode==='vie')corps.innerHTML=P.creature({...pet,pose:pose||(pet.energy<12&&!pet.disease?'dort':''),sale:pet.hygiene<25,eyes:pet.energy<25&&pet.eyes!=='etoiles'?'endormis':pet.eyes});
 else if(mode==='oeuf')corps.innerHTML=P.egg();
 else if(mode==='parti')corps.innerHTML=P.creature({...pet,disease:null,fun:90,pose:pet.stage==='dead'?'joie':''});
 else if(mode==='creer')corps.innerHTML=P.creature({...look,equipped:[]});
 portrait(decor,mode==='creer'?look:pet,mode==='oeuf');
}
function monter(m){ // change d'écran
 mode=m;racine.dataset.mode=m;fx.replaceChildren();note('');const parti=m==='parti';scene.classList.toggle('mort',parti&&pet.stage==='dead');scene.classList.toggle('libre',parti&&pet.stage!=='dead');scene.dataset.moment=moment();
 decor.innerHTML=parti?jardin(pet.stage==='dead'):chambre();scene.querySelectorAll(':scope>.c66-appel').forEach(x=>x.remove());bulle.hidden=true}

/* ---------- Les écrans ---------- */
const jours=(a,b)=>Math.max(0,Math.floor((b-a)/864e5)),duree=(a,b)=>{const j=jours(a,b),h=Math.floor((b-a)/36e5);return j>1?j+' jours':j===1?'1 jour':h>1?h+' heures':'moins d’une heure'};
const requis=n=>50+n*25;
function titre(h,p){tete.replaceChildren();const g=el('div');g.append(el('h1',null,h));if(p)g.append(el('p',null,p));tete.append(g);return g}
function afficher(){
 tour++;
 if(!moi){racine.dataset.mode='vide';mode='';titre('vacre pet','Un petit compagnon rien qu’à toi. Connecte-toi pour en adopter un.');const b=bouton('c66-gros','se connecter',()=>window.toggleAccount?.(true));sous.replaceChildren(b);scene.hidden=true;return}
 scene.hidden=false;
 if(!pet)return creer();
 if(pet.stage==='egg')return oeuf();
 if(pet.stage==='alive')return vie();
 parti();
}
function parti(){
 monter('parti');const mort=pet.stage==='dead',fin=mort&&pet.sick_since?Date.parse(pet.sick_since)+864e5:Date.parse(pet.last_tick),t=Date.parse(pet.hatch_at);
 titre(pet.name+(mort?' n’est plus là':' vit sa vie'),mort?`Il a vécu ${duree(t,fin)} avec toi, jusqu’au niveau ${pet.level}.`:`Vous vous êtes séparés au niveau ${pet.level}.`);dessiner();
 if(mort){const s=decor.querySelector('svg'),x=(y,txt,k,w)=>{const n=document.createElementNS('http://www.w3.org/2000/svg','text');n.setAttribute('x','450');n.setAttribute('y',y);n.setAttribute('text-anchor','middle');n.setAttribute('fill','#3b4340');n.setAttribute('font-size',k);n.setAttribute('font-weight',w);n.setAttribute('font-family','Nunito,system-ui,sans-serif');n.textContent=txt;s.append(n);const L=n.getComputedTextLength?.()||0;if(L>122){n.setAttribute('textLength','122');n.setAttribute('lengthAdjust','spacingAndGlyphs')}};
  const d=z=>new Date(z).toLocaleDateString('fr-FR',{day:'numeric',month:'short'});x(318,pet.name,24,900);x(342,d(t)===d(fin)?d(t):d(t)+' – '+d(fin),15,700)}
 const a=el('div','c66-appel');a.append(bouton('c66-gros','créer un nouveau Vacre',()=>{creer();scrollTo({top:0,behavior:calme.matches?'auto':'smooth'})}));scene.append(a);
 const mal=MAUX[pet.disease]?.[0];
 sous.replaceChildren(el('p','c66-mot',mort?(mal?`Il avait ${mal} et n’a pas été soigné dans les 24 heures.`:'Il est tombé malade et n’a pas été soigné dans les 24 heures.')+(pet.owned?.length?' Ses accessoires t’attendent pour le prochain.':''):'Il est parti explorer le monde.'+(pet.owned?.length?' Ses accessoires t’attendent pour le prochain.':'')),souvenirs())}
function oeuf(){
 monter('oeuf');titre(pet.name,'Ton œuf est au chaud.');dessiner();const b=el('div','c66-compte');b.append(el('span',null,'éclosion dans'),el('strong'));
 sous.replaceChildren(b,el('p','c66-mot','Reste ici, ou reviens plus tard : il t’attendra.'),etat);compter()}
const attente=()=>Math.max(0,Math.ceil((Date.parse(pet.hatch_at)-Date.now())/1000));
function compter(){const s=sous.querySelector('.c66-compte strong');if(s){const t=attente();s.textContent=Math.floor(t/60)+':'+String(t%60).padStart(2,'0')}}
let anneaux={},soin=null,souffle=null;
function vie(){
 monter('vie');const g=titre(pet.name);g.append(el('p','c66-bio'));const n=el('div','c66-niveau');n.innerHTML='<span></span><i><b></b></i><small></small>';tete.append(n);
 soin=el('div','c66-soin');const tx=el('p'),bs=bouton('c66-gros','soigner',()=>agir('heal'));soin.append(tx,bs);
 const l=el('div','c66-gestes');anneaux={};
 for(const [k,nom,cle,quoi,ico] of GESTES){const b=bouton('c66-geste',null,()=>agir(k));b.dataset.k=k;b.innerHTML=`<span class="c66-rond"><svg viewBox="0 0 84 84" aria-hidden="true"><circle cx="42" cy="42" r="37"/><circle class="c66-jauge" cx="42" cy="42" r="37" pathLength="100"/></svg>${svg('0 0 48 48',ico,'c66-ico')}</span>`;b.append(el('strong',null,nom),el('small'));anneaux[cle]=[b,quoi,nom];l.append(b)}
 souffle=el('p','c66-souffle');
 const h=el('h2',null,'sa garde-robe'),r=el('div','c66-robe');
 for(const [k,nom,prix] of ARTICLES){const b=bouton('c66-article',null,()=>habit(k));b.dataset.k=k;b.innerHTML=P.item(k);b.append(el('strong',null,nom.replace(/^(la |le |les |l’)/,'')),el('small'));r.append(b)}
 const adieu=el('div','c66-adieu');const demander=()=>adieu.replaceChildren(el('p',null,`Te séparer de ${pet.name} ? Il ne reviendra pas.`),bouton('c66-non','oui, on se sépare',abandon),bouton('c66-lien','non, je le garde',repos)),repos=()=>adieu.replaceChildren(bouton('c66-lien','me séparer de '+pet.name,demander));repos();
 sous.replaceChildren(soin,l,souffle,etat,h,r,souvenirs(),adieu);maj();dire(humeur())}
function maj(){ // remet les valeurs à jour sans tout redessiner
 if(mode!=='vie')return;dessiner();const age=jours(Date.parse(pet.hatch_at),Date.now());
 tete.querySelector('.c66-bio').textContent=`Plutôt ${HUMEURS[pet.temperament]||'curieux'}, `+(age<1?'né aujourd’hui':age===1?'né hier':'né il y a '+age+' jours')+'.';
 const n=tete.querySelector('.c66-niveau'),max=pet.level>=50,q=requis(pet.level);n.querySelector('span').textContent='niveau '+pet.level;n.querySelector('b').style.width=(max?100:pet.xp/q*100)+'%';n.querySelector('small').textContent=max?'au maximum':pet.xp+' / '+q;
 for(const c in anneaux){const [b,quoi,nom]=anneaux[c],v=pet[c];b.querySelector('small').textContent=v+' %';b.classList.toggle('bas',v<25);b.classList.toggle('moyen',v>=25&&v<50);b.querySelector('.c66-jauge').style.strokeDasharray=v+' 100';b.setAttribute('aria-label',`${nom}, ${quoi} à ${v} sur 100`)}
 soin.hidden=!pet.disease;if(pet.disease){const h=Math.max(0,24-(Date.now()-Date.parse(pet.sick_since))/36e5);soin.querySelector('p').textContent=`${pet.name} ${MAUX[pet.disease]?.[1]||'est malade'}. `+(h>=1.5?`Il te reste ${Math.floor(h)} heures pour le soigner, c’est gratuit.`:'Soigne-le tout de suite, c’est gratuit.')}
 for(const b of sous.querySelectorAll('.c66-article')){const k=b.dataset.k,a=pet.owned?.includes(k),e=pet.equipped?.includes(k);b.classList.toggle('porte',e);if(a)b.setAttribute('aria-pressed',String(e));b.querySelector('small').textContent=a?(e?'porté':'rangé'):fmt(ARTICLES.find(x=>x[0]===k)[2])+' U'}
 geler()}
function geler(){if(mode!=='vie')return;const t=Math.ceil((pret-Date.now())/1000),g=t>0;for(const b of sous.querySelectorAll('.c66-geste,.c66-soin button'))b.disabled=occupe||g;souffle.textContent=g&&!occupe?`Il souffle un peu, encore ${t} s.`:''}

function souvenirs(){
 const d=document.createDocumentFragment();if(!anciens.length)return d;const l=el('div','c66-anciens');
 for(const a of anciens){const f=el('figure'),v=P.visage(a.apparence.shape),i=el('div','c66-photo');i.innerHTML=P.creature({...a.apparence,fun:90});const s=i.firstChild;s.setAttribute('viewBox',`30 ${v.face-90} 180 180`);s.setAttribute('aria-label',a.nom);s.classList.add('c66-fixe');
  const c=el('figcaption');c.append(el('strong',null,a.nom),el('small',null,'niveau '+a.niveau),el('small',null,duree(Date.parse(a.ne_le),Date.parse(a.fini_le))+' avec toi'));f.append(i,c);l.append(f)}
 d.append(el('h2',null,'ils t’ont accompagné'),l);return d}

/* ---------- Créer un compagnon ---------- */
let onglet=0,nomSaisi='';
function creer(){
 look||=hasard();monter('creer');const retour=!!pet;titre('nouveau compagnon',retour?`${pet.name} rejoindra tes souvenirs.`:'Il éclora une minute après.');
 const d=el('div','c66-appel c66-de');d.append(bouton('c66-des','au hasard',()=>{look=hasard();dessiner();options();if(!calme.matches)corps.animate([{transform:'none'},{transform:'scale(.9,1.08)',offset:.3},{transform:'none'}],{duration:380,easing:'ease-out'})}));scene.append(d);
 const at=el('div','c66-atelier'),nav=el('div','c66-onglets'),ch=el('div','c66-choix'),fin=el('form','c66-fin'),i=el('input'),b=el('button','c66-gros');nav.setAttribute('role','tablist');
 ONGLETS.forEach(([n],k)=>{const t=bouton('',n,()=>{onglet=k;options()});t.setAttribute('role','tab');nav.append(t)});
 for(const [k,nom,l] of LOOK){const g=el('fieldset');g.dataset.k=k;g.append(el('legend',null,nom));const r=el('div','c66-rang');for(const [v,t] of l){const o=bouton('c66-option',null,()=>{look[k]=v;dessiner();options()});o.dataset.v=v;o.setAttribute('aria-label',nom+' : '+t);o.append(el('span','c66-vue'),el('small',null,t));r.append(o)}g.append(r);ch.append(g)}
 i.maxLength=24;i.placeholder='Son nom';i.setAttribute('aria-label','Nom de ton Vacre');i.autocomplete='off';i.enterKeyHint='done';i.value=nomSaisi;
 const lib=()=>{nomSaisi=i.value;const n=i.value.trim();b.replaceChildren('créer',el('span',null,n?' '+n:' mon Vacre'))};i.oninput=lib;b.type='submit';lib();
 fin.onsubmit=async e=>{e.preventDefault();if(occupe)return;const n=i.value.trim();if(!n){note('Donne-lui un nom.',true);i.focus();return}occupe=true;b.disabled=true;note('');
  try{const neuf=await rpc('adopt',{name:n,...look});const avait=!!pet;pet=neuf;look=null;nomSaisi='';pret=0;if(avait)await lireAnciens();occupe=false;afficher();scrollTo({top:0,behavior:calme.matches?'auto':'smooth'})}catch(x){occupe=false;b.disabled=false;note(x.message,true)}};
 fin.append(i,b);at.append(nav,ch,fin,etat);if(retour)at.append(bouton('c66-lien','revenir',()=>afficher()));sous.replaceChildren(at);dessiner();options()}
function options(){
 [...sous.querySelectorAll('.c66-onglets button')].forEach((b,k)=>b.setAttribute('aria-selected',String(k===onglet)));
 for(const g of sous.querySelectorAll('.c66-choix fieldset')){const k=g.dataset.k;g.classList.toggle('actif',ONGLETS[onglet][1].includes(k));
  for(const o of g.querySelectorAll('.c66-option')){const v=o.dataset.v;o.setAttribute('aria-pressed',String(look[k]===v));const vue=o.firstChild;
   if(k==='color'){vue.style.setProperty('--teinte',v);vue.className='c66-vue teinte';continue}
   const a={...look,equipped:[],[k]:v},m=P.visage(a.shape);vue.innerHTML=P.creature(a);const s=vue.firstChild;s.classList.add('c66-fixe');s.removeAttribute('role');s.removeAttribute('aria-label');s.setAttribute('aria-hidden','true');
   s.setAttribute('viewBox',k==='shape'?'0 10 240 240':k==='eyes'?`64 ${m.face-50} 112 112`:k==='hair'?`50 ${m.top-46} 140 140`:`62 ${m.face-24} 116 116`)}}}

/* ---------- Les gestes ---------- */
const objet=(h,c)=>{const e=el('div','c66-objet '+c);e.innerHTML=h;fx.append(e);return e};
const joue=(e,k,o)=>calme.matches?Promise.resolve():e.animate(k,{fill:'both',...o}).finished.catch(()=>{});
const ICO=k=>svg('0 0 48 48',GESTES.find(g=>g[0]===k)[4]);
const monte=(h,n,c,ms=1500)=>{for(let i=0;i<n;i++)setTimeout(()=>{if(!fx.isConnected)return;const e=objet(h,c),x=(Math.random()-.5)*190;e.style.setProperty('--x',x+'px');joue(e,[{transform:`translate(${x*.6}px,20px) scale(.3)`,opacity:0},{transform:`translate(${x}px,-40px) scale(1)`,opacity:1,offset:.3},{transform:`translate(${x*1.2}px,-150px) scale(.9)`,opacity:0}],{duration:ms,easing:'ease-out'}).then(()=>e.remove())},i*170)};
const saute=(h=26,n=2)=>calme.matches?0:corps.animate([{transform:'none'},{transform:'scale(1.06,.92)',offset:.18},{transform:`translateY(${-h}px) scale(.96,1.05)`,offset:.5},{transform:'scale(1.05,.94)',offset:.85},{transform:'none'}],{duration:480,iterations:n,easing:'ease-in-out'});
const prendre=p=>{pose=p;dessiner()};
const SCENES={
 async feed(){const e=objet(ICO('feed'),'pomme');await joue(e,[{transform:'translate(120px,-190px) rotate(80deg)'},{transform:'translate(0,0) rotate(0)'}],{duration:520,easing:'cubic-bezier(.4,0,.7,1)'});prendre('mange');for(const s of [.78,.5,.0]){await dodo(330);e.style.scale=s;monte('<i></i>',2,'miette',500)}e.remove();await dodo(260);prendre('joie');saute(18,1);await dodo(500)},
 async sleep(){scene.classList.add('dodo');prendre('dort');for(let i=0;i<4;i++){const z=objet(svg('0 0 40 40',trait('M8 8H32L8 32H32',6,'#fff4d2')),'z');joue(z,[{transform:'translate(50px,-30px) scale(.4)',opacity:0},{transform:'translate(80px,-80px) scale(.8)',opacity:1,offset:.4},{transform:'translate(120px,-150px) scale(1.1)',opacity:0}],{duration:1500}).then(()=>z.remove());await dodo(620)}await dodo(400);scene.classList.remove('dodo');prendre('joie');await dodo(350)},
 async wash(){const b=objet(svg('0 0 300 130',plein('M14 26H286L270 92Q264 120 234 120H66Q36 120 30 92Z','#fbf8ee',5)+trait('M40 48L50 92',5,'#d9d2bd')+plein('M4 16H296V34H4Z','#fbf8ee',5)+'<g fill="#fff" stroke="#292719" stroke-width="3.5"><circle cx="60" cy="12" r="16"/><circle cx="92" cy="6" r="20"/><circle cx="130" cy="13" r="15"/><circle cx="172" cy="5" r="21"/><circle cx="210" cy="13" r="15"/><circle cx="240" cy="9" r="17"/></g>'),'bain');joue(b,[{transform:'translateY(60px)',opacity:0},{transform:'none',opacity:1}],{duration:320,easing:'ease-out'});prendre('joie');monte('<i></i>',12,'bulles',1300);const a=calme.matches?0:corps.animate([{transform:'rotate(-3deg)'},{transform:'rotate(3deg)'}],{duration:240,iterations:8,direction:'alternate'});await dodo(2000);a&&a.cancel();joue(b,[{opacity:1},{transform:'translateY(60px)',opacity:0}],{duration:260}).then(()=>b.remove());pet.hygiene=Math.max(pet.hygiene,40);monte(svg('0 0 40 40','<path d="M20 2 24 16 38 20 24 24 20 38 16 24 2 20 16 16Z" fill="#fff4d2" stroke="#292719" stroke-width="3"/>'),4,'eclat',900);prendre('joie');await dodo(600);if(calme.matches)b.remove()},
 async play(){const e=objet(ICO('play'),'balle');prendre('joie');saute(34,4);await joue(e,[{transform:'translate(-190px,40px)'},{transform:'translate(-90px,-110px) rotate(180deg)',easing:'ease-in'},{transform:'translate(0,-60px) rotate(300deg)',easing:'ease-out'},{transform:'translate(100px,-140px) rotate(480deg)',easing:'ease-in'},{transform:'translate(170px,60px) rotate(640deg)',easing:'ease-out'},{transform:'translate(60px,-120px) rotate(460deg)',easing:'ease-in'},{transform:'translate(-20px,-70px) rotate(300deg)',easing:'ease-out'},{transform:'translate(-190px,60px) rotate(60deg)'}],{duration:2000});if(calme.matches)await dodo(900);e.remove()},
 async cuddle(){prendre('joie');monte(ICO('cuddle'),7,'coeur',1500);if(!calme.matches)corps.animate([{transform:'none'},{transform:'rotate(-5deg) scale(1.03)'},{transform:'rotate(5deg) scale(1.03)'},{transform:'none'}],{duration:900,iterations:2,easing:'ease-in-out'});await dodo(1900)},
 async heal(){const e=objet(svg('0 0 60 90',plein('M20 6H40V22L52 36V80Q52 86 46 86H14Q8 86 8 80V36L20 22Z','#d98ad0',4)+plein('M17 2H43V14H17Z','#fbf8ee',4)+'<path d="M8 48H52V72H8Z" fill="#fbf8ee"/>'+trait('M30 52V68M22 60H38',5,'#c94f57')),'fiole');await joue(e,[{transform:'translate(150px,-80px)',opacity:0},{transform:'translate(70px,-30px) rotate(-20deg)',opacity:1,offset:.4},{transform:'translate(48px,-24px) rotate(-105deg)',opacity:1}],{duration:900,easing:'ease-in-out'});prendre('mange');await dodo(700);e.remove();prendre('joie');monte(svg('0 0 40 40','<path d="M15 4H25V15H36V25H25V36H15V25H4V15H15Z" fill="#7ab55c" stroke="#292719" stroke-width="3" stroke-linejoin="round"/>'),6,'eclat',1200);saute(24,2);await dodo(1100)}
};
async function agir(k){
 if(occupe||!pet||pet.stage!=='alive'||pret>Date.now())return;occupe=true;note('');clearTimeout(bulleT);bulle.hidden=true;geler();const avant=pet.level,t=tour;
 // sur téléphone, la scène doit être visible pendant l'animation
 const r=scene.getBoundingClientRect();if(r.top<56)scrollBy({top:r.top-76,behavior:calme.matches?'auto':'smooth'});
 try{const [neuf]=await Promise.all([rpc(k),SCENES[k]()]);if(t!==tour)return;pet=neuf;pret=Date.now()+20500-Math.min(20000,Math.max(0,Date.now()-derniere));pose='';maj();
  if(pet.stage!=='alive'){afficher();return}
  if(pet.level>avant)fete();else dire(alea(APRES[k]),3600)}
 catch(e){pose='';maj();note(e.message,true);dire(humeur());synchro()}
 finally{occupe=false;scene.classList.remove('dodo');geler()}}
function fete(){const f=el('div','c66-fete');f.append(el('strong',null,'niveau '+pet.level));fx.append(f);prendre('joie');saute(36,3);
 for(let i=0;i<26&&!calme.matches;i++){const c=el('div','c66-confetti');c.style.background=['#f3d64f','#e2574c','#4d8bb8','#7ab55c','#ee7f8f'][i%5];fx.append(c);const x=(Math.random()-.5)*420;c.animate([{transform:'translate(0,-40px)',opacity:1},{transform:`translate(${x*.8}px,${-140-Math.random()*90}px) rotate(200deg)`,opacity:1,offset:.35,easing:'ease-in'},{transform:`translate(${x}px,170px) rotate(700deg)`,opacity:0}],{duration:1500+Math.random()*700,easing:'ease-out',fill:'both'}).finished.then(()=>c.remove()).catch(()=>{})}
 dire('J’ai grandi !',4000);setTimeout(()=>{f.remove();if(mode==='vie'&&!occupe){pose='';dessiner()}},2600)}
async function eclore(){
 if(occupe)return;occupe=true;const t=tour;
 try{const neuf=await rpc('sync');if(neuf.stage==='egg'){occupe=false;return}
  if(mode==='oeuf'&&t===tour&&surPage()){const s=corps.firstElementChild;
   if(!calme.matches){await s.animate([{transform:'none'},{transform:'rotate(-9deg)'},{transform:'rotate(9deg)'},{transform:'none'}],{duration:260,iterations:4}).finished;fx.append(el('div','c66-eclair'));await dodo(260)}
   pet=neuf;occupe=false;afficher();prendre('joie');saute(30,2);for(const c of ['haut','bas']){const e=objet(P.egg(),'coquille '+c);joue(e,[{transform:'none',opacity:1},{transform:c==='haut'?'translate(90px,-150px) rotate(70deg)':'translateY(40px)',opacity:0}],{duration:800,easing:'ease-out'}).then(()=>e.remove());if(calme.matches)e.remove()}
   dire('Coucou ! C’est toi, mon humain ?',5000);setTimeout(()=>{if(mode==='vie'&&!occupe){pose='';dessiner()}},1800)}
  else{pet=neuf;occupe=false;afficher()}}
 catch(e){occupe=false;note(e.message,true)}}
async function abandon(){if(occupe)return;occupe=true;try{pet=await rpc('abandon');occupe=false;afficher();scrollTo({top:0})}catch(e){occupe=false;note(e.message,true)}}

/* ---------- Garde-robe : on essaie avant d'acheter ---------- */
const dlg=el('dialog','c66-essai');racine.append(dlg);dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});
const porter=k=>[...(pet.equipped||[]).filter(x=>!(['casquette','bonnet'].includes(k)&&['casquette','bonnet'].includes(x))),k];
async function habit(k){
 if(occupe||!pet)return;const [,nom,prix]=ARTICLES.find(x=>x[0]===k);
 if(pet.owned?.includes(k)){occupe=true;note('');try{pet=await rpc('equip',{item:k});maj();saute(14,1)}catch(e){note(e.message,true)}finally{occupe=false;geler()}return}
 const v=el('div','c66-miroir');v.innerHTML=P.creature({...pet,disease:null,fun:90,equipped:porter(k)});
 const solde=typeof uracoin!=='undefined'?Number(uracoin):NaN,court=solde<prix,m=el('p','c66-etat'),a=bouton('c66-gros',court?'pas assez d’urabucks':'acheter pour '+fmt(prix)+' U',async()=>{if(occupe)return;occupe=true;a.disabled=true;
  try{pet=await rpc('buy',{item:k});dlg.close();maj();saute(24,2);dire('C’est pour moi ?!',4000);scene.scrollIntoView({block:'center',behavior:calme.matches?'auto':'smooth'});window.loadMarketWallet?.()}catch(e){m.textContent=e.message;a.disabled=false}finally{occupe=false;geler()}});
 a.disabled=court;m.classList.add('mal');m.setAttribute('role','status');dlg.setAttribute('aria-label','Essayer '+nom);
 dlg.replaceChildren(v,el('h2',null,nom),el('p',null,court?`Il te manque ${fmt(Math.ceil(prix-solde))} U.`:'Il restera dans ta garde-robe, même pour tes prochains compagnons.'),m,a,bouton('c66-lien','une autre fois',()=>dlg.close()));dlg.showModal()}

/* ---------- Toucher et caresser ---------- */
let doigt=null;
corps.addEventListener('pointerdown',e=>{doigt={x:e.clientX,d:0,t:Date.now()};try{corps.setPointerCapture(e.pointerId)}catch(x){}});
corps.addEventListener('pointermove',e=>{if(!doigt||mode!=='vie')return;doigt.d+=Math.abs(e.clientX-doigt.x);doigt.x=e.clientX;if(doigt.d>260&&!occupe){doigt=null;if(pret>Date.now()){dire('Hihi, encore !',2200);saute(8,1);monte(ICO('cuddle'),2,'coeur',1200)}else agir('cuddle')}});
const lache=()=>{if(!doigt)return;const court=doigt.d<12;doigt=null;if(!court||occupe)return;if(mode==='vie'){dire(pet.disease?'Aïe…':alea(TOUCHE),2400);saute(16,1)}else if(mode==='oeuf'){if(!calme.matches)corps.animate([{transform:'none'},{transform:'rotate(-7deg)'},{transform:'rotate(7deg)'},{transform:'none'}],{duration:300,iterations:2});dire(alea(['Toc toc.','Ça bouge, là-dedans.','…','Patience !']));clearTimeout(bulleT);bulleT=setTimeout(()=>dire(''),1800)}else if(mode==='creer')saute(14,1);else if(mode==='parti')dire(pet.stage==='dead'?'Merci pour tout.':'Je t’enverrai une carte !',3000)};
corps.addEventListener('pointerup',lache);corps.addEventListener('pointercancel',()=>{doigt=null});

/* ---------- Mise à jour ---------- */
async function lireAnciens(){const {data}=await client().from('vacre_66_pet_souvenirs').select('nom,apparence,niveau,ne_le,fini_le,fin').order('fini_le',{ascending:false}).limit(24);anciens=Array.isArray(data)?data:[]}
let lecture=null;
async function start(){
 if(lecture)return lecture;
 return lecture=(async()=>{try{
  const id=(await client()?.auth.getSession())?.data?.session?.user?.id||null;
  if(!id){moi=null;pet=null;anciens=[];afficher();return}
  if(id!==moi){moi=id;pet=null;look=null;pret=0}
  const [{data,error}]=await Promise.all([client().from('vacre_pet').select('*').eq('user_id',id).maybeSingle(),lireAnciens()]);if(error)throw error;
  const neuf=data?await rpc('sync'):null;if(occupe)return;const avant=pet;pet=neuf;
  if(pet)pret=Math.max(pret,Math.min(Date.now()+20000,Date.parse(pet.last_action_at)+20500));
  if(mode==='vie'&&pet?.stage==='alive'&&avant?.born_at===pet.born_at){pose='';maj();dire(humeur())}else if(mode!=='creer'||pet?.stage==='egg'||pet?.stage==='alive')afficher();
 }catch(e){if(!mode){titre('vacre pet','Impossible de charger ton compagnon.');scene.hidden=true;sous.replaceChildren(etat,bouton('c66-gros','réessayer',()=>start()));racine.dataset.mode='vide'}note(e.message,true)}finally{lecture=null}})()}
async function synchro(){if(occupe||!pet)return;try{const n=await rpc('sync');if(occupe)return;const change=n.stage!==pet.stage;pet=n;change?afficher():maj()}catch(e){}}
setInterval(()=>{if(!surPage()||document.hidden||!pet)return;if(mode==='oeuf'){compter();if(attente()<=0&&!occupe&&Date.now()-derniere>1500)eclore();return}if(mode==='vie'){geler();if(Date.now()-derniere>60000&&!occupe)synchro()}},500);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&surPage())start()});
window.vacrePetStart=start;window.vacrePetRefresh=start;
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
