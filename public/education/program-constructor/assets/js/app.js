import { DIRS, dirOf, OKS, GOAL, TASKS, INV_CO } from './data/core.js';
import { ORG_FULL, ORG_SHORT, SPECS, TRADS_BANK, UNITS_BANK, COLLS_BANK, SPORTS_BANK, PARTNERS_BANK, MODULES, EXTRA_MODS, LOCALACTS_BANK, INCENTIVES_BANK, STAFF_ROLES, NORMATIV } from './data/okpt.js';
import { VARCO_BANK, PLAN_BANK } from './data/plans.js';
import { LSKEY, STEPS, defaultState, demoState, substSpecIn } from './state.js';
import { buildDocumentBody } from './document.js';


"use strict";
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* дд.мм.гггг для документа: понимает и ISO (из календаря), и старый формат */
function fmtDate(s){
  if(!s) return '«___» __________ 20__ г.';
  if(/^\d{4}-\d{2}-\d{2}$/.test(s)){ const [y,m,d]=s.split('-'); return `${d}.${m}.${y}`; }
  if(/^\d{2}\.\d{2}\.\d{4}$/.test(s)) return s;
  return s;
}

let S=defaultState();
try{ const d=JSON.parse(localStorage.getItem(LSKEY)); if(d&&d.passport)S=Object.assign(defaultState(),d); }catch(e){}
let saveT=0; function save(){ clearTimeout(saveT); saveT=setTimeout(()=>{try{localStorage.setItem(LSKEY,JSON.stringify(S));}catch(e){}},250); }
const spec=()=>SPECS[clampN(S.passport.spec,0,SPECS.length-1)];
const clampN=(v,a,b)=>Math.max(a,Math.min(b,v));
const specRef=()=>`${spec().type==='специальности'?'специальности':'профессии'} ${spec().code} ${spec().name}`;
const substSpec=t=>t.replace(/\{СПЕЦ\}/g, specRef());


/* ================= УТИЛИТЫ UI ================= */
const I={
 doc:'<path d="M14 3v5h5M6 3h8l6 6v12H6z"/><path d="M9 13h6M9 17h6"/>',
 book:'<path d="M4 5a2 2 0 012-2h12a2 2 0 012 2v14l-8-3-8 3z"/>',
 target:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>',
 layers:'<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
 gear:'<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.2 5.2l2.1 2.1M16.7 16.7l2.1 2.1M18.8 5.2l-2.1 2.1M7.3 16.7l-2.1 2.1"/>',
 cal:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
 shield:'<path d="M12 3l7 3v5c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6z"/>',
 dl:'<path d="M12 3v12m0 0l-4-4m4 4l4-4M4 19h16"/>',
 lock:'<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 x:'<path d="M6 6l12 12M18 6L6 18"/>',
 check:'<path d="M4 12l5 5L20 6"/>',
 warn:'<path d="M12 9v4m0 4h.01M10.3 3.6L2.5 17a2 2 0 001.7 3h15.6a2 2 0 011.7-3L13.7 3.6a2 2 0 00-3.4 0z"/>',
 arr:'<path d="M9 6l6 6-6 6"/>',
 print:'<path d="M6 9V3h12v6M6 18H4a1 1 0 01-1-1v-6a1 1 0 011-1h16a1 1 0 011 1v6a1 1 0 01-1 1h-2"/><path d="M6 14h12v7H6z"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 8h.01M11 12h1v5h1"/>',
 lib:'<path d="M3 5v14a2 2 0 002 2h14"/><path d="M3 5a2 2 0 012-2h12a2 2 0 012 2v14"/>',
 trash:'<path d="M4 7h16M9 7V4h6v3m-8 0l1 13h8l1-13"/>'
};
const ic=(n,c='')=>`<svg class="ic ${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${I[n]||''}</svg>`;
function toast(msg,kind=''){
 const t=document.createElement('div'); t.className='toast '+kind;
 t.innerHTML=(kind==='ok'?ic('check'):kind==='err'?ic('warn'):ic('info'))+`<span>${msg}</span>`;
 $('#toast').appendChild(t);
 setTimeout(()=>{t.style.transition='opacity .4s, transform .4s';t.style.opacity='0';t.style.transform='translateX(30px)';setTimeout(()=>t.remove(),420);},3400);
}
function setPath(path,v){ const parts=path.split('.'); let c=S; for(let i=0;i<parts.length-1;i++)c=cparts[i]]; c[parts[parts.length-1]]=v; }
function openModal(html){ $('#modalWrap').innerHTML=`<div class="modal-wrap"><div class="modal">${html}</div></div>`; $('#modalWrap').hidden=false; }
function closeModal(){ $('#modalWrap').hidden=true; }

/* ================= ШАГИ ================= */
function renderSteps(){
 $('#steps').innerHTML=STEPS.map((s,i)=>{
  const n=i+1, cls=n===S.step?'on':(n<S.step?'done':'');
  return `<button class="step ${cls}" data-goto="${n}"><span class="num">${n<S.step?'✓':n}</span><span class="st-t">${s.t}</span></button>`;
 }).join('');
}
function gotoStep(n){ S.step=clampN(n,1,8); save(); renderSteps(); renderStep(); updateFoot(); window.scrollTo({top:0,behavior:'smooth'}); }
function updateFoot(){
 $('#stepInfo').textContent=`Шаг ${S.step} из 8`;
 $('#btnBack').style.visibility=S.step===1?'hidden':'visible';
 $('#btnNext').innerHTML=S.step===8?'Скачать .doc '+ic('dl'):(S.step===7?'К документу →':'Далее →');
 const r=readiness(); $('#readyFill').style.width=r+'%'; $('#readyTxt').textContent=`Готовность ${r}%`;
 const st=S.status==='approved'?['Утверждена','st-approved']:S.status==='review'?['На экспертизе','st-review']:['Черновик','st-draft'];
 const b=$('#statusBadge'); b.textContent=st[0]; b.className='badge dark '+st[1];
}
function secHead(kick,t,d){ return `<div class="stephead"><div class="kick">${kick}</div><h2>${t}</h2><p>${d}</p></div>`; }
function renderStep(){
 const b=$('#stepBody');
 if(S.step===1)b.innerHTML=step1();
 else if(S.step===2)b.innerHTML=step2();
 else if(S.step===3)b.innerHTML=step3();
 else if(S.step===4)b.innerHTML=step4();
 else if(S.step===5)b.innerHTML=step5();
 else if(S.step===6)b.innerHTML=step6();
 else if(S.step===7)b.innerHTML=step7();
 else b.innerHTML=step8();
}
function updateTitlePreview(){
 const el=$('.titleprev'); if(!el)return;
 const p=S.passport, sp=spec();
 el.innerHTML=`<div class="org">${esc(p.org.toUpperCase())}</div>
  <div class="tp-main">РАБОЧАЯ ПРОГРАММА ВОСПИТАНИЯ</div>
  <div class="tp-spec">ПО ${sp.type==='специальности'?'СПЕЦИАЛЬНОСТИ':'ПРОФЕССИИ'} ${sp.code} ${sp.name.toUpperCase()}<br>НА ${p.y1} – ${p.y