import { DIRS, dirOf, OKS, GOAL, TASKS, INV_CO } from './data/core.js';
import { ORG_FULL, ORG_SHORT, SPECS, TRADS_BANK, UNITS_BANK, COLLS_BANK, SPORTS_BANK, PARTNERS_BANK, MODULES, EXTRA_MODS, LOCALACTS_BANK, INCENTIVES_BANK, STAFF_ROLES, NORMATIV, METHOD_GUIDANCE } from './data/okpt.js';
import { VARCO_BANK, PLAN_BANK } from './data/plans.js';
import { LSKEY, STEPS, defaultState, demoState, substSpecIn } from './state.js';
import { buildDocumentBody } from './document.js';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.121.0';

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


const SUPABASE_URL='https://myasyolkvsiskbpjfkjl.supabase.co';
const SUPABASE_KEY='sb_publishable_nqw-KD7Osx065qZGzusVBw_V5iTr6ov';
const sb=createClient(SUPABASE_URL,SUPABASE_KEY);
let S=defaultState();
try{ const d=JSON.parse(localStorage.getItem(LSKEY)); if(d&&d.passport)S=Object.assign(defaultState(),d); }catch(e){}
const programSync={embedded:new URLSearchParams(location.search).get('embedded')==='1',context:null,ready:false,revision:0,saving:false,queued:false,saveTimer:0,storageKey:LSKEY};
let activeSpecialties=SPECS.slice();
let saveT=0;
function syncBadge(message,kind=''){const el=document.getElementById('remoteSyncStatus');if(el){el.textContent=message;el.dataset.state=kind;}}
function activeSpecIndex(name){const i=activeSpecialties.findIndex(x=>x.name===name);return i>=0?i:0;}
function writeLocal(){try{localStorage.setItem(programSync.storageKey,JSON.stringify(S));}catch(e){}}
function save(){clearTimeout(saveT);saveT=setTimeout(writeLocal,250);if(programSync.ready)queueRemoteProgramSave();}
const clampN=(v,a,b)=>Math.max(a,Math.min(b,v));
const spec=()=>activeSpecialties[clampN(S.passport.spec,0,activeSpecialties.length-1)];
const specRef=()=>spec().type==='направления'?'по профессии/специальности «'+spec().name+'»':(spec().type==='специальности'?'специальности':'профессии')+' '+(spec().code||'')+' '+spec().name;
const substSpec=t=>t.replace(/\{СПЕЦ\}/g,specRef());
function queueRemoteProgramSave(){if(!programSync.ready||!programSync.context)return;clearTimeout(programSync.saveTimer);syncBadge('Изменения ожидают сохранения в общей базе','pending');programSync.saveTimer=setTimeout(saveRemoteProgram,1100);}
async function saveRemoteProgram(){if(!programSync.ready||!programSync.context)return;if(programSync.saving){programSync.queued=true;return;}programSync.saving=true;const c=programSync.context;const payload=JSON.parse(JSON.stringify(S));try{const {data,error}=await sb.schema('public').rpc('okpt_rpv_save_program',{p_department_code:c.department_code,p_specialty_name:c.specialty_name,p_academic_year:c.academic_year||'2026-2027',p_program_data:payload,p_expected_revision:programSync.revision||0});if(error)throw error;programSync.revision=data?.revision??programSync.revision;writeLocal();syncBadge('Синхронизировано с Supabase · версия '+programSync.revision,'ok');}catch(e){syncBadge('Ошибка общей синхронизации','error');toast('Не удалось сохранить общую программу: '+(e.message||'ошибка Supabase'),'err');}finally{programSync.saving=false;if(programSync.queued){programSync.queued=false;queueRemoteProgramSave();}}}
async function applyParentContext(c){
 if(!c||!c.department_code||!c.specialty_name){programSync.context=c||null;programSync.ready=false;syncBadge('Выбери отделение и профессию/специальность в фильтрах кабинета','pending');return;}
 const list=(c.specialties||[]).map(x=>{const name=typeof x==='string'?x:x.name;return {code:'',name,type:'направления',short:'ОКПТ'};}).filter(x=>x.name);
 if(!list.some(x=>x.name===c.specialty_name))list.push({code:'',name:c.specialty_name,type:'направления',short:'ОКПТ'});
 activeSpecialties=list;programSync.context=c;programSync.ready=false;programSync.revision=0;programSync.storageKey=LSKEY+':'+encodeURIComponent(c.department_code)+':'+encodeURIComponent(c.specialty_name);syncBadge('Загружаю программу из общей базы…','pending');
 let next=defaultState();try{const local=JSON.parse(localStorage.getItem(programSync.storageKey)||'null');if(local&&local.passport)next=Object.assign(defaultState(),local);}catch(e){}
 try{const {data,error}=await sb.schema('public').rpc('okpt_rpv_get_program',{p_department_code:c.department_code,p_specialty_name:c.specialty_name,p_academic_year:c.academic_year||'2026-2027'});if(error)throw error;if(data?.program_data){next=Object.assign(defaultState(),data.program_data);programSync.revision=Number(data.revision)||0;syncBadge('Загружена общая программа · версия '+programSync.revision,'ok');}else{programSync.revision=0;syncBadge('Новая общая программа · ещё не сохранена','pending');}}catch(e){syncBadge('Общая база недоступна · локальный черновик','error');toast('Не удалось загрузить РПВ из Supabase: '+(e.message||'ошибка'),'err');}
 S=next;S.passport=S.passport||defaultState().passport;S.passport.org=ORG_FULL;S.passport.departmentCode=c.department_code;S.passport.departmentName=c.department_name||'';S.passport.specialtyName=c.specialty_name;S.passport.spec=activeSpecIndex(c.specialty_name);if(c.group_code)S.passport.groupCode=c.group_code;if(c.class_leader_name)S.passport.classLeaderName=c.class_leader_name;programSync.ready=true;writeLocal();renderSteps();renderStep();updateTitlePreview();updateFoot();
}
function buildRpvBasisSnapshot(){
 const context=programSync.context;
 const moduleList=MODULES.map(m=>({
  code:m.k,title:m.n,base:Array.isArray(m.base)?m.base:[],
  additional:(S.mods?.[m.k]||[]).filter(x=>String(x||'').trim())
 }));
 const extraList=EXTRA_MODS.filter(m=>S.extras?.[m.k]?.on).map(m=>({
  code:m.k,title:m.n,goal:S.extras?.[m.k]?.goal||m.goal||'',
  content:S.extras?.[m.k]?.content||m.content||''
 }));
 const orientations=[
  ...INV_CO.map(x=>({direction:(DIRS.find(d=>d.k===x[0])||{}).n||x[0],text:x[1],invariant:true,competencies:x[2]||[]})),
  ...(S.vco||[]).filter(x=>String(x.t||'').trim()).map(x=>({
   direction:(DIRS.find(d=>d.k===x.d)||{}).n||x.d||'',
   text:x.t,invariant:false,competencies:x.oks||[]
  }))
 ];
 const moduleNames=new Map(MODULES.concat(EXTRA_MODS).map(m=>[m.k,m.n]));
 const calendarPlan=(S.plan||[]).filter(x=>String(x.n||'').trim()).map(x=>({
  module:x.m||'',moduleName:moduleNames.get(x.m)||x.m||'',
  title:String(x.n||'').trim(),course:x.c||'',timing:x.t||'',
  responsible:x.r||'',
  directions:(x.d||[]).map(k=>(DIRS.find(d=>d.k===k)||{}).n||k)
 }));
 const competencyCatalog=OKS.map((title,index)=>({
  code:'ОК '+String(index+1).padStart(2,'0'),title
 }));
 const competencyMatrix=orientations.map(item=>({
  direction:item.direction||'',
  target:item.text||'',
  invariant:!!item.invariant,
  competencyCodes:(item.competencies||[])
   .map(n=>'ОК '+String(n).padStart(2,'0'))
   .filter(code=>competencyCatalog.some(c=>c.code===code))
 }));
 const u=S.uklad||{};
 return {
  programTitle:'Рабочая программа воспитания ОКПТ',
  departmentCode:context.department_code,departmentName:context.department_name||'',
  specialtyName:context.specialty_name,groupCode:context.group_code||'',
  academicYear:context.academic_year||'2026-2027',
  status:S.status||'draft',revision:programSync.revision||0,
  updatedAt:S.updatedAt||null,
  goal:GOAL,tasks:[...TASKS],
  directions:DIRS.map(d=>({code:d.k,name:d.n,description:d.d})),
  targetOrientations:orientations,competencyCatalog,competencyMatrix,
  modules:moduleList,extraModules:extraList,
  uklad:{
   description1:u.h1||'',description2:u.h2||'',description3:u.h3||'',
   traditions:u.trads||[],units:u.units||[],collectives:u.colls||[],
   sports:u.sports||[],partners:u.partners||[]
  },
  calendarPlan
 };
}
if(programSync.embedded){
 window.addEventListener('message',e=>{
  if(e.origin!==window.location.origin||e.source!==window.parent)return;
  if(e.data?.type==='OKPT_RPV_CONTEXT')applyParentContext(e.data.context);
  if(e.data?.type==='OKPT_RPV_GET_BASIS'){
   if(!programSync.ready||!programSync.context){
    window.parent.postMessage({type:'OKPT_RPV_BASIS_NOT_READY',message:'Выбери отделение и профессию/специальность, затем дождись загрузки общей программы.'},window.location.origin);
    return;
   }
   window.parent.postMessage({type:'OKPT_RPV_BASIS',basis:buildRpvBasisSnapshot()},window.location.origin);
  }
 });
 window.parent.postMessage({type:'OKPT_RPV_REQUEST_CONTEXT'},window.location.origin);
}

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
 warn:'<path d="M12 9v4m0 4h.01M10.3 3.6L2.5 17a2 2 0 001.7 3h15.6a2 2 0 001.7-3L13.7 3.6a2 2 0 00-3.4 0z"/>',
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
function setPath(path,v){ const parts=path.split('.'); let o=S; for(let i=0;i<parts.length-1;i++)o=o[parts[i]]; o[parts[parts.length-1]]=v; }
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
 const spTitle=sp.type==='направления'?'ПО ПРОФЕССИИ / СПЕЦИАЛЬНОСТИ «'+sp.name.toUpperCase()+'»':'ПО '+(sp.type==='специальности'?'СПЕЦИАЛЬНОСТИ':'ПРОФЕССИИ')+' '+(sp.code?sp.code+' ':'')+sp.name.toUpperCase();
 el.innerHTML=`<div class="org">${esc(p.org.toUpperCase())}</div>
  <div class="tp-main">РАБОЧАЯ ПРОГРАММА ВОСПИТАНИЯ</div>
  <div class="tp-spec">${spTitle}<br>НА ${p.y1} – ${p.y2} УЧЕБНЫЕ ГОДЫ</div>
  <div class="tp-foot">${esc(p.city)}, ${esc(p.pub)}</div>`;
}

