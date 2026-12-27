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
ия/специальность, учебные годы и реквизиты утверждения. Даты протоколов выбираются кликом по календарю.')+`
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
правлений <span class="tag" style="margin-left:auto;font-size:10px;background:var(--inv);border:1px solid #ead9b4;border-radius:20px;padding:2px 9px;color:var(--golddk)">инвариант</span><span class="arr">${ic('arr')}</span></summary>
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
одразделения и социальные партнёры.',step:2});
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
 const cov={}; MODULES.concat(EXTRA_MODS).forEach(m=>cov[m.k]={});
 S.plan.forEach(r=>r.d.forEach(k=>{ if(!cov[r.m])cov[r.m]={}; cov[r.m][k]=(cov[r.m][k]||0)+1; }));
 return secHead('Шаг 7 · Проверка и экспертиза','Проверка полноты программы',`Выполнено ${ok} из ${c.length} требований. Инвариантные компоненты Примерной программы включены автоматически.`)+`
 <div class="card"><header><h4>Экспертный чек-лист</h4><span class="cnt">${ok}/${c.length}</span></header><div class="pad checklist">
  ${c.map(x=>`<div class="ci">${x.ok?ic('check','icok'):ic('warn','icerr')}<div><b>${x.t}</b><p>${x.d}</p></div>${x.ok?'':`<button class="btn ghost sm go" data-goto="${x.step}">перейти</button>`}</div>`).join('')}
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
