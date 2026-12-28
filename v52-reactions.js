/* VACRE 5.2 — Le vendeur et les croupiers réagissent quand on les survole ou qu'on les touche. */
(function(){
'use strict';
const calme=matchMedia('(prefers-reduced-motion:reduce)');
const QUI=[
 ['v51-vendeur','v51-bulle',{passe:['Je peux t’aider ?','On regarde avec les yeux.','Oui, je te vois, toi, derrière l’écran.','Ta souris est froide.'],touche:['Hé, je ne suis pas à vendre !','Aïe, me touche pas !','Les mains sur le comptoir, merci.','Ça chatouille !','Encore toi ? Achète un truc, au moins.'],cache:'Fermé. Je suis parti.',retour:'Bon. On se calme ?'}],
 ['v50-pet','v50-dit',{passe:['Tu comptes les cartes, là ?','Recule un peu, tu fais de l’ombre.','Je sens ton curseur dans mon cou.'],touche:['Aïe, me touche pas !','On ne touche pas au croupier.','La moustache, non !','Sécurité ?','C’est pas comme ça que tu auras 21.'],cache:'Pause syndicale.',retour:'Tu as fini ?'}],
 ['r52-pet','r52-dit',{passe:['Je dormais, presque.','Tu veux souffler sur la bille ?','Il y a quelqu’un derrière la vitre ?'],touche:['Aïe ! C’est la bille qu’on lance.','Doucement avec le doigt.','Le bouc, on n’y touche pas.','Ça ne changera pas le numéro.'],cache:'Je reviens quand tu es sage.',retour:'On reprend ?'}]
];
const alea=(l,sauf)=>{const m=l.filter(x=>x!==sauf);return m[Math.floor(Math.random()*m.length)]};
for(const [id,bulle,T] of QUI){
 const p=document.getElementById(id),b=document.getElementById(bulle);if(!p||!b)continue;
 let coups=0,dernier=0,cache=false,minuteur=0,survol=0,avant='',dit='';
 p.style.cursor='pointer';p.style.touchAction='manipulation';
 const parle=(x,ms=2600)=>{if(b.textContent!==dit)avant=b.textContent;dit=x;b.textContent=x;clearTimeout(minuteur);minuteur=setTimeout(()=>{if(b.textContent===dit)b.textContent=avant},ms)};
 const bouge=(k,o)=>{const s=p.querySelector('svg');if(s&&!calme.matches)return s.animate(k,o)};
 p.addEventListener('pointerenter',e=>{if(e.pointerType!=='mouse'||cache||Date.now()-survol<7000)return;survol=Date.now();const g=e.offsetX<p.clientWidth/2?1:-1;bouge([{transform:'none'},{transform:`translateX(${g*7}px) rotate(${g*4}deg)`},{transform:'none'}],{duration:620,easing:'ease-out'});parle(alea(T.passe,dit))});
 p.addEventListener('pointerdown',async e=>{
  if(cache)return;const t=Date.now();coups=t-dernier<2200?coups+1:1;dernier=t;survol=t;const r=p.getBoundingClientRect(),g=e.clientX<r.left+r.width/2?1:-1;
  if(coups>=6){cache=true;coups=0;parle(T.cache,3200);const s=p.querySelector('svg');if(s){s.style.transition=calme.matches?'':'transform .35s cubic-bezier(.5,-.4,.8,.4)';s.style.transform='translateY(130%)'}p.style.overflow='hidden';
   setTimeout(()=>{const s=p.querySelector('svg');if(s){s.style.transition=calme.matches?'':'transform .6s cubic-bezier(.2,1.3,.4,1)';s.style.transform=''}cache=false;parle(T.retour);setTimeout(()=>{p.style.overflow=''},700)},2800);return}
  bouge([{transform:'none'},{transform:`translateX(${g*20}px) rotate(${g*11}deg) scale(.94,1.05)`,offset:.22},{transform:`translateX(${g*-6}px) rotate(${g*-4}deg)`,offset:.6},{transform:'none'}],{duration:560,easing:'ease-out'});
  parle(alea(T.touche,dit));
 });
}
})();
