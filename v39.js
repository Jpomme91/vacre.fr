/* VACRE 3.9 — l'impôt et le bouton « frauder » de la boutique ; les jeux sont dans v75-fisc.js */
const v39Money=n=>Number(n||0).toLocaleString('fr-FR');
async function v39RefreshShop(){
 if(!currentUser)return;
 for(const [index,qty] of [1,3,5].entries()){
  const article=document.querySelector('.v361-pack-grid article:nth-child('+(index+1)+')');if(!article)continue;
  let label=article.querySelector('.v39-tax-line'),button=article.querySelector('.v39-fraud-button');
  if(!label){label=document.createElement('div');label.className='v39-tax-line';article.append(label)}
  if(!button){button=document.createElement('button');button.type='button';button.className='v39-fraud-button';button.textContent='frauder le fisc';button.onclick=()=>v39Start(qty);article.append(button)}
  try{
   const {data,error}=await supabaseClient.rpc('vacre_39_quote',{p_quantity:qty});if(error)throw error;
   label.textContent='Taxe '+data.rate+' % : +'+v39Money(data.tax)+' U · Total '+v39Money(data.total)+' U';
   button.hidden=!data.can_fraud;button.disabled=Number(data.stock)+qty>10;
  }catch(e){label.textContent='Taxe indisponible';button.hidden=true}
 }
}
async function v39Resume(){if(!currentUser)return;try{const {data,error}=await supabaseClient.rpc('vacre_39_battle_state');if(error)throw error;if(data?.active)v39Draw(data)}catch(e){console.warn('Fiscal :',e.message)}}
(function(){const prior=window.v2Navigate;window.v2Navigate=function(page,...a){const result=prior.call(this,page,...a);if(page==='boutique'){v39RefreshShop();v39Resume()}return result};window.v39RefreshShop=v39RefreshShop;setTimeout(()=>{if(currentUser){v39RefreshShop();v39Resume()}},1400);setInterval(()=>{if(currentUser&&document.body.dataset.v2Page==='boutique')v39RefreshShop()},45000)})();