/* ---------- Шаг 1 ---------- */
function step1(){
 const p=S.passport;
 return secHead('Шаг 1 · Паспорт программы','Реквизиты программы','Организация, профессия/специальность, учебные годы и реквизиты утверждения. Даты протоколов выбираются кликом по календарю.')+`
 <div class="card"><header><h4>Основные сведения</h4><span class="cnt">${spec().code||"справочник ОКПТ"}</span></header><div class="pad">
  <div class="fgrid">
   <label class="field w2"><span class="lbl">Полное наименование образовательной организации</span><input class="inp" data-p="passport.org" value="${esc(p.org)}"></label>
   <label class="field"><span class="lbl">Профессия / специальность СПО</span>
    <select class="inp" data-spec ${programSync.embedded?'disabled':''}>${activeSpecialties.map((s,i)=>`<option value="${i}" ${i===p.spec?'selected':''}>${s.code?s.code+' — ':''}${s.name}</option>`).join('')}</select></label>
   <label class="field"><span class="lbl">Учебные годы</span>
    <div style="display:flex;gap:8px;align-items:center"><input class="inp" data-p="passport.y1" value="${esc(p.y1)}" style="text-align:center"><span style="color:var(--mut)">–</span><input class="inp" data-p="passport.y2" value="${esc(p.y2)}" style="text-align:center"></div></label>
   <label class="field"><span class="lbl">Город</span><input class="inp" data-p="passport.city" value="${esc(p.city)}"></label>
   <label class="field"><span class="lbl">Год издания программы</span><input class="inp" data-p="passport.pub" value="${esc(p.pub)}"></label>
  </div>
 </div></div>
 <div class="card"><header><h4>Реквизиты утверждения</h4><span class="mut">рассматривается коллегиальными органами управления</span></header><div class="pad">
  <div class="fgrid">
   <label class="field"><span class="lbl">${ic('cal')} Протокол Педагогического совета — дата</span><input class="inp" type="date" data-p="passport.pd1" value="${esc(p.pd1)}"></label>
   <label class="field"><span class="lbl">Протокол Педагогического совета — №</span><input class="inp" data-p="passport.pn1" value="${esc(p.pn1)}"></label>
   <label class="field"><span class="lbl">${ic('cal')} Протокол Совета обучающихся — дата</span><input class="inp" type="date" data-p="passport.pd2" value="${esc(p.pd2)}"></label>
   <label class="field"><span class="lbl">Протокол Совета обучающихся — №</span><input class="inp" data-p="passport.pn2" value="${esc(p.pn2)}"></label>
  </div>
  <p class="hint">В документ дата подставится в формате дд.мм.гггг. Пока дата не выбрана — в документе останутся прочерки для заполнения от руки.</p>
 </div></div>
 <div class="card"><header><h4>Титульный лист — предпросмотр</h4><span class="mut">обновляется при вводе</span></header><div class="pad">
  <div class="titleprev"></div>
 </div></div>`;
}

