/* VACRE 6.1 — Effets des sortilèges en cours (bandeau, nuit, prix) et évolution d'une rareté entière. Tout est calculé et vérifié par le serveur. */
(function(){
'use strict';
const user=()=>{try{return currentUser}catch(e){return null}},rpc=async(n,a={})=>{const {data,error}=await supabaseClient.rpc(n,a);if(error)throw error;return data};
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e},u=n=>Number(n).toLocaleString('fr-FR',{maximumFractionDigits:2});
/* ---------- Bandeau ---------- */
const bande=el('div','v61-bande');bande.setAttribute('role','status');bande.hidden=true;document.querySelector('header.v2-header')?.after(bande);
const QUOI={apocalypse:'le Market a perdu 40 %',revolution:'plus aucune taxe dans les boutiques de joueurs',nuit:'il fait nuit, et les conversions rapportent 1,5 fois plus',concert:'15 % de remise sur les boosters',thermique:'le Market bouge deux fois plus fort',inversion:'le Market repart à l’envers',union:'20 % de remise dans la boutique',equilibre:'frais du Market divisés par 10',cosmos:'25 % de plus sur tes conversions',update:'2 mélanges offerts à la Vacrerie'};
const TOUS=['apocalypse','revolution','nuit','concert','thermique','inversion'],BASE=typeof v23Rates==='object'?{...v23Rates}:{};
let d=null,ecart=0,nuit=false;
const reste=f=>{const m=Math.ceil((new Date(f)-Date.now())/6e4);return m>=120?'encore '+Math.floor(m/60)+' h':m>60?'encore 1 h '+(m-60):m>1?'encore '+m+' min':'encore un instant'};
function peindre(){
 const l=(d?.sorts||[]).filter(s=>new Date(s.fin)>Date.now()&&QUOI[s.id]);
 bande.replaceChildren(...l.map(s=>{const p=el('p');p.append(el('b',null,TOUS.includes(s.id)?(s.moi?'Tu as lancé ':s.par+' a lancé ')+s.titre:s.titre),' : '+QUOI[s.id]+(s.id==='apocalypse'?'.':', '+reste(s.fin)+'.'));return p}));bande.hidden=!l.length;
 const n=l.some(s=>s.id==='nuit');if(n!==nuit){nuit=n;window.v55Nuit?.(n)}
}
function appliquer(){
 window.v61=d?{k:Number(d.k),frais:Number(d.frais)}:null;const c=Number(d?.conv||1);for(const r in BASE)v23Rates[r]=BASE[r]*c;
 [1,3,5].forEach((q,i)=>{const s=document.querySelector('.v361-pack-grid article:nth-child('+(i+1)+')>span'),p=d?.boosters?.[q],b=[1200,3300,5000][i];if(s)s.textContent=p==null||p===b?u(b)+' urabucks':p===0?'offert par ton sortilège':u(p)+' urabucks au lieu de '+u(b)});peindre()}
async function charger(){const x=user();if(!x){d=null;appliquer();return}try{const r=await rpc('vacre_61_effets');if(user()?.id===x.id){d=r;appliquer()}}catch(e){}}
window.v61Effets=charger;setInterval(()=>{if(document.visibilityState==='visible')charger()},60000);setInterval(()=>{if(d?.sorts?.length)peindre()},15000);
supabaseClient.auth.onAuthStateChange(()=>setTimeout(charger,800));setTimeout(charger,1600);

/* ---------- Faire évoluer une rareté ---------- */
const RAR=['common','rare','epic','legendary','mythic'],NOM=['commun','rare','épique','légendaire','mythique'],LES=['communes','rares','épiques','légendaires','mythiques'],COUL=['#9aa5ad','#4a9ce8','#a56fe6','#efb92f','#e4505c'];
let boite=null,choix=-1,occupe=false,sign='',mot='';
function pretes(i){let cartes=0,ev=0,dep=0,cout=0;const prix=vacreNiv.prix(RAR[i]);for(const c of cards){if(c.rarity!==RAR[i])continue;let q=Number(v23Inventory?.[c.name]||0),l=vacreNiv.de(c.name),a=0,k;while(l<4&&q>(k=vacreNiv.cout(RAR[i],l))){q-=k;dep+=k;cout+=prix;l++;a++}if(a){cartes++;ev+=a}}return {cartes,ev,dep,cout,prix,solde:Math.floor(Number(uracoin||0))}}
function installer(){const apres=document.querySelector('#collection .v464-curator');if(!apres)return false;boite=el('div','v61-evo');boite.setAttribute('role','group');boite.setAttribute('aria-label','Faire évoluer une rareté');apres.after(boite);return true}
function evo(){
 if(document.body.dataset.v2Page!=='collection'||!user()||typeof v37==='undefined'){if(boite)boite.hidden=true;return}if(!boite?.isConnected&&!installer())return;boite.hidden=false;
 const p=RAR.map((_,i)=>pretes(i)),s=JSON.stringify([p,choix,occupe,mot]);if(s===sign)return;sign=s;
 const r=el('div','v61-rangs');r.append(el('strong',null,'Faire évoluer'));p.forEach((x,i)=>{const b=el('button',null,NOM[i]);b.type='button';b.style.setProperty('--c',COUL[i]);b.disabled=occupe||!x.ev;b.append(el('small',null,x.cartes));b.setAttribute('aria-label','Faire évoluer '+NOM[i]+', '+x.cartes+(x.cartes>1?' cartes prêtes':' carte prête'));b.setAttribute('aria-pressed',String(choix===i));b.onclick=()=>{choix=choix===i?-1:i;mot='';evo()};r.append(b)});
 boite.replaceChildren(r);
 if(choix>=0&&p[choix].ev){const x=p[choix],c=el('div','v61-sur'),o=el('button','oui',occupe?'évolution…':'faire évoluer '+(x.cartes>1?'ces '+x.cartes+' '+LES[choix]:'cette '+LES[choix].slice(0,-1))),n=el('button','non','annuler');o.type=n.type='button';n.disabled=occupe;o.disabled=occupe||x.solde<x.prix;o.onclick=lancer;n.onclick=()=>{choix=-1;evo()};
  c.append(el('p',null,x.solde<x.prix?'Il te faut au moins '+u(x.prix)+' U par évolution, et tu as '+u(x.solde)+' U.':x.solde<x.cout?'Tout faire évoluer coûte '+u(x.cout)+' U. Avec tes '+u(x.solde)+' U, tu peux en payer '+u(Math.floor(x.solde/x.prix))+' sur '+u(x.ev)+', à '+u(x.prix)+' U l’évolution.':'Ça coûte '+u(x.cout)+' U et consomme '+u(x.dep)+' exemplaires en double. Tu gardes toujours un exemplaire de chaque.'),o,n);boite.append(c)}
 else if(mot)boite.append(el('p','v61-mot',mot));else if(!p.some(x=>x.ev))boite.append(el('p','v61-mot','Aucune carte n’a assez de doublons pour évoluer.'));
}
async function lancer(){if(occupe||choix<0)return;const i=choix;occupe=true;evo();try{const r=await rpc('vacre_61_evoluer_rarete',{p_rarity:RAR[i]}),l=r.cartes.map(c=>(typeof vacreBotDisplayName==='function'?vacreBotDisplayName(c.name):c.name)+' (niveau '+c.level+')');mot=l.length+(l.length>1?' cartes ont évolué : ':' carte a évolué : ')+l.slice(0,5).join(', ')+(l.length>5?' et '+(l.length-5)+' autres':'')+', pour '+u(r.prix)+' U.'+(r.court?' Il n’y avait plus assez d’urabucks pour la suite.':'');choix=-1;
  await Promise.allSettled([window.v23RefreshInventory?.(),v37FetchLevels(),window.loadMarketWallet?.()]);window.v24RenderOwn?.();window.v311Coins?.()}catch(e){mot=e.message}finally{occupe=false;evo()}}
setInterval(evo,1200);const nav=window.v2Navigate;window.v2Navigate=function(p,...a){const r=nav.call(this,p,...a);if(p==='collection'){mot='';choix=-1;setTimeout(evo,60)}if(p==='boutique'||p==='market'||p==='convertisseur')charger();return r};
})();
