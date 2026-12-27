import { ORG_FULL, ORG_SHORT, SPECS, UNITS_BANK, COLLS_BANK, SPORTS_BANK, PARTNERS_BANK, MODULES, EXTRA_MODS, LOCALACTS_BANK, INCENTIVES_BANK, STAFF_ROLES } from './data/okpt.js';
import { VARCO_BANK, PLAN_BANK } from './data/plans.js';

const LSKEY='rpv-okpt-v2';
const STEPS=[
 {t:'Паспорт программы',i:'doc'},{t:'Уклад организации',i:'book'},{t:'Целевой раздел',i:'target'},
 {t:'Воспитательные модули',i:'layers'},{t:'Организационный раздел',i:'gear'},{t:'Календарный план',i:'cal'},
 {t:'Проверка и экспертиза',i:'shield'},{t:'Документ',i:'dl'}
];
function defaultState(){
 const mods={}; MODULES.forEach(m=>mods[m.k]=[]);
 const extras={}; EXTRA_MODS.forEach(m=>extras[m.k]={on:true,goal:m.goal,content:m.content});
 return {
  step:1, status:'draft',
  passport:{org:ORG_FULL,spec:0,y1:'2026',y2:'2030',city:'Омск',pub:'2026',pd1:'',pn1:'',pd2:'',pn2:''},
  uklad:{h1:'',h2:'',h3:'',trads:[],units:[],colls:[],sports:[],partners:[]},
  vco:[], mods, extras, plan:[],
  org3:{staff:STAFF_ROLES.map(r=>({role:r,name:''})), la:LOCALACTS_BANK.map(()=>false), inc:INCENTIVES_BANK.map(()=>false),
   ovz:'', analysis:''},
  demo:false
 };
}
function demoState(sp=SPECS[0]){
 const d=defaultState();
 d.passport.pd1='2026-08-29'; d.passport.pn1='1'; d.passport.pd2='2026-08-28'; d.passport.pn2='1';
 d.uklad={h1:ORG_SHORT+' — государственное профессиональное образовательное учреждение Омской области, реализующее программы среднего профессионального образования по рабочим профессиям и специальностям технического, технологического и сервисного профилей. Колледж за десятилетия работы подготовил тысячи квалифицированных рабочих и специалистов среднего звена для предприятий Омска и Омской области.',
  h2:'В основе уклада колледжа — уважение к труду, профессиональному мастерству и личности обучающегося. Профессиональное обучение совмещается с культурно-воспитательным процессом и индивидуальным подходом к каждому студенту. За каждой учебной группой закреплён классный руководитель, поддерживающий постоянную связь со студентами и их родителями.',
  h3:'Колледж расположен в Омске; потенциальные абитуриенты — выпускники школ города и Омской области. Ведётся регулярная работа с обучающимися из семей в социально опасном положении, состоящими на внутреннем учёте в колледже и на профилактическом учёте в комиссиях по делам несовершеннолетних.',
  trads:['День знаний','День первокурсника','Посвящение в студенты','День учителя','День колледжа','День выпускника'],
  units:UNITS_BANK.slice(0,12), colls:COLLS_BANK.slice(0,6), sports:SPORTS_BANK.slice(0,8), partners:PARTNERS_BANK.slice(0,12)};
 d.vco=[
  {d:'civil',t:VARCO_BANK[0][1],oks:[...VARCO_BANK[0][2]]},{d:'civil',t:VARCO_BANK[1][1],oks:[...VARCO_BANK[1][2]]},
  {d:'patri',t:VARCO_BANK[2][1],oks:[...VARCO_BANK[2][2]]},{d:'moral',t:VARCO_BANK[3][1],oks:[...VARCO_BANK[3][2]]},
  {d:'aesth',t:VARCO_BANK[4][1],oks:[...VARCO_BANK[4][2]]},{d:'phys',t:VARCO_BANK[6][1],oks:[...VARCO_BANK[6][2]]},
  {d:'labor',t:VARCO_BANK[7][1],oks:[...VARCO_BANK[7][2]]},{d:'labor',t:VARCO_BANK[8][1],oks:[...VARCO_BANK[8][2]]},
  {d:'eco',t:VARCO_BANK[12][1],oks:[...VARCO_BANK[12][2]]},{d:'sci',t:VARCO_BANK[14][1],oks:[...VARCO_BANK[14][2]]}];
 MODULES.forEach(m=>d.mods[m.k]=m.bank.slice(0,3).map(b=>substSpecIn(b,sp)));
 d.plan=PLAN_BANK.map(b=>({m:b[0],n:b[1],c:b[2],t:b[3],r:b[4],d:b[5]}));
 d.org3.la=LOCALACTS_BANK.map((_,i)=>i<10);
 d.org3.inc=INCENTIVES_BANK.map((_,i)=>i<9);
 d.org3.ovz='Проведение индивидуальных психологических консультаций с целью адаптации к условиям образовательного процесса; составление индивидуального образовательного маршрута для обучающихся с особыми образовательными потребностями; оказание психолого-педагогической помощи обучающимся; вовлечение обучающихся во внеучебную деятельность.';
 d.org3.analysis='Анализ воспитательного процесса осуществляется в рамках единого мониторинга образовательной организации по двум направлениям: анализ условий воспитательной деятельности и анализ состояния воспитательной деятельности. Основными способами получения информации являются педагогическое наблюдение, анкетирование и беседы. Итоги самоанализа оформляются в виде отчёта в конце учебного года и рассматриваются Педагогическим советом.';
 d.demo=true;
 return d;
}
function substSpecIn(t,sp){ const ref=sp.type==='направления'?`по профессии/специальности «${sp.name}»`:`${sp.type==='специальности'?'специальности':'профессии'} ${sp.code||''} ${sp.name}`; return t.replace(/\{СПЕЦ\}/g,ref.replace(/\s+/g,' ').trim()); }

export { LSKEY, STEPS, defaultState, demoState, substSpecIn };