/* ---------- Шаг 2 ---------- */
function chipBlock(label,items,selected,key,addPh){
 return `<div class="subh">${label}</div><div class="chips">
  ${items.map(v=>`<button class="chip ${selected.includes(v)?'on':''}" data-chip="${key}" data-v="${esc(v)}">${esc(v)}</button>`).join('')}
  <button class="chip add" data-chipAdd="${key}" data-ph="${addPh}">${ic('plus')} добавить</button>
 </div>`;
}
function step2(){
 const u=S.uklad;
 return secHead('Шаг 2 · Раздел 2.1','Уклад образовательной организации','Вариативный подраздел: миссия и история, традиции, подразделения воспитательной системы, коллективы, социальные партнёры, особенности контингента. Что введёте и отметите — то и войдёт в документ.')+`
 <div class="hintbar warnbar">${ic('warn')}<span>Банки ниже — примеры для колледжа технического профиля. Отметьте только то, что реально есть в <b>ОКПТ</b>, лишнее снимите или удалите кнопкой «Очистить раздел».</span></div>
 <div class="card"><header><h4>История, миссия, особенности</h4>${S.demo?'<span class="demotag">заполните</span>':''}</header><div class="pad">
  <label class="field" style="margin-bottom:12px"><span class="lbl">История и миссия организации</span><textarea class="txta" rows="3" data-p="uklad.h1">${esc(u.h1)}</textarea></label>
  <label class="field" style="margin-bottom:12px"><span class="lbl">Принципы и особенности воспитательной системы</span><textarea class="txta" rows="3" data-p="uklad.h2">${esc(u.h2)}</textarea></label>
  <label class="field"><span class="lbl">Особенности контингента и социокультурного окружения</span><textarea class="txta" rows="3" data-p="uklad.h3">${esc(u.h3)}</textarea></label>
 </div></div>
 <div class="card"><header><h4>Характеристики уклада</h4><span class="cnt">${u.units.length} подразд. · ${u.partners.length} партн.</span>
   <button class="btn ghost sm" data-gact="clearUklad" style="margin-left:8px">${ic('trash')} Очистить раздел</button></header><div class="pad">
  ${chipBlock('Традиционные мероприятия и события',TRADS_BANK,u.trads,'trads','напр., День знаний')}
  ${chipBlock('Структурные подразделения воспитательной системы',UNITS_BANK,u.units,'units','название подразделения')}
  ${chipBlock('Творческие коллективы, кружки, клубы',COLLS_BANK,u.colls,'colls','название коллектива')}
  ${chipBlock('Спортивные секции и пространства',SPORTS_BANK,u.sports,'sports','вид секции')}
  ${chipBlock('Социальные партнёры',PARTNERS_BANK,u.partners,'partners','название организации')}
 </div></div>`;
}

/* ---------- Шаг 3 ---------- */
function step3(){
 const v=S.vco;
 const addedTxt=new Set(v.map(c=>c.t));
 const bankLeft=VARCO_BANK.map((b,i)=>({b,i})).filter(({b})=>!addedTxt.has(substSpec(b[1])));
 return secHead('Шаг 3 · Раздел 1','Целевой раздел','Подразделы 1.1 «Цель и задачи», 1.2 «Направления воспитания» и 1.3.1 «Инвариантные целевые ориентиры» — инвариант Примерной программы, они включаются в документ автоматически. Вариативные целевые ориентиры (1.3.2) вы формулируете сами — в документ попадут только они.')+`
 <div class="inv">
  <div class="inv-h">${ic('lock')} 1.1 Цель воспитания обучающихся <span class="tag">инвариант · включается автоматически</span></div>
  <p>Цель воспитания обучающихся — ${GOAL}.</p>
  <div class="subh" style="margin:14px 0 8px;color:var(--golddk)">Задачи воспитания</div>
  <ul>${TASKS.map(t=>`<li>${t};</li>`).join('')}</ul>
 </div>
 <details class="acc"><summary><span class="dir-dot" style="background:var(--gold)"></span>1.2 Направления воспитания — 8 направлений <span class="tag" style="margin-left:auto;font-size:10px;background:var(--inv);border:1px solid #ead9b4;border-radius:20px;padding:2px 9px;color:var(--golddk)">инвариант</span><span class="arr">${ic('arr')}</span></summary>
  <div class="acc-b">${DIRS.map(d=>`<p style="margin-bottom:8px"><b style="color:${d.c}">${d.n}</b> — ${d.d}.</p>`).join('')}</div></details>
 <details class="acc"><summary><span class="dir-dot" style="background:var(--acc)"></span>1.3.1 Инвариантные целевые ориентиры — ${INV_CO.length} ЦО + общие компетенции ОК 01–09 <span class="tag" style="margin-left:auto;font-size:10px;background:var(--inv);border:1px solid #ead9b4;border-radius:20px;padding:2px 9px;color:var(--golddk)">инвариант</span><span class="arr">${ic('arr')}</span></summary>
  <div class="acc-b">
   <p style="font-size:12px;color:var(--mut);margin-bottom:10px">Соотносятся с общими компетенциями ФГОС СПО:</p>
   <ol style="font-size:12px;margin:0 0 14px 22px;line-height:1.5">${OKS.map((o,oi)=>`<li style="margin-bottom:3px">${o} (ОК ${String(oi+1).padStart(2,'0')});</li>`).join('')}</ol>
   <table class="cotable">${DIRS.map(d=>`<tr class="dirrow"><td colspan="2">${d.n}</td></tr>${INV_CO.filter(c=>c[0]===d.k).map(c=>`<tr><td>${esc(c[1])}</td><td class="ok">${c[2].map(o=>'ОК '+String(o).padStart(2,'0')).join(' ')||'—'}</td></tr>`).join('')}`).join('')}</table>
  </div></details>
 <div class="card"><header><h4>1.3.2 Вариативные целевые ориентиры воспитания</h4><span class="mut">только то, что добавите вы</span><span class="cnt">${v.length} ЦО(В)</span></header>
  <div class="pad">
   <div class="hintbar">${ic('info')}<span>Каждый ориентир привяжите к направлению воспитания и общим компетенциям. Добавленный пример исчезает из банка; если удалить ориентир из списка — пример вернётся в банк.</span></div>
   ${v.length?'':'<p style="font-size:12.5px;color:var(--mut);font-style:italic;margin-bottom:10px">Вариативные ориентиры пока не добавлены — в документе этот блок будет пустым.</p>'}
   ${DIRS.map(d=>`
    <div class="subh" style="color:${d.c}"><span class="dir-dot" style="background:${d.c}"></span>${d.n}</div>
    ${v.map((c,i)=>c.d===d.k?`
     <div class="rowitem">
      <textarea class="txta" rows="2" data-vco="t" data-i="${i}">${esc(c.t)}</textarea>
      <div style="display:flex;flex-direction:column;gap:6px;align-items:flex-end">
       <button class="btn ghost sm" data-vcoOK="${i}" style="min-width:112px">${c.oks.length?c.oks.map(o=>'ОК '+String(o).padStart(2,'0')).join(' '):'ОК: выбрать'}</button>
       <button class="ibtn sm" data-vcoDel="${i}">${ic('x')}</button>
      </div>
     </div>`:'').join('')}
    <button class="btn ghost sm" data-vcoAdd="${d.k}">${ic('plus')} Добавить ориентир</button>`).join('')}
   <div class="subh">Банк примеров вариативных ЦО <span class="demotag">примеры</span></div>
   ${bankLeft.length?`<div class="chips">${bankLeft.map(({b,i})=>`<button class="bchip chip" data-vcobank="${i}" style="max-width:46%"><b>+ ЦО(В)</b>&nbsp;${esc(substSpec(b[1])).slice(0,96)}…</button>`).join('')}</div>`
    :'<p class="bankempty">✓ Все примеры банка добавлены в программу</p>'}
  </div>
 </div>`;
}

