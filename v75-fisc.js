/* VACRE 7.5 — Frauder le fisc : un jeu tiré au sort. Combat (v39.js), shifumi, ou course par-dessus les huissiers.
   Le serveur tire le jeu, joue le shifumi, place les huissiers et rejoue la course saut par saut. */
(function(){
'use strict';
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const U=n=>Number(n||0).toLocaleString('fr-FR',{maximumFractionDigits:2})+' U',calme=matchMedia('(prefers-reduced-motion:reduce)');
const rpc=async(n,a={})=>{const {data,error}=await supabaseClient.rpc(n,a);if(error)throw error;return data},dodo=ms=>new Promise(r=>setTimeout(r,ms));

/* ---------- Dessins en pixels : une lettre = une couleur ---------- */
const PAL={k:'#25262c',h:'#5c4146',s:'#d39c79',w:'#fff',e:'#251e27',m:'#7b302a',n:'#262e41',c:'#fff0dd',r:'#a93239',p:'#33323e',b:'#17171c',y:'#d2ba70',z:'#805a38',t:'#242d42',S:'#c8a17f',j:'#367a96',J:'#235770',q:'#282f45',B:'#101722',g:'#f3da63',G:'#b98a35',o:'#273d52',a:'#8d949c',A:'#6a7178',l:'#c3cad1'};
const HAUT=['....kkkkkk......','....kkkkkk......','..kkkkkkkkkk....','...ssssssssh....','...eesseessh....','...wesswessh....','...ssssssssh....','...smmmmsssh....','...smwwmsssh....','....smmssn......','yyy.nccrccnnn...','yzynnccrccnnnn..','yyysnccrccnnnn..','yzyssccrccnn.nn.','yyy..nccrcnn.nn.','.....ncccnnn.ss.','.....nnnnnnn....'];
const CHAPEAU=['....kkkkkk......','....kkkkkk......','....kkkkkk......','....rrrrrr......','....kkkkkk......'];
const J1=['.....ppppppp....','....ppp..ppp....','....pp....pp....','....pp....ppp...','...bbb....bbb...'],J2=['.....ppppppp....','.....pppppp.....','......pppp......','......pppp......','.....bbbbb......'];
const VHAUT=['....tttttt......','...tttttttt.....','...ttttttttttt..','...tSSSSSSS.....','...tSSSSeSS.....','...SSSSSeSS.....','...SSSSSSSS.....','....SSSSmmS.....','....SSSSSS......','gg.jjjjjjjj.....','gGgjjjjjjjjj....','gggjJJjjjjjjj...','gGgjJJJjjjSS....','gggSSJjjjj......','.ggSjjjjjj......','...jjjjjjj......'];
const V1=['...qqqqqqq......','..qqqqqqqqq.....','.BqqB...qqq.....','.BB......qqB....','.........BBB....'],V2=['...qqqqqqq......','....qqqqq.......','....qqqq........','....qqqqB.......','...BBBBB........'];
const OBJETS=[['....oooooo....','...olllaaAo...','..olllaaaAAo..','.ollaaaaaaAAo.','.olaaaaaaAAAo.','oaaaaaaaaAAAAo','oaaaaaaaAAAAAo','oaaAaaaAAAAAAo','.oAAAAAAAAAAo.','..oooooooooo..'],
['.oooooooooo...','.owwwwwwwwoo..','.owzzzzwwwowo.','.owwwwwwwwooo.','.owzzzzzzzzwo.','.owwwwwwwwwwo.','.owzzzzzzzzwo.','.owwwwwwwwwwo.','.owzzzzwrrrwo.','.owwwwwwrwrwo.','.owwwwwwrrrwo.','.oooooooooooo.'],
['oo........oo..','olo......olo..','.olo....olo...','..olo..olo....','...olool......','....oloo......','....oooo......','..rro..orr....','.rr.r..r.rr...','.r..r..r..r...','.rrrr..rrrr...','..rr....rr....']];
const cache=new Map();
function image(cle,L){let c=cache.get(cle);if(c)return c;c=document.createElement('canvas');c.width=Math.max(...L.map(x=>x.length));c.height=L.length;const x=c.getContext('2d');L.forEach((l,y)=>[...l].forEach((p,i)=>{if(PAL[p]){x.fillStyle=PAL[p];x.fillRect(i,y,1,1)}}));cache.set(cle,c);return c}
const IM={h1:()=>image('h1',[...HAUT,...J1]),h2:()=>image('h2',[...HAUT,...J2]),g1:()=>image('g1',[...CHAPEAU,...HAUT.slice(2),...J1]),g2:()=>image('g2',[...CHAPEAU,...HAUT.slice(2),...J2]),v1:()=>image('v1',[...VHAUT,...V1]),v2:()=>image('v2',[...VHAUT,...V2]),o0:()=>image('o0',OBJETS[0]),o1:()=>image('o1',OBJETS[1]),o2:()=>image('o2',OBJETS[2])};
window.v75Images=IM;
function pixel(nom,px,cl){const s=IM[nom](),c=el('canvas','px '+(cl||''));c.width=s.width;c.height=s.height;c.style.width=s.width*px+'px';c.style.height=s.height*px+'px';c.getContext('2d').drawImage(s,0,0);c.setAttribute('aria-hidden','true');return c}

/* ---------- Le cadre ---------- */
let boite=null,corps=null,titre=null,occupe=false,arret=null,avantFocus=null;
function cadre(t){
 if(!boite){boite=el('div','v75-fisc');boite.setAttribute('role','dialog');boite.setAttribute('aria-modal','true');boite.setAttribute('aria-labelledby','v75-titre');const f=el('div','v75-cadre');titre=el('h2');titre.id='v75-titre';corps=el('div','v75-corps');f.append(titre,corps);boite.append(f);document.body.append(boite);
  for(const n of ['touchstart','touchmove','touchend'])boite.addEventListener(n,e=>e.stopPropagation(),{passive:true});
  boite.addEventListener('keydown',e=>{if(e.key!=='Tab')return;const L=[...boite.querySelectorAll('button:not(:disabled)')];if(!L.length)return;const i=L.indexOf(document.activeElement);if(e.shiftKey&&i<=0){e.preventDefault();L[L.length-1].focus()}else if(!e.shiftKey&&i===L.length-1){e.preventDefault();L[0].focus()}})}
 if(boite.hidden||!boite.classList.contains('ouvert')){avantFocus=document.activeElement;boite.hidden=false;boite.classList.add('ouvert');document.documentElement.classList.add('v75-bloque')}
 titre.textContent=t;corps.replaceChildren();return corps;
}
function fermer(){arret?.();arret=null;if(!boite)return;boite.hidden=true;boite.classList.remove('ouvert');document.documentElement.classList.remove('v75-bloque');avantFocus?.focus?.({preventScroll:true})}
const ouvert=()=>!!boite&&!boite.hidden;
function boutons(...L){const d=el('div','v75-boutons');for(const [t,f,c] of L){const b=el('button',c||'',t);b.type='button';b.onclick=()=>{if(!occupe)f(b)};d.append(b)}return d}
function decor(...n){const d=el('div','v75-decor');d.append(...n);return d}
const bulle=t=>el('p','v75-bulle',t);
function erreur(e){let p=corps.querySelector('.v75-erreur');if(!p){p=el('p','v75-erreur');p.setAttribute('role','alert');corps.append(p)}p.textContent=e.message||String(e)}
async function rafraichir(){await Promise.allSettled([refreshServerBoosters(),loadMarketWallet(),v23RefreshInventory(),window.v39RefreshShop?.(),window.v28Shop?.()])}

/* ---------- 1. Ce qui est en jeu ---------- */
async function commencer(genre,arg,prixCarte){
 if(occupe||!currentUser||ouvert())return;occupe=true;
 try{
  const e=await rpc('vacre_39_battle_state');if(e?.active){reprendre(e);return}
  const q=await rpc('vacre_39_quote',{p_quantity:genre==='pack'?arg:1});if(!q.can_fraud&&genre==='pack')throw Error('Il faut au moins 5 000 U pour frauder.');
  const prix=genre==='pack'?Number(q.price):Number(prixCarte),taxe=genre==='pack'?Number(q.tax):Math.round(prix*Number(q.rate))/100;
  const c=cadre('contrôle fiscal'),quoi=genre==='pack'?(arg>1?arg+' boosters':'1 booster'):arg;
  const liste=el('dl','v75-mise');for(const [a,b,k] of [[quoi,U(prix)],['si tu gagnes','pas d’impôt','ok'],['si tu perds','impôt doublé : '+U(2*taxe),'non']]){const r=el('div');r.append(el('dt',null,a),el('dd',k||'',b));liste.append(r)}
  c.append(decor(pixel('h1',5),bulle('Et l’impôt ? '+U(taxe)+', s’il te plaît.')),liste,el('p','v75-note','Le jeu est tiré au sort. Pendant la partie, '+U(prix+2*taxe)+' sont mis de côté. Tu reçois ton achat dans tous les cas.'),
   boutons(['tenter la fraude',async()=>{occupe=true;corps.querySelectorAll('button').forEach(b=>b.disabled=true);try{const s=genre==='pack'?await rpc('vacre_39_fight_start',{p_quantity:arg}):await rpc('vacre_39_card_start',{p_card:arg});window.loadMarketWallet?.();await tirage(s);reprendre(s,true)}catch(x){corps.querySelectorAll('button').forEach(b=>b.disabled=false);erreur(x)}finally{occupe=false}},'fort'],['laisser tomber',fermer]));
  corps.querySelector('.fort').focus({preventScroll:true});
 }catch(x){alert(x.message)}finally{occupe=false}
}
/* ---------- 2. Le tirage ---------- */
const JEUX=[['combat','le combat','h1'],['shifumi','le shifumi','o2'],['course','la course','v1'],['invasion','l’invasion','o1']];
async function tirage(s){
 const c=cadre('le fisc choisit le jeu'),d=el('div','v75-tirage'),T=JEUX.map(([k,n,i])=>{const t=el('div','v75-jeu');t.append(pixel(i,i[0]==='o'?5:3.4),el('b',null,n));d.append(t);return t}),dit=el('p','v75-note','');dit.setAttribute('role','status');c.append(d,dit);
 const but=Math.max(0,JEUX.findIndex(j=>j[0]===s.jeu)),n=calme.matches?0:JEUX.length*3+but;
 for(let i=0;i<=n;i++){const k=calme.matches?but:i%JEUX.length;T.forEach((t,j)=>t.classList.toggle('ici',j===k));await dodo(60+Math.pow(i/Math.max(1,n),3)*260)}
 T[but].classList.add('choisi');dit.textContent='Ce sera '+JEUX[but][1]+' !';await dodo(1100);
}
/* ---------- 3. La règle, puis le jeu ---------- */
function reprendre(s,neuf){
 const jeu=s.jeu||'combat',lance=jeu==='combat'?s.turns>0:s.partie&&Object.keys(s.partie).length>0,n=30;
 if(jeu==='combat'&&lance){combat(s);return}
 const c=cadre(jeu==='combat'?'le combat':jeu==='shifumi'?'shifumi':jeu==='invasion'?'l’invasion':'la course');
 if(jeu==='combat')c.append(decor(pixel('v1',5),pixel('h1',5),bulle('Tu vas payer.')),el('p','v75-regle','Fais tomber l’huissier à zéro avant lui. Chaque carte jouée est perdue, mais si tu gagnes, tu récupères les siennes.'));
 else if(s.jeu==='shifumi'){if(lance){shifumi(s);return}c.append(decor(pixel('h1',5),bulle('Pierre, feuille ou ciseaux ?')),el('p','v75-regle','Le premier à 3 manches gagne. En cas d’égalité, on rejoue.'))}
 else if(jeu==='invasion')c.append(decor(pixel('h1',3.4),pixel('h2',3.4),pixel('h1',3.4),bulle('On vient pour les impôts.')),el('p','v75-regle','Repousse 24 huissiers à coups de pièces, avant qu’ils arrivent en bas. Évite leurs feuilles d’impôt. '+(lance?'Tu as quitté la partie : c’est ton dernier essai, avec une seule vie.':'Tu as 3 vies.')),el('p','v75-note','Glisse le doigt pour bouger et tirer. Au clavier\u00a0: les flèches et la barre espace.'));
 else c.append(decor(pixel('v1',5),pixel('h1',5),bulle('Paye, paye, paye !')),el('p','v75-regle','Saute par-dessus '+n+' huissiers. '+(lance?'Tu as quitté la course : c’est ton dernier essai, sans erreur possible.':'Tu as droit à une erreur, pas deux.')),el('p','v75-note','Touche l’écran, ou la barre espace, pour sauter.'));
 const B=[[lance?'reprendre':'c’est parti',()=>jeu==='combat'?combat(s):jeu==='shifumi'?shifumi(s):jeu==='invasion'?invasion(s):course(s),'fort']];if(!lance)B.push(['payer l’impôt : '+U(s.tax),payer]);if(!neuf)B.push(['plus tard',fermer]);
 c.append(boutons(...B));c.querySelector('.fort').focus({preventScroll:true});
}
async function payer(){occupe=true;try{const d=await rpc('vacre_39_fight_abandon');const c=cadre('impôt payé');c.append(decor(pixel('h1',5),bulle('Merci bien.')),el('p','v75-regle','Tu as payé '+U(d.tax)+' d’impôt et reçu ton achat.'),boutons(['fermer',fermer,'fort']));rafraichir()}catch(e){erreur(e)}finally{occupe=false}}
function fin(gagne,taxe,detail){
 const c=cadre(gagne?'fraude réussie':'rattrapé par le fisc');
 c.append(decor(...(gagne?[pixel('v1',5),bulle('Même pas mal.')]:[pixel('h1',5),bulle('Paye, paye, paye !')])),el('p','v75-regle',gagne?'Tu ne paies pas les '+U(taxe)+' d’impôt.':'Impôt doublé : tu paies '+U(2*taxe)+'.'),el('p','v75-note',(detail?detail+' ':'')+'Ton achat est arrivé.'),boutons(['fermer',fermer,'fort']));
 c.classList.toggle('gagne',gagne);corps.querySelector('.fort').focus({preventScroll:true});rafraichir();
}

/* ---------- Shifumi ---------- */
const NOMS=['pierre','feuille','ciseaux'];
function shifumi(s){
 const c=cadre('shifumi'),p={moi:Number(s.partie?.moi||0),lui:Number(s.partie?.lui||0)};
 const scene=el('div','v75-shi'),cote=(cl,im,nom)=>{const d=el('div','v75-cote '+cl),pts=el('div','v75-points');for(let i=0;i<3;i++)pts.append(el('i'));const main=el('div','v75-main');d.append(el('b',null,nom),pts,main,pixel(im,4,'qui'));scene.append(d);return {pts,main}};
 const moi=cote('moi','v1','toi'),lui=cote('lui','h1','l’huissier'),dit=el('p','v75-regle','À toi de jouer.');dit.setAttribute('role','status');
 const points=()=>{for(const [x,n] of [[moi,p.moi],[lui,p.lui]]){[...x.pts.children].forEach((i,k)=>i.classList.toggle('plein',k<n));x.pts.setAttribute('aria-label',n+' sur 3');x.pts.setAttribute('role','img')}};points();
 const choix=el('div','v75-choix');NOMS.forEach((n,k)=>{const b=el('button');b.type='button';b.append(pixel('o'+k,4),el('span',null,n));b.onclick=()=>jouer(k);choix.append(b)});
 c.append(scene,dit,choix);let pris=false;
 async function jouer(k){
  if(pris)return;pris=true;choix.querySelectorAll('button').forEach((b,i)=>{b.disabled=true;b.classList.toggle('mien',i===k)});scene.classList.remove('g','p');
  moi.main.replaceChildren(pixel('o0',4.4));lui.main.replaceChildren(pixel('o0',4.4));scene.classList.add('secoue');dit.textContent='Shi… fu… mi !';
  try{const [d]=await Promise.all([rpc('vacre_75_shifumi',{p_coup:k}),dodo(calme.matches?200:900)]);
   scene.classList.remove('secoue');moi.main.replaceChildren(pixel('o'+k,4.4));lui.main.replaceChildren(pixel('o'+d.lui_coup,4.4));p.moi=d.moi;p.lui=d.lui;points();
   scene.classList.add(d.resultat===1?'g':d.resultat===2?'p':'n');dit.textContent=NOMS[k]===NOMS[d.lui_coup]?'Égalité, on rejoue.':d.resultat===1?(k===2?'Tes ciseaux gagnent':'Ta '+NOMS[k]+' gagne')+' la manche !':'« Paye ! » L’huissier prend la manche.';
   if(d.status!=='active'){await dodo(1500);fin(d.status==='won',Number(d.tax),'Score : '+d.moi+' à '+d.lui+'.');return}
  }catch(e){scene.classList.remove('secoue');dit.textContent='Coup refusé : '+e.message}
  pris=false;choix.querySelectorAll('button').forEach(b=>b.disabled=false);
 }
}

/* ---------- La course ---------- */
/* Même règle que le serveur : un saut dure 640 ms ; il faut être assez haut pendant tout le passage de l'huissier. */
const SAUT=640,marge=g=>g===2?133:83,dist=t=>.3*t+.000004*t*t;
async function course(){
 occupe=true;let D;try{D=await rpc('vacre_75_depart')}catch(e){erreur(e);occupe=false;return}occupe=false;
 if(D.status==='lost'){fin(false,Number(D.tax),'Tu as quitté la course deux fois.');return}
 const c=cadre('la course'),O=D.o.map(([t,g,w])=>({t,g,w,e:0})),N=O.length,FIN=O[N-1].t+1500;let vies=D.vies;
 const haut=el('div','v75-haut'),compte=el('b',null,'0 sur '+N),jauge=el('span','v75-jauge'),reste=el('span',null,'');jauge.append(el('i'));haut.append(compte,jauge,reste);
 const vie=()=>{reste.textContent=vies>1?'une erreur permise':'plus d’erreur permise';reste.classList.toggle('chaud',vies<2)};vie();
 const cv=el('canvas','v75-piste');cv.setAttribute('role','img');cv.setAttribute('aria-label','Course : touche l’écran ou la barre espace pour sauter par-dessus les huissiers');cv.tabIndex=0;const pause=el('p','v75-pause','En pause. Touche pour reprendre.');pause.hidden=true;const boiteP=el('div','v75-boite');boiteP.append(cv,pause);c.append(haut,boiteP);cv.focus({preventScroll:true});
 const x=cv.getContext('2d');let W=620,H=300,ech=1;
 const taille=()=>{const l=cv.clientWidth||340,r=Math.min(3,devicePixelRatio||1);W=Math.max(430,Math.min(740,l*1.12));H=l<520?W*.82:W*.46;cv.style.height=Math.round(l*H/W)+'px';cv.width=Math.round(l*r);cv.height=Math.round(l*H/W*r);ech=cv.width/W};taille();const ro=new ResizeObserver(taille);ro.observe(boiteP);
 let t=0,avant=0,sauts=[],enPause=false,fini=false,choc=-9999,image_=0,passes=0;
 const PX=64,dernier=()=>sauts.length?sauts[sauts.length-1]:-99999;
 const hauteur=q=>{for(let i=sauts.length-1;i>=0&&i>=sauts.length-2;i--){const u=(q-sauts[i])/SAUT;if(u>=0&&u<=1)return 4*u*(1-u)}return 0};
 function sauter(e){if(e){if(e.type==='keydown'&&!/^( |ArrowUp|Enter)$/.test(e.key))return;e.preventDefault();if(e.repeat)return}
  if(enPause){enPause=false;pause.hidden=true;avant=performance.now();return}if(fini)return;
  const q=Math.round(t+Math.min(40,Math.max(0,performance.now()-avant))),l=dernier()+SAUT;if(q>=l)sauts.push(q);else if(l-q<=150)sauts.push(l)}
 boiteP.addEventListener('pointerdown',sauter);boite.addEventListener('keydown',sauter);
 const cache_=()=>{if(document.hidden&&!fini){enPause=true;pause.hidden=false}};document.addEventListener('visibilitychange',cache_);
 arret=()=>{fini=true;cancelAnimationFrame(image_);ro.disconnect();boite.removeEventListener('keydown',sauter);document.removeEventListener('visibilitychange',cache_)};
 function juger(){for(const o of O){if(o.e)continue;if(t<o.t-o.w)break;const a=marge(o.g),b=SAUT-a;const s=sauts.find(s=>s+a<=o.t-o.w&&s+b>=o.t-o.w);if(!s&&s!==0||t>=s+b&&s+b<o.t+o.w){o.e=2;vies--;choc=t;vie();if(vies<=0){perdre();return}}else if(t>=o.t+o.w){o.e=1;passes++}compte.textContent=O.filter(o=>o.e).length+' sur '+N;jauge.firstChild.style.transform='scaleX('+O.filter(o=>o.e).length/N+')'}}
 async function perdre(){fini=true;dessin();await dodo(900);envoyer()}
 async function envoyer(){arret?.();arret=null;for(let k=0;;k++){try{const r=await rpc('vacre_75_arrivee',{p_sauts:sauts});fin(r.status==='won',Number(r.tax),r.status==='won'?(r.touches?'Un huissier t’a frôlé, ça passe quand même.':'Aucun huissier ne t’a touché.'):passes+' huissiers évités sur '+N+'.');return}catch(e){if(k>=2){const c=cadre('la course');c.append(el('p','v75-regle','Le résultat n’est pas parti : '+e.message),boutons(['réessayer',()=>envoyer(),'fort'],['fermer',fermer]));return}await dodo(900)}}}
 /* Dessin */
 const bloc=(f,a,b,l,h)=>{x.fillStyle=f;x.fillRect(Math.round(a),Math.round(b),Math.round(l),Math.round(h))};
 const perso=(im,px,py,k)=>x.drawImage(im,Math.round(px),Math.round(py-im.height*k),im.width*k,im.height*k);
 function batiment(a,sol,k){const c1='#a9cdea',c2='#93bbdd';if(k%3===0){bloc(c1,a,sol-92,132,92);for(let i=0;i<5;i++)bloc(c2,a+12+i*24,sol-70,11,70);x.fillStyle=c2;x.beginPath();x.moveTo(a-8,sol-92);x.lineTo(a+66,sol-126);x.lineTo(a+140,sol-92);x.fill()}else if(k%3===1){bloc(c2,a,sol-128,66,128);for(let r=0;r<5;r++)for(let q=0;q<3;q++)bloc(c1,a+9+q*19,sol-116+r*22,10,12)}else{bloc(c1,a,sol-66,104,66);bloc(c2,a+40,sol-34,24,34);bloc(c2,a+10,sol-52,18,12);bloc(c2,a+76,sol-52,18,12)}}
 function dire(texte,cx,bas,gros,mini=4){const T=Math.max(16,Math.round((gros?17:16)*W/(cv.clientWidth||W)));x.font='900 '+T+'px Nunito,system-ui,sans-serif';const l=x.measureText(texte).width+T*1.1,h=T*1.7,a=Math.max(mini,Math.min(W-l-4,cx-l/2)),b=bas-h-8,q=Math.max(a+4,cx-6);bloc('#273d52',a-3,b-3,l+6,h+6);bloc('#fff',a,b,l,h);x.fillStyle='#273d52';x.fillRect(Math.round(q),Math.round(b+h),12,8);x.fillStyle='#fff';x.fillRect(Math.round(q+3),Math.round(b+h-1),6,6);x.fillStyle='#182a36';x.textBaseline='middle';x.textAlign='center';x.fillText(texte,a+l/2,b+h/2+1);x.textAlign='start'}
 function dessin(){
  const d=dist(t),sol=H-46,sec=t-choc<320&&!calme.matches?Math.sin(t*.09)*5*(1-(t-choc)/320):0;x.setTransform(ech,0,0,ech,sec*ech,0);x.imageSmoothingEnabled=false;
  bloc('#8bbfeb',-10,0,W+20,H);for(let i=0;i<4;i++){const a=((i*230-d*.06)%920+920)%920-110;bloc('#c9e2f5',a,26+i%2*30,84,14);bloc('#c9e2f5',a+18,16+i%2*30,44,14)}
  for(let i=0;i<8;i++){const L=8*176,a=((i*176-d*.25)%L+L)%L-170;batiment(a,sol,i)}
  bloc('#7cba76',-10,sol,W+20,8);bloc('#b5c985',-10,sol+8,W+20,H);for(let i=0;i<14;i++){const a=((i*74-d)%1036+1036)%1036-60;bloc('#9db56e',a,sol+17+i%3*9,22+i%2*12,4)}
  const xf=PX+20+dist(FIN)-d;if(xf<W+160){bloc('#805a38',xf+40,sol-86,8,86);bloc('#805a38',xf+34,sol-30,8,30);for(const [a,b,l] of [[-26,-94,60],[30,-94,40],[-12,-104,34],[40,-104,24],[6,-112,50]])bloc('#3f8f5a',xf+24+a,sol+b,l,9);dire('paradis fiscal',xf+44,sol-112)}
  const pas=Math.floor(t/110)%2;let proche=null;
  for(const o of O){const a=PX+24+dist(o.t)-d;if(a>W+60)break;if(a<-110)continue;const k=3,im=o.g===2?IM[pas?'g1':'g2']():IM[pas?'h1':'h2']();if(o.g===1){perso(IM[pas?'h2':'h1'](),a-24-17,sol+3,k);perso(im,a-24+17,sol+3,k)}else perso(im,a-24,sol+3,k);if(!proche&&a>PX+58&&!o.e)proche=[o,a,im.height*k]}
  const h=hauteur(t);bloc('#6d8a4c55',PX,sol+2,46*(1-h*.4),5);if(!(t-choc<900&&Math.floor(t/90)%2))perso(IM[h>0?'v1':pas?'v1':'v2'](),PX-2,sol+3-h*96,3);
  if(proche){const r=proche[0].t-t;dire(r>1100?'Paye':r>700?'Paye, paye':'Paye, paye, paye !',proche[1],sol-proche[2]+2,false,PX+62)}
  if(t-choc<900)dire(vies<=0?'Attrapé !':'Aïe !',PX+22,sol-h*96-66,true);
 }
 function tour(m){if(fini&&vies<=0)return;const dt=Math.min(60,m-avant);avant=m;if(!enPause&&!fini){t+=Math.max(0,dt);juger();if(fini)return;if(t>=FIN){fini=true;t=FIN;dessin();dodo(600).then(envoyer);return}}dessin();image_=requestAnimationFrame(tour)}
 window.v75Course={O,get t(){return t},sauter:()=>sauter(),get sauts(){return sauts}};
 avant=performance.now();image_=requestAnimationFrame(tour);
}

/* ---------- L'invasion ---------- */
/* Une image = 20 ms, tout en nombres entiers : le serveur rejoue exactement la même partie (vacre_77_invasion_rejouer). */
function regleInvasion(F,vies){
 const e={n:0,fx:20,fy:26,s:1,pas:0,suivant:16,viv:Array(24).fill(true),reste:24,bas:3,pieces:[],feuilles:[],fi:0,der:-99,px:184,inv:0,touches:0,fin:null,evts:[]};
 e.avance=(px,tir)=>{
  e.evts.length=0;const n=++e.n;px=Math.max(0,Math.min(368,Math.round(px)));px=Math.max(e.px-9,Math.min(e.px+9,px));e.px=px;
  if(n>=e.suivant){if((e.s===1&&e.fx+6>140)||(e.s===-1&&e.fx-6<8)){e.s=-e.s;e.fy+=14}else e.fx+=6*e.s;e.pas++;e.suivant=n+Math.max(4,16-Math.floor(e.pas/12));if(e.fy+e.bas*46+42>=394){e.fin='sol';return false}}
  let tire=false;if(tir&&n-e.der>=20){tire=true;e.der=n;e.pieces.push([px+16,396])}
  const P=[];for(const [x,y] of e.pieces){const z=y-10;if(z<0)continue;const a=x-e.fx+3,b=z-e.fy;let q=-1;if(a>=0&&b>=0){const c=Math.floor(a/44),r=Math.floor(b/46);if(c<6&&r<4&&a%44<38&&b%46<42&&e.viv[r*6+c])q=r*6+c}
   if(q>=0){e.viv[q]=false;e.reste--;e.evts.push(['mort',e.fx+q%6*44+16,e.fy+Math.floor(q/6)*46+20]);if(!e.reste){e.fin='gagne';e.pieces=[];return tire}while(!e.viv.slice(e.bas*6,e.bas*6+6).some(Boolean))e.bas--}else P.push([x,z])}e.pieces=P;
  if(e.fi<F.length&&F[e.fi][0]===n){for(let i=0;i<6;i++){const c=(F[e.fi][1]+i)%6;let r=3;while(r>=0&&!e.viv[r*6+c])r--;if(r>=0){e.feuilles.push([e.fx+c*44+16,e.fy+r*46+30]);e.evts.push(['lance',r*6+c]);break}}e.fi++}
  const G=[];for(const [x,y] of e.feuilles){const z=y+4;if(z>420)continue;if(z>=378&&n>=e.inv&&Math.abs(x-px-16)<22){e.touches++;e.inv=n+50;e.evts.push(['touche']);if(e.touches>=vies){e.fin='touche';e.feuilles=G;return tire}continue}G.push([x,z])}e.feuilles=G;return tire};
 return e;
}
window.v77Regle=regleInvasion;
async function invasion(){
 occupe=true;let D;try{D=await rpc('vacre_77_invasion_depart')}catch(e){erreur(e);occupe=false;return}occupe=false;
 if(D.status==='lost'){fin(false,Number(D.tax),'Tu as quitté la partie deux fois.');return}
 const c=cadre('l’invasion'),J=regleInvasion(D.f,D.vies),L=400,H=460,traceX=[],traceT=[];
 const haut=el('div','v75-haut'),compte=el('b',null,'24 restants'),jauge=el('span','v75-jauge'),reste=el('span',null,'');jauge.append(el('i'));haut.append(compte,jauge,reste);
 const vie=()=>{const v=D.vies-J.touches;reste.textContent=v>1?v+' vies':v===1?'dernière vie':'touché';reste.classList.toggle('chaud',v<2)};vie();
 const cv=el('canvas','v75-piste v77-ciel');cv.setAttribute('role','img');cv.setAttribute('aria-label','Invasion : glisse le doigt pour bouger et tirer, ou les flèches et la barre espace');cv.tabIndex=0;const pause=el('p','v75-pause','En pause. Touche pour reprendre.');pause.hidden=true;const B=el('div','v75-boite v77-terrain');B.append(cv,pause);c.append(haut,B);cv.focus({preventScroll:true});
 const x=cv.getContext('2d');let ech=1;const taille=()=>{const l=Math.min(B.clientWidth||340,Math.max(240,(innerHeight-150)*L/H));cv.style.setProperty('width',Math.round(l)+'px','important');cv.style.height=Math.round(l*H/L)+'px';const r=Math.min(3,devicePixelRatio||1);cv.width=Math.round(l*r);cv.height=Math.round(l*H/L*r);ech=cv.width/L};taille();const ro=new ResizeObserver(taille);ro.observe(B);
 let cible=184,tirer=false,dx=null,touche=new Set(),acc=0,avant=performance.now(),image_=0,arrete=false,enPause=false,eclats=[],aie=-999,mots=null,pret=J.n;
 B.addEventListener('pointerdown',e=>{e.preventDefault();if(enPause){enPause=false;pause.hidden=true;avant=performance.now();return}try{B.setPointerCapture(e.pointerId)}catch(_){}dx=[e.clientX,J.px];cible=J.px;tirer=true});
 B.addEventListener('pointermove',e=>{if(!dx)return;const k=L/(cv.clientWidth||L);cible=Math.max(0,Math.min(368,dx[1]+(e.clientX-dx[0])*k*1.25));if(cible===0||cible===368)dx=[e.clientX,cible]});
 const lache=()=>{dx=null;tirer=false;cible=J.px};B.addEventListener('pointerup',lache);B.addEventListener('pointercancel',lache);
 const clavier=e=>{const d=e.type==='keydown';if(!/^(Arrow(Left|Right|Up)| |q|d|a)$/i.test(e.key))return;e.preventDefault();if(d&&enPause){enPause=false;pause.hidden=true;avant=performance.now()}d?touche.add(e.key.toLowerCase()):touche.delete(e.key.toLowerCase())};
 boite.addEventListener('keydown',clavier);boite.addEventListener('keyup',clavier);
 const cache_=()=>{if(document.hidden&&!arrete){enPause=true;pause.hidden=false;lache();touche.clear()}};document.addEventListener('visibilitychange',cache_);
 arret=()=>{arrete=true;cancelAnimationFrame(image_);ro.disconnect();boite.removeEventListener('keydown',clavier);boite.removeEventListener('keyup',clavier);document.removeEventListener('visibilitychange',cache_)};
 const g=(...k)=>k.some(q=>touche.has(q));
 function pas(){
  if(g('arrowleft','q','a'))cible=J.px-8;else if(g('arrowright','d'))cible=J.px+8;else if(!dx)cible=J.px;
  const t=J.avance(cible,tirer||g(' ','arrowup'));traceX.push(J.px);if(t)traceT.push(J.n);
  for(const e of J.evts){if(e[0]==='mort'){for(let i=0;i<10;i++)eclats.push({x:e[1],y:e[2],vx:(Math.random()-.5)*5,vy:-Math.random()*5,t:0,c:['#25262c','#a93239','#fff','#f3da63'][i%4]})}else if(e[0]==='touche'){aie=J.n;vie();navigator.vibrate?.(40)}else if(Math.random()<.34)mots=[e[1],J.n]}
  if(J.evts.some(e=>e[0]==='mort')){compte.textContent=J.reste+' restant'+(J.reste>1?'s':'');jauge.firstChild.style.transform='scaleX('+(24-J.reste)/24+')'}
 }
 const bloc=(f,a,b,l,h)=>{x.fillStyle=f;x.fillRect(Math.round(a),Math.round(b),Math.round(l),Math.round(h))};
 const mot=(s,a,b)=>{x.font='900 15px Nunito,system-ui,sans-serif';const l=x.measureText(s).width+14,q=Math.max(4,Math.min(L-l-4,a-l/2));bloc('#273d52',q-3,b-27,l+6,28);bloc('#fff',q,b-24,l,22);x.fillStyle='#182a36';x.textAlign='center';x.textBaseline='middle';x.fillText(s,q+l/2,b-12);x.textAlign='start'};
 function dessin(){
  const sec=J.n-aie<16&&!calme.matches?Math.sin(J.n*2)*4:0;x.setTransform(ech,0,0,ech,sec*ech,0);x.imageSmoothingEnabled=false;
  bloc('#8bbfeb',-6,0,L+12,H);for(const [a,b,l] of [[24,40,70],[250,86,92],[120,178,60],[300,250,70],[30,286,84]]){const q=((a-J.n*.12)%(L+120)+L+120)%(L+120)-100;bloc('#a5cff0',q,b,l,12);bloc('#a5cff0',q+14,b-10,l-34,12)}
  for(let i=0;i<7;i++)bloc(i%2?'#a9cdea':'#93bbdd',i*62-10,H-30-(i*37%50)-36,56,120);bloc('#7cba76',-6,H-28,L+12,7);bloc('#b5c985',-6,H-21,L+12,30);for(let i=0;i<9;i++)bloc('#9db56e',i*48+8,H-13+i%2*5,18,3);
  const im=IM[J.pas%2?'h1':'h2']();for(let q=0;q<24;q++)if(J.viv[q])x.drawImage(im,J.fx+q%6*44,J.fy+Math.floor(q/6)*46,32,44);
  const o=IM.o1();for(const [a,b] of J.feuilles)x.drawImage(o,a-14,b,28,24);
  for(const [a,b] of J.pieces){bloc('#b98a35',a-5,b-5,10,10);bloc('#f3da63',a-4,b-6,8,10);bloc('#fff6c8',a-3,b-5,2,6)}
  if(!(J.n<J.inv&&J.n%8<4))x.drawImage(IM[traceX.length>1&&traceX[traceX.length-1]!==traceX[traceX.length-2]&&J.n%12<6?'v2':'v1'](),J.px-2,H-28-40,32,42);
  for(const p of eclats)bloc(p.c,p.x,p.y,5,5);
  if(mots&&J.n-mots[1]<45&&J.viv[mots[0]])mot('Paye !',J.fx+mots[0]%6*44+16,J.fy+Math.floor(mots[0]/6)*46-2);if(J.n-aie<40)mot('Aïe !',J.px+16,H-72);
  if(J.n<90&&!traceT.length)mot('glisse pour bouger et lancer tes pièces',L/2,H-100);
 }
 function tour(m){if(arrete)return;const dt=Math.min(90,m-avant);avant=m;if(!enPause){acc+=dt;while(acc>=20&&!J.fin){acc-=20;pas();for(const p of eclats){p.t++;p.vy+=.35;p.x+=p.vx;p.y+=p.vy}eclats=eclats.filter(p=>p.t<40)}}dessin();if(J.fin){arrete=true;dodo(800).then(envoyer);return}image_=requestAnimationFrame(tour)}
 async function envoyer(){const pourquoi=J.fin;arret?.();arret=null;for(let k=0;;k++){try{const r=await rpc('vacre_77_invasion_fin',{p_x:traceX,p_t:traceT});fin(r.status==='won',Number(r.tax),r.status==='won'?(r.touches?'Tous les huissiers sont repartis avec ta monnaie.':'Pas une seule feuille d’impôt ne t’a touché.'):pourquoi==='sol'?'Les huissiers sont arrivés jusqu’à toi.':r.reste+' huissier'+(r.reste>1?'s':'')+' encore debout.');return}catch(e){if(k>=2){const c=cadre('l’invasion');c.append(el('p','v75-regle','Le résultat n’est pas parti : '+e.message),boutons(['réessayer',()=>{J.fin=pourquoi;envoyer()},'fort'],['fermer',fermer]));return}await dodo(900)}}}
 window.v77Invasion={J,viser:(a,t)=>{dx=[0,0];cible=a;tirer=t}};
 image_=requestAnimationFrame(tour);
}

/* ---------- Le combat ---------- */
const carteDe=n=>cards.find(c=>c.name===n);
function combat(s){
 const c=cadre('le combat'),A=el('div','v75-arene');let hp=Number(s.hp),ehp=Number(s.enemy_hp),choix=null,pris=false,deck=null;const emax=Number(s.enemy_max_hp);
 const barre=(cl,nom)=>{const d=el('div','v75-vie '+cl),b=el('span'),j=el('i'),n=el('small');b.append(j);d.append(el('b',null,nom),b,n);A.append(d);return (v,m)=>{j.style.transform='scaleX('+Math.max(0,v/m)+')';b.dataset.bas=String(v/m<.3);n.textContent=v+' sur '+m}};
 const vieE=barre('lui','l’huissier'),vieM=barre('moi','toi'),pj=pixel('v1',5,'moi'),pe=pixel('h1',5,'lui');A.append(el('span','sol moi'),el('span','sol lui'),pj,pe);
 const dit=el('p','v75-regle',s.turns?'Le combat reprend.':'Choisis une carte.');dit.setAttribute('role','status');const main=el('div','v75-poignee');main.setAttribute('role','group');main.setAttribute('aria-label','Tes cartes');
 const go=el('button','fort','choisis une carte');go.type='button';const bas=el('div','v75-boutons');const stop=el('button',null,'payer l’impôt');stop.type='button';stop.onclick=()=>{if(!pris)payer()};bas.append(go,stop);const butin=el('p','v75-note');
 const maj=()=>{vieE(ehp,emax);vieM(hp,100)};maj();const gagner=L=>{butin.textContent=L.length?'Si tu gagnes, tu récupères : '+L.map(x=>x.name).join(', ')+'.':''};gagner(s.enemy_cards||[]);
 c.append(A,dit,main,bas,butin);
 async function lire(){const [d]=await Promise.all([rpc('vacre_41_get_deck'),v23RefreshInventory(),v37FetchLevels()]);deck=(d.cards||[]).map(x=>({c:carteDe(x.name),n:Math.min(Number(x.amount),Number(v23Inventory[x.name]||0))})).filter(x=>x.c&&x.n>0);if(!deck.some(x=>x.c.name===choix))choix=deck[0]?.c.name||null;mainPeinte()}
 function mainPeinte(){
  if(!deck){go.disabled=true;go.textContent='un instant…';return}
  main.replaceChildren(...deck.map(x=>{const b=window.v75Carte(x.c,{n:x.n});b.setAttribute('aria-pressed',String(choix===x.c.name));b.disabled=pris;b.onclick=()=>{choix=x.c.name;mainPeinte()};return b}));
  if(!deck.length){go.disabled=pris;go.textContent='remplir mon deck tout seul';dit.textContent='Ton deck est vide.';go.onclick=async()=>{go.disabled=true;try{await window.v75DeckAuto();await lire();if(deck.length)dit.textContent='Choisis une carte.';else {dit.textContent='Tu n’as plus de carte. Ouvre un booster, le combat t’attendra.';if(!bas.querySelector('.tard')){const b=el('button','tard','plus tard');b.type='button';b.onclick=fermer;bas.append(b)}}}catch(e){dit.textContent=e.message}finally{go.disabled=false}};return}
  const x=deck.find(q=>q.c.name===choix);go.disabled=pris;go.textContent='attaquer : '+window.v75Force(x.c)+' dégâts';go.onclick=attaquer}
 const bouge=(n,k,o)=>calme.matches||!n.animate?Promise.resolve():n.animate(k,{duration:360,easing:'cubic-bezier(.3,.7,.3,1)',...o}).finished.catch(()=>{});
 const degats=(cote,n,crit)=>{const d=el('b','v75-coup '+cote+(crit?' crit':''),'−'+n+(crit?' critique !':''));A.append(d);setTimeout(()=>d.remove(),1200)};
 const parle=(t)=>{A.querySelector('.v75-bulle')?.remove();const b=bulle(t);A.append(b);setTimeout(()=>b.remove(),1500)};
 async function lancer(carte,sens){if(calme.matches)return;const m=window.v75Carte(carte);m.classList.add('vole');m.tabIndex=-1;m.setAttribute('aria-hidden','true');A.append(m);const l=A.clientWidth*.52*sens;await m.animate([{transform:`translateX(${-l/2}px) scale(.6) rotate(${-12*sens}deg)`,opacity:0},{transform:`translateX(${-l/4}px) scale(1)`,opacity:1,offset:.35},{transform:`translateX(${l/2}px) scale(.7) rotate(${14*sens}deg)`,opacity:.9}],{duration:520,easing:'cubic-bezier(.5,0,.7,1)'}).finished.catch(()=>{});m.remove()}
 async function attaquer(){
  if(pris||!choix)return;pris=true;const carte=carteDe(choix);mainPeinte();
  try{
   const d=await rpc('vacre_39_fight_turn',{p_card:choix});bouge(pj,[{transform:'none'},{transform:'translateX(26px)'},{transform:'none'}]);await lancer(carte,1);
   ehp=Number(d.enemy_hp);maj();degats('lui',d.player_damage,d.player_critical);dit.textContent=carte.name+' : '+d.player_damage+' dégâts'+(d.player_critical?', coup critique !':'.');await bouge(pe,[{transform:'none'},{transform:'translateX(12px)',filter:'brightness(2)'},{transform:'translateX(-6px)'},{transform:'none'}]);
   if(d.enemy_damage>0){await dodo(350);parle(['Paye !','Et les pénalités ?','Paye, paye, paye !'][Math.floor(Math.random()*3)]);const ec=carteDe(d.enemy_play);bouge(pe,[{transform:'none'},{transform:'translateX(-26px)'},{transform:'none'}]);if(ec)await lancer(ec,-1);hp=Number(d.hp);maj();degats('moi',d.enemy_damage,d.enemy_critical);dit.textContent='L’huissier riposte avec '+d.enemy_play+' : '+d.enemy_damage+' dégâts'+(d.enemy_critical?', critique !':'.');await bouge(pj,[{transform:'none'},{transform:'translateX(-12px)',filter:'brightness(2)'},{transform:'translateX(6px)'},{transform:'none'}])}
   gagner(d.enemy_cards||[]);
   if(d.status!=='active'){await dodo(900);fin(d.status==='won',Number(s.tax),d.status==='won'&&d.recovered?'Tu gagnes aussi '+d.recovered+' carte'+(d.recovered>1?'s':'')+' de l’huissier : '+d.enemy_cards.map(x=>x.name).join(', ')+'.':'');return}
   await lire();
  }catch(e){dit.textContent='Attaque refusée : '+e.message}
  pris=false;mainPeinte();
 }
 mainPeinte();lire().catch(e=>{dit.textContent=e.message});
}

/* ---------- Raccord avec la boutique ---------- */
window.v39Draw=s=>{if(!ouvert())reprendre(s)};
window.v39Start=q=>commencer('pack',q);window.v39StartCard=(n,p)=>commencer('carte',n,p);
})();
