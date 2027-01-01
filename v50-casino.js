/* VACRE 5.0 — Casino : table de blackjack. Le serveur distribue, compte et paie ; ici on affiche. Monnaie fictive. */
(function(){
'use strict';
const root=document.getElementById('casino');if(!root)return;
const INK='#25282a',calm=matchMedia('(prefers-reduced-motion:reduce)'),wait=ms=>new Promise(r=>setTimeout(r,calm.matches?0:ms)),fmt=n=>Number(n).toLocaleString('fr-FR',{maximumFractionDigits:0});
const RAR={common:'commune',rare:'rare',epic:'épique'},COL={common:'#9aa5ad',rare:'#4a9ce8',epic:'#ac70f0'};

/* ---------- Cartes à jouer dessinées ---------- */
const SUIT=['M12 21C5 15 2 12 2 8a5 5 0 0 1 10-2 5 5 0 0 1 10 2c0 4-3 7-10 13z','M12 1.5 20 12 12 22.5 4 12z','M12 2C9 7 3 10 3 14.5a4.5 4.5 0 0 0 8 2.6C10.8 19.5 10 21 8.5 22h7c-1.5-1-2.3-2.5-2.5-4.9a4.5 4.5 0 0 0 8-2.6C21 10 15 7 12 2z','M12 2a4.6 4.6 0 0 0-4 6.9 4.6 4.6 0 1 0 3 7.8C10.8 19 10 21 8.5 22h7c-1.5-1-2.3-3-2.5-5.3a4.6 4.6 0 1 0 3-7.8A4.6 4.6 0 0 0 12 2z'];
const NSUIT=['cœur','carreau','pique','trèfle'],RANK=['A','2','3','4','5','6','7','8','9','10','V','D','R'],NRANK=['as','2','3','4','5','6','7','8','9','10','valet','dame','roi'];
const PIPS={2:[[50,34],[50,106]],3:[[50,34],[50,70],[50,106]],4:[[33,34],[67,34],[33,106],[67,106]],5:[[33,34],[67,34],[50,70],[33,106],[67,106]],6:[[33,34],[67,34],[33,70],[67,70],[33,106],[67,106]],7:[[33,34],[67,34],[50,52],[33,70],[67,70],[33,106],[67,106]],8:[[33,34],[67,34],[50,52],[33,70],[67,70],[50,88],[33,106],[67,106]],9:[[33,30],[67,30],[33,57],[67,57],[50,70],[33,83],[67,83],[33,110],[67,110]],10:[[33,30],[67,30],[50,43],[33,57],[67,57],[33,83],[67,83],[50,97],[33,110],[67,110]]};
const suit=(s,x,y,k,flip)=>`<path d="${SUIT[s]}" transform="translate(${x} ${y})${flip?' rotate(180)':''} scale(${k}) translate(-12 -12)"/>`;
const HAT=['<path d="M31 53C31 37 69 37 69 53Z" fill="#4d8bb8"/><path d="M60 53C72 51 84 54 85 58 76 60 66 59 60 53Z" fill="#386d95"/>','<path d="M31 55 34 40 43 48 50 36 57 48 66 40 69 55Q50 47 31 55Z" fill="#f08aa0"/><circle cx="50" cy="45" r="3.4" fill="#fff"/>','<path d="M29 54 27 32 39 43 50 27 61 43 73 32 71 54Z" fill="#f3da63"/><circle cx="50" cy="46" r="3.6" fill="#d9434f"/>'];
function face(c){
 const r=c%13,s=Math.floor(c/13),col=s<2?'#d1343f':INK;let art='';
 if(r===0)art=`<g fill="${col}">${suit(s,50,70,2.5)}</g>`;
 else if(r<10)art=`<g fill="${col}">${PIPS[r+1].map(([x,y])=>suit(s,x,y,.84,y>72)).join('')}</g>`;
 else art=`<rect x="22" y="22" width="56" height="96" rx="7" fill="${s<2?'#fbe3df':'#e5e9ea'}" stroke="${col}" stroke-width="2"/><path d="M25 116C27 95 38 92 50 92S73 95 75 116Z" fill="${col}"/><g stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"><circle cx="50" cy="68" r="21" fill="#f6c453"/>${HAT[r-10]}</g><g fill="#fff" stroke="${INK}" stroke-width="2"><ellipse cx="42" cy="67" rx="5.6" ry="6.6"/><ellipse cx="58" cy="67" rx="5.6" ry="6.6"/></g><circle cx="43" cy="68" r="2.7" fill="${INK}"/><circle cx="57" cy="68" r="2.7" fill="${INK}"/><path d="M43 78Q50 84 57 78" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/><g fill="#fff">${suit(s,50,106,.72)}</g>`;
 const corner=`<text x="12" y="22" text-anchor="middle" font-size="${r===9?17:20}" font-weight="900" letter-spacing="${r===9?-1.5:0}">${RANK[r]}</text>${suit(s,12,32,.56)}`;
 return `<svg viewBox="0 0 100 140" role="img" aria-label="${NRANK[r]} de ${NSUIT[s]}"><g fill="${col}" font-family="Nunito,system-ui,sans-serif">${corner}<g transform="rotate(180 50 70)">${corner}</g></g>${art}</svg>`;
}
const total=cs=>{const s=cs.reduce((a,c)=>a+Math.min(c%13+1,10),0);return cs.some(c=>c%13===0)&&s<=11?s+10:s};

/* ---------- Page ---------- */
const CHIPS=[[10,'#e9e2cc',INK],[50,'#d1434d','#fff'],[100,'#3f7fc4','#fff'],[500,'#7e52c2','#fff'],[1000,'#25282a','#f3da63']];
const chip=(v,bg,fg)=>`<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30" fill="${bg}" stroke="#0006" stroke-width="2"/><circle cx="32" cy="32" r="26" fill="none" stroke="#fffdf6" stroke-width="7" stroke-dasharray="13.6 13.6"/><circle cx="32" cy="32" r="20" fill="${bg}" stroke="#fffdf6" stroke-width="1.6"/><text x="32" y="38" text-anchor="middle" font-family="Nunito,system-ui,sans-serif" font-weight="900" font-size="${v>=1000?14:17}" fill="${fg}">${v}</text></svg>`;
root.innerHTML=`<div class="v50-top"><h2 id="v50-titre">casino</h2><p>Blackjack contre le croupier. Tu gagnes, tu doubles ta mise.</p></div>
<div class="v50-table"><svg class="v50-deco" viewBox="0 0 800 520" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path id="v50arc" d="M150 215Q400 330 650 215" fill="none"/><text font-family="Nunito,system-ui,sans-serif" font-weight="900" font-size="25" letter-spacing="1" fill="#f3da63" opacity=".5"><textPath href="#v50arc" startOffset="50%" text-anchor="middle">le blackjack paie 3 pour 2</textPath></text></svg>
 <div class="v50-croupier"><div id="v50-pet"></div><div id="v50-dit" class="v50-dit" role="status"></div></div>
 <div class="v50-sabot" aria-hidden="true"><i></i><i></i><i></i></div>
 <div class="v50-main" id="v50-dealer" aria-label="Main du croupier"></div><b class="v50-score" id="v50-ds" hidden></b>
 <div class="v50-milieu"><div id="v50-res" class="v50-res" hidden></div></div>
 <div class="v50-main" id="v50-player" aria-label="Ta main"></div><b class="v50-score" id="v50-ps" hidden></b><div class="v50-main" id="v50-player2" aria-label="Ta deuxième main"></div><b class="v50-score" id="v50-ps2" hidden></b>
 <div class="v50-pot" id="v50-pot" hidden></div><button type="button" class="v50-or v50-encore" id="v50-encore" hidden>rejouer</button></div>
<div class="v50-panneau"><div id="v50-connexion" class="v50-ligne"><strong>Connecte-toi pour jouer au casino.</strong><button type="button" class="v50-or" id="v50-login">se connecter</button></div>
 <div id="v50-mise" hidden><div id="v50-regles" class="v50-regles" hidden><div class="v50-onglets" role="group" aria-label="Règles du blackjack"><button type="button" data-r="us" aria-pressed="true">à l’américaine</button><button type="button" data-r="fr" aria-pressed="false">à la française</button></div><p id="v50-regle-mot"></p></div><div class="v50-onglets" role="group" aria-label="Type de mise"><button type="button" data-k="ura" aria-pressed="true">urabucks</button><button type="button" data-k="card" aria-pressed="false">cartes</button></div>
  <div id="v50-ura"><div class="v50-jetons">${CHIPS.map(c=>`<button type="button" data-v="${c[0]}" aria-label="Ajouter ${c[0]} urabucks">${chip(...c)}</button>`).join('')}</div><div class="v50-ligne"><label>Mise <input id="v50-montant" type="number" inputmode="numeric" min="10" step="1" value="100"> U</label><button type="button" id="v50-max" class="v50-max">max</button><button type="button" id="v50-hasard">somme aléatoire</button><button type="button" id="v50-zero">effacer</button><span id="v50-solde"></span></div></div>
  <div id="v50-cartes" hidden><p>Communes, rares et épiques seulement. Si tu perds, les exemplaires misés disparaissent.</p><div class="v50-liste" id="v50-liste"></div><div class="v50-ligne"><button type="button" id="v50-moins" aria-label="Un exemplaire de moins">−</button><strong id="v50-qte">1 exemplaire</strong><button type="button" id="v50-plus" aria-label="Un exemplaire de plus">+</button><span id="v50-dernier"></span></div></div>
  <p class="v61-gain" id="v50-gain"></p><button type="button" class="v50-or v50-large" id="v50-go">distribuer</button></div>
 <div id="v50-jeu" class="v50-actions" hidden><button type="button" class="v50-or" data-a="hit">tirer</button><button type="button" class="v50-or" data-a="stand">rester</button><button type="button" data-a="double">doubler la mise</button><button type="button" data-a="split" hidden>partager</button></div>
 <div id="v50-offre" class="v50-offre" hidden><p><strong>Le croupier montre un as. Tu prends l’assurance ?</strong> <span id="v50-offre-mot"></span></p><div class="v50-actions"><button type="button" class="v50-or" data-b="assure"></button><button type="button" data-b="refuse">non merci</button></div></div><p class="v61-gain" id="v50-gain2" hidden></p><p id="v50-msg" class="v50-msg" role="alert"></p></div>
<div class="v50-bas"><details><summary>Les règles</summary><p>Approche-toi de 21 sans dépasser. Les figures valent 10, l’as vaut 1 ou 11. Le croupier tire jusqu’à 17. Victoire : tu récupères le double de ta mise. Blackjack (21 en deux cartes) : ta mise plus une fois et demie. Égalité : tu reprends ta mise. « Doubler » ajoute une deuxième mise contre une seule carte de plus. « Partager », quand tes deux premières cartes ont la même valeur, en fait deux mains, avec une deuxième mise égale à la première. On partage une seule fois, deux as ne reçoivent qu’une carte chacun, et un 21 après partage paie comme une victoire simple. Mise ce que tu veux à partir de 10 urabucks, ou de 1 à 10 exemplaires d’une carte.</p><p id="v50-regles-plus" hidden>À l’américaine, le croupier reçoit deux cartes dont une cachée, et il vérifie tout de suite s’il a un blackjack. S’il montre un as, tu peux t’assurer pour la moitié de ta mise : s’il a le blackjack, l’assurance te rapporte deux fois son prix, sinon elle est perdue. À la française, le croupier n’a qu’une carte et tire la deuxième après toi : pas d’assurance, et s’il fait blackjack, tu perds aussi ce que tu as doublé ou partagé.</p></details><span id="v50-stats"></span><p>Monnaie fictive : les urabucks ne s’achètent pas et ne valent pas d’argent réel.</p></div>`;
const $=id=>document.getElementById('v50-'+id);

const st=document.createElement('style');st.textContent=`
#casino{display:none;max-width:1000px;margin:0 auto;padding:28px 32px 64px;color:var(--texte)}body[data-v2-page=casino] #casino{display:block}#casino [hidden]{display:none!important}
#casino h2{font-size:clamp(28px,4vw,42px);font-weight:900;letter-spacing:-.035em;line-height:1.1;margin:0;color:var(--texte)}.v50-top p{margin:4px 0 18px}
.v50-table{position:relative;height:540px;border-radius:28px;overflow:hidden;background:radial-gradient(ellipse at 50% 38%,#2b7a5d,#17503f 58%,#0e372c);border:10px solid #25282a;color:#fff;isolation:isolate}
.v50-deco{position:absolute;inset:0;width:100%;height:100%;z-index:-1}
.v50-croupier{position:absolute;left:20px;top:16px;width:150px}#v50-pet svg{height:130px;margin:0 auto}
.v50-dit{background:#fbf8ee;color:var(--encre);border-radius:14px;padding:8px 12px;font-weight:800;font-size:15px;line-height:1.25;text-align:center;margin-top:4px}
.v50-sabot{position:absolute;right:26px;top:22px;width:78px;height:108px}.v50-sabot i{position:absolute;inset:0;border-radius:9px;background:var(--fond-jaune);border:4px solid #25282a;outline:1px solid #f3da6366}.v50-sabot i:nth-child(2){translate:-4px 4px}.v50-sabot i:nth-child(3){translate:-8px 8px;background:var(--fond-jaune) url(vacre-logo-45.svg) center/60% no-repeat}
.v50-main{position:absolute;left:0;right:0;height:154px;display:flex;justify-content:center}#v50-dealer{top:26px}#v50-player,#v50-player2{bottom:52px}#v50-player2:empty{display:none}
.v50-table.partage #v50-player{right:50%}.v50-table.partage #v50-player2{left:50%}.v50-table.partage .v50-main{transition:opacity .2s}.v50-table.partage #v50-ps,.v50-table.partage #v50-ps2{top:auto;bottom:206px;white-space:nowrap;font-size:17px}.v50-table.partage #v50-ps{left:25%}.v50-table.partage #v50-ps2{left:75%}.v50-table.partage[data-main="1"] #v50-player2,.v50-table.partage[data-main="2"] #v50-player{opacity:.5}.v50-table.partage[data-main="1"] #v50-ps,.v50-table.partage[data-main="2"] #v50-ps2{background:var(--fond-jaune);color:var(--encre)}
.v50-c{width:104px;height:146px;position:relative;margin-left:-44px;transform-style:preserve-3d;flex:none}.v50-c:first-child{margin-left:0}
.v50-c>div{position:absolute;inset:0;border-radius:10px;backface-visibility:hidden;-webkit-backface-visibility:hidden;background:#fffdf6;box-shadow:0 5px 12px #0006;overflow:hidden}.v50-c>div>svg{width:100%;height:100%;display:block}.v50-c>.v50-dos{transform:rotateY(180deg);background:var(--fond-jaune) url(vacre-logo-45.svg) center/62% no-repeat;border:5px solid #25282a;box-sizing:border-box}
.v50-tour{transition:transform .45s cubic-bezier(.3,.7,.3,1)}.v50-cache{transform:rotateY(180deg)}
.v50-score{position:absolute;left:50%;translate:-50% 0;min-width:30px;text-align:center;padding:4px 12px;border-radius:99px;background:var(--fond-encre);color:var(--jaune);font-size:19px;font-weight:900;font-variant-numeric:tabular-nums}#v50-ds{top:180px}#v50-ps{bottom:14px}
.v50-milieu{position:absolute;inset:222px 12px auto;height:70px;display:grid;place-items:center;z-index:4}
.v50-res{padding:11px 24px;border-radius:18px;background:#fbf8ee;color:var(--encre);font-size:clamp(19px,3vw,26px);font-weight:900;line-height:1.15;text-align:center;box-shadow:0 8px 26px #0007}.v50-res.gagne{background:var(--fond-jaune)}.v50-res.perdu{background:var(--fond-encre);color:#f6efdc}
.v50-pot{position:absolute;right:26px;bottom:26px;text-align:center;font-weight:900;font-size:17px;max-width:150px;line-height:1.2}.v50-pot svg{width:58px;height:58px;display:block;margin:0 auto 4px}.v50-pot em{display:grid;place-items:center;width:50px;height:68px;margin:0 auto 5px;border-radius:8px;background:#fbf8ee;border:4px solid var(--c);color:var(--encre);font-style:normal;font-size:24px;box-sizing:border-box}
.v50-encore{position:absolute;left:24px;bottom:26px;z-index:5}@media(max-width:700px){#casino .v50-encore{left:10px;bottom:12px;padding:8px 14px}}
.v50-piece{position:absolute;width:26px;height:26px;border-radius:50%;background:var(--fond-jaune);border:4px solid #c99a1f;box-sizing:border-box;z-index:3;pointer-events:none}
.v50-panneau{margin-top:16px;padding:20px;border-radius:22px;background:var(--fond-carte);border:1px solid var(--trait)}
#casino button{font:800 16px Nunito,system-ui,sans-serif;min-height:46px;padding:10px 18px;border-radius:14px;border:1px solid var(--trait);background:var(--fond-creme);color:var(--texte);cursor:pointer}#casino button:disabled{opacity:.45;cursor:not-allowed}#casino .v50-or{background:var(--fond-jaune);color:var(--encre);border-color:var(--jaune)}.v50-large{width:100%;margin-top:14px;font-size:18px!important;min-height:54px!important}
.v50-onglets{display:inline-flex;gap:4px;padding:4px;border-radius:16px;background:var(--fond-creme);margin-bottom:14px}#casino .v50-onglets button{border:0;min-height:40px;background:none}#casino .v50-onglets [aria-pressed=true]{background:var(--fond-encre);color:var(--jaune)}
#casino .v50-jetons{display:flex;gap:8px;margin-bottom:12px}#casino .v50-jetons button{padding:0;border:0;background:none;width:64px;height:64px;border-radius:50%;transition:transform .15s}#casino .v50-jetons button:hover{transform:translateY(-4px)}.v50-jetons svg{width:100%;height:100%;display:block}
.v50-ligne{display:flex;flex-wrap:wrap;align-items:center;gap:12px}.v50-ligne label{font-weight:800}#v50-montant{width:120px;font:800 18px Nunito,system-ui,sans-serif;padding:10px 12px;border-radius:12px;border:1px solid var(--trait);background:var(--papier);color:var(--texte)}
.v50-liste{display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:8px;max-height:250px;overflow:auto;margin:10px 0 14px;padding:2px}#casino .v50-liste button{display:flex;flex-direction:column;align-items:center;gap:2px;padding:10px 6px;border:2px solid var(--c);line-height:1.2;font-size:14px;overflow-wrap:anywhere;text-align:center}.v50-liste b{font-size:25px;line-height:1.1}.v50-liste small{font-size:14px;font-weight:700}#casino .v50-liste [aria-pressed=true]{background:var(--fond-jaune);color:var(--encre)}
.v50-actions{display:flex;gap:10px}.v50-actions button{flex:1;min-height:56px!important;font-size:18px!important}
.v50-regles{margin-bottom:6px}.v50-regles .v50-onglets{margin-bottom:6px}.v50-regles p{margin:0 0 14px;font-size:16px;color:var(--doux)}.v50-offre p{margin:0 0 14px;font-size:17px;line-height:1.45}
.v50-msg{margin:10px 0 0;font-weight:700;color:var(--non)}.v50-msg:empty{display:none}.v50-bas{margin-top:16px;font-size:15px}.v50-bas summary{cursor:pointer;font-weight:800;padding:8px 0}.v50-bas p{margin:6px 0}
@media(max-width:700px){#casino{padding:18px 14px 36px}.v50-table{height:500px;border-width:7px}.v50-croupier{left:8px;top:8px;width:92px}#v50-pet svg{height:80px}.v50-dit{font-size:14px;padding:6px 8px}.v50-sabot{display:none}.v50-main{height:120px}#v50-dealer{left:92px;top:22px}#v50-ds{left:calc(50% + 46px);top:146px}.v50-c{width:80px;height:112px;margin-left:-40px}.v50-milieu{inset:204px 10px auto}.v50-pot{right:12px;bottom:12px;font-size:15px;max-width:96px}.v50-pot svg{width:44px;height:44px}.v50-pot em{width:40px;height:54px}#v50-player,#v50-player2{bottom:78px}.v50-table.partage #v50-player .v50-c,.v50-table.partage #v50-player2 .v50-c{width:68px;height:95px;margin-left:-42px}.v50-table.partage :is(#v50-player,#v50-player2) .v50-c:first-child{margin-left:0}.v50-table.partage :is(#v50-player,#v50-player2){height:95px}.v50-table.partage #v50-ps,.v50-table.partage #v50-ps2{bottom:180px;font-size:15px;padding:4px 9px}#v50-ps{bottom:38px}.v50-deco text{font-size:20px}.v50-actions{flex-wrap:wrap}#casino .v50-jetons{justify-content:space-between}#casino .v50-jetons button{width:56px;height:56px}}
`;document.head.append(st);

/* ---------- État ---------- */
let regle='us';try{if(localStorage.getItem('vacre-blackjack')==='fr')regle='fr'}catch(e){}
let state=null,game=null,busy=false,kind='ura',chosen=null,qty=1,request=null,loaded=null;
const user=()=>{try{return currentUser}catch(e){return null}};
const rpc=async(n,a={})=>{const {data,error}=await supabaseClient.rpc(n,a);if(error)throw error;return data};
const say=t=>{$('dit').textContent=t};
function croupier(mood){if(window.v48Pet)$('pet').innerHTML=window.v48Pet.creature({shape:'rond',color:'#f6c453',eyes:mood==='triste'?'ronds':'joyeux',mustache:'bouclee',beard:'aucune',hair:'aucun',equipped:[],fun:mood==='triste'?5:90})}
/* Une somme au hasard entre 10 U et tout le solde : petites et grosses mises ont chacune leur chance. */
window.v50Hasard=solde=>{const s=Math.floor(Number(solde)||0);return s<=10?10:Math.min(s,Math.max(10,Math.round(10*Math.pow(s/10,Math.random()))))};
function msg(t){$('msg').textContent=t||''}
function amount(){return Math.floor(Number($('montant').value)||0)}
const mises=g=>Number(g.stake)+Number(g.stake2||0)+Number(g.assurance||0),deux=g=>!!g?.player2,main=g=>g.main===2?g.player2:g.player;
function stakeText(g){return g.kind==='ura'?fmt(mises(g))+' U':mises(g)+' × '+g.card}
function panel(){
 const co=!!user(),play=game?.status==='playing',offre=play&&!!game.offre;$('connexion').hidden=co;$('mise').hidden=!co||play;$('jeu').hidden=!co||!play||offre;$('offre').hidden=!co||!offre;
 $('regles').hidden=$('regles-plus').hidden=!state?.regles;root.querySelectorAll('[data-r]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.r===regle));$('regle-mot').textContent=regle==='fr'?'Le croupier n’a qu’une carte. Il tire la deuxième après toi.':'Le croupier cache sa deuxième carte. S’il montre un as, tu peux t’assurer.';
 if(offre){const a=Math.floor(game.stake/2),ura=game.kind==='ura',b=root.querySelector('[data-b=assure]'),riche=ura?Number(game.balance)>=a:Number(game.owned)>=a;b.textContent='m’assurer pour '+(ura?fmt(a)+' U':a+' exemplaire'+(a>1?'s':''));b.disabled=busy||!riche;root.querySelector('[data-b=refuse]').disabled=busy;$('offre-mot').textContent=riche?'S’il a un blackjack, elle te rapporte '+(ura?fmt(a*2)+' U':a*2+' exemplaires')+'. Sinon, elle est perdue.':'Tu n’as plus de quoi la payer.'}
if(!co){$('encore').hidden=true;return}
 $('solde').textContent=state?'Tu as '+fmt(Math.floor(state.balance))+' U':'';
 root.querySelectorAll('[data-k]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===kind));$('ura').hidden=kind!=='ura';$('cartes').hidden=kind!=='card';
 const list=state?.cards||[],c=list.find(x=>x.name===chosen);if(!c)chosen=null;qty=Math.max(1,Math.min(qty,10,c?.quantity||1));
 $('qte').textContent=qty+' exemplaire'+(qty>1?'s':'');$('moins').disabled=busy||qty<=1;$('plus').disabled=busy||!c||qty>=Math.min(10,c.quantity);
 $('dernier').textContent=c&&qty===c.quantity?'Attention, tu mises tous tes exemplaires.':'';
 $('liste').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.n===chosen));
 const a=amount(),ok=kind==='ura'?a>=10&&a<=Number(state?.balance||0):!!c;
 $('go').disabled=busy||!state||!ok;$('go').textContent=kind==='ura'?(a<10?'mise minimum : 10 U':a>Number(state?.balance||0)?'pas assez d’urabucks':'distribuer pour '+fmt(a)+' U'):c?'distribuer pour '+qty+' × '+c.name:'choisis une carte à miser';
 {const m=kind==='ura'?a:c?qty:0,x=kind==='ura'?' U':' exemplaires',bj=m*2+Math.floor(m/2);$('gain').innerHTML=ok?'Gain potentiel : '+fmt(m*2)+x+(bj>m*2?' <small>et '+fmt(bj)+x+' avec un blackjack</small>':''):'';$('gain2').hidden=!play;$('gain2').hidden=!play||offre;if(play)$('gain2').textContent='Gain potentiel : '+fmt((mises(game)-Number(game.assurance||0))*2)+(game.kind==='ura'?' U':' exemplaires')}
 $('encore').hidden=busy||play||!game;$('encore').disabled=$('go').disabled;
 if(play){const n=game.main===2?game.stake2:game.stake,riche=game.kind==='ura'?Number(game.balance)>=n:Number(game.owned)>=n;root.querySelectorAll('[data-a]').forEach(b=>{const a=b.dataset.a;if(a==='split')b.hidden=!game.paire;b.disabled=busy||(a==='double'&&!(riche&&main(game).length===2))||(a==='split'&&!riche)})}
 $('stats').textContent=state?.played?state.won+' partie'+(state.won>1?'s':'')+' gagnée'+(state.won>1?'s':'')+' sur '+state.played:'';
}
function listCards(){const l=$('liste');l.replaceChildren();for(const c of state?.cards||[]){const b=document.createElement('button');b.type='button';b.dataset.n=c.name;b.style.setProperty('--c',COL[c.rarity]);const s=document.createElement('b'),n=document.createElement('span'),q=document.createElement('small');s.textContent=c.symbol;n.textContent=c.name;q.textContent=RAR[c.rarity]+', ×'+c.quantity;b.append(s,n,q);b.onclick=()=>{if(busy)return;chosen=c.name;qty=1;panel()};l.append(b)}if(!l.childNodes.length)l.textContent='Tu n’as pas encore de carte à miser. Ouvre des boosters !'}
function pot(){const p=$('pot');p.hidden=!game||deux(game);p.replaceChildren();if(!game||deux(game))return;if(game.kind==='ura'){const c=CHIPS.filter(x=>x[0]<=game.stake).pop()||CHIPS[0];p.innerHTML=chip(...c)}else{const c=(state?.cards||[]).find(x=>x.name===game.card),e=document.createElement('em');e.textContent=symbolOf(game.card,c);e.style.setProperty('--c',COL[rarityOf(game.card,c)]||'#9aa5ad');p.append(e)}p.append(stakeText(game));if(game.assurance){const s=document.createElement('small');s.textContent='dont assurance';p.append(document.createElement('br'),s)}}
const cat=n=>{try{return cards.find(x=>x.name===n)}catch(e){return null}},symbolOf=(n,c)=>c?.symbol||cat(n)?.symbol||'✦',rarityOf=(n,c)=>c?.rarity||cat(n)?.rarity;

/* ---------- Table ---------- */
function build(c){const w=document.createElement('div');w.className='v50-c v50-tour'+(c===null?' v50-cache':'');w.innerHTML='<div>'+(c===null?'':face(c))+'</div><div class="v50-dos"></div>';return w}
async function deal(zone,c){const w=build(c);zone.append(w);if(!calm.matches){const a=w.getBoundingClientRect(),t=root.querySelector('.v50-table').getBoundingClientRect();w.animate([{translate:`${t.right-a.right-20}px ${t.top-a.top+20}px`,rotate:'35deg'},{translate:'0 0',rotate:'0deg'}],{duration:330,easing:'cubic-bezier(.2,.7,.2,1)'})}await wait(260);return w}
function score(el,cs,plus){el.hidden=!cs.length;el.textContent=cs.length?total(cs)+(plus?' + ?':''):''}
function clear(){$('dealer').replaceChildren();$('player').replaceChildren();$('player2').replaceChildren();$('ds').hidden=$('ps').hidden=$('ps2').hidden=true;T.classList.remove('partage');$('res').hidden=true}
const T=root.querySelector('.v50-table'),ISSUE={won:'gagné',push:'égalité',lost:'perdu'};
/* Deux mains : chacune affiche son total, sa mise, puis son résultat. */
function scores(g,n1,n2){for(const [id,cs,m,i] of [['ps',g.player.slice(0,n1),g.stake,g.issue1],['ps2',g.player2.slice(0,n2),g.stake2,g.issue2]]){const e=$(id),t=total(cs);e.hidden=!cs.length;e.textContent=t+' · '+(g.fin?ISSUE[i]:t>21?'dépassé':g.kind==='ura'?fmt(m)+' U':'× '+m)}}
async function montrerDeux(g,fresh){
 const D=$('dealer'),P=$('player'),P2=$('player2');pot();
 if(fresh){clear();T.classList.add('partage');await deal(D,g.dealer[0]);if(g.regle!=='fr')await deal(D,null);score($('ds'),g.dealer.slice(0,1),g.regle!=='fr')}
 else if(!P2.children.length){const c=P.children[1],a=c.getBoundingClientRect();T.classList.add('partage');P2.append(c);if(!calm.matches){const b=c.getBoundingClientRect();c.animate([{translate:(a.left-b.left)+'px '+(a.top-b.top)+'px'},{translate:'0 0'}],{duration:380,easing:'cubic-bezier(.3,.7,.3,1)'})}scores(g,1,1);await wait(420)}
 const encore=async(z,cs)=>{while(z.children.length<cs.length){T.dataset.main=z===P?1:2;await deal(z,cs[z.children.length]);scores(g,P.children.length,P2.children.length);await wait(120)}};
 await encore(P,g.player);await encore(P2,g.player2);scores(g,P.children.length,P2.children.length);T.dataset.main=g.status==='playing'?g.main:0;
}
async function show(g,fresh){
 const D=$('dealer'),P=$('player');
 if(deux(g))await montrerDeux(g,fresh);else{
 if(fresh){clear();pot();await deal(P,g.player[0]);await deal(D,g.dealer[0]);await deal(P,g.player[1]);if(g.regle!=='fr')await deal(D,null);score($('ps'),g.player.slice(0,2));score($('ds'),g.dealer.slice(0,1),g.regle!=='fr')}
 while(P.children.length<g.player.length){const i=P.children.length;await deal(P,g.player[i]);score($('ps'),g.player.slice(0,i+1))}
 }pot();if(g.status==='playing')return;
 await wait(300);const hidden=D.querySelector('.v50-cache');if(hidden&&g.dealer.length>1){hidden.firstChild.innerHTML=face(g.dealer[1]);hidden.classList.remove('v50-cache');await wait(480);score($('ds'),g.dealer.slice(0,2))}
 while(D.children.length<g.dealer.length){const i=D.children.length;await wait(260);await deal(D,g.dealer[i]);score($('ds'),g.dealer.slice(0,i+1))}
 if(deux(g))scores({...g,fin:true},99,99);await wait(260);end(g);
}
function end(g){
 const win=g.status==='won'||g.status==='blackjack',r=$('res'),p=deux(g)?0:total(g.player),net=g.payout-mises(g),gain=g.kind==='ura'?'+'+fmt(net)+' U':'+'+net+' × '+g.card;
 r.className='v50-res '+(win?'gagne':g.status==='lost'?'perdu':'');const bj=g.dealer.length===2&&total(g.dealer)===21;r.textContent=g.assurance&&bj?(net>0?'Blackjack partout ! L’assurance paie : '+gain:'Blackjack du croupier, l’assurance te rembourse'):g.status==='lost'&&bj&&p<=21?'Blackjack du croupier, mise perdue':g.status==='blackjack'?'Blackjack ! '+gain:win?'Gagné ! '+gain:g.status==='push'?(deux(g)&&g.issue1!=='push'?'Une main partout, tu reprends tes mises':'Égalité, tu reprends ta mise'):deux(g)?(g.payout?'Tu perds '+(g.kind==='ura'?fmt(-net)+' U':-net+' × '+g.card):'Perdu sur les deux mains'):p>21?'Dépassé ! Mise perdue':'Perdu, le croupier gagne';r.hidden=false;
 if(!calm.matches)r.animate([{scale:.4,opacity:0},{scale:1.08,opacity:1,offset:.7},{scale:1}],{duration:380,easing:'ease-out'});
 croupier(win?'triste':'');say(g.assurance&&bj?'Bien vu, l’assurance.':g.status==='blackjack'?'21 direct ? Respect.':win?'Tu me ruines…':g.status==='push'?'On est quittes.':p>21?'Trop gourmand !':'Merci, bonsoir.');
 if(win&&!calm.matches){const t=root.querySelector('.v50-table');for(let i=0;i<26;i++){const c=document.createElement('i');c.className='v50-piece';c.style.left=t.clientWidth/2-13+'px';c.style.top='240px';t.append(c);const x=(Math.random()-.5)*t.clientWidth*.9;c.animate([{transform:'none',opacity:1},{transform:`translate(${x*.6}px,${-90-Math.random()*130}px) rotateY(400deg)`,opacity:1,offset:.4},{transform:`translate(${x}px,300px) rotateY(1100deg)`,opacity:0}],{duration:1100+Math.random()*700,easing:'ease-in-out'}).onfinish=()=>c.remove()}}
}
async function sync(){try{state=await rpc('vacre_50_casino_state');listCards()}catch(e){msg('Casino indisponible : '+e.message)}}
async function after(){await sync();try{await Promise.allSettled([loadMarketWallet(),window.v23RefreshInventory?.()]);window.v311Coins?.()}catch(e){}}
async function act(fn,fresh){
 if(busy)return;busy=true;msg('');panel();
 try{const g=await fn();game=g;request=null;const resume=fresh&&(g.player.length>2||deux(g));await show(g,fresh);if(resume)say('On reprend ta partie.');if(g.status!=='playing')await after();else state.balance=g.balance}
 catch(e){msg(e.message||'Connexion perdue, réessaie.')}
 finally{busy=false;panel()}
}
const newId=()=>request||(request=crypto.randomUUID());
$('go').onclick=()=>{croupier();say('Bonne chance !');const a=kind==='ura'?{p_kind:'ura',p_amount:amount(),p_card:null}:{p_kind:'card',p_amount:qty,p_card:chosen};if(state?.regles)a.p_regle=regle;act(()=>rpc('vacre_50_bj_deal',{...a,p_request_id:newId()}),true)};
$('encore').onclick=()=>$('go').click();
root.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{say({hit:'Une carte.',stand:'À moi de jouer.',double:'Tu as du cran.',split:'Deux mains, deux mises.'}[b.dataset.a]);act(()=>rpc('vacre_50_bj_play',{p_game:game.id,p_action:b.dataset.a,p_seen:game.vu??game.player.length}))});
root.querySelectorAll('[data-b]').forEach(b=>b.onclick=()=>{const oui=b.dataset.b==='assure';say(oui?'Prudent. Voyons ça.':'Tu as confiance…');act(async()=>{const g=await rpc('vacre_50_bj_play',{p_game:game.id,p_action:b.dataset.b,p_seen:game.vu});if(g.status==='playing')setTimeout(()=>say(oui?'Pas de blackjack. L’assurance est pour moi.':'Pas de blackjack, on continue.'),0);return g})});
root.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>{if(busy)return;regle=b.dataset.r;try{localStorage.setItem('vacre-blackjack',regle)}catch(e){}request=null;msg('');panel()});
root.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{if(busy)return;kind=b.dataset.k;request=null;msg('');panel()});
root.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>{if(busy)return;$('montant').value=amount()+Number(b.dataset.v);request=null;panel()});
$('montant').oninput=()=>{request=null;panel()};$('max').onclick=()=>{if(busy)return;$('montant').value=Math.floor(Number(state?.balance||0));request=null;panel()};$('hasard').onclick=()=>{if(busy)return;$('montant').value=window.v50Hasard(state?.balance);request=null;panel()};$('zero').onclick=()=>{$('montant').value=0;request=null;panel()};
$('moins').onclick=()=>{qty--;request=null;panel()};$('plus').onclick=()=>{qty++;request=null;panel()};$('login').onclick=()=>document.getElementById('account-button')?.click();
async function open(){
 const id=user()?.id||null;if(busy)return;if(id!==loaded){loaded=id;game=null;state=null;request=null;clear();pot();croupier();say('Fais ton jeu !')}
 panel();if(!id)return;busy=true;await sync();
 try{if(state?.game&&state.game.id!==game?.id){game=state.game;await show(game,true);say('On reprend ta partie.')}}finally{busy=false;panel()}
}
const nav=window.v2Navigate;window.v2Navigate=function(p,...a){const r=nav.call(this,p,...a);if(p==='casino')open();return r};
croupier();say('Fais ton jeu !');panel();if(document.body.dataset.v2Page==='casino')open();
setInterval(()=>{if(document.body.dataset.v2Page==='casino'&&!busy&&(user()?.id||null)!==loaded)open()},1200);
})();