/* ---------- Шаг 4 ---------- */
function step4(){
 return secHead('Шаг 4 · Раздел 2.2','Воспитательные модули','10 основных модулей: база Примерной программы включается в документ автоматически. «Дополнительное содержание» — вариативное: в выгрузку попадают только пункты, которые вы добавили. Добавленный пункт исчезает из банка модуля.')+`
 ${MODULES.map(m=>{
  const extra=S.mods[m.k];
  const have=new Set(extra);
  const bankLeft=m.bank.map((b,i)=>({b,i})).filter(({b})=>!have.has(substSpec(b)));
  return `<div class="card" style="margin-bottom:14px">
   <div class="modhead"><div><h4>Модуль «${m.n}»</h4></div><span class="cnt">${extra.length} доп.</span></div>
   <div class="modbase"><b>Основа из Примерной программы (включается в документ)</b>${m.base.map(b=>`• ${b}<br>`).join('')}</div>
   <div class="modextra">
    ${extra.length?extra.map((t,i)=>`<div class="rowitem"><textarea class="txta" rows="2" data-mx data-m="${m.k}" data-i="${i}">${esc(t)}</textarea><button class="ibtn" data-mDel data-m="${m.k}" data-i="${i}">${ic('x')}</button></div>`).join(''):'<div style="font-size:12px;color:var(--mut);font-style:italic;margin-bottom:8px">Дополнительное содержание пока не добавлено — в документе останется только база Примерной программы.</div>'}
    <button class="btn ghost sm" data-mAdd="${m.k}">${ic('plus')} Добавить пункт</button>
   </div>
   <div class="bankline"><span class="demotag" style="margin-right:4px">банк</span>
    ${bankLeft.length?bankLeft.map(({b,i})=>`<button class="bchip" data-mBank data-m="${m.k}" data-b="${i}"><b>+</b> ${esc(substSpec(b.length>90?b.slice(0,90)+'…':b))}</button>`).join('')
     :'<span class="bankempty">✓ все примеры банка добавлены в модуль</span>'}
   </div>
  </div>`;}).join('')}
 <div class="subh" style="margin-top:26px">Вариативные (дополнительные) модули организации</div>
 ${EXTRA_MODS.map(m=>{const e=S.extras[m.k];return `
  <div class="card" style="margin-bottom:14px;${e.on?'':'opacity:.55'}">
   <div class="modhead"><div><h4>${m.n}</h4></div>
    <label style="margin-left:auto;display:flex;align-items:center;gap:8px;font-size:12px;font-weight:700;cursor:pointer">
     <input type="checkbox" data-extraOn="${m.k}" ${e.on?'checked':''} style="width:16px;height:16px;accent-color:var(--acc)"> включить в программу</label></div>
   <div class="pad">
    <label class="field" style="margin-bottom:10px"><span class="lbl">Цель модуля</span><input class="inp" data-extraF="goal" data-k="${m.k}" value="${esc(e.goal)}"></label>
    <label class="field"><span class="lbl">Содержание</span><textarea class="txta" rows="3" data-extraF="content" data-k="${m.k}">${esc(e.content)}</textarea></label>
   </div>
  </div>`;}).join('')}`;
}

/* ---------- Шаг 5 ---------- */
function step5(){
 const o=S.org3;
 return secHead('Шаг 5 · Раздел 3','Организационный раздел','Подразделы 3.1–3.5 вариативны: кадровое и нормативно-методическое обеспечение, условия работы с обучающимися с особыми образовательными потребностями, система поощрения, анализ воспитательного процесса.')+`
 <div class="card"><header><h4>3.1 Кадровое обеспечение</h4><span class="mut">укажите ФИО ответственных</span></header><div class="pad">
  ${o.staff.map((r,i)=>`<div class="rowitem"><div style="flex:0 0 46%;font-size:12.5px;font-weight:600;padding-top:8px">${r.role}</div><input class="inp" data-st data-i="${i}" value="${esc(r.name)}" placeholder="ФИО / комментарий" style="flex:1"></div>`).join('')}
 </div></div>
 <div class="card"><header><h4>3.2 Нормативно-методическое обеспечение</h4></header><div class="pad">
  <details class="acc"><summary>${ic('lock')} Нормативные правовые документы <span class="tag" style="margin-left:auto;font-size:10px;color:var(--golddk)">включаются автоматически</span><span class="arr">${ic('arr')}</span></summary>
   <div class="acc-b"><ol style="font-size:12.5px;margin:0 0 0 20px;line-height:1.55">${NORMATIV.map(n=>`<li style="margin-bottom:4px">${n};</li>`).join('')}</ol></div></details>
  <details class="acc"><summary>Методические письма и рекомендации <span class="tag" style="margin-left:auto">справочно · не НПА</span><span class="arr">${ic('arr')}</span></summary>
   <div class="acc-b">
    <p style="font-size:12px;color:var(--mut);margin:0 0 10px">Эти документы помогают разрабатывать локальные процедуры, но не заменяют нормативные правовые акты. Проверьте адресата и возрастную аудиторию перед применением в СПО.</p>
    <ul style="font-size:12.5px;line-height:1.55;padding-left:20px">${METHOD_GUIDANCE.map(d=>`<li style="margin:0 0 10px"><a href="${esc(d.url)}" target="_blank" rel="noopener">${esc(d.title)}</a><br><span>${esc(d.scope)}</span><br><b>Применимость:</b> ${esc(d.note)}</li>`).join('')}</ul>
   </div></details>
  <div class="subh">Локальные нормативные акты организации</div>
  <div class="chips">${LOCALACTS_BANK.map((a,i)=>`<button class="chip ${o.la[i]?'on':''}" data-la="${i}">${esc(a)}</button>`).join('')}</div>
 </div></div>
 <div class="card"><header><h4>3.3 Требования к условиям работы с обучающимися с особыми образовательными потребностями</h4></header><div class="pad">
  <textarea class="txta" rows="4" data-p="org3.ovz">${esc(o.ovz)}</textarea>
 </div></div>
 <div class="card"><header><h4>3.4 Система поощрения профессиональной успешности и активной жизненной позиции</h4><span class="cnt">${o.inc.filter(Boolean).length} форм</span></header><div class="pad">
  <div class="chips">${INCENTIVES_BANK.map((a,i)=>`<button class="chip ${o.inc[i]?'on':''}" data-inc="${i}">${esc(a)}</button>`).join('')}</div>
 </div></div>
 <div class="card"><header><h4>3.5 Анализ воспитательного процесса</h4></header><div class="pad">
  <textarea class="txta" rows="5" data-p="org3.analysis">${esc(o.analysis)}</textarea>
 </div></div>`;
}

