/* VACRE 4.8 — Vacre Pet dessiné en SVG (corps, yeux, cheveux, accessoires, œuf). Aucun caractère de clavier. */
(function(){
'use strict';
const INK='#292719',HAIR='#4a3224',HAIR2='#6d4c36';
const SHAPES={
 rond:{body:'<circle cx="120" cy="142" r="82"/>',face:134,top:62,hat:1,arm:[41,166],foot:220,neck:[187,69]},
 ovale:{body:'<ellipse cx="120" cy="136" rx="70" ry="90"/>',face:122,top:49,hat:.86,arm:[52,160],foot:222,neck:[180,61]},
 carre:{body:'<rect x="40" y="62" width="160" height="158" rx="30"/>',face:132,top:64,hat:1.08,arm:[41,166],foot:219,neck:[186,79]},
 rectangle:{body:'<rect x="20" y="86" width="200" height="134" rx="30"/>',face:133,top:88,hat:1.08,arm:[21,174],foot:219,neck:[188,99]},
 triangle:{body:'<path d="M101 56Q120 26 139 56L213 192Q226 220 196 220H44Q14 220 27 192Z"/>',face:147,top:46,hat:.8,arm:[42,172],foot:219,neck:[197,83]},
 losange:{body:'<path d="M103 48Q120 31 137 48L210 121Q227 138 210 155L137 228Q120 245 103 228L30 155Q13 138 30 121Z"/>',face:132,top:46,hat:.68,arm:[34,156],foot:221,neck:[187,71]}
};
const shade=(hex,k)=>'#'+[1,3,5].map(i=>Math.max(0,Math.min(255,Math.round(parseInt(hex.slice(i,i+2),16)*k))).toString(16).padStart(2,'0')).join('');
const line=(d,w=5,c=INK,extra='')=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const fill=(d,c,w=4)=>`<path d="${d}" fill="${c}" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
const STAR='M0-13 3.8-4.6 12.6-3.8 5.9 2.1 7.9 11 0 6.3-7.9 11-5.9 2.1-12.6-3.8-3.8-4.6Z';
let uid=0;

function eye(x,y,type,skin,side,pose){
 if(pose==='dort')return `<g transform="translate(${x} ${y})">`+line('M-16 2Q0 15 16 2',5)+'</g>';
 if(pose==='joie')return `<g transform="translate(${x} ${y})">`+line('M-16 7Q0 -15 16 7',5.5)+'</g>';
 const id='v48e'+(++uid),dark=shade(skin,.8);
 const pupil=type==='etoiles'
  ?`<circle r="15.5" cy="1" fill="#33264f"/><path d="${STAR}" fill="#ffd447" transform="translate(0 1)"/><circle cx="-6" cy="-8" r="3" fill="#fff"/>`
  :type==='joyeux'
  ?`<circle r="15" cy="-1" fill="#5b3a21"/><circle r="9.5" cy="-1" fill="${INK}"/><circle cx="-5" cy="-7" r="5.4" fill="#fff"/><circle cx="6" cy="3" r="2.8" fill="#fff"/>`
  :`<circle r="12" cx="${-side*2}" cy="${type==='endormis'?7:2}" fill="#5b3a21"/><circle r="7.4" cx="${-side*2}" cy="${type==='endormis'?7:2}" fill="${INK}"/><circle cx="${-side*2-4}" cy="${type==='endormis'?4:-3}" r="4" fill="#fff"/>`;
 const lid=type==='endormis'
  ?`<rect x="-24" y="-28" width="48" height="29" fill="${dark}"/><path d="M-22 1Q0 6 22 1" fill="none" stroke="${INK}" stroke-width="4.5"/>`
  :type==='joyeux'?`<path d="M-26 28V15Q0 3 26 15V28Z" fill="${skin}"/><path d="M-22 14Q0 4 22 14" fill="none" stroke="${INK}" stroke-width="4"/>`:'';
 const blink=type==='endormis'?'':`<g class="v48-lid"><rect x="-24" y="-28" width="48" height="56" fill="${dark}"/><path d="M-19 5Q0 14 19 5" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/></g>`;
 const brow=type==='endormis'?'':line(`M${-11} ${-31-(side<0?0:2)}Q0 -37 11 ${-31-(side<0?2:0)}`,4.5);
 return `<g transform="translate(${x} ${y})"><clipPath id="${id}"><ellipse rx="18" ry="21"/></clipPath><ellipse rx="18" ry="21" fill="#fffdf6"/><g clip-path="url(#${id})">${pupil}${lid}${blink}</g><ellipse rx="18" ry="21" fill="none" stroke="${INK}" stroke-width="4"/>${brow}</g>`;
}
const HAIRS={
 houppette:fill('M-17 8C-22-16-6-30 12-31 5-24 6-19 10-17 17-18 23-14 25-9 17-10 14-4 16 8Z',HAIR)+line('M-7 1C-8-11-2-19 4-22',3,HAIR2),
 boucle:fill('M-44 17C-60 11-54-8-39-7-41-24-20-30-12-19-5-33 17-32 19-18 32-28 48-14 39-3 55-1 54 16 42 17 28 7 14 12 0 7-14 12-29 7-44 17Z',HAIR)+line('M-30 0C-34-9-22-13-20-5M-3-7C-5-17 9-17 8-8M24-1C24-9 34-8 32 0',3,HAIR2),
 epi:fill('M-42 17-38-12-23 0-17-28-2-7 9-35 17-6 34-22 32 0 45-7 42 17C20 7-20 7-42 17Z',HAIR)+line('M-14-10-9 1M10-17 10-2',3,HAIR2)
};
const MUSTACHES={
 fine:fill('M0 1C-9-6-22-3-33 4-21 7-8 9 0 5 8 9 21 7 33 4 22-3 9-6 0 1Z',HAIR,2.5),
 bouclee:fill('M0 0C-9-9-24-7-29 2-32 8-41 8-41 0-41-5-36-7-33-5-37-16-51-9-48 3-45 17-26 18-16 11-9 10-3 8 0 5 3 8 9 10 16 11 26 18 45 17 48 3 51-9 37-16 33-5 36-7 41-5 41 0 41 8 32 8 29 2 24-7 9-9 0 0Z',HAIR,2.5)
};
const BEARDS={
 bouc:fill('M-13 0C-8 4 8 4 13 0 14 13 6 24 0 29-6 24-14 13-13 0Z',HAIR,3),
 courte:fill('M-47-14C-41-3-22 1-13-1-7 4 7 4 13-1 22 1 41-3 47-14 48 9 26 27 0 27-26 27-48 9-47-14Z',HAIR,3)
};
const ITEMS={
 casquette:'<g>'+fill('M-46 8C-48-32 40-36 44 8Z','#d9534a')+fill('M8 8C34-3 72 0 78 13 60 18 30 17 8 8Z','#b23c36')+line('M-2-25C-12-14-14-2-13 8',3,'#a93630')+'<circle cx="-2" cy="-25" r="5" fill="#fff4d2" stroke="#292719" stroke-width="3"/></g>',
 bonnet:'<g>'+fill('M-46 4C-46-46 46-46 46 4Z','#4d8bb8')+line('M-22-1C-23-18-17-28-11-32M0-1V-33M22-1C23-18 17-28 11-32',3,'#386d95')+`<rect x="-51" y="-4" width="102" height="19" rx="9" fill="#fff4d2" stroke="${INK}" stroke-width="4"/><circle cy="-42" r="13" fill="#fff4d2" stroke="${INK}" stroke-width="4"/></g>`,
 lunettes:`<g><rect x="-51" y="-18" width="44" height="36" rx="13" fill="#20282ddd" stroke="${INK}" stroke-width="5"/><rect x="7" y="-18" width="44" height="36" rx="13" fill="#20282ddd" stroke="${INK}" stroke-width="5"/>`+line('M-7-5Q0-10 7-5',5)+line('M-42 4-32-10M16 4 26-10',4,'#ffffff80')+'</g>'
};
const scarf=(y,w)=>fill(`M${120-w} ${y-9}Q120 ${y+17} ${120+w} ${y-9}L${120+w-3} ${y+9}Q120 ${y+36} ${120-w+3} ${y+9}Z`,'#c94f57')+fill(`M143 ${y+15}L171 ${y+8} 178 ${y+45} 153 ${y+50}Z`,'#c94f57')+line(`M154 ${y+36}L175 ${y+31}`,4,'#ffd98a');
const glove=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s} 1)">`+fill('M-13-8C-18 12-9 21 2 20 13 19 16 9 13-1 20-3 20-13 11-12L8-9Z','#6b9f5b')+`<rect x="-15" y="-17" width="26" height="11" rx="5" fill="#fff4d2" stroke="${INK}" stroke-width="3.5"/></g>`;

function creature(p){
 const s=SHAPES[p.shape]||SHAPES.rond,skin=/^#[0-9a-f]{6}$/i.test(p.color||'')?p.color:'#f6c453',has=k=>!!p.equipped?.includes(k),id='v48b'+(++uid);
 const sick=!!p.disease,sad=!sick&&typeof p.fun==='number'&&p.fun<30,f=s.face,[ax,ay]=s.arm;
 const arm=side=>{const x=side<0?ax:240-ax,hx=x+side*17,hy=ay+21;return `<g class="v48-arm${side<0?'':' v48-arm-r'}" style="transform-origin:${x}px ${ay}px">`+line(`M${x-side*8} ${ay-5}Q${x+side*14} ${ay-2} ${hx} ${hy}`,20)+line(`M${x-side*8} ${ay-5}Q${x+side*14} ${ay-2} ${hx} ${hy}`,11,skin)+(has('gants')?glove(hx,hy,-side):'')+'</g>'};
 const pose=p.pose||'';
 const mouth=pose==='dort'?`<ellipse class="v48-ronfle" cx="120" cy="${f+42}" rx="7" ry="8" fill="#6b2430" stroke="${INK}" stroke-width="4"/>`
  :pose==='mange'?`<ellipse class="v48-mache" cx="120" cy="${f+44}" rx="17" ry="13" fill="#6b2430" stroke="${INK}" stroke-width="4"/>`
  :sick&&!pose?line(`M104 ${f+40}q8-8 16 0t16 0`,4.5):sad?line(`M106 ${f+44}Q120 ${f+33} 134 ${f+44}`,4.5)
  :`<path d="M103 ${f+33}Q120 ${f+38} 137 ${f+33}Q135 ${f+55} 120 ${f+55}Q105 ${f+55} 103 ${f+33}Z" fill="#6b2430" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M110 ${f+50}Q120 ${f+42} 130 ${f+50}Q120 ${f+56} 110 ${f+50}Z" fill="#ef8e8e"/>`;
 const put=(art,y,k=1)=>art?`<g transform="translate(120 ${y}) scale(${k})">${art}</g>`:'';
 const hat=has('casquette')?ITEMS.casquette:has('bonnet')?ITEMS.bonnet:'';
 return `<svg class="v48-pet" viewBox="0 0 240 250" role="img" aria-label="Ton Vacre"><defs><clipPath id="${id}">${s.body}</clipPath></defs><ellipse cx="120" cy="236" rx="74" ry="9" fill="#29271922"/>`
 +[-1,1].map(d=>`<ellipse cx="${120+d*31}" cy="${s.foot+7}" rx="21" ry="12" fill="${shade(skin,.8)}" stroke="${INK}" stroke-width="5"/>`).join('')
 +`<g class="v48-bob">${arm(-1)}${arm(1)}<g fill="${skin}" stroke="${INK}" stroke-width="10">${s.body}</g><g clip-path="url(#${id})"><g fill="${skin}">${s.body}</g><g fill="${shade(skin,.84)}"><path d="M0 250V${s.foot-34}Q120 ${s.foot+14} 240 ${s.foot-34}V250Z"/></g><ellipse cx="82" cy="${s.top+30}" rx="26" ry="11" fill="#fff" opacity=".38" transform="rotate(-28 82 ${s.top+30})"/>${p.sale?`<g fill="#8a6440" opacity=".75"><path d="M62 ${f+46}q9-11 20-4 13-2 11 10 3 12-11 10-10 8-18-1-12-5-2-15Z"/><path d="M160 ${f+58}q12-8 20 2 10 8-1 15-12 7-19-1-9-8 0-16Z"/><circle cx="146" cy="${s.top+26}" r="8"/><circle cx="161" cy="${s.top+36}" r="4.5"/><circle cx="100" cy="${f+70}" r="4"/></g>`:''}</g>`
 +`<g fill="${sick?'#8fb573':'#f0756f'}" opacity=".5"><ellipse cx="72" cy="${f+29}" rx="11" ry="7"/><ellipse cx="168" cy="${f+29}" rx="11" ry="7"/></g>`
 +(hat?'':put(HAIRS[p.hair],s.top,s.hat))+put(p.beard==='courte'?BEARDS.courte:'',f+50)+mouth+put(p.beard==='bouc'?BEARDS.bouc:'',f+60)+put(MUSTACHES[p.mustache],f+28)
 +eye(95,f,p.eyes||'ronds',skin,-1,pose)+eye(145,f,p.eyes||'ronds',skin,1,pose)
 +(has('lunettes')?put(ITEMS.lunettes,f):'')+(has('echarpe')?scarf(Math.max(s.neck[0],f+57),s.neck[1]):'')+put(hat,s.top+7,s.hat)+'</g></svg>';
}
const visage=forme=>{const s=SHAPES[forme]||SHAPES.rond;return {face:s.face,top:s.top}};
const egg=()=>`<svg class="v48-pet v48-egg" viewBox="0 0 240 250" role="img" aria-label="Œuf de Vacre"><ellipse cx="120" cy="232" rx="66" ry="9" fill="#29271922"/><g class="v48-wobble"><path d="M120 34C166 34 194 104 194 150 194 200 162 228 120 228S46 200 46 150C46 104 74 34 120 34Z" fill="#fff4d2" stroke="${INK}" stroke-width="5"/><path d="M63 184Q120 222 177 184C167 210 146 223 120 223S73 210 63 184Z" fill="#ecd9a2"/><g fill="#f1c94f"><circle cx="92" cy="105" r="13"/><circle cx="150" cy="132" r="17"/><circle cx="95" cy="168" r="17"/><circle cx="133" cy="77" r="8"/><circle cx="146" cy="187" r="9"/></g><path d="M84 74Q93 57 107 52" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round"/></g></svg>`;
const ICONS={casquette:['-56 -42 142 68',ITEMS.casquette],bonnet:['-60 -60 120 82',ITEMS.bonnet],lunettes:['-58 -30 116 60',ITEMS.lunettes],echarpe:['40 80 160 80',scarf(98,62)],gants:['-52 -26 104 54',glove(-23,0,-1)+glove(23,0,1)]};
const item=key=>ICONS[key]?`<svg class="v48-item" viewBox="${ICONS[key][0]}" aria-hidden="true">${ICONS[key][1]}</svg>`:'';

const style=document.createElement('style');style.textContent=`
.v48-pet{height:250px;max-width:94%;display:block;overflow:visible}.pet-stage .v48-pet{margin-bottom:44px}#vacre-pet .pet-preview .v48-pet{height:220px;margin-bottom:0}
.v48-item{display:block;height:44px;width:78px;margin:0 auto 6px}
.v48-bob{animation:v48-bob 2.8s ease-in-out infinite;transform-origin:120px 226px}.v48-wobble{animation:v48-wobble 2.6s ease-in-out infinite;transform-origin:120px 226px}
.v48-lid{transform:translateY(-52px);animation:v48-blink 4.6s infinite}.v48-arm-r{animation:v48-wave 5.5s ease-in-out infinite}
@keyframes v48-bob{50%{transform:scale(1.025,.965)}}
@keyframes v48-blink{0%,94%,100%{transform:translateY(-52px)}96.5%,97.5%{transform:none}}
@keyframes v48-wave{0%,72%,100%{transform:none}78%,90%{transform:rotate(-38deg)}84%{transform:rotate(-12deg)}}
@keyframes v48-wobble{0%,60%,100%{transform:none}68%{transform:rotate(-6deg)}78%{transform:rotate(6deg)}88%{transform:rotate(-3deg)}}
@media(prefers-reduced-motion:reduce){.v48-bob,.v48-lid,.v48-arm-r,.v48-wobble,.v48-mache,.v48-ronfle{animation:none!important}}
.v48-mache{transform-box:fill-box;transform-origin:center;animation:v48-mache .28s ease-in-out infinite alternate}.v48-ronfle{transform-box:fill-box;transform-origin:center;animation:v48-mache 1.3s ease-in-out infinite alternate}@keyframes v48-mache{from{transform:scale(1,.35)}to{transform:none}}`;document.head.append(style);
window.v48Pet={creature,egg,item,visage};
})();
