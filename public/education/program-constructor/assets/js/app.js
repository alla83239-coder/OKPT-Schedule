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
 el.innerHTML=`<div class="org">${esc(p.org.toUpperCase())}</div>
  <div class="tp-main">РАБОЧАЯ ПРОГРАММА ВОСПИТАНИЯ</div>
  <div class="tp-spec">ПО ${sp.type==='специальности'?'СПЕЦИАЛЬНОСТИ':'ПРОФЕССИИ'} ${sp.code} ${sp.name.toUpperCase()}<br>НА ${p.y1} – ${p.y2} УЧЕБНЫЕ ГОДЫ</div>
  <div class="tp-foot">${esc(p.city)}, ${esc(p.pub)}</div>`;
}

/* ---------- Шаг 1 ---------- */
function step1(){
 const p=S.passport;
 return secHead('Шаг 1 · Паспорт программы','Реквизиты программы','Организация, профессия/специальность, учебные годы и реквизиты утверждения. Даты протоколов выбираются кликом по календарю.')+`
 <div class="card"><header><h4>Основные сведения</h4><span class="cnt">${spec().code}</span></header><div class="pad">
  <div class="fgrid">
   <label class="field w2"><span class="lbl">Полное наименование образовательной организации</span><input class="inp" data-p="passport.org" value="${esc(p.org)}"></label>
   <label class="field"><span class="lbl">Профессия / специальность СПО</span>
    <select class="inp" data-spec>${SPECS.map((s,i)=>`<option value="${i}" ${i===p.spec?'selected':''}>${s.code} — ${s.name}</option>`).join('')}</select></label>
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
 <div class="card"><header><h4>История, миссия, особенности</h4>${S.demo?'<span class="demotag">заполнено примером</span>':''}<button class="ibtn" data-gact="clearUklad" title="Очистить раздел">${ic('trash')}</button></header><div class="pad">
  <label class="field"><span class="lbl">История и ключевые этапы</span><textarea class="area" data-p="uklad.h1" rows="3">${esc(u.h1)}</textarea></label>
  <label class="field"><span class="lbl">Миссия и особенности уклада</span><textarea class="area" data-p="uklad.h2" rows="3">${esc(u.h2)}</textarea></label>
  <label class="field"><span class="lbl">Контингент и социальный портрет</span><textarea class="area" data-p="uklad.h3" rows="3">${esc(u.h3)}</textarea></label>
 </div></div>
 ${chipBlock('Традиционные мероприятия колледжа',TRADS_BANK,u.trads,'trads','Название традиционного мероприятия')}
 ${chipBlock('Подразделения воспитательной системы',UNITS_BANK,u.units,'units','Название подразделения')}
 ${chipBlock('Коллективы, кружки и клубы',COLLS_BANK,u.colls,'colls','Название коллектива')}
 ${chipBlock('Физкультурно-оздоровительная деятельность',SPORTS_BANK,u.sports,'sports','Название спортивного объединения')}
 ${chipBlock('Социальные партнёры',PARTNERS_BANK,u.partners,'partners','Название партнёра')}`;
}
/* ---------- Шаг 3 ---------- */
function step3(){
 const groups=DIRS.map(d=>({d,items:VARCO_BANK.filter(x=>x[0]===d.k)}));
 return secHead('Шаг 3 · Раздел 1','Целевой раздел','Инвариантные цель, задачи и направления включаются в программу автоматически. Вариативные целевые ориентиры вы выбираете из банка или формулируете самостоятельно, привязывая к общим компетенциям.')+`
 <div class="card"><header><h4>Цель и задачи воспитания</h4><span class="tag">Инвариант Примерной РПВ</span></header><div class="pad"><p>${GOAL}</p><ol>${TASKS.map(t=>`<li>${t}</li>`).join('')}</ol></div></div>
 <div class="card"><header><h4>Направления воспитания</h4><span class="tag">8 направлений</span></header><div class="pad">${DIRS.map(d=>`<div class="direction"><b>${d.n}</b><p>${d.d}</p></div>`).join('')}</div></div>
 <div class="card"><header><h4>Вариативные целевые ориентиры</h4><button class="btn gold" data-vcoAdd="civil">${ic('plus')} Добавить ориентир</button></header><div class="pad">
  <p class="hint">Выберите ориентиры из банка по направлениям или сформулируйте собственные. В документ попадут только добавленные и отмеченные ориентиры.</p>
  ${S.vco.map((v,i)=>`<div class="vco-row"><div class="vco-head"><b>ЦО(В) ${i+1}</b><button class="ibtn" data-vcoDel="${i}" title="Удалить">${ic('trash')}</button></div><textarea class="area" data-vco="1" data-i="${i}" rows="2">${esc(substSpec(v.t))}</textarea><div class="vco-actions"><button class="btn ghost" data-vcoOK="${i}">Общие компетенции (${v.oks.length})</button></div></div>`).join('')}
  <div class="bank-head"><b>Банк целевых ориентиров</b><span class="muted">нажмите «Добавить» в нужном направлении</span></div>
  ${groups.map(g=>`<div class="bank-group"><div class="bank-name">${g.d.n}</div><div class="bank-list">${g.items.map((it,j)=>`<button class="bank-item" data-vcobank="${VARCO_BANK.indexOf(it)}">${ic('plus')} ${esc(substSpec(it[1]))}</button>`).join('')||'<span class="muted">Нет примеров для направления</span>'}</div></div>`).join('')}
 </div></div>`;
}

/* ---------- Шаг 4 ---------- */
function step4(){
 return secHead('Шаг 4 · Раздел 2.2','Воспитательные модули','В каждом инвариантном модуле уже включён обязательный потенциал. Дополнительное содержание можно выбрать из банка или добавить самостоятельно. Отметьте только то, что реально реализуется в колледже.')+MODULES.map((m,i)=>`<div class="card"><header><h4>Модуль ${i+1}. ${m.n}</h4><span class="cnt">${S.mods[m.k].length} добавлено</span></header><div class="pad"><p class="muted">${m.desc}</p><div class="base-list">${m.base.map(x=>`<div class="base-item">${ic('check')} ${x}</div>`).join('')}</div>
  <div class="subh">Дополнительное содержание ОКПТ</div>
  ${S.mods[m.k].map((x,j)=>`<div class="edit-row"><textarea class="area" data-mx="1" data-m="${m.k}" data-i="${j}" rows="2">${esc(x)}</textarea><button class="ibtn" data-mDel="${j}" data-m="${m.k}">${ic('trash')}</button></div>`).join('')}
  <div class="bank-list">${m.bank.map((x,j)=>`<button class="bank-item" data-mBank="1" data-m="${m.k}" data-b="${j}">${ic('plus')} ${esc(substSpec(x))}</button>`).join('')}</div>
  <button class="btn ghost" data-mAdd="${m.k}">${ic('plus')} Свой пункт</button></div></div>`).join('')+
 EXTRA_MODS.map(m=>`<div class="card"><header><h4>${m.n}</h4><label class="switch"><input type="checkbox" data-extraOn="1" data-extraon="${m.k}" ${S.extras[m.k].on?'checked':''}><span></span></label></header><div class="pad"><label class="field"><span class="lbl">Цель</span><textarea class="area" data-extraF="1" data-k="${m.k}" data-extraf="goal" rows="2">${esc(S.extras[m.k].goal)}</textarea></label><label class="field"><span class="lbl">Содержание</span><textarea class="area" data-extraF="1" data-k="${m.k}" data-extraf="content" rows="3">${esc(S.extras[m.k].content)}</textarea></label></div></div>`).join('');
}