/* ---------- Шаг 6 ---------- */
function step6(){
 return secHead('Шаг 6 · Приложение 1','Календарный план воспитательной работы','Формируется по модулям: мероприятие, курс, сроки, ответственные. В документ попадают только строки из этого плана. Банк — примерные мероприятия; проверьте и скорректируйте под реальный план ОКПТ.')+`
 <div class="hintbar">${ic('info')}<span>Цветные точки — соотнесённые направления воспитания; по ним на шаге 7 считается покрытие направлений. Крестик справа от строки удаляет строку плана.</span></div>
 ${MODULES.concat(EXTRA_MODS.map(m=>({k:m.k,n:m.n.replace('Дополнительный модуль ','Доп. модуль ')}))).map(m=>{
  const rows=S.plan.map((r,i)=>({r,i})).filter(x=>x.r.m===m.k);
  return `<div class="plangroup">
   <header><h5>${m.n}</h5><span class="cnt" style="margin-left:auto;font-family:'Oswald',sans-serif;font-weight:600;color:var(--acc);background:#eef1f6;border-radius:7px;padding:1px 10px">${rows.length}</span>
    <button class="btn ghost sm" data-plAdd="${m.k}">${ic('plus')} строка</button>
    <button class="btn gold sm" data-plBank="${m.k}">${ic('lib')} из банка</button></header>
   ${rows.length?rows.map(({r,i})=>`
    <div class="planrow">
     <div class="pname"><input class="inp" style="padding:6px 9px" value="${esc(r.n)}" data-pl data-f="n" data-i="${i}"><span class="dirmini">${r.d.map(k=>`<i style="background:${dirOf(k).c}" title="${dirOf(k).n}"></i>`).join('')}</span></div>
     <input class="inp" style="padding:6px 7px;font-size:11.5px" value="${esc(r.c)}" data-pl data-f="c" data-i="${i}">
     <input class="inp" style="padding:6px 7px;font-size:11.5px" value="${esc(r.t)}" data-pl data-f="t" data-i="${i}">
     <input class="inp" style="padding:6px 7px;font-size:11.5px" value="${esc(r.r)}" data-pl data-f="r" data-i="${i}">
     ${programSync.embedded&&programSync.context?.group_code?'<button class="btn ghost sm" data-plToGroup="${i}" title="Передать мероприятие в план выбранной группы">В план группы</button>':''}
     <button class="ibtn sm" data-plDel="${i}" title="Удалить строку">${ic('x')}</button>
    </div>`).join(''):'<div style="padding:10px 16px;font-size:12px;color:var(--mut);font-style:italic">Мероприятий нет</div>'}
  </div>`;}).join('')}`;
}
function openPlanBank(mk){
 const items=PLAN_BANK.map((b,i)=>({b,i})).filter(x=>x.b[0]===mk);
 openModal(`<header><h4>Банк мероприятий — ${MODULES.concat(EXTRA_MODS).find(m=>m.k===mk)?.n||mk}</h4>
   <button class="ibtn" style="margin-left:auto;border-color:rgba(255,255,255,.3);color:#fff;background:transparent" data-gact="modalClose">${ic('x')}</button></header>
  <div class="body">
   ${items.length?items.map(({b,i})=>`
    <div class="bankitem"><h6>${esc(b[1])}</h6>
     <div class="bm"><span class="mono">${esc(b[2])}</span><span class="mono">${esc(b[3])}</span><span>${esc(b[4])}</span>${b[5].map(k=>`<i style="width:8px;height:8px;border-radius:50%;background:${dirOf(k).c};display:inline-block" title="${dirOf(k).n}"></i>`).join('')}</div>
     <div style="margin-top:8px"><button class="btn pri sm" data-plBankAdd="${i}">${ic('plus')} Добавить в план</button></div>
    </div>`).join(''):'<p style="font-size:12.5px;color:var(--mut)">В банке пока нет мероприятий для этого модуля.</p>'}
  </div>`);
 document.querySelector('[data-plBankAdd]')?.closest('.body').addEventListener('click',e=>{
  const b=e.target.closest('[data-plBankAdd]'); if(!b)return;
  const src=PLAN_BANK[+b.dataset.plbankadd];
  S.plan.push({m:src[0],n:src[1],c:src[2],t:src[3],r:src[4],d:[...src[5]]}); save(); closeModal(); renderStep(); updateFoot(); toast('Мероприятие добавлено в план','ok');
 });
}

/* ---------- Шаг 7 ---------- */
function checks(){
 const p=S.passport, list=[];
 list.push({ok:!!(p.pd1&&p.pn1&&p.pd2&&p.pn2),t:'Реквизиты утверждения',d:'Заполнены даты и номера протоколов Педагогического совета и Совета обучающихся.',step:1});
 list.push({ok:S.uklad.h1.trim()&&S.uklad.units.length>=3&&S.uklad.partners.length>=3,t:'Уклад организации (2.1)',d:'Описана история и миссия, отмечены подразделения и социальные партнёры.',step:2});
 list.push({ok:S.vco.length>=5&&new Set(S.vco.map(v=>v.d)).size>=5,t:'Вариативные целевые ориентиры (1.3.2)',d:`Не менее 5 ЦО(В), охватывающих не менее 5 направлений. Сейчас: ${S.vco.length} ЦО в ${new Set(S.vco.map(v=>v.d)).size} направлениях.`,step:3});
 list.push({ok:MODULES.filter(m=>S.mods[m.k].length>0).length>=8,t:'Дополнительное содержание модулей (2.2)',d:`Дополнительное содержание определено в ${MODULES.filter(m=>S.mods[m.k].length>0).length} из ${MODULES.length} основных модулей.`,step:4});
 list.push({ok:S.org3.staff.filter(r=>r.name.trim()).length>=5&&S.org3.la.filter(Boolean).length>=8,t:'Организационный раздел (3.1–3.5)',d:'Указаны ответственные (не менее 5 позиций) и отмечены локальные нормативные акты (не менее 8).',step:5});
 const byMod={}; S.plan.forEach(r=>{byMod[r.m]=(byMod[r.m]||0)+1;});
 list.push({ok:MODULES.every(m=>byMod[m.k]>0),t:'Календарный план по всем основным модулям',d:`Покрытие: ${MODULES.filter(m=>byMod[m.k]>0).length} из ${MODULES.length} основных модулей имеют мероприятия.`,step:6});
 const cov=new Set(); S.plan.forEach(r=>r.d.forEach(k=>cov.add(k)));
 list.push({ok:cov.size===8,t:'Покрыты все направления воспитания',d:`Мероприятиями плана закрыто ${cov.size} из 8 направлений${cov.size<8?': не хватает — '+DIRS.filter(d=>!cov.has(d.k)).map(d=>d.n.toLowerCase()).join(', '):''}.`,step:6});
 return list;
}
function readiness(){ const c=checks(); return Math.round(c.filter(x=>x.ok).length/c.length*100); }
function step7(){
 const c=checks(), ok=c.filter(x=>x.ok).length;
 const methodCoverage=[
  {label:'Эмоциональная грамотность и саморегуляция',test:/эмоци|чувств|саморегуляц|тревог|ресурс.*помощи/i},
  {label:'Восстановительные практики и безопасная медиация',test:/медиац|примирен|восстановительн.*диалог/i},
  {label:'Цифровая безопасность и кибербуллинг',test:/цифров|кибербул|фишинг|персональн.*данн/i},
  {label:'Профилактика рисков ПАВ',test:/пав|психоактив|зависим|наркот/i},
  {label:'Подготовка волонтёров с чёткими границами роли',test:/волонт.*наблюд|сигнал.*специалист/i},
  {label:'Семейное просвещение и поддержка',test:/родител|семейн|смотрим вместе/i},
  {label:'Профессиональные пробы и осознанный выбор',test:/проф.*проб|подтвержден.*выбор|корректиров.*выбор/i},
  {label:'Межведомственное взаимодействие и маршрут помощи',test:/межведом|кдн|пдн|медицинск.*специалист|орган.*опек/i}
 ].map(item=>({...item,ok:S.plan.some(row=>item.test.test([row.n,row.c,row.t,row.r].join(" ")))}));
 const cov={}; MODULES.concat(EXTRA_MODS).forEach(m=>cov[m.k]={});
 S.plan.forEach(r=>r.d.forEach(k=>{ if(!cov[r.m])cov[r.m]={}; cov[r.m][k]=(cov[r.m][k]||0)+1; }));
 return secHead('Шаг 7 · Проверка и экспертиза','Проверка полноты программы',`Выполнено ${ok} из ${c.length} требований. Инвариантные компоненты Примерной программы включены автоматически.`)+`
 <div class="card"><header><h4>Экспертный чек-лист</h4><span class="cnt">${ok}/${c.length}</span></header><div class="pad checklist">
  ${c.map(x=>`<div class="ci">${x.ok?ic('check','icok'):ic('warn','icerr')}<div><b>${x.t}</b><p>${x.d}</p></div>${x.ok?'':`<button class="btn ghost sm go" data-goto="${x.step}">перейти</button>`}</div>`).join('')}
 </div></div>
 <div class="card"><header><h4>Методическое покрытие профилактики</h4><span class="cnt">${methodCoverage.filter(x=>x.ok).length}/${methodCoverage.length}</span></header><div class="pad">
  <p style="font-size:12px;color:var(--mut);margin:0 0 10px">Подсказка для эксперта: отметки показывают только наличие тематических мероприятий в календарном плане. Они не оценивают качество сопровождения и не являются условием утверждения РПВ.</p>
  <div class="checklist">${methodCoverage.map(x=>`<div class="ci">${x.ok?ic('check','icok'):ic('warn','icerr')}<div><b>${x.label}</b><p>${x.ok?'Тема представлена в календарном плане.':'Рекомендуется проверить, требуется ли мероприятие для данного колледжа, отделения или группы.'}</p></div></div>`).join('')}</div>
 </div></div>
 <div class="card"><header><h4>Матрица: направления воспитания × модули (по календарному плану)</h4></header><div class="pad">
  <table class="matrix"><tr><th></th>${MODULES.concat(EXTRA_MODS).map(m=>`<th title="${m.n}">${m.n.split('«')[1]?m.n.split('«')[1].replace('»','').slice(0,8):m.n.slice(0,8)}</th>`).join('')}</tr>
  ${DIRS.map(d=>`<tr><td class="l"><span class="dir-dot" style="background:${d.c};display:inline-block;margin-right:6px"></span>${d.n}</td>
   ${MODULES.concat(EXTRA_MODS).map(m=>{const n=(cov[m.k]||{})[d.k]||0;return `<td class="${n===0?'c0':n===1?'c1':'c2'}">${n||'·'}</td>`;}).join('')}</tr>`).join('')}</table>
  <p style="font-size:11.5px;color:var(--mut);margin-top:10px">0 — направление не закрыто в модуле · 1 — минимальное покрытие · 2 и более — устойчивое покрытие</p>
 </div></div>
 <div class="card"><header><h4>Статус программы</h4><span class="badge ${S.status==='approved'?'st-approved':S.status==='review'?'st-review':'st-draft'}" style="margin-left:auto">${S.status==='approved'?'Утверждена':S.status==='review'?'На экспертизе':'Черновик'}</span></header><div class="pad">
  <div style="display:flex;gap:10px;flex-wrap:wrap">
   <button class="btn ghost" data-stStatus="draft" ${S.status==='draft'?'disabled':''}>Вернуть в работу</button>
   <button class="btn gold" data-stStatus="review" ${ok<c.length||S.status==='review'?'disabled':''}>${ic('shield')} Отправить на экспертизу</button>
   <button class="btn pri" data-stStatus="approved" ${S.status!=='review'||ok<c.length?'disabled':''}>${ic('check')} Утвердить программу</button>
  </div>
  ${ok<c.length?'<p style="font-size:12px;color:var(--warn);margin-top:12px;font-weight:600">Для отправки на экспертизу устраните все замечания чек-листа.</p>':''}
 </div></div>
 <div class="card"><header><h4>Демо-наполнение</h4><span class="mut">примерное содержание для быстрого старта</span></header><div class="pad">
  <p style="font-size:12.5px;color:var(--mut);line-height:1.6;margin-bottom:12px">Конструктор начинает работу с пустой программой. Кнопка «Загрузить демо» заполнит все разделы примерным содержанием (чтобы посмотреть, как будет выглядеть готовый документ) — затем замените его реальными данными ОКПТ. Кнопка «Очистить» уберёт всё вариативное содержание: в документе останутся только инвариантные блоки Примерной программы.</p>
  <div style="display:flex;gap:10px;flex-wrap:wrap">
   <button class="btn gold" data-gact="loadDemo">${ic('lib')} Загрузить демо-наполнение</button>
   <button class="btn ghost" data-gact="blank" style="color:var(--err);border-color:#e5c9c5">${ic('trash')} Очистить всё вариативное</button>
  </div>
 </div></div>`;
}

/* ---------- Шаг 8 ---------- */
function step8(){
 const vcoN=S.vco.length, planN=S.plan.length, modN=MODULES.filter(m=>S.mods[m.k].length>0).length;
 return secHead('Шаг 8 · Документ','Рабочая программа воспитания','Документ собирается заново в момент выгрузки — из того, что сейчас введено в конструкторе на шагах 1–7.')+`
 <div class="hintbar okbar">${ic('check')}<span>В выгрузку войдёт текущее состояние конструктора: вариативных ЦО — <b>${vcoN}</b>, модулей с дополнительным содержанием — <b>${modN} из ${MODULES.length}</b>, мероприятий в календарном плане — <b>${planN}</b>. Инвариант Примерной программы включается всегда.</span></div>
 <div class="docbar no-print">
  <button class="btn pri" data-gact="export">${ic('dl')} Скачать .doc</button>
  <button class="btn ghost" data-gact="print">${ic('print')} Печать</button>
 </div>
 <div class="docsheet"><div class="doc" id="docRoot">${docBody()}</div></div>`;
}

/* ================= ДОКУМЕНТ ================= */

function docBody(){ return buildDocumentBody(S,{esc,fmtDate,spec,specRef,substSpec}); }
function exportDoc(){
 const html=`<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>Рабочая программа воспитания</title><style>
 body{font-family:'Times New Roman',serif;font-size:13pt;line-height:1.45}
 .org{text-align:center;font-weight:bold;margin-bottom:26px}.title{text-align:center;font-weight:bold;font-size:1.15em;margin:26px 0 6px;text-transform:uppercase}
 .subtitle{text-align:center;margin-bottom:26px}h2{font-size:1em;font-weight:bold;margin:20px 0 8px;text-transform:uppercase}
 h3{font-size:1em;font-weight:bold;margin:16px 0 6px}h4{font-size:1em;font-weight:bold;margin:12px 0 4px}
 p{text-align:justify;text-indent:1.1cm;margin-bottom:6px}ul,ol{margin:6px 0 8px 1.5cm}li{margin-bottom:3px}
 table{border-collapse:collapse;width:100%;margin:10px 0;font-size:.95em}th,td{border:1px solid #000;padding:4px 8px;vertical-align:top}th{background:#eee;font-weight:bold;text-align:center}
 .sig{margin-top:28px;line-height:2}.small{font-size:.75em;color:#555;text-align:center;margin-top:26px}
 .toc div{display:flex;gap:8px}.toc .dots{flex:1;border-bottom:1px dotted #000}
 </style></head><body>${docBody()}</body></html>`;
 const blob=new Blob(['\ufeff'+html],{type:'application/msword'});
 const a=document.createElement('a'); a.href=URL.createObjectURL(blob);
 a.download=`РПВ_${spec().code.replace(/\./g,'_')}_${S.passport.y1}-${S.passport.y2}.doc`; a.click();
 setTimeout(()=>URL.revokeObjectURL(a.href),2000);
 toast(`Документ собран из ${S.vco.length} ЦО(В) и ${S.plan.length} мероприятий плана`,'ok');
}

/* ================= ОБРАБОТЧИКИ ================= */
document.addEventListener('click',e=>{
 const go=e.target.closest('[data-goto]'); if(go){gotoStep(+go.dataset.goto);return;}
 const g=e.target.closest('[data-gact]');
 if(g){ const a=g.dataset.gact;
  if(a==='modalClose')closeModal();
  if(a==='export')exportDoc();
  if(a==='print'){$('#printHost').innerHTML=`<div class="docsheet"><div class="doc">${docBody()}</div></div>`;window.print();}
  if(a==='loadDemo'){ if(confirm('Заполнить все разделы примерным содержанием? Текущие данные будут заменены.')){const selectedSpecialty=spec();S=demoState(selectedSpecialty);S.passport.departmentCode=programSync.context?.department_code||S.passport.departmentCode;S.passport.departmentName=programSync.context?.department_name||S.passport.departmentName;S.passport.specialtyName=selectedSpecialty.name;S.passport.spec=activeSpecIndex(selectedSpecialty.name);save();gotoStep(1);toast('Демо-наполнение загружено для выбранной профессии/специальности — замените его реальными данными ОКПТ','ok');} }
  if(a==='blank'){ if(confirm('Убрать всё вариативное содержание? В документе останется только инвариант Примерной программы.')){const keepOrg=S.passport.org, keepSpec=S.passport.spec; S=defaultState(); S.passport.org=keepOrg; S.passport.spec=keepSpec; save();gotoStep(1);toast('Вариативное содержание очищено','ok');} }
  if(a==='clearUklad'){ S.uklad.h1='';S.uklad.h2='';S.uklad.h3='';S.uklad.trads=[];S.uklad.units=[];S.uklad.colls=[];S.uklad.sports=[];S.uklad.partners=[]; save(); renderStep(); toast('Раздел «Уклад» очищен','ok'); }
  return;
 }
 const chip=e.target.closest('[data-chip]');
 if(chip){ const k=chip.dataset.chip, v=chip.dataset.v, arr=S.uklad[k];
  const i=arr.indexOf(v); i<0?arr.push(v):arr.splice(i,1); chip.classList.toggle('on'); save(); return; }
 const chipAdd=e.target.closest('[data-chipAdd]');
 if(chipAdd){ const v=prompt(chipAdd.dataset.ph); if(v&&v.trim()){S.uklad[chipAdd.dataset.chipadd].push(v.trim());save();renderStep();} return; }
 const vcoAdd=e.target.closest('[data-vcoAdd]');
 if(vcoAdd){ S.vco.push({d:vcoAdd.dataset.vcoadd,t:'',oks:[]}); save(); renderStep(); return; }
 const vcoDel=e.target.closest('[data-vcoDel]');
 if(vcoDel){ S.vco.splice(+vcoDel.dataset.vcodel,1); save(); renderStep(); updateFoot(); toast('Ориентир удалён — пример вернулся в банк'); return; }
 const vcoOK=e.target.closest('[data-vcoOK]');
 if(vcoOK){ const i=+vcoOK.dataset.vcook, c=S.vco[i];
  openModal(`<header><h4>Общие компетенции — ЦО(В) ${i+1}</h4><button class="ibtn" style="margin-left:auto;border-color:rgba(255,255,255,.3);color:#fff;background:transparent" data-gact="modalClose">${ic('x')}</button></header>
   <div class="body"><div class="chips">${OKS.map((o,oi)=>{const n=oi+1;return `<button class="chip ${c.oks.includes(n)?'on':''}" data-okT="${i}" data-n="${n}" style="max-width:100%"><b>ОК ${String(n).padStart(2,'0')}</b>&nbsp;${o}</button>`;}).join('')}</div>
   <div style="text-align:right;margin-top:14px"><button class="btn pri" data-gact="modalClose">Готово</button></div></div>`);
  return; }
 const okT=e.target.closest('[data-okT]');
 if(okT){ const i=+okT.dataset.okt, n=+okT.dataset.n, c=S.vco[i];
  const j=c.oks.indexOf(n); j<0?c.oks.push(n):c.oks.splice(j,1); okT.classList.toggle('on'); save(); return; }
 const vcoB=e.target.closest('[data-vcobank]');
 if(vcoB){ const b=VARCO_BANK[+vcoB.dataset.vcobank]; S.vco.push({d:b[0],t:substSpec(b[1]),oks:[...b[2]]}); save(); renderStep(); updateFoot(); toast('Вариативный ЦО добавлен, пример скрыт из банка','ok'); return; }
 const mAdd=e.target.closest('[data-mAdd]'); if(mAdd){S.mods[mAdd.dataset.madd].push('');save();renderStep();return;}
 const mDel=e.target.closest('[data-mDel]'); if(mDel){S.mods[mDel.dataset.m].splice(+mDel.dataset.i,1);save();renderStep();return;}
 const mBank=e.target.closest('[data-mBank]'); if(mBank){S.mods[mBank.dataset.m].push(substSpec(MODULES.find(m=>m.k===mBank.dataset.m).bank[+mBank.dataset.b]));save();renderStep();toast('Пункт добавлен, пример скрыт из банка','ok');return;}
 const exOn=e.target.closest('[data-extraOn]'); if(exOn){S.extras[exOn.dataset.extraon].on=exOn.checked;save();renderStep();return;}
 const la=e.target.closest('[data-la]'); if(la){const i=+la.dataset.la;S.org3.la[i]=!S.org3.la[i];la.classList.toggle('on');save();return;}
 const inc=e.target.closest('[data-inc]'); if(inc){const i=+inc.dataset.inc;S.org3.inc[i]=!S.org3.inc[i];inc.classList.toggle('on');save();return;}
 const plToGroup=e.target.closest('[data-plToGroup]');
 if(plToGroup){
  const row=S.plan[+plToGroup.dataset.pltogroup];
  if(row&&programSync.context){
   window.parent.postMessage({type:'OKPT_RPV_ADD_PLAN_ENTRY',entry:{
    title:row.n,timing:row.t,responsible:row.r,course:row.c,direction:row.d,module:row.m,
    specialtyName:spec().name,departmentCode:programSync.context.department_code,
    groupCode:programSync.context.group_code||''
   }},window.location.origin);
   toast('Мероприятие передано в план учебной группы','ok');
  }else toast('Сначала выбери группу в кабинете ОКПТ','err');
  return;
 }
 const plAdd=e.target.closest('[data-plAdd]'); if(plAdd){S.plan.push({m:plAdd.dataset.pladd,n:'',c:'1–4 курс',t:'',r:'',d:[]});save();renderStep();return;}
 const plBank=e.target.closest('[data-plBank]'); if(plBank){openPlanBank(plBank.dataset.plbank);return;}
 const plDel=e.target.closest('[data-plDel]'); if(plDel){S.plan.splice(+plDel.dataset.pldel,1);save();renderStep();updateFoot();toast('Строка плана удалена');return;}
 const st=e.target.closest('[data-stStatus]');
 if(st){ S.status=st.dataset.ststatus; save(); renderStep(); updateFoot();
  toast(S.status==='approved'?'Программа утверждена':S.status==='review'?'Программа отправлена на экспертизу':'Программа возвращена в работу', S.status==='draft'?'':'ok'); return; }
});
document.addEventListener('input',e=>{
 const t=e.target;
 if(t.dataset.p!=null){
  setPath(t.dataset.p,t.value); save();
  if(S.step===1&&t.dataset.p.startsWith('passport')) updateTitlePreview();
  return;
 }
 if(t.dataset.vco!=null){ S.vco[+t.dataset.i].t=t.value; save(); return; }
 if(t.dataset.mx!=null){ S.mods[t.dataset.m][+t.dataset.i]=t.value; save(); return; }
 if(t.dataset.extraF!=null){ S.extras[t.dataset.k][t.dataset.extraf]=t.value; save(); return; }
 if(t.dataset.st!=null){ S.org3.staff[+t.dataset.i].name=t.value; save(); return; }
 if(t.dataset.pl!=null){ S.plan[+t.dataset.i][t.dataset.f]=t.value; save(); return; }
});
document.addEventListener('change',e=>{
 const t=e.target;
 if(t.dataset.spec!=null){ S.passport.spec=+t.dataset.spec; save(); renderStep(); updateTitlePreview(); $('#orgLine').textContent=ORG_SHORT+' · '+spec().code+' '+spec().name; toast('Специальность: '+spec().code+' '+spec().name); return; }
});
$('#btnBack').addEventListener('click',()=>gotoStep(S.step-1));
$('#btnNext').addEventListener('click',()=>{ if(S.step===8){exportDoc();return;} gotoStep(S.step+1); });
$('#steps').addEventListener('click',e=>{const b=e.target.closest('[data-goto]'); if(b)gotoStep(+b.dataset.goto);});
window.addEventListener('beforeunload',()=>{try{localStorage.setItem(LSKEY,JSON.stringify(S));}catch(e){}});

renderSteps(); renderStep(); if(S.step===1)updateTitlePreview(); updateFoot();
