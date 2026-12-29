import { createDesktopLocalDb, createParentFrameStorageBridge } from "./desktop-local-db.js";
import { METHOD_SOURCES, METHOD_ROLE_CARDS, PREVENTION_ALGORITHMS, PREVENTION_GUARDRAILS, METHOD_TOPIC_MAP } from "./data/prevention-sources.js";
import { DIRS, INV_CO } from "../../../program-constructor/assets/js/data/core.js";
import { EXTRA_MODS } from "../../../program-constructor/assets/js/data/okpt.js";

const SUPABASE_URL = "https://myasyolkvsiskbpjfkjl.supabase.co";
const SUPABASE_KEY = "sb_publishable_nqw-KD7Osx065qZGzusVBw_V5iTr6ov";
const isDesktopLocal = new URLSearchParams(window.location.search).get("desktop") === "1";
const desktopStorage = isDesktopLocal ? createParentFrameStorageBridge() : null;
const createClient = isDesktopLocal ? null : (await import("https://esm.sh/@supabase/supabase-js@2.121.0")).createClient;
const db = isDesktopLocal
  ? await createDesktopLocalDb({storage:desktopStorage,supabaseUrl:SUPABASE_URL,supabaseKey:SUPABASE_KEY})
  : createClient(SUPABASE_URL, SUPABASE_KEY);
const $ = (id) => document.getElementById(id);
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[c]));
const fmt = (v) => {
  const raw=String(v??"").trim();
  if(!raw)return "0";
  const numeric=Number(raw.replace(/\s/g,"").replace(",","."));
  return Number.isFinite(numeric)?numeric.toLocaleString("ru-RU"):raw;
};
const today = () => new Date().toISOString().slice(0, 10);

const roles = {
  admin: "Администратор",
  department_head: "Заведующий отделением",
  department_curator: "Куратор отделения",
  deputy_director_education: "Заместитель директора по воспитательной работе",
  pedagogical_psychologist: "Педагог-психолог",
  pedagogical_organizer: "Педагог-организатор",
  class_leader: "Классный руководитель",
  social_pedagogue: "Социальный педагог"
};
const canEditRoster = (r) => ["admin", "social_pedagogue"].includes(r);
const canEditPlan = (r) => isDesktopLocal || r === "class_leader";
const canWorkPrevention = (r) => isDesktopLocal || ["class_leader", "social_pedagogue", "pedagogical_psychologist"].includes(r);

const chapters = [
  ["Общие сведения, цель и задачи", [["goal", "Цель воспитательной работы"], ["tasks", "Задачи воспитательной работы"], ["priorities", "Приоритетные направления"]]],
  ["Классные часы", [["topics", "Тематика и содержание классных часов"], ["forms", "Формы проведения и планируемые результаты"]]],
  ["Воспитательные мероприятия", [["activities", "Планируемые воспитательные мероприятия"], ["outcomes", "Ожидаемые результаты"]]],
  ["Социальные партнёры", [["partners", "Организации и социальные партнёры"], ["cooperation", "Формы и направления взаимодействия"]]],
  ["Профилактика и безопасность", [["prevention", "Профилактические направления и мероприятия"], ["safety", "Меры по обеспечению безопасности"]]],
  ["Индивидуальная работа", [["individual", "Обезличенный план индивидуального сопровождения"], ["support", "Меры поддержки и контроль результатов"]]],
  ["Взаимодействие с родителями", [["parents", "Работа с родителями и законными представителями"], ["meetings", "Родительские собрания и консультации"]]],
  ["Профессиональная ориентация", [["career", "Профориентационные мероприятия и взаимодействие с работодателями"]]],
  ["Культурно-просветительская работа", [["culture", "Культурно-просветительские, спортивные и общественные мероприятия"]]],
  ["Актив учебной группы", [["asset", "Роли и задачи актива группы, поручения и самоуправление"]]],
  ["Социальный паспорт группы", []],
  ["Самоанализ воспитательной работы", [["achievements", "Достижения и положительная динамика"], ["difficulties", "Затруднения и проблемные направления"], ["nextSteps", "Выводы и дальнейшие шаги"]]],
  ["Отчётность и результаты", [["results", "Итоги выполнения плана и результаты"], ["needs", "Что необходимо решить / какая помощь требуется"]]],
  ["Сведения об обучающихся", [["studentInfo", "Дополнительные рабочие замечания"]]]
];

const metricLabels = {
  total:"Всего обучающихся",girls:"Девушки",boys:"Юноши",under18:"Несовершеннолетние",over18:"Совершеннолетние",
  unknownAge:"Возраст не определён",withParents:"Проживают с родителями",dormOct:"Общежитие — всего",
  dormBoys:"Общежитие — юноши",dormGirls:"Общежитие — девушки",relatives:"Проживают у родственников",
  guardians:"Проживают у опекунов / попечителей",rent:"Съёмное жильё",fullFamily:"Из полных семей",
  singleParent:"Из неполных семей",lowIncome:"Из малообеспеченных семей",largeFamily:"Из многодетных семей",
  orphansGuardians:"Сироты и опекаемые",orphansList:"Сироты / оставшиеся без попечения — список",
  socialStipend:"Государственная социальная стипендия",socialStipendJan:"Плановые назначения с 01.01.2027",
  invalid:"Статус «инвалид»",ovz:"Статус «ОВЗ»",invalidOvz:"Статус «инвалид + ОВЗ»",
  ovzMealCompStudent:"Компенсация питания по ОВЗ — обучающемуся",ovzMealCompParent:"Компенсация питания по ОВЗ — родителю",
  svoMealCompStudent:"Компенсация питания по СВО — обучающемуся",svoMealCompParent:"Компенсация питания по СВО — родителю",
  svoFamilies:"Семьи участников СВО",internalRegister:"Внутренний профилактический учёт",
  kdn:"Учёт КДН",police:"Учёт ОВД / УВД",conviction:"Судимость — сводный показатель",
  narcologist:"Наблюдение врача-нарколога",suspected:"Подозреваемые / обвиняемые",
  clubsAdults:"Кружки и секции — совершеннолетние",clubsMinors:"Кружки и секции — несовершеннолетние",
  externalPreventiveRegister:"Внешний профилактический учёт — список"
};
const categoryLabels = {
  orphansList:"Сироты / оставшиеся без попечения",orphansGuardians:"Сироты и опекаемые",
  externalPreventiveRegister:"Внешний профилактический учёт",internalRegister:"Внутренний профилактический учёт",
  kdn:"Учёт КДН",police:"Учёт ОВД / УВД",conviction:"Сведения о судимости",
  narcologist:"Наблюдение врача-нарколога",suspected:"Подозреваемые / обвиняемые",
  invalid:"Статус «инвалид»",ovz:"Статус «ОВЗ»",invalidOvz:"Статус «инвалид + ОВЗ»",
  largeFamily:"Многодетная семья",lowIncome:"Малообеспеченная семья",singleParent:"Неполная семья",
  socialStipend:"Социальная стипендия",socialStipendJan:"Социальная стипендия с 1 января",
  svoFamilies:"Семья участника СВО",svoMealCompStudent:"Компенсация питания по СВО — обучающемуся",
  svoMealCompParent:"Компенсация питания по СВО — родителю",
  ovzMealCompStudent:"Компенсация питания по ОВЗ — обучающемуся",
  ovzMealCompParent:"Компенсация питания по ОВЗ — родителю",
  guardians:"Опека / попечительство",rent:"Съёмное жильё",relatives:"Проживание у родственников",
  dormOct:"Общежитие",dormBoys:"Общежитие — юноши",dormGirls:"Общежитие — девушки",
  withParents:"Проживание с родителями",fullFamily:"Полная семья",
  clubsAdults:"Кружки и секции — совершеннолетние",clubsMinors:"Кружки и секции — несовершеннолетние"
};
const preventionLabels = {
  attendance:"Посещаемость",academic:"Учебная адаптация / успеваемость",adaptation:"Адаптация",
  communication:"Коммуникация / отношения",legal_awareness:"Правовая грамотность",
  safe_behavior:"Безопасное поведение",family_support:"Взаимодействие с семьёй",other:"Иное направление"
};
const actionLabels = {
  conversation:"Индивидуальная беседа",consultation:"Консультация специалиста",
  parent_contact:"Контакт с родителем / законным представителем",group_activity:"Групповое мероприятие",
  referral:"Направление к специалисту / службе",monitoring:"Контрольная точка / наблюдение",other:"Другое действие"
};
const statusLabels = {active:"Активно",monitoring:"На контроле",completed:"Завершено"};
const testKindLabels = {spt:"Социально-психологическое тестирование (СПТ)",mbos:"Мониторинг безопасности образовательной среды (МБОС)"};
const testLevelLabels = {not_set:"Не указан",favorable:"Благоприятный",attention:"Требует внимания",risk:"Зона риска"};
const routeStageLabels = {
  assessment:"Оценка ситуации и ресурсов",goal_setting:"Постановка цели",
  individual_work:"Индивидуальная работа",family_work:"Работа с семьёй",
  group_work:"Групповая работа",specialist_support:"Подключение специалистов",
  monitoring:"Мониторинг динамики",evaluation:"Оценка результатов"
};
const routeStepStatusLabels = {planned:"Запланировано",in_progress:"В работе",completed:"Выполнено",cancelled:"Отменено"};
const routeStatusLabels = {draft:"Черновик",active:"В работе",monitoring:"На контроле",completed:"Завершён"};
const preventionProgramScopeLabels = {college:"Колледж",department:"Отделение",group:"Учебная группа"};
const preventionProgramLevelLabels = {universal:"Общая профилактика",selective:"Адресная профилактика",indicated:"Индивидуально-ориентированная поддержка"};
const preventionProgramStatusLabels = {draft:"Проект",review:"На согласовании",active:"В реализации",completed:"Завершён",archived:"В архиве"};
const preventionProgramItemStatusLabels = {planned:"Запланировано",in_progress:"В работе",completed:"Выполнено",cancelled:"Отменено"};
const preventionProgramContextLabels = {
  adaptation:"Адаптация и принадлежность к образовательной среде",
  attendance_academic:"Пропуски, учебные трудности и риск отчисления",
  family_crisis:"Семейный кризис, конфликт, недостаток поддержки",
  economic_housing:"Материальные трудности и нестабильность проживания",
  bullying_conflict:"Травля, конфликты и отвержение",
  online_harms:"Цифровые угрозы, манипуляции и онлайн-риски",
  substance_use:"Риски употребления психоактивных веществ",
  behavioral_addictions:"Игровая, азартная и иная зависимая модель поведения",
  emotional_crisis:"Эмоциональный кризис и выраженный дистресс",
  self_harm_concern:"Сигналы саморазрушительного / суицидального риска",
  aggression_violence:"Агрессия, насилие и угрозы безопасности",
  destructive_influence:"Деструктивное влияние, принуждение и вовлечение",
  legal_difficulties:"Правовые трудности и повторяющиеся нарушения",
  social_isolation:"Одиночество, изоляция, дискриминация",
  special_support_needs:"Потребность в специальных условиях и поддержке",
  trauma_loss:"Травматическое событие, утрата, тяжёлый жизненный опыт",
  coercion_exploitation:"Принуждение, эксплуатация и нарушение личных границ",
  transition_independent_living:"Переход к самостоятельной жизни и выход из системы опеки",
  migration_adaptation:"Переезд, миграция и культурно-языковая адаптация",
  other:"Иная жизненная ситуация"
};

let session = null;
let profile = null;
let groups = [];
let departments = [];
let staff = [];
let selectedGroup = null;
let students = [];
let categories = [];
let pendingStudentImport = null;
let passport = [];
let workspacePlan = {};
let events = [];
let preventionCases = [];
let preventionActions = [];
let testSessions = [];
let testIndicators = [];
let preventionRoutes = [];
let preventionRouteSteps = [];
let adminPrevention = null;
let demoTestRecords = [];
let demoRouteSteps = [
  {stage:"Первичная оценка ситуации",action:"Собрать подтверждённые сведения и определить ресурсы поддержки.",owner:"Педагог-психолог",due:"2027-01-20",result:"Согласована исходная картина сопровождения."},
  {stage:"Постановка цели",action:"Сформулировать достижимую цель и критерии положительной динамики.",owner:"Социальный педагог",due:"2027-01-24",result:"Утверждены цель и критерии оценки."},
  {stage:"Индивидуальная работа",action:"Организовать консультации и поддерживающие встречи.",owner:"Педагог-психолог",due:"2027-02-20",result:"Есть промежуточная оценка динамики."},
  {stage:"Мониторинг динамики",action:"Пересмотреть план и при необходимости изменить мероприятия.",owner:"Ответственные специалисты",due:"2027-03-10",result:"Зафиксированы результаты и дальнейшие решения."}
];
let preventionProgramPlans = [];
let preventionProgramItems = [];
let preventionProgramItemStudents = [];
let preventionProgramStudents = [];
let preventionProgramRpvOptions = [];
let preventionProgramRpvSources = [];
let selectedPreventionProgramPlanId = null;
let currentTab = "overview";
const isPublicDemo = new URLSearchParams(window.location.search).get("demo") === "1";
const WORKSPACE_DEEP_LINK_TABS = new Set(["prevention","prevention-hours","method-library","monthly-reports","prevention-plan","reports"]);
let requestedWorkspaceTab = new URLSearchParams(window.location.search).get("tab") || "";
let reportHtml = "";
let allAdminData = null;
let preventionCommunicationHours = [];
let preventionCommunicationDeliveries = [];
let preventionCommunicationProtocols = [];
let editingProtocolDeliveryId = null;
let preventionMonthlyReports = [];
let preventionMonthlyReportDirections = [];
let currentMonthlyReport = null;
const monthlyPreventionDirectionLabels = {
 adaptation:"Адаптация и принадлежность к колледжу",
 digital_safety:"Цифровая безопасность и медиаграмотность",
 bullying_conflict:"Профилактика травли, конфликтов и насилия",
 legal_literacy:"Правовая грамотность и ответственность",
 substance_use:"Профилактика ПАВ и зависимого поведения",
 emotional_wellbeing:"Эмоциональное благополучие и саморегуляция",
 personal_boundaries:"Личные границы и безопасные отношения",
 crisis_help_seeking:"Кризисная грамотность и обращение за помощью",
 manipulation_recruitment:"Защита от манипуляций и опасного вовлечения",
 summer_safety:"Летняя безопасность и ответственная занятость",
 family_support:"Семейное просвещение и поддержка",
 other:"Другие направления"
};

const METHOD_DIRECTION_TOPICS = {
 adaptation:["adaptation"],
 digital_safety:["digital-safety"],
 bullying_conflict:["bullying-conflict"],
 legal_literacy:["legal-literacy"],
 substance_use:["substances"],
 emotional_wellbeing:["crisis-support","family-partnership"],
 personal_boundaries:["bullying-conflict","family-partnership"],
 crisis_help_seeking:["crisis-support"],
 manipulation_recruitment:["digital-safety","legal-literacy"],
 summer_safety:["adaptation","legal-literacy"],
 family_support:["family-partnership"]
};
function methodSourceBlock(topicIds) {
  const ids=new Set();
  (topicIds||[]).forEach(topicId=>{
    const topic=METHOD_TOPIC_MAP.find(item=>item.id===topicId);
    (topic?.sourceIds||[]).forEach(id=>ids.add(id));
  });
  const sources=[...ids].map(id=>METHOD_SOURCES.find(item=>item.id===id)).filter(Boolean).slice(0,6);
  if(!sources.length)return "";
  return '<div class="prevention-hour-methods"><b>Методические материалы для подготовки:</b><div>'+
    sources.map(source=>'<a href="'+esc(source.url)+'" target="_blank" rel="noopener noreferrer">'+esc(source.title)+' ↗</a>').join("")+
    '</div></div>';
}
function methodSourceBlockForDirection(directionCode) {
  return methodSourceBlock(METHOD_DIRECTION_TOPICS[directionCode]||[]);
}

function show(id, visible = true) { $(id).classList.toggle("hidden", !visible); }
function setMessage(id, message, error = false) {
  const node = $(id);
  if (!node) return;
  node.textContent = message;
  node.classList.toggle("error", !!error);
  show(id, !!message);
}
function profileRole() { return profile?.role || ""; }
function canViewTesting(r) { return ["admin","social_pedagogue","pedagogical_psychologist","class_leader"].includes(r); }
function canManageTesting(r) { return ["admin","social_pedagogue","pedagogical_psychologist"].includes(r); }
function canAccessPreventionProgram(r) { return ["admin","deputy_director_education","social_pedagogue","pedagogical_psychologist","pedagogical_organizer","department_head","department_curator","class_leader"].includes(r); }
function canManageGlobalPreventionProgram(r) { return ["admin","deputy_director_education","social_pedagogue","pedagogical_psychologist","pedagogical_organizer"].includes(r); }
function canEditPreventionProgramPlanUI(plan) {
  if(!plan)return true;
  const role=profileRole();
  if(plan.status==="approved" && !["admin","deputy_director_education"].includes(role))return false;
  if(canManageGlobalPreventionProgram(role))return true;
  if(["department_head","department_curator"].includes(role))return plan.scope_type!=="college" && profile.department_id===plan.department_id;
  if(role==="class_leader")return plan.scope_type==="group" && groups.some((g)=>g.id===plan.group_id);
  return false;
}
function fullStudentName(id) { return students.find((s) => s.id === id)?.full_name || "Обучающийся не найден"; }
function groupDepartment(g) { return departments.find((d) => d.id === g.department_id)?.name || "Отделение не определено"; }
function normalizeGroupSearch(value) {
  return String(value||"").trim().toLocaleLowerCase("ru-RU").replace(/ё/g,"е");
}
function groupPickerFilterMatches(group) {
  const departmentId=$("department-filter")?.value||"all";
  if(departmentId!=="all"&&group.department_id!==departmentId)return false;
  const courseId=$("course-filter")?.value||"all";
  if(courseId!=="all"&&String(group.course||"")!==courseId)return false;
  const query=normalizeGroupSearch($("group-search")?.value||"");
  if(!query)return true;
  const haystack=normalizeGroupSearch([
    group.code,
    group.specialty,
    group.course?String(group.course)+" курс":"",
    groupDepartment(group)
  ].filter(Boolean).join(" "));
  const terms=query.split(/\s+/).filter(Boolean);
  return terms.every(term=>haystack.includes(term));
}
function renderGroupPicker() {
  const departmentFilter=$("department-filter");
  const courseFilter=$("course-filter");
  const search=$("group-search");
  const groupSelect=$("group-select");
  const status=$("group-picker-status");
  if(!departmentFilter||!courseFilter||!search||!groupSelect)return;

  const oldDepartment=departmentFilter.value||"all";
  const oldCourse=courseFilter.value||"all";
  const availableDepartmentIds=[...new Set(groups.map(g=>g.department_id))];
  const availableDepartments=departments.filter(d=>availableDepartmentIds.includes(d.id));
  departmentFilter.innerHTML='<option value="all">Все доступные отделения ('+fmt(groups.length)+')</option>'+
    availableDepartments.map(d=>{
      const count=groups.filter(g=>g.department_id===d.id).length;
      return '<option value="'+esc(d.id)+'">'+esc(d.name)+' ('+fmt(count)+')</option>';
    }).join("");
  departmentFilter.value=availableDepartmentIds.includes(oldDepartment)?oldDepartment:"all";

  const departmentGroups=groups.filter(g=>departmentFilter.value==="all"||g.department_id===departmentFilter.value);
  const courses=[...new Set(departmentGroups.map(g=>g.course).filter(x=>x!==null&&x!==undefined&&String(x)!==""))]
    .sort((a,b)=>Number(a)-Number(b));
  const hasUnspecifiedCourse=departmentGroups.some(g=>g.course===null||g.course===undefined||String(g.course)==="");
  courseFilter.innerHTML='<option value="all">Все курсы ('+fmt(departmentGroups.length)+')</option>'+
    courses.map(course=>{
      const count=departmentGroups.filter(g=>String(g.course)===String(course)).length;
      return '<option value="'+esc(String(course))+'">'+esc(course)+' курс ('+fmt(count)+')</option>';
    }).join("")+
    (hasUnspecifiedCourse
      ?'<option value="">Курс не указан</option>':"");
  courseFilter.value=oldCourse==="all"||courses.some(c=>String(c)===oldCourse)||(oldCourse===""&&hasUnspecifiedCourse)
    ?oldCourse:"all";

  const filtered=groups.filter(groupPickerFilterMatches).sort((a,b)=>
    String(groupDepartment(a)).localeCompare(String(groupDepartment(b)),"ru")||
    Number(a.course||99)-Number(b.course||99)||
    String(a.code).localeCompare(String(b.code),"ru",{numeric:true})
  );
  const selectedExists=selectedGroup&&groups.some(g=>g.id===selectedGroup.id);
  const selectedIsOutside=!!selectedExists&&!filtered.some(g=>g.id===selectedGroup.id);
  const options=[];
  if(selectedIsOutside) {
    options.push('<optgroup label="Текущая группа — вне фильтра"><option value="'+esc(selectedGroup.id)+'">'+
      esc(selectedGroup.code)+' · '+esc(groupDepartment(selectedGroup))+' · активная</option></optgroup>');
  }
  const byDepartment=new Map();
  filtered.forEach(group=>{
    if(!byDepartment.has(group.department_id))byDepartment.set(group.department_id,[]);
    byDepartment.get(group.department_id).push(group);
  });
  for(const [departmentId,departmentGroups] of byDepartment.entries()) {
    const label=departments.find(d=>d.id===departmentId)?.name||groupDepartment(departmentGroups[0]);
    options.push('<optgroup label="'+esc(label)+' · '+fmt(departmentGroups.length)+' групп">'+
      departmentGroups.map(group=>'<option value="'+esc(group.id)+'">'+
        esc(group.code)+(group.course?' · '+esc(group.course)+' курс':'')+
        (group.specialty?' · '+esc(group.specialty):'')+
        (group.id===selectedGroup?.id?' · активная':'')+'</option>').join("")+
      '</optgroup>');
  }
  groupSelect.innerHTML=options.length?options.join(""):'<option value="">Нет групп по заданным условиям</option>';
  if(selectedExists)groupSelect.value=selectedGroup.id;
  else if(filtered[0])groupSelect.value=filtered[0].id;
  else groupSelect.value="";

  if(status) {
    const currentLabel=selectedExists
      ?'Активная: '+selectedGroup.code+(selectedIsOutside?' · вне текущего фильтра':'')
      :'Активная группа не выбрана';
    status.textContent=currentLabel+' · в выборке '+fmt(filtered.length)+' из '+fmt(groups.length)+
      '. Фильтры не переключают активную группу автоматически.';
  }
}
function setTab(tab) {
  currentTab = tab;
  document.querySelectorAll(".tabs button[data-tab]").forEach((b) => b.classList.toggle("active", b.dataset.tab === tab));
  document.querySelectorAll(".tab-panel").forEach((el) => el.classList.toggle("active", el.id === "tab-" + tab));
  renderTab();
}
function applyRequestedWorkspaceTab() {
  const tab=requestedWorkspaceTab;
  if(!WORKSPACE_DEEP_LINK_TABS.has(tab))return false;
  const button=document.querySelector('.tabs button[data-tab="'+tab+'"]');
  if(!button||button.classList.contains("hidden"))return false;
  setTab(tab);
  requestedWorkspaceTab="";
  return true;
}
window.addEventListener("message",event=>{
  if(event.origin!==location.origin||event.source!==window.parent)return;
  if(event.data?.type!=="OKPT_WORKSPACE_NAVIGATE"||!WORKSPACE_DEEP_LINK_TABS.has(event.data.tab))return;
  requestedWorkspaceTab=event.data.tab;
  if(profile&&!$("app-view").classList.contains("hidden"))applyRequestedWorkspaceTab();
});

function preventionMonthValue() {
  return new Date().getFullYear()+"-"+String(new Date().getMonth()+1).padStart(2,"0");
}
function firstDayOfMonth(value) {
  return value ? value+"-01" : preventionMonthValue()+"-01";
}
function monthLabel(value) {
  const d=new Date(String(value||"").slice(0,7)+"-01T00:00:00");
  return Number.isNaN(d.getTime())?String(value||""):d.toLocaleDateString("ru-RU",{month:"long",year:"numeric"});
}
function canManageCommunicationHours(role=profileRole()) {
  return ["admin","deputy_director_education","social_pedagogue","pedagogical_psychologist","pedagogical_organizer","department_head","department_curator"].includes(role);
}
function canManageCommunicationHourScope(hour,role=profileRole()) {
  if(["admin","deputy_director_education","social_pedagogue","pedagogical_psychologist","pedagogical_organizer"].includes(role))return true;
  if(["department_head","department_curator"].includes(role))return hour.scope_type!=="college" && !!profile?.department_id && hour.department_id===profile.department_id;
  return false;
}
function canApproveCommunicationHours(role=profileRole()) {
  return ["admin","deputy_director_education"].includes(role);
}
function monthlyReportScope() {
  const role=profileRole();
  if(role==="class_leader") {
    if(!selectedGroup)throw new Error("Не выбрана закреплённая учебная группа.");
    return {scope_type:"group",department_id:selectedGroup.department_id,group_id:selectedGroup.id,label:"Группа "+selectedGroup.code};
  }
  if(["department_head","department_curator"].includes(role)) {
    if(!profile.department_id)throw new Error("В профиле не указано отделение. Обратись к администратору.");
    const department=departments.find(x=>x.id===profile.department_id);
    return {scope_type:"department",department_id:profile.department_id,group_id:null,label:"Отделение: "+(department?.name||"не определено")};
  }
  if(["admin","deputy_director_education"].includes(role)) {
    return {scope_type:"college",department_id:null,group_id:null,label:"Колледж"};
  }
  if(["social_pedagogue","pedagogical_psychologist","pedagogical_organizer"].includes(role)) {
    if(profile.department_id) {
      const department=departments.find(x=>x.id===profile.department_id);
      return {scope_type:"department",department_id:profile.department_id,group_id:null,label:"Отделение: "+(department?.name||"не определено")};
    }
    return {scope_type:"college",department_id:null,group_id:null,label:"Колледж"};
  }
  throw new Error("Для этой роли не настроена область помесячной отчётности.");
}
async function loadPreventionMonthlyWorkspace() {
  const [hoursResult,deliveriesResult,protocolsResult,reportsResult]=await Promise.all([
    db.schema("okpt").from("prevention_communication_hours").select("*")
      .eq("academic_year","2026–2027").order("month_start").order("scheduled_on"),
    db.schema("okpt").from("prevention_communication_deliveries").select("*")
      .order("actual_on",{ascending:false}),
    db.schema("okpt").from("prevention_communication_protocols").select("*")
      .order("protocol_date",{ascending:false}),
    db.schema("okpt").from("prevention_monthly_reports").select("*")
      .order("report_month",{ascending:false}).order("created_at",{ascending:false})
  ]);
  if(hoursResult.error)throw hoursResult.error;
  if(deliveriesResult.error)throw deliveriesResult.error;
  if(protocolsResult.error)throw protocolsResult.error;
  if(reportsResult.error)throw reportsResult.error;
  preventionCommunicationHours=hoursResult.data||[];
  preventionCommunicationDeliveries=deliveriesResult.data||[];
  preventionCommunicationProtocols=protocolsResult.data||[];
  preventionMonthlyReports=reportsResult.data||[];
  const reportIds=preventionMonthlyReports.map(x=>x.id);
  if(reportIds.length) {
    const directionsResult=await db.schema("okpt").from("prevention_monthly_report_directions")
      .select("*").in("report_id",reportIds);
    if(directionsResult.error)throw directionsResult.error;
    preventionMonthlyReportDirections=directionsResult.data||[];
  } else preventionMonthlyReportDirections=[];
}
function visibleGroupsForPreventionRole() {
  const role=profileRole();
  if(role==="class_leader")return selectedGroup?groups.filter(g=>g.id===selectedGroup.id):[];
  if(["department_head","department_curator","social_pedagogue","pedagogical_psychologist","pedagogical_organizer"].includes(role)&&profile?.department_id) {
    return groups.filter(g=>g.department_id===profile.department_id);
  }
  return groups.slice();
}
function groupIdsForHour(hour) {
  const visible=visibleGroupsForPreventionRole();
  let allowed=[];
  if(hour.scope_type==="group")allowed=visible.filter(g=>g.id===hour.group_id);
  else if(hour.scope_type==="department")allowed=visible.filter(g=>g.department_id===hour.department_id);
  else allowed=visible.slice();
  const targetIds=Array.isArray(hour.target_group_ids)?hour.target_group_ids:[];
  if(targetIds.length)allowed=allowed.filter(g=>targetIds.includes(g.id));
  return allowed;
}
function hourAppliesToGroup(hour,group) {
  if(!group)return false;
  if(hour.scope_type==="group"&&hour.group_id!==group.id)return false;
  if(hour.scope_type==="department"&&hour.department_id!==group.department_id)return false;
  const ids=Array.isArray(hour.target_group_ids)?hour.target_group_ids:[];
  return ids.length===0||ids.includes(group.id);
}
function hourScopeLabel(hour) {
  if(hour.scope_type==="college")return "Весь колледж";
  if(hour.scope_type==="department")return "Отделение: "+(departments.find(d=>d.id===hour.department_id)?.name||"не определено");
  const g=groups.find(x=>x.id===hour.group_id);
  return "Группа: "+(g?.code||"не определена");
}
function preventionStatusLabel(value) {
  return ({draft:"Проект",approved:"Утверждено",archived:"В архиве",planned:"Запланировано",completed:"Проведено",rescheduled:"Перенесено",not_held:"Не проведено"})[value]||value||"—";
}
function renderPreventionHoursYearOverview() {
  const list=preventionCommunicationHours.slice().sort((a,b)=>
    String(a.month_start||"").localeCompare(String(b.month_start||""))
  );
  if(!list.length) {
    $("prevention-hours-year-overview").innerHTML='<div class="empty">Годовой цикл ещё не сформирован. Добавь центральные темы по месяцам.</div>';
    return;
  }
  $("prevention-hours-year-overview").innerHTML=list.map(hour=>{
    const targets=groupIdsForHour(hour).filter(groupPickerFilterMatches);
    const targetIds=new Set(targets.map(g=>g.id));
    const completed=preventionCommunicationDeliveries.filter(d=>
      d.hour_id===hour.id&&d.status==="completed"&&targetIds.has(d.group_id)
    ).length;
    const label=monthlyPreventionDirectionLabels[hour.direction_code]||hour.direction_code;
    const date=hour.scheduled_on
      ?(hour.status==="approved"?"Дата: ":"Предварительно: ")+new Date(hour.scheduled_on+"T00:00:00").toLocaleDateString("ru-RU")
      :"Дата не назначена";
    const status=preventionStatusLabel(hour.status);
    return '<article class="prevention-hour-card">'+
      '<div class="prevention-hour-header"><div><span class="eyebrow dark">'+esc(monthLabel(hour.month_start))+' · '+esc(label)+'</span><h4>'+esc(hour.title)+'</h4></div><span class="pill">'+esc(status)+'</span></div>'+
      '<div class="prevention-hour-meta"><span>'+esc(hourScopeLabel(hour))+'</span><span>'+esc(date)+'</span><span>'+fmt(completed)+'/'+fmt(targets.length)+' групп провели</span></div>'+
      '<div class="prevention-hour-actions"><button type="button" class="btn secondary" data-select-hour-month="'+esc(String(hour.month_start).slice(0,7))+'">Открыть месяц</button>'+
      (canManageCommunicationHourScope(hour)&&hour.status==="draft"?'<button type="button" class="btn ghost" data-edit-hour="'+esc(hour.id)+'">Редактировать тему</button>':"")+
      '</div></article>';
  }).join("");
}

function updatePreventionHourGroupOptions(preferredGroupId=null) {
  const departmentId=$("prevention-hour-department").value||"";
  const departmentScoped=["department_head","department_curator"].includes(profileRole());
  const available=groups.filter(g=>
    (!departmentScoped||g.department_id===profile.department_id) &&
    (!departmentId||g.department_id===departmentId)
  );
  const select=$("prevention-hour-group");
  select.innerHTML=available.length
    ?available.map(g=>'<option value="'+esc(g.id)+'">'+esc(g.code)+' · '+esc(g.specialty||"Специальность не указана")+(g.course?' · '+esc(g.course)+' курс':'')+'</option>').join("")
    :'<option value="">В выбранном отделении нет доступных групп</option>';
  const preferred=preferredGroupId||select.value||selectedGroup?.id;
  if(preferred&&available.some(g=>g.id===preferred))select.value=preferred;
  else if(available[0])select.value=available[0].id;
  else select.value="";
}

function renderPreventionHours() {
  renderPreventionHoursYearOverview();
  const month=$("prevention-hours-month")?.value||preventionMonthValue();
  const start=firstDayOfMonth(month);
  const items=preventionCommunicationHours.filter(x=>x.month_start===start);
  const groupItems=items.filter(x=>hourAppliesToGroup(x,selectedGroup));
  const deliveries=preventionCommunicationDeliveries.filter(x=>x.group_id===selectedGroup?.id&&items.some(h=>h.id===x.hour_id));
  const completed=deliveries.filter(x=>x.status==="completed").length;
  $("prevention-hours-group-label").textContent=selectedGroup?selectedGroup.code+" · "+groupDepartment(selectedGroup):"Группа не выбрана";
  $("prevention-hours-role-label").textContent=roles[profileRole()]||"";
  $("prevention-hour-summary").innerHTML=
    stat("Центральных тем",items.length,"в выбранном месяце")+
    stat("Утверждено",items.filter(x=>x.status==="approved").length,"доступны для исполнения")+
    stat("Относится к выбранной группе",groupItems.length,"с учётом области назначения")+
    stat("Проведено выбранной группой",completed,"по отметкам выполнения");
  const canManage=canManageCommunicationHours();
  show("prevention-hour-editor",canManage);
  const directionSelect=$("prevention-hour-direction");
  if(directionSelect&&!directionSelect.options.length) {
    const allowedDirections=["adaptation","digital_safety","bullying_conflict","legal_literacy","substance_use","emotional_wellbeing","personal_boundaries","crisis_help_seeking","manipulation_recruitment","summer_safety"];
    directionSelect.innerHTML=allowedDirections.map(code=>'<option value="'+code+'">'+esc(monthlyPreventionDirectionLabels[code])+'</option>').join("");
  }
  if(canManage) {
    const departmentScoped=["department_head","department_curator"].includes(profileRole());
    const availableDepartments=departmentScoped?departments.filter(d=>d.id===profile.department_id):departments;
    const availableGroups=departmentScoped?groups.filter(g=>g.department_id===profile.department_id):groups;
    const departmentSelect=$("prevention-hour-department");
    departmentSelect.innerHTML=availableDepartments.map(d=>'<option value="'+esc(d.id)+'">'+esc(d.name)+'</option>').join("");
    if(selectedGroup&&availableGroups.some(g=>g.id===selectedGroup.id))departmentSelect.value=selectedGroup.department_id;
    else if(departmentScoped)departmentSelect.value=profile.department_id;
    else if(!availableDepartments.some(d=>d.id===departmentSelect.value))departmentSelect.value=availableDepartments[0]?.id||"";
    const scopeSelect=$("prevention-hour-scope");
    const collegeOption=scopeSelect.querySelector('option[value="college"]');
    if(collegeOption)collegeOption.disabled=departmentScoped;
    if(departmentScoped&&scopeSelect.value==="college")scopeSelect.value="department";
    updatePreventionHourGroupOptions(selectedGroup&&availableGroups.some(g=>g.id===selectedGroup.id)?selectedGroup.id:null);
    show("prevention-hour-department-wrap",scopeSelect.value!=="college");
    show("prevention-hour-group-wrap",scopeSelect.value==="group");
  }
  if(!items.length) {
    $("prevention-hours-list").innerHTML='<div class="empty">На '+esc(monthLabel(start))+' централизованные темы пока не заведены. Можно добавить проект часа общения.</div>';
    return;
  }
  $("prevention-hours-list").innerHTML=items.map(hour=>{
    const group=selectedGroup;
    const applies=hourAppliesToGroup(hour,group);
    const delivery=preventionCommunicationDeliveries.find(x=>x.hour_id===hour.id&&x.group_id===group?.id);
    const protocol=delivery?preventionCommunicationProtocols.find(p=>p.delivery_id===delivery.id):null;
    const approved=hour.status==="approved";
    const dateLabel=hour.scheduled_on
      ?(hour.status==="approved"?"Дата: ":"Предварительно: ")+new Date(hour.scheduled_on+"T00:00:00").toLocaleDateString("ru-RU")
      :"Дата не назначена";
    const sourceUrl=/^https?:\/\//i.test(String(hour.source_url||""))?hour.source_url:"";
    const materialUrl=/^https?:\/\//i.test(String(hour.material_url||""))?hour.material_url:"";
    const thematicMaterials=methodSourceBlockForDirection(hour.direction_code);
    const groupLabel=hourScopeLabel(hour)+(Array.isArray(hour.target_group_ids)&&hour.target_group_ids.length?" · ограниченный список групп":"");
    const approvalButton=canApproveCommunicationHours()&&hour.status==="draft"
      ?'<button type="button" class="btn primary" data-approve-hour="'+esc(hour.id)+'">Утвердить тему</button>':"";
    const editButton=canManageCommunicationHourScope(hour)&&hour.status==="draft"
      ?'<button type="button" class="btn ghost" data-edit-hour="'+esc(hour.id)+'">Редактировать тему</button>':"";
    const deliveryForm=applies&&approved
      ?'<form class="prevention-delivery form-grid" data-delivery-hour="'+esc(hour.id)+'">'+
        '<div class="full"><h5>Отметка выбранной группы · '+esc(group?.code||"")+'</h5><p class="monthly-report-note">Отметь только фактически проведённое занятие. Индивидуальные сведения в результат не включать.</p></div>'+
        '<div><label>Статус</label><select name="status"><option value="planned" '+(delivery?.status==="planned"?"selected":"")+'>Запланировано</option><option value="completed" '+(delivery?.status==="completed"?"selected":"")+'>Проведено</option><option value="rescheduled" '+(delivery?.status==="rescheduled"?"selected":"")+'>Перенесено</option><option value="not_held" '+(delivery?.status==="not_held"?"selected":"")+'>Не проведено</option></select></div>'+
        '<div><label>Фактическая дата</label><input name="actual_on" type="date" value="'+esc(delivery?.actual_on||hour.scheduled_on||"")+'"></div>'+
        '<div><label>Подлежало участию</label><input name="eligible_count" type="number" min="0" value="'+esc(delivery?.eligible_count??selectedGroup?.roster_total??0)+'"></div>'+
        '<div><label>Приняли участие</label><input name="participants_count" type="number" min="0" value="'+esc(delivery?.participants_count??0)+'"></div>'+
        '<div class="full"><label>Формат проведения</label><input name="format_used" value="'+esc(delivery?.format_used||hour.format||"Час общения")+'"></div>'+
        '<div class="full"><label>Краткий результат</label><textarea name="result_summary" rows="2">'+esc(delivery?.result_summary||"")+'</textarea></div>'+
        '<div class="full"><label>Затруднения и запрос на поддержку</label><textarea name="difficulties" rows="2">'+esc(delivery?.difficulties||"")+'</textarea></div>'+
        '<div class="full"><label>Что требуется от специалистов / руководства</label><textarea name="support_requested" rows="2">'+esc(delivery?.support_requested||"")+'</textarea></div>'+
        '<div class="full toolbar"><button type="submit" class="btn secondary">Сохранить отметку группы</button><span class="muted">'+(delivery?'Последнее изменение: '+esc(String(delivery.updated_at||"").slice(0,10)):"Отметка ещё не внесена")+'</span></div></form>'
      :applies&&!approved
        ?'<div class="notice">Тема ещё не утверждена. Отметка проведения станет доступна после утверждения центрального плана.</div>'
        :"";
    const protocolActions=delivery?.status==="completed"
      ?(protocol
        ?'<span class="pill">Протокол сохранён</span>'+
          (protocol.created_by===profile?.id?'<button type="button" class="btn ghost" data-edit-protocol="'+esc(delivery.id)+'">Редактировать протокол</button>':"")+
          '<button type="button" class="btn secondary" data-download-protocol="'+esc(protocol.id)+'">Скачать протокол Word</button>'+
          '<button type="button" class="btn ghost" data-print-protocol="'+esc(protocol.id)+'">Печать протокола</button>'
        :'<button type="button" class="btn secondary" data-create-protocol="'+esc(delivery.id)+'">Составить протокол</button>')
      :"";
    const protocolForm=delivery?.status==="completed"&&editingProtocolDeliveryId===delivery.id
      ?renderPreventionProtocolEditor(hour,group,delivery,protocol)
      :"";
    return '<article class="prevention-hour-card">'+
      '<div class="prevention-hour-header"><div><span class="eyebrow dark">'+esc(monthLabel(hour.month_start))+' · '+esc(monthlyPreventionDirectionLabels[hour.direction_code]||hour.direction_code)+'</span><h4>'+esc(hour.title)+'</h4></div><span class="pill">'+esc(preventionStatusLabel(hour.status))+'</span></div>'+
      '<div class="prevention-hour-meta"><span>'+esc(groupLabel)+'</span><span>'+dateLabel+'</span><span>'+fmt(hour.duration_minutes||45)+' мин.</span><span>'+esc(hour.format||"Час общения")+'</span></div>'+
      '<div class="prevention-hour-body"><b>Целевая аудитория:</b> '+esc(hour.audience_note||"Все учебные группы")+'<br><b>Цель:</b> '+esc(hour.purpose||"—")+'<br><b>Содержание:</b> '+esc(hour.outline||"—")+'<br><b>Адаптация по курсам:</b> '+esc(hour.course_adaptation||"—")+'<br><b>Ответственные:</b> '+esc((hour.responsible_roles||[]).join(", ")||"Не назначены")+'<br><b>Ожидаемый результат:</b> '+esc(hour.expected_result||"—")+'</div>'+
      (sourceUrl?'<a class="prevention-hour-source" href="'+esc(sourceUrl)+'" target="_blank" rel="noopener">Методический источник ↗</a>':"")+
      (materialUrl&&materialUrl!==sourceUrl?'<a class="prevention-hour-source" href="'+esc(materialUrl)+'" target="_blank" rel="noopener">Открыть методический материал ↗</a>':"")+
      thematicMaterials+
      '<div class="prevention-hour-actions">'+editButton+approvalButton+
      (applies&&delivery?'<span class="pill">'+esc(preventionStatusLabel(delivery.status))+' · '+fmt(delivery.participants_count)+'/'+fmt(delivery.eligible_count)+' участников</span>':"")+
      protocolActions+'</div>'+deliveryForm+protocolForm+'</article>';
  }).join("");
}
function editPreventionHour(id) {
  if(!canManageCommunicationHours())return;
  const hour=preventionCommunicationHours.find(x=>x.id===id);
  if(!hour||!canManageCommunicationHourScope(hour)||hour.status!=="draft")return;
  $("prevention-hour-id").value=hour.id;
  $("prevention-hour-month").value=String(hour.month_start||"").slice(0,7);
  $("prevention-hour-date").value=hour.scheduled_on||"";
  $("prevention-hour-scope").value=hour.scope_type||"college";
  $("prevention-hour-scope").dispatchEvent(new Event("change"));
  $("prevention-hour-department").value=hour.department_id||"";
  updatePreventionHourGroupOptions(hour.group_id||null);
  $("prevention-hour-direction").value=hour.direction_code||"";
  $("prevention-hour-title").value=hour.title||"";
  $("prevention-hour-purpose").value=hour.purpose||"";
  $("prevention-hour-outline").value=hour.outline||"";
  $("prevention-hour-format").value=hour.format||"Час общения";
  $("prevention-hour-duration").value=hour.duration_minutes||45;
  $("prevention-hour-audience").value=hour.audience_note||"Все учебные группы";
  $("prevention-hour-responsibles").value=(hour.responsible_roles||[]).join("; ");
  $("prevention-hour-course-adaptation").value=hour.course_adaptation||"";
  $("prevention-hour-result").value=hour.expected_result||"";
  $("prevention-hour-source").value=hour.source_id||"";
  $("prevention-hour-url").value=hour.source_url||"";
  $("prevention-hour-material-url").value=hour.material_url||"";
  $("prevention-hour-cancel").classList.remove("hidden");
  $("prevention-hour-form-status").textContent="Редактируется черновик: "+hour.title;
  $("prevention-hour-form").scrollIntoView({behavior:"smooth",block:"start"});
}
function resetPreventionHourEditor() {
  $("prevention-hour-form").reset();
  $("prevention-hour-id").value="";
  $("prevention-hour-month").value=$("prevention-hours-month").value||preventionMonthValue();
  $("prevention-hour-cancel").classList.add("hidden");
  $("prevention-hour-form-status").textContent="";
}

async function savePreventionHour(event) {
  event.preventDefault();
  if(!canManageCommunicationHours())return;
  const scope=$("prevention-hour-scope").value;
  const month=$("prevention-hour-month").value;
  const groupId=scope==="group"?$("prevention-hour-group").value:null;
  const selectedTargetGroup=groupId?groups.find(g=>g.id===groupId):null;
  const departmentId=scope==="department"?$("prevention-hour-department").value:scope==="group"?selectedTargetGroup?.department_id||null:null;
  if(!month) {setMessage("prevention-hour-form-status","Выбери месяц.",true);return;}
  if(scope==="department"&&!departmentId) {setMessage("prevention-hour-form-status","Выбери отделение.",true);return;}
  if(scope==="group"&&!groupId) {setMessage("prevention-hour-form-status","Выбери группу.",true);return;}
  if(scope==="group"&&!selectedTargetGroup) {setMessage("prevention-hour-form-status","Выбранная группа не найдена в активном справочнике.",true);return;}
  if(scope==="group"&&$("prevention-hour-department").value!==selectedTargetGroup?.department_id) {setMessage("prevention-hour-form-status","Сначала выбери отделение, к которому относится учебная группа.",true);return;}
  if(["department_head","department_curator"].includes(profileRole())&&(scope==="college"||departmentId!==profile.department_id)) {setMessage("prevention-hour-form-status","Можно создавать темы только для своего отделения.",true);return;}
  const row={
    academic_year:"2026–2027",month_start:firstDayOfMonth(month),
    scheduled_on:$("prevention-hour-date").value||null,
    scope_type:scope,department_id:departmentId,group_id:groupId,
    target_group_ids:groupId?[groupId]:[],
    direction_code:$("prevention-hour-direction").value,
    title:$("prevention-hour-title").value.trim(),
    purpose:$("prevention-hour-purpose").value.trim(),
    outline:$("prevention-hour-outline").value.trim(),
    format:$("prevention-hour-format").value.trim()||"Час общения",
    duration_minutes:Number($("prevention-hour-duration").value||45),
    audience_note:$("prevention-hour-audience").value.trim(),
    course_adaptation:$("prevention-hour-course-adaptation").value.trim(),
    responsible_roles:$("prevention-hour-responsibles").value.split(";").map(x=>x.trim()).filter(Boolean),
    expected_result:$("prevention-hour-result").value.trim(),
    source_id:$("prevention-hour-source").value.trim(),
    source_url:$("prevention-hour-url").value.trim(),
    material_url:$("prevention-hour-material-url").value.trim(),
    status:"draft",updated_by:profile.id
  };
  if(!row.title) {setMessage("prevention-hour-form-status","Укажи тему часа общения.",true);return;}
  const editingId=$("prevention-hour-id").value;
  let error;
  if(editingId) {
    ({error}=await db.schema("okpt").from("prevention_communication_hours").update(row).eq("id",editingId));
  } else {
    row.created_by=profile.id;
    ({error}=await db.schema("okpt").from("prevention_communication_hours").insert(row));
  }
  if(error) {setMessage("prevention-hour-form-status",error.message,true);return;}
  resetPreventionHourEditor();
  $("prevention-hour-month").value=month;
  setMessage("prevention-hour-form-status",editingId?"Черновик обновлён. После проверки его можно утвердить.":"Проект сохранён. После проверки его можно утвердить.");
  await loadPreventionMonthlyWorkspace();
  renderPreventionHours();
}
async function approvePreventionHour(id) {
  if(!canApproveCommunicationHours())return;
  const hour=preventionCommunicationHours.find(x=>x.id===id);
  if(!hour)return;
  if(!hour.scheduled_on) {
    setMessage("app-message","Перед утверждением назначь конкретную дату проведения в пределах выбранного месяца. Открой тему на редактирование.",true);
    return;
  }
  if(!String(hour.purpose||"").trim()||!String(hour.outline||"").trim()||!String(hour.expected_result||"").trim()) {
    setMessage("app-message","Перед утверждением заполни цель, содержание и ожидаемый результат занятия.",true);
    return;
  }
  const {error}=await db.schema("okpt").from("prevention_communication_hours")
    .update({status:"approved",updated_by:profile.id}).eq("id",id);
  if(error) {setMessage("app-message",error.message,true);return;}
  await loadPreventionMonthlyWorkspace();
  renderPreventionHours();
}
async function savePreventionDelivery(event,form) {
  event.preventDefault();
  const hourId=form.dataset.deliveryHour;
  const hour=preventionCommunicationHours.find(x=>x.id===hourId);
  if(!hour||hour.status!=="approved"||!hourAppliesToGroup(hour,selectedGroup))return;
  const fd=new FormData(form);
  const status=String(fd.get("status")||"planned");
  const eligible=Number(fd.get("eligible_count")||0);
  const participants=Number(fd.get("participants_count")||0);
  const actualOn=String(fd.get("actual_on")||"")||null;
  if(participants>eligible) {setMessage("app-message","Число участников не может превышать число обучающихся, подлежащих участию.",true);return;}
  if(status==="completed"&&!actualOn) {setMessage("app-message","Для проведённого часа укажи фактическую дату.",true);return;}
  if(actualOn&&String(actualOn).slice(0,7)!==String(hour.month_start).slice(0,7)) {
    setMessage("app-message","Фактическая дата должна относиться к месяцу, на который назначен централизованный час.",true);return;
  }
  const existing=preventionCommunicationDeliveries.find(x=>x.hour_id===hourId&&x.group_id===selectedGroup.id);
  const row={
    hour_id:hourId,group_id:selectedGroup.id,status,actual_on:actualOn,
    eligible_count:eligible,participants_count:participants,
    format_used:String(fd.get("format_used")||""),
    result_summary:String(fd.get("result_summary")||""),
    difficulties:String(fd.get("difficulties")||""),
    support_requested:String(fd.get("support_requested")||""),
    reported_by:profile.id,updated_by:profile.id
  };
  if(!existing) {row.created_by=profile.id;}
  const {error}=await db.schema("okpt").from("prevention_communication_deliveries")
    .upsert(row,{onConflict:"hour_id,group_id"});
  if(error) {setMessage("app-message",error.message,true);return;}
  setMessage("app-message","Отметка группы сохранена.");
  await loadPreventionMonthlyWorkspace();
  renderPreventionHours();
  renderMonthlyPreventionReports();
}
function renderPreventionProtocolEditor(hour,group,delivery,protocol) {
  const canEdit=!protocol||protocol.created_by===profile?.id;
  if(!canEdit)return '<div class="notice">Протокол создан другим ответственным сотрудником. Просмотр и печать доступны; изменение доступно его автору.</div>';
  const date=delivery.actual_on||"";
  const agenda=protocol?.agenda_text||hour.title;
  const heard=protocol?.heard_text||delivery.result_summary||hour.purpose||"";
  return '<form class="prevention-protocol-form form-grid" data-protocol-form="'+esc(delivery.id)+'">'+
    '<div class="full"><h5>'+(protocol?"Редактирование протокола":"Протокол часа общения")+'</h5>'+
    '<p class="prevention-protocol-note">Протокол составляется после отметки «Проведено». Численность участников и дата берутся из подтверждённой записи группы. Не включай ФИО обучающихся, диагнозы, индивидуальные ответы СПТ/МБОС и сведения закрытых случаев.</p></div>'+
    '<div><label>Номер протокола</label><input name="protocol_number" value="'+esc(protocol?.protocol_number||"")+'" placeholder="По журналу протоколов"></div>'+
    '<div><label>Дата протокола / проведения</label><input type="date" name="protocol_date" value="'+esc(date)+'" readonly></div>'+
    '<div><label>Начало</label><input type="time" name="start_time" value="'+esc(protocol?.start_time||"")+'"></div>'+
    '<div><label>Окончание</label><input type="time" name="end_time" value="'+esc(protocol?.end_time||"")+'"></div>'+
    '<div><label>Место проведения</label><input name="venue" value="'+esc(protocol?.venue||"")+'" placeholder="Кабинет / актовый зал"></div>'+
    '<div><label>Провёл(а) час общения</label><input name="facilitator_name" value="'+esc(protocol?.facilitator_name||profile?.full_name||"")+'"></div>'+
    '<div><label>Председатель</label><input name="chairperson_name" value="'+esc(protocol?.chairperson_name||profile?.full_name||"")+'"></div>'+
    '<div><label>Секретарь</label><input name="secretary_name" value="'+esc(protocol?.secretary_name||"")+'"></div>'+
    '<div><label>Приглашено (чел.)</label><input name="invited_count" type="number" min="0" value="'+esc(protocol?.invited_count??0)+'"></div>'+
    '<div class="full"><label>Повестка</label><textarea name="agenda_text" rows="2">'+esc(agenda)+'</textarea></div>'+
    '<div class="full"><label>СЛУШАЛИ</label><textarea name="heard_text" rows="3" placeholder="Краткое содержание выступления / проведённого часа общения">'+esc(heard)+'</textarea></div>'+
    '<div class="full"><label>ОБСУДИЛИ</label><textarea name="discussion_text" rows="3" placeholder="Основные вопросы, предложения и обобщённая обратная связь">'+esc(protocol?.discussion_text||"")+'</textarea></div>'+
    '<div class="full"><label>ПОСТАНОВИЛИ / РЕШИЛИ</label><textarea name="resolutions_text" rows="3" placeholder="Решения, ответственные и сроки при необходимости">'+esc(protocol?.resolutions_text||"")+'</textarea></div>'+
    '<div class="full"><label>Приложения</label><textarea name="attachments_text" rows="2" placeholder="При наличии — материалы, презентация, памятки">'+esc(protocol?.attachments_text||"")+'</textarea></div>'+
    '<div class="full"><div class="notice">Зафиксировано по группе <b>'+esc(group?.code||"")+'</b>: участвовали <b>'+fmt(delivery.participants_count)+'</b> из <b>'+fmt(delivery.eligible_count)+'</b>. Именной список присутствующих не формируется.</div></div>'+
    '<div class="full toolbar"><button type="submit" class="btn primary">Сохранить протокол</button><button type="button" class="btn ghost" data-cancel-protocol>Отмена</button></div>'+
    '</form>';
}
function buildPreventionCommunicationProtocolHtml(protocol) {
  const delivery=preventionCommunicationDeliveries.find(d=>d.id===protocol.delivery_id);
  const hour=preventionCommunicationHours.find(h=>h.id===protocol.hour_id);
  const group=groups.find(g=>g.id===protocol.group_id);
  const department=group?groupDepartment(group):"—";
  if(!delivery||!hour||!group)return "";
  const number=protocol.protocol_number?" № "+esc(protocol.protocol_number):"";
  const protocolDate=protocol.protocol_date
    ?new Date(protocol.protocol_date+"T00:00:00").toLocaleDateString("ru-RU")
    :"—";
  const timeRange=protocol.start_time&&protocol.end_time
    ?String(protocol.start_time).slice(0,5)+"–"+String(protocol.end_time).slice(0,5)
    :"";
  const body=
    '<div class="protocol-document">'+
    '<p style="text-align:center"><b>Омский колледж профессиональных технологий</b></p>'+
    '<h1>ПРОТОКОЛ'+number+'</h1>'+
    '<h2>проведения централизованного часа общения</h2>'+
    '<p><b>Дата:</b> '+esc(protocolDate)+(timeRange?' &nbsp; <b>Время:</b> '+esc(timeRange):'')+' &nbsp; <b>Место:</b> '+esc(protocol.venue||"—")+'</p>'+
    '<p><b>Отделение:</b> '+esc(department)+'<br><b>Группа:</b> '+esc(group.code)+' · '+esc(group.specialty||"")+'<br><b>Курс:</b> '+esc(group.course||"—")+'</p>'+
    '<p><b>Направление:</b> '+esc(monthlyPreventionDirectionLabels[hour.direction_code]||hour.direction_code)+'<br><b>Тема:</b> '+esc(hour.title)+'<br><b>Формат:</b> '+esc(delivery.format_used||hour.format||"Час общения")+'</p>'+
    '<p><b>Провёл(а):</b> '+esc(protocol.facilitator_name||"—")+'<br><b>Председатель:</b> '+esc(protocol.chairperson_name||"—")+'<br><b>Секретарь:</b> '+esc(protocol.secretary_name||"—")+'</p>'+
    '<p><b>Присутствовали:</b> '+fmt(delivery.participants_count)+' из '+fmt(delivery.eligible_count)+' обучающихся группы.'+(Number(protocol.invited_count)>0?' <b>Приглашено:</b> '+fmt(protocol.invited_count)+' чел.':'')+'</p>'+
    '<h3>Повестка</h3><p>'+esc(protocol.agenda_text||"—").replace(/\n/g,"<br>")+'</p>'+
    '<h3>СЛУШАЛИ</h3><p>'+esc(protocol.heard_text||"—").replace(/\n/g,"<br>")+'</p>'+
    '<h3>ОБСУДИЛИ</h3><p>'+esc(protocol.discussion_text||"—").replace(/\n/g,"<br>")+'</p>'+
    '<h3>ПОСТАНОВИЛИ / РЕШИЛИ</h3><p>'+esc(protocol.resolutions_text||"—").replace(/\n/g,"<br>")+'</p>'+
    '<h3>Приложения</h3><p>'+esc(protocol.attachments_text||"—").replace(/\n/g,"<br>")+'</p>'+
    '<p><i>Протокол содержит агрегированную информацию о численности. Именной список обучающихся, индивидуальные результаты обследований и сведения закрытых профилактических случаев в документ не включаются.</i></p>'+
    '<div class="protocol-signatures"><div>Председатель<br><br>'+esc(protocol.chairperson_name||"")+' __________________</div><div>Секретарь<br><br>'+esc(protocol.secretary_name||"")+' __________________</div></div>'+
    '</div>';
  return wrapDocument(body);
}
async function savePreventionCommunicationProtocol(event,form) {
  event.preventDefault();
  const deliveryId=form.dataset.protocolForm;
  const delivery=preventionCommunicationDeliveries.find(d=>d.id===deliveryId);
  const hour=delivery?preventionCommunicationHours.find(h=>h.id===delivery.hour_id):null;
  if(!delivery||delivery.status!=="completed"||!delivery.actual_on||!hour||delivery.group_id!==selectedGroup?.id) {
    setMessage("app-message","Протокол доступен только для проведённого часа в активной группе.",true);
    return;
  }
  const existing=preventionCommunicationProtocols.find(p=>p.delivery_id===deliveryId);
  if(existing&&existing.created_by!==profile.id) {
    setMessage("app-message","Изменять протокол может только его автор. Для просмотра и печати используй сохранённый документ.",true);
    return;
  }
  const fd=new FormData(form);
  const invited=Math.max(0,Number(fd.get("invited_count")||0));
  const row={
    delivery_id:deliveryId,hour_id:delivery.hour_id,group_id:delivery.group_id,
    protocol_number:String(fd.get("protocol_number")||"").trim(),
    protocol_date:delivery.actual_on,
    start_time:String(fd.get("start_time")||"").trim()||null,
    end_time:String(fd.get("end_time")||"").trim()||null,
    venue:String(fd.get("venue")||"").trim(),
    facilitator_name:String(fd.get("facilitator_name")||"").trim(),
    chairperson_name:String(fd.get("chairperson_name")||"").trim(),
    secretary_name:String(fd.get("secretary_name")||"").trim(),
    invited_count:invited,
    agenda_text:String(fd.get("agenda_text")||"").trim(),
    heard_text:String(fd.get("heard_text")||"").trim(),
    discussion_text:String(fd.get("discussion_text")||"").trim(),
    resolutions_text:String(fd.get("resolutions_text")||"").trim(),
    attachments_text:String(fd.get("attachments_text")||"").trim(),
    created_by:existing?.created_by||profile.id,
    updated_by:profile.id
  };
  if((row.start_time&&!row.end_time)||(!row.start_time&&row.end_time)||
     (row.start_time&&row.end_time&&row.end_time<=row.start_time)) {
    setMessage("app-message","Укажи оба времени проведения; время окончания должно быть позже начала.",true);
    return;
  }
  if(!row.agenda_text||!row.heard_text) {
    setMessage("app-message","Заполни повестку и раздел «СЛУШАЛИ».",true);
    return;
  }
  const {error}=await db.schema("okpt").from("prevention_communication_protocols")
    .upsert(row,{onConflict:"delivery_id"});
  if(error) {setMessage("app-message",error.message,true);return;}
  editingProtocolDeliveryId=null;
  await loadPreventionMonthlyWorkspace();
  renderPreventionHours();
  setMessage("app-message","Протокол по часу общения сохранён.");
}
function setProtocolEditor(deliveryId) {
  editingProtocolDeliveryId=deliveryId;
  renderPreventionHours();
  const form=document.querySelector('[data-protocol-form="'+deliveryId+'"]');
  form?.scrollIntoView({behavior:"smooth",block:"center"});
}

function renderMonthlyDirectionFields(directions=[]) {
  const map=new Map(directions.map(x=>[x.direction_code,x]));
  $("monthly-report-direction-fields").innerHTML=Object.entries(monthlyPreventionDirectionLabels).map(([code,label])=>{
    const item=map.get(code)||{};
    return '<div class="monthly-direction-row" data-month-direction="'+esc(code)+'">'+
      '<label>'+esc(label)+'</label>'+
      '<input type="number" min="0" name="activities_count" aria-label="Количество мероприятий" placeholder="Меропр." value="'+esc(item.activities_count??0)+'">'+
      '<input type="number" min="0" name="participants_count" aria-label="Количество участников" placeholder="Участн." value="'+esc(item.participants_count??0)+'">'+
      '<textarea name="outcome_summary" rows="2" placeholder="Краткий результат направления">'+esc(item.outcome_summary||"")+'</textarea></div>';
  }).join("");
}
function reportCurrentScopeLabel() {
  try{return monthlyReportScope().label;}catch(e){return e.message;}
}
function computeMonthlyHourCounts(scope,monthStart) {
  const hours=preventionCommunicationHours.filter(h=>h.month_start===monthStart&&h.status==="approved");
  let planned=0,completed=0,participants=0;
  for(const h of hours) {
    const targets=groupIdsForHour(h).filter(g=>{
      if(scope.scope_type==="group")return g.id===scope.group_id;
      if(scope.scope_type==="department")return g.department_id===scope.department_id;
      return true;
    });
    planned+=targets.length;
    for(const g of targets) {
      const delivery=preventionCommunicationDeliveries.find(d=>d.hour_id===h.id&&d.group_id===g.id);
      if(delivery?.status==="completed") {
        completed++;
        participants+=Number(delivery.participants_count||0);
      }
    }
  }
  return {planned,completed,participants};
}
function activeMonthlyReportFor(scope,monthStart) {
  return preventionMonthlyReports.find(r=>r.author_id===profile.id&&r.report_month===monthStart
    &&r.scope_type===scope.scope_type
    &&(r.department_id||null)===(scope.department_id||null)
    &&(r.group_id||null)===(scope.group_id||null))||null;
}
function currentMonthlyDirections(reportId) {
  return preventionMonthlyReportDirections.filter(x=>x.report_id===reportId);
}
function renderMonthlyReportCoverage(monthStart,scope) {
  const visibleGroups=groups.filter(g=>
    (scope.scope_type==="college" ||
    (scope.scope_type==="department"&&g.department_id===scope.department_id) ||
    (scope.scope_type==="group"&&g.id===scope.group_id)) &&
    groupPickerFilterMatches(g)
  );
  const reports=preventionMonthlyReports.filter(r=>
    r.report_month===monthStart&&r.scope_type==="group"&&r.author_role==="class_leader"
  );
  const statusOrder={accepted:4,submitted:3,returned:2,draft:1};
  const rows=visibleGroups.map(g=>{
    const own=reports.filter(r=>r.group_id===g.id)
      .sort((a,b)=>Number(statusOrder[b.status]||0)-Number(statusOrder[a.status]||0)||
        String(b.updated_at||"").localeCompare(String(a.updated_at||"")));
    return {group:g,report:own[0]||null};
  });
  const counts={accepted:0,submitted:0,returned:0,draft:0,missing:0};
  rows.forEach(x=>{
    if(!x.report)counts.missing++;
    else if(Object.prototype.hasOwnProperty.call(counts,x.report.status))counts[x.report.status]++;
    else counts.missing++;
  });
  const statusText={accepted:"Принят",submitted:"На проверке",returned:"Возвращён",draft:"Черновик"};
  $("monthly-report-coverage").innerHTML=
    '<div class="stats-grid">'+
      stat("Групп в зоне контроля",rows.length,"по доступному справочнику")+
      stat("Принято",counts.accepted,"ежемесячные отчёты")+
      stat("На проверке",counts.submitted,"ожидают решения")+
      stat("Не завершено",counts.missing+counts.draft+counts.returned,"нет отчёта или требуется доработка")+
    '</div>'+
    '<div class="prevention-hour-meta" style="margin:8px 0 12px">Черновик — сохранён, но не отправлен. «Возвращён» — требуется доработка. Отчёты специалистов и руководителей отделения/колледжа отображаются в общем списке ниже.</div>'+
    '<div class="table-wrap"><table class="data-table"><thead><tr><th>Группа</th><th>Классный руководитель</th><th>Статус за месяц</th><th>Обновлено</th></tr></thead><tbody>'+
    rows.map(x=>{
      const r=x.report;
      return '<tr><td><b>'+esc(x.group.code)+'</b></td><td>'+esc(x.group.class_leader_name||"Не назначен в справочнике")+'</td><td><span class="pill">'+esc(r?(statusText[r.status]||preventionStatusLabel(r.status)):"Не представлен")+'</span></td><td>'+esc(r?String(r.updated_at||"").slice(0,10):"—")+'</td></tr>';
    }).join("")+
    '</tbody></table></div>'+
    '<div class="prevention-hour-meta" style="margin-top:10px">Сводка показывает только отчёты роли «Классный руководитель» по доступным группам. Один групповой отчёт не заменяет отдельные помесячные отчёты социальных и педагогических специалистов.</div>';
}

function renderMonthlyPreventionReports() {
  const month=$("monthly-report-month")?.value||preventionMonthValue();
  const start=firstDayOfMonth(month);
  let scope;
  try{scope=monthlyReportScope();}catch(e){setMessage("monthly-report-message",e.message,true);return;}
  currentMonthlyReport=activeMonthlyReportFor(scope,start);
  const directions=currentMonthlyReport?currentMonthlyDirections(currentMonthlyReport.id):[];
  const counts=computeMonthlyHourCounts(scope,start);
  $("monthly-report-scope-label").textContent=scope.label;
  $("monthly-report-author-label").textContent=(profile?.full_name||"")+ " · "+(roles[profileRole()]||"");
  $("monthly-report-status").textContent=currentMonthlyReport?preventionStatusLabel(currentMonthlyReport.status):"Не создан";
  $("monthly-report-summary").innerHTML=
    stat("Назначено групповых часов",counts.planned,"по утверждённому плану")+
    stat("Проведено групповых часов",counts.completed,"по отметкам выполнения")+
    stat("Участников центральных часов",counts.participants,"по группе / зоне отчёта")+
    stat("Отчётов за месяц",preventionMonthlyReports.filter(r=>r.report_month===start).length,"в доступной зоне просмотра");
  renderMonthlyReportCoverage(start,scope);
  $("monthly-report-planned-hours").value=counts.planned;
  $("monthly-report-completed-hours").value=counts.completed;
  $("monthly-report-other-count").value=currentMonthlyReport?.other_activities_count??0;
  $("monthly-report-participants").value=currentMonthlyReport?.participants_count??counts.participants;
  $("monthly-report-parents").value=currentMonthlyReport?.parents_reached_count??0;
  $("monthly-report-summary-text").value=currentMonthlyReport?.work_summary||"";
  $("monthly-report-dynamics").value=currentMonthlyReport?.positive_dynamics||"";
  $("monthly-report-difficulties").value=currentMonthlyReport?.difficulties||"";
  $("monthly-report-support").value=currentMonthlyReport?.support_requested||"";
  $("monthly-report-next").value=currentMonthlyReport?.next_month_plan||"";
  renderMonthlyDirectionFields(directions);
  const editable=!currentMonthlyReport||["draft","returned"].includes(currentMonthlyReport.status);
  $("monthly-report-form").querySelectorAll("input,textarea").forEach(el=>{
    if(el.id!=="monthly-report-planned-hours"&&el.id!=="monthly-report-completed-hours")el.disabled=!editable;
  });
  $("monthly-report-save").disabled=!editable;
  $("monthly-report-submit").disabled=!editable;
  show("monthly-report-readonly",!editable);
  $("monthly-report-readonly").textContent=editable?"":"Отчёт уже отправлен или принят. Изменения возможны только после возврата на доработку.";
  $("monthly-report-download").disabled=!currentMonthlyReport;
  $("monthly-report-print").disabled=!currentMonthlyReport;
  renderMonthlyReportReviewList(start);
}
function renderMonthlyReportReviewList(monthStart) {
  const reviewable=["admin","deputy_director_education","department_head","department_curator"].includes(profileRole());
  const reports=preventionMonthlyReports.filter(r=>r.report_month===monthStart);
  if(!reports.length) {
    $("monthly-report-review-list").innerHTML='<div class="empty">За '+esc(monthLabel(monthStart))+' отчёты ещё не поступили.</div>';
    return;
  }
  $("monthly-report-review-list").innerHTML=reports.map(r=>{
    const canReview=reviewable&&r.status==="submitted"&&r.author_id!==profile.id;
    const liveCounts=computeMonthlyHourCounts({scope_type:r.scope_type,department_id:r.department_id,group_id:r.group_id},r.report_month);
    const scope=r.scope_type==="college"?"Колледж":r.scope_type==="department"?"Отделение":"Группа";
    const target=r.scope_type==="group"?(groups.find(g=>g.id===r.group_id)?.code||""):(r.scope_type==="department"?(departments.find(d=>d.id===r.department_id)?.name||""):"");
    return '<article class="monthly-review-card" data-monthly-report="'+esc(r.id)+'">'+
      '<div class="monthly-review-header"><div><h4>'+esc(r.author_name||"Сотрудник")+' · '+esc(roles[r.author_role]||r.author_role)+'</h4><div class="muted">'+esc(scope+(target?" · "+target:""))+'</div></div><span class="pill">'+esc(preventionStatusLabel(r.status))+'</span></div>'+
      '<p class="monthly-report-note">'+esc((r.work_summary||"Отчёт без описания мероприятий").slice(0,650))+'</p>'+
      '<div class="monthly-report-note">Часы (актуально): '+fmt(liveCounts.completed)+'/'+fmt(liveCounts.planned)+' · мероприятий дополнительно: '+fmt(r.other_activities_count)+' · участников: '+fmt(r.participants_count)+'</div>'+
      (r.review_note?'<p class="monthly-report-note"><b>Комментарий проверяющего:</b> '+esc(r.review_note)+'</p>':"")+
      (canReview?'<div class="monthly-review-actions"><textarea data-review-note rows="2" placeholder="Комментарий / что доработать"></textarea><button type="button" class="btn primary" data-review-status="accepted" data-report-id="'+esc(r.id)+'">Принять</button><button type="button" class="btn ghost" data-review-status="returned" data-report-id="'+esc(r.id)+'">Вернуть</button></div>':"")+
      '</article>';
  }).join("");
}
async function saveMonthlyPreventionReport(submit=false) {
  let scope;
  try{scope=monthlyReportScope();}catch(e){setMessage("monthly-report-message",e.message,true);return;}
  const month=$("monthly-report-month").value||preventionMonthValue();
  const start=firstDayOfMonth(month);
  const workSummary=$("monthly-report-summary-text").value.trim();
  if(submit&&workSummary.length<30) {
    setMessage("monthly-report-message","Перед отправкой опиши выполненную работу минимум в 30 символах. Укажи, что сделано за месяц или почему запланированные мероприятия не состоялись.",true);
    return;
  }
  let previous=activeMonthlyReportFor(scope,start);
  if(previous&&!["draft","returned"].includes(previous.status)) {
    setMessage("monthly-report-message","Отчёт уже отправлен. Дождись возврата на доработку.",true);return;
  }
  const counts=computeMonthlyHourCounts(scope,start);
  const payload={
    academic_year:"2026–2027",report_month:start,
    scope_type:scope.scope_type,department_id:scope.department_id,group_id:scope.group_id,
    author_id:profile.id,author_role:profileRole(),author_name:profile.full_name||"",
    planned_hours_count:counts.planned,completed_hours_count:counts.completed,
    other_activities_count:Number($("monthly-report-other-count").value||0),
    participants_count:Number($("monthly-report-participants").value||0),
    parents_reached_count:Number($("monthly-report-parents").value||0),
    work_summary:$("monthly-report-summary-text").value.trim(),
    positive_dynamics:$("monthly-report-dynamics").value.trim(),
    difficulties:$("monthly-report-difficulties").value.trim(),
    support_requested:$("monthly-report-support").value.trim(),
    next_month_plan:$("monthly-report-next").value.trim(),
    status:"draft",updated_by:profile.id
  };
  if(previous) {
    const {error}=await db.schema("okpt").from("prevention_monthly_reports")
      .update(payload).eq("id",previous.id);
    if(error){setMessage("monthly-report-message",error.message,true);return;}
  } else {
    payload.created_by=profile.id;
    const {data,error}=await db.schema("okpt").from("prevention_monthly_reports")
      .insert(payload).select("*").single();
    if(error){setMessage("monthly-report-message",error.message,true);return;}
    previous=data;
  }
  const directionRows=[];
  document.querySelectorAll("[data-month-direction]").forEach(row=>{
    const code=row.dataset.monthDirection;
    const inputs=row.querySelectorAll("input");
    const text=row.querySelector("textarea")?.value.trim()||"";
    const activity=Number(inputs[0]?.value||0),people=Number(inputs[1]?.value||0);
    if(activity||people||text)directionRows.push({
      report_id:previous.id,direction_code:code,activities_count:activity,
      participants_count:people,outcome_summary:text
    });
  });
  const {error:deleteError}=await db.schema("okpt").from("prevention_monthly_report_directions")
    .delete().eq("report_id",previous.id);
  if(deleteError){setMessage("monthly-report-message",deleteError.message,true);return;}
  if(directionRows.length) {
    const {error:directionError}=await db.schema("okpt").from("prevention_monthly_report_directions").insert(directionRows);
    if(directionError){setMessage("monthly-report-message",directionError.message,true);return;}
  }
  if(submit) {
    const {error}=await db.schema("okpt").from("prevention_monthly_reports")
      .update({status:"submitted",updated_by:profile.id}).eq("id",previous.id);
    if(error){setMessage("monthly-report-message",error.message,true);return;}
  }
  setMessage("monthly-report-message",submit?"Отчёт отправлен на проверку.":"Черновик сохранён.");
  await loadPreventionMonthlyWorkspace();
  renderMonthlyPreventionReports();
}
async function reviewMonthlyPreventionReport(id,status,card) {
  if(!["accepted","returned"].includes(status))return;
  const note=card.querySelector("[data-review-note]")?.value.trim()||"";
  const {error}=await db.schema("okpt").from("prevention_monthly_reports")
    .update({status,review_note:note,reviewer_id:profile.id,reviewed_at:new Date().toISOString(),updated_by:profile.id})
    .eq("id",id);
  if(error){setMessage("monthly-report-message",error.message,true);return;}
  await loadPreventionMonthlyWorkspace();
  renderMonthlyPreventionReports();
}
function buildMonthlyPreventionReportHtml(report) {
  const directions=currentMonthlyDirections(report.id);
  const rows=directions.map(d=>"<tr><td>"+esc(monthlyPreventionDirectionLabels[d.direction_code]||d.direction_code)+"</td><td>"+fmt(d.activities_count)+"</td><td>"+fmt(d.participants_count)+"</td><td>"+esc(d.outcome_summary||"—")+"</td></tr>").join("");
  const liveCounts=computeMonthlyHourCounts({scope_type:report.scope_type,department_id:report.department_id,group_id:report.group_id},report.report_month);
  const scope=report.scope_type==="college"?"Колледж":report.scope_type==="department"?(departments.find(d=>d.id===report.department_id)?.name||"Отделение"):(groups.find(g=>g.id===report.group_id)?.code||"Группа");
  const body="<h1>Помесячный отчёт о профилактической работе</h1><h2>ОКПТ · "+esc(monthLabel(report.report_month))+"</h2>"+
    "<p><b>Ответственный:</b> "+esc(report.author_name)+" · "+esc(roles[report.author_role]||report.author_role)+"<br><b>Масштаб:</b> "+esc(scope)+"<br><b>Статус:</b> "+esc(preventionStatusLabel(report.status))+"</p>"+
    "<p><b>Централизованные часы:</b> проведено "+fmt(liveCounts.completed)+" из "+fmt(liveCounts.planned)+"<br><b>Дополнительные мероприятия:</b> "+fmt(report.other_activities_count)+"<br><b>Участники:</b> "+fmt(report.participants_count)+"<br><b>Родители / законные представители:</b> "+fmt(report.parents_reached_count)+"</p>"+
    "<h3>Направления</h3><table><thead><tr><th>Направление</th><th>Мероприятий</th><th>Участников</th><th>Результат</th></tr></thead><tbody>"+rows+"</tbody></table>"+
    "<h3>Содержание работы</h3><p>"+esc(report.work_summary||"—").replace(/\n/g,"<br>")+"</p>"+
    "<h3>Результаты и динамика</h3><p>"+esc(report.positive_dynamics||"—").replace(/\n/g,"<br>")+"</p>"+
    "<h3>Затруднения</h3><p>"+esc(report.difficulties||"—").replace(/\n/g,"<br>")+"</p>"+
    "<h3>Необходимая поддержка</h3><p>"+esc(report.support_requested||"—").replace(/\n/g,"<br>")+"</p>"+
    "<h3>План на следующий месяц</h3><p>"+esc(report.next_month_plan||"—").replace(/\n/g,"<br>")+"</p>"+
    "<p><i>Отчёт содержит агрегированные сведения. ФИО обучающихся, диагнозы, индивидуальные результаты СПТ и детали закрытых профилактических случаев не включаются.</i></p>";
  return wrapDocument(body);
}
function bindPreventionMonthlyWorkspaceHandlers() {
  $("prevention-hour-scope").addEventListener("change",()=>{
    const departmentScoped=["department_head","department_curator"].includes(profileRole());
    if(departmentScoped&&$("prevention-hour-scope").value==="college")$("prevention-hour-scope").value="department";
    const scope=$("prevention-hour-scope").value;
    show("prevention-hour-department-wrap",scope!=="college");
    show("prevention-hour-group-wrap",scope==="group");
    if(scope==="group")updatePreventionHourGroupOptions();
  });
  $("prevention-hour-department").addEventListener("change",()=>updatePreventionHourGroupOptions());
  $("prevention-hour-form").addEventListener("submit",savePreventionHour);
  $("prevention-hour-month").addEventListener("change",()=>renderPreventionHours());
  $("prevention-hours-month").addEventListener("change",()=>renderPreventionHours());
  $("prevention-hours-list").addEventListener("click",async e=>{
    const createProtocol=e.target.closest("[data-create-protocol]");
    if(createProtocol){setProtocolEditor(createProtocol.dataset.createProtocol);return;}
    const editProtocol=e.target.closest("[data-edit-protocol]");
    if(editProtocol){setProtocolEditor(editProtocol.dataset.editProtocol);return;}
    const cancelProtocol=e.target.closest("[data-cancel-protocol]");
    if(cancelProtocol){editingProtocolDeliveryId=null;renderPreventionHours();return;}
    const downloadProtocol=e.target.closest("[data-download-protocol]");
    if(downloadProtocol){
      const protocol=preventionCommunicationProtocols.find(p=>p.id===downloadProtocol.dataset.downloadProtocol);
      if(protocol)downloadHtml("Протокол_часа_общения_"+protocol.protocol_date+".doc",buildPreventionCommunicationProtocolHtml(protocol));
      return;
    }
    const printProtocol=e.target.closest("[data-print-protocol]");
    if(printProtocol){
      const protocol=preventionCommunicationProtocols.find(p=>p.id===printProtocol.dataset.printProtocol);
      if(protocol)printHtml(buildPreventionCommunicationProtocolHtml(protocol));
      return;
    }
    const edit=e.target.closest("[data-edit-hour]");
    if(edit)editPreventionHour(edit.dataset.editHour);
    const button=e.target.closest("[data-approve-hour]");
    if(button)await approvePreventionHour(button.dataset.approveHour);
  });
  $("prevention-hours-year-overview").addEventListener("click",e=>{
    const button=e.target.closest("[data-select-hour-month]");
    if(button) {
      $("prevention-hours-month").value=button.dataset.selectHourMonth;
      renderPreventionHours();
    }
    const edit=e.target.closest("[data-edit-hour]");
    if(edit) {
      $("prevention-hours-month").value=String(preventionCommunicationHours.find(x=>x.id===edit.dataset.editHour)?.month_start||"").slice(0,7);
      editPreventionHour(edit.dataset.editHour);
      renderPreventionHours();
    }
  });
  $("prevention-hour-cancel").addEventListener("click",resetPreventionHourEditor);
  $("prevention-hour-form").addEventListener("reset",()=>setTimeout(()=>{
    if(!$("prevention-hour-id").value)$("prevention-hour-cancel").classList.add("hidden");
  },0));
  $("prevention-hours-list").addEventListener("submit",async e=>{
    const protocolForm=e.target.closest("[data-protocol-form]");
    if(protocolForm){await savePreventionCommunicationProtocol(e,protocolForm);return;}
    const form=e.target.closest("[data-delivery-hour]");
    if(form)await savePreventionDelivery(e,form);
  });
  $("monthly-report-month").addEventListener("change",async()=>{
    await loadPreventionMonthlyWorkspace();
    renderMonthlyPreventionReports();
  });
  $("monthly-report-save").addEventListener("click",()=>saveMonthlyPreventionReport(false));
  $("monthly-report-submit").addEventListener("click",()=>saveMonthlyPreventionReport(true));
  $("monthly-report-review-list").addEventListener("click",async e=>{
    const button=e.target.closest("[data-review-status]");
    if(!button)return;
    const card=button.closest("[data-monthly-report]");
    await reviewMonthlyPreventionReport(button.dataset.reportId,button.dataset.reviewStatus,card);
  });
  $("monthly-report-download").addEventListener("click",()=>{
    if(!currentMonthlyReport)return;
    downloadHtml("Отчёт_профилактика_"+currentMonthlyReport.report_month+".doc",buildMonthlyPreventionReportHtml(currentMonthlyReport));
  });
  $("monthly-report-print").addEventListener("click",()=>{
    if(!currentMonthlyReport)return;
    printHtml(buildMonthlyPreventionReportHtml(currentMonthlyReport));
  });
  $("report-month").addEventListener("change",()=>{
    syncGroupReportMonth();
    buildGroupReport();
  });
}
function syncGroupReportMonth() {
  const value=$("report-month").value||preventionMonthValue();
  const [year,month]=value.split("-").map(Number);
  const start=new Date(year,month-1,1);
  const end=new Date(year,month,0);
  $("report-from").value=start.getFullYear()+"-"+String(start.getMonth()+1).padStart(2,"0")+"-01";
  $("report-to").value=end.getFullYear()+"-"+String(end.getMonth()+1).padStart(2,"0")+"-"+String(end.getDate()).padStart(2,"0");
}

function renderTab() {
  if (!selectedGroup && !["admin","method-library","prevention-hours","monthly-reports"].includes(currentTab)) return;
  if (currentTab === "overview") renderOverview();
  if (currentTab === "students") renderStudents();
  if (currentTab === "passport") renderPassport();
  if (currentTab === "plan") renderPlan();
  if (currentTab === "prevention") renderPrevention();
  if (currentTab === "testing") renderTesting();
  if (currentTab === "routes") renderRoutes();
  if (currentTab === "prevention-plan") renderPreventionProgram();
  if (currentTab === "prevention-hours") renderPreventionHours();
  if (currentTab === "monthly-reports") renderMonthlyPreventionReports();
  if (currentTab === "method-library") renderMethodLibrary();
  if (currentTab === "reports") renderReports();
  if (currentTab === "admin") renderAdmin();
}


function methodTextMatches(item, query) {
  if (!query) return true;
  return JSON.stringify(item).toLocaleLowerCase("ru").includes(query);
}

function renderMethodLibrary() {
  const query = ($("method-search")?.value || "").trim().toLocaleLowerCase("ru");
  const role = profileRole();
  const roleCards = [...METHOD_ROLE_CARDS].sort((a,b) => Number(b.role === role) - Number(a.role === role));
  const visibleRoles = roleCards.filter((item) => methodTextMatches(item, query));
  const visibleSources = METHOD_SOURCES.filter((item) => methodTextMatches(item, query));
  const visibleTopics = METHOD_TOPIC_MAP.filter((item) => methodTextMatches(item, query));
  const visibleAlgorithms = PREVENTION_ALGORITHMS.filter((item) => methodTextMatches(item, query));
  const visibleGuardrails = PREVENTION_GUARDRAILS.filter((item) => methodTextMatches(item, query));

  $("method-role-cards").innerHTML = visibleRoles.map((item) =>
    '<article class="method-card '+(item.role===role?'method-current-role':'')+'">'+
      '<div class="method-card-heading"><h4>'+esc(item.title)+'</h4>'+(item.role===role?'<span class="pill">Ваша роль</span>':'')+'</div>'+
      '<p class="muted">'+esc(item.focus)+'</p>'+
      '<ul>'+item.actions.map((line)=>'<li>'+esc(line)+'</li>').join("")+'</ul>'+
      '<p class="method-guard"><b>Ограничение:</b> '+esc(item.guard)+'</p>'+
    '</article>'
  ).join("") || '<div class="empty">По запросу не найдено рекомендаций для ролей.</div>';

  $("method-source-cards").innerHTML = visibleSources.map((item) =>
    '<article class="method-card">'+
      '<div class="method-card-heading"><h4>'+esc(item.title)+'</h4><span class="method-tag">'+esc(item.type)+'</span></div>'+
      '<p class="muted">'+esc(item.channel)+'</p><p>'+esc(item.summary)+'</p>'+
      '<p><b>Применение в ОКПТ:</b> '+esc(item.use)+'</p>'+
      '<a class="method-link" href="'+esc(item.url)+'" target="_blank" rel="noopener noreferrer">Открыть источник ↗</a>'+
    '</article>'
  ).join("") || '<div class="empty">По запросу не найдено источников.</div>';

  $("method-topic-cards").innerHTML = visibleTopics.map((item) => {
    const linkedSources=(item.sourceIds||[]).map(id=>METHOD_SOURCES.find(source=>source.id===id)).filter(Boolean);
    return '<article class="method-card">'+
      '<div class="method-card-heading"><h4>'+esc(item.title)+'</h4><span class="method-tag">Тематическая подборка</span></div>'+
      '<p><b>Задача:</b> '+esc(item.purpose)+'</p>'+
      '<p><b>Как использовать в ОКПТ:</b> '+esc(item.practice)+'</p>'+
      '<div class="method-source-links">'+linkedSources.map(source=>'<a class="method-link" href="'+esc(source.url)+'" target="_blank" rel="noopener noreferrer">'+esc(source.title)+' ↗</a>').join(" · ")+'</div>'+
      '<p class="method-guard"><b>Ограничение:</b> '+esc(item.caution)+'</p>'+
    '</article>';
  }).join("") || '<div class="empty">Тематические подборки не найдены.</div>';

  $("method-algorithm-cards").innerHTML = visibleAlgorithms.map((item) =>
    '<details class="method-algorithm"><summary>'+esc(item.title)+'</summary>'+
      '<div class="method-algorithm-body">'+
        '<p><b>Сигнал:</b> '+esc(item.signal)+'</p>'+
        '<p><b>Первый шаг:</b> '+esc(item.first)+'</p>'+
        '<p><b>Маршрут:</b> '+esc(item.route)+'</p>'+
        '<p class="method-guard"><b>Не допускается:</b> '+esc(item.avoid)+'</p>'+
      '</div></details>'
  ).join("") || '<div class="empty">По запросу алгоритмы не найдены.</div>';

  $("method-guardrails").innerHTML = visibleGuardrails.map((item) =>
    '<li>'+esc(item)+'</li>'
  ).join("") || '<li>По запросу правила не найдены.</li>';

  $("method-results-caption").textContent =
    'Источников: '+visibleSources.length+' · ролевых карточек: '+visibleRoles.length+
    ' · тем: '+visibleTopics.length+' · алгоритмов: '+visibleAlgorithms.length+' · правил: '+visibleGuardrails.length;
}

async function loadProfile() {
  if(isDesktopLocal) {
    profile=db.localProfile;
    $("session-name").textContent="Локальный профиль Windows · данные хранятся на этом компьютере";
    $("welcome-title").textContent="Локальное рабочее пространство ОКПТ";
    $("role-caption").textContent="Локальный режим без регистрации. Полный доступ в рамках текущей учётной записи Windows.";
    $("workspace-data-note").textContent="Локальная рабочая база ОКПТ. Записи сохраняются только в зашифрованном хранилище текущего Windows-профиля и не синхронизируются с облаком. Для переноса используй зашифрованную резервную копию.";
    show("logout",false);
    show("auth-view",false);show("access-view",false);show("app-view",true);
    show("admin-tab",true);
    show("student-import-panel",true);
    show("desktop-file-import-panel",true);
    show("desktop-roster-history-panel",true);
    show("desktop-roster-manual-panel",true);
    show("prevention-form-wrap",true);
    show("testing-tab",true);
    show("routes-tab",true);
    show("prevention-program-tab",true);
    show("prevention-hours-tab",true);
    show("monthly-prevention-reports-tab",true);
    await loadBaseData();
    await renderRosterManualActions();
    await renderRosterHistory();
    applyRequestedWorkspaceTab();
    setMessage("app-message",db.catalogStatus+" · Личные рабочие записи сохраняются локально в зашифрованном хранилище Windows.");
    return true;
  }
  const { data: userData, error: userError } = await db.auth.getUser();
  if (userError || !userData.user) throw new Error("Не удалось подтвердить сессию сотрудника.");
  const { data, error } = await db.schema("okpt").from("profiles")
    .select("id,full_name,role,department_id,is_active")
    .eq("id", userData.user.id).maybeSingle();
  if (error) throw error;
  if (!data || !data.is_active || !roles[data.role]) {
    profile = null;
    show("app-view", false); show("auth-view", false); show("access-view", true);
    $("access-message").textContent = "Учётная запись подтверждена, но действующий профиль и роль сотрудника не найдены.";
    return false;
  }
  profile = data;
  $("session-name").textContent = data.full_name + " · " + roles[data.role];
  $("welcome-title").textContent = data.full_name;
  $("role-caption").textContent = roles[data.role] + ". Доступ определяется серверными правилами безопасности.";
  show("logout", true);
  show("auth-view", false); show("access-view", false); show("app-view", true);
  show("admin-tab", data.role === "admin");
  show("student-import-panel", canEditRoster(data.role));
  show("prevention-form-wrap", canWorkPrevention(data.role));
  show("testing-tab", canViewTesting(data.role));
  show("routes-tab", canWorkPrevention(data.role));
  show("prevention-program-tab", canAccessPreventionProgram(data.role));
  show("prevention-hours-tab", true);
  show("monthly-prevention-reports-tab", true);
  await loadBaseData();
  applyRequestedWorkspaceTab();
  return true;
}

async function loadBaseData() {
  const [gRes, dRes] = await Promise.all([
    db.schema("okpt").from("study_groups")
      .select("id,code,department_id,specialty,course,funding,class_leader_id,class_leader_name,summary_total,roster_total,roster_gap,minors,adults")
      .eq("is_active", true).order("code"),
    db.schema("okpt").from("departments").select("id,code,name").order("name")
  ]);
  if (gRes.error) throw gRes.error;
  if (dRes.error) throw dRes.error;
  groups = gRes.data || [];
  departments = dRes.data || [];
  if (!groups.length) {
    selectedGroup = null;
    renderGroupPicker();
    return;
  }
  const old = selectedGroup?.id;
  selectedGroup = groups.find((g) => g.id === old) || groups[0];
  renderGroupPicker();
  await loadSelectedGroup();
  if (profile.role === "admin") {
    await loadAdminData();
    await loadStaffDirectory();
  }
}

async function loadSelectedGroup() {
  if (!selectedGroup) return;
  const groupId = selectedGroup.id;
  setMessage("app-message", "");
  try {
    const [sRes,cRes,pRes,spRes,evRes] = await Promise.all([
      db.schema("okpt").from("students").select("id,group_id,full_name,age_status,is_active")
        .eq("group_id", groupId).eq("is_active", true).order("full_name"),
      db.schema("okpt").from("student_categories").select("id,student_id,category_code,source_label,source_date,valid_from,valid_until,is_verified,created_at")
        .order("category_code"),
      db.schema("okpt").from("group_education_plans").select("group_id,plan_data,created_by,updated_by,updated_at")
        .eq("group_id", groupId).maybeSingle(),
      db.schema("okpt").from("group_social_passports").select("metric_code,metric_value,source_label,source_date,period_start,period_end")
        .eq("group_id", groupId).order("metric_code"),
      db.schema("okpt").from("calendar_events").select("id,title,description,starts_at,ends_at,scope,group_id")
        .eq("group_id", groupId).order("starts_at")
    ]);
    if (sRes.error) throw sRes.error;
    if (cRes.error && !String(cRes.error.message).includes("permission")) throw cRes.error;
    students = sRes.data || [];
    const studentIds = new Set(students.map((s) => s.id));
    categories = (cRes.data || []).filter((c) => studentIds.has(c.student_id));
    passport = spRes.error ? [] : (spRes.data || []);
    workspacePlan = pRes.data?.plan_data?.plan || {};
    events = pRes.data?.plan_data?.events || [];
    // The college calendar is separate; merge relevant group events into the working report list.
    for (const e of (evRes.data || [])) {
      if (!events.some((x) => x.calendarEventId === e.id)) {
        events.push({
          calendarEventId:e.id, title:e.title, kind:"Календарное мероприятие",
          date:String(e.starts_at || "").slice(0,10), result:e.description || "",
          source:"calendar"
        });
      }
    }
    await loadPrevention();
    await loadTesting();
    await loadRoutes();
    await loadPreventionProgramPlans();
    await loadPreventionMonthlyWorkspace();
    renderTab();
  } catch (error) {
    setMessage("app-message", error.message || "Не удалось загрузить данные группы.", true);
  }
}

async function loadPrevention() {
  preventionCases = [];
  preventionActions = [];
  if (!canWorkPrevention(profileRole())) return;
  let caseResult;
  if(isDesktopLocal){
    caseResult=await db.schema("okpt").from("prevention_cases").select("*").order("opened_on",{ascending:false});
    if(!caseResult.error){
      const currentStudentIds=new Set(students.map(student=>student.id));
      caseResult.data=(caseResult.data||[]).filter(item=>item.group_id===selectedGroup.id||currentStudentIds.has(item.student_id));
    }
  }else{
    caseResult=await db.schema("okpt").from("prevention_cases").select("*")
      .eq("group_id",selectedGroup.id).order("opened_on",{ascending:false});
  }
  if(caseResult.error){
    if(caseResult.error.code!=="42501")throw caseResult.error;
    return;
  }
  preventionCases=caseResult.data||[];
  if(!preventionCases.length)return;
  const caseIds=preventionCases.map(item=>item.id);
  const actionQuery=db.schema("okpt").from("prevention_actions").select("*");
  const aRes=isDesktopLocal
    ?await actionQuery.in("case_id",caseIds).order("action_date",{ascending:false})
    :await actionQuery.eq("group_id",selectedGroup.id).in("case_id",caseIds).order("action_date",{ascending:false});
  if(aRes.error&&aRes.error.code!=="42501")throw aRes.error;
  preventionActions=aRes.data||[];
}

async function loadTesting() {
  testSessions = [];
  testIndicators = [];
  if (!canViewTesting(profileRole()) || !selectedGroup) return;
  const {data,error} = await db.schema("okpt").from("test_monitoring_sessions").select("*")
    .eq("group_id",selectedGroup.id).order("test_date",{ascending:false});
  if (error) throw error;
  testSessions = data || [];
  if (!testSessions.length) return;
  const sessionIds = testSessions.map((x)=>x.id);
  const indicatorsResult = await db.schema("okpt").from("test_monitoring_indicators").select("*")
    .eq("group_id",selectedGroup.id).in("session_id",sessionIds).order("indicator_name");
  if (indicatorsResult.error) throw indicatorsResult.error;
  testIndicators = indicatorsResult.data || [];
}

function renderTesting() {
  if (!canViewTesting(profileRole())) {
    $("testing-summary").innerHTML = '<div class="empty">Сводные результаты доступны администратору и уполномоченным специалистам. Классный руководитель видит данные только назначенной группы.</div>';
    $("test-sessions").innerHTML = "";
    show("test-session-form-wrap",false);
    return;
  }
  show("test-session-form-wrap",canManageTesting(profileRole()));
  const spt = testSessions.filter((x)=>x.test_kind==="spt");
  const mbos = testSessions.filter((x)=>x.test_kind==="mbos");
  const participants = testSessions.reduce((sum,x)=>sum+Number(x.participants_count||0),0);
  $("testing-summary").innerHTML = stat("Записей СПТ",spt.length,"обследования группы")+
    stat("Записей МБОС",mbos.length,"мониторинг среды")+
    stat("Участников",participants,"суммарно по волнам")+
    stat("Показателей",testIndicators.length,"внесено по обследованиям");
  if (!testSessions.length) {
    $("test-sessions").innerHTML = '<div class="empty">Для выбранной группы результаты обследований пока не внесены.</div>';
    return;
  }
  $("test-sessions").innerHTML = testSessions.map((s)=>{
    const metrics = testIndicators.filter((x)=>x.session_id===s.id);
    return '<article class="test-session-card"><div class="test-session-head"><div><span class="eyebrow dark">'+esc(testKindLabels[s.test_kind]||s.test_kind)+'</span><h4>'+esc(s.test_period||"Период не указан")+'</h4><span class="muted">Дата: '+esc(s.test_date)+' · Участие: '+fmt(s.participants_count)+' из '+fmt(s.eligible_count)+' ('+fmt(s.participation_pct)+'%)</span></div><span class="pill">'+fmt(metrics.length)+' показателей</span></div>'+
      (s.general_result?'<p>'+esc(s.general_result)+'</p>':"")+
      (s.source_reference?'<p class="muted">Источник: '+esc(s.source_reference)+'</p>':"")+
      '<div class="test-indicator-list">'+(metrics.map((m)=>'<div class="test-indicator"><div><strong>'+esc(m.indicator_name)+'</strong><small>'+esc(m.comment||"")+'</small></div><div>'+esc(m.indicator_value===null?"—":m.indicator_value)+' '+esc(m.indicator_unit||"")+'</div><div><span class="level-tag '+esc(m.result_level)+'">'+esc(testLevelLabels[m.result_level]||m.result_level)+'</span></div><div class="muted">Участников показателя: '+fmt(m.respondents_count)+'</div></div>').join("")||'<p class="muted">Детализация по индикаторам ещё не добавлена.</p>')+'</div>'+
      (canManageTesting(profileRole())?'<form class="event-form test-indicator-form" data-session-id="'+s.id+'"><h4>Добавить показатель</h4><div class="form-grid"><div><label>Показатель / шкала</label><input name="indicator_name" required></div><div><label>Значение</label><input name="indicator_value" type="number" step="0.01"></div><div><label>Единица измерения</label><input name="indicator_unit" placeholder="%, баллы, человек"></div><div><label>Уровень</label><select name="result_level"><option value="not_set">Не указан</option><option value="favorable">Благоприятный</option><option value="attention">Требует внимания</option><option value="risk">Зона риска</option></select></div><div><label>Число ответивших</label><input name="respondents_count" type="number" min="0" value="'+fmt(s.participants_count)+'"></div><div><label>Комментарий</label><input name="comment"></div></div><div class="toolbar"><button type="submit" class="btn secondary">Сохранить показатель</button></div></form>':"")+
      '</article>';
  }).join("");
}

async function loadRoutes() {
  preventionRoutes=[];
  preventionRouteSteps=[];
  if(!canWorkPrevention(profileRole())||!selectedGroup)return;
  const caseIds=preventionCases.map(item=>item.id);
  let result;
  if(isDesktopLocal&&caseIds.length){
    result=await db.schema("okpt").from("prevention_routes").select("*")
      .in("case_id",caseIds).order("start_on",{ascending:false});
  }else{
    result=await db.schema("okpt").from("prevention_routes").select("*")
      .eq("group_id",selectedGroup.id).order("start_on",{ascending:false});
  }
  if(result.error){
    if(result.error.code!=="42501")throw result.error;
    return;
  }
  preventionRoutes=result.data||[];
  if(!preventionRoutes.length)return;
  const routeIds=preventionRoutes.map(item=>item.id);
  const stepsQuery=db.schema("okpt").from("prevention_route_steps").select("*");
  const stepsResult=isDesktopLocal
    ?await stepsQuery.in("route_id",routeIds).order("step_no")
    :await stepsQuery.eq("group_id",selectedGroup.id).in("route_id",routeIds).order("step_no");
  if(stepsResult.error)throw stepsResult.error;
  preventionRouteSteps=stepsResult.data||[];
}

function addRouteStepRow() {
  const target = $("route-step-rows");
  if (!target) return;
  const row = document.createElement("div");
  row.className = "route-step-row";
  const stageOptions = Object.entries(routeStageLabels).map(([v,l])=>'<option value="'+v+'">'+esc(l)+'</option>').join("");
  row.innerHTML = '<div class="form-grid"><div><label>Этап</label><select data-stage-code>'+stageOptions+'</select></div>'+
    '<div><label>Срок выполнения</label><input data-due-on type="date"></div>'+
    '<div class="full"><label>Действие / мероприятие</label><input data-action-title required placeholder="Конкретное действие"></div>'+
    '<div><label>Ответственный</label><input data-responsible placeholder="Роль или должность"></div>'+
    '<div><label>Ожидаемый результат</label><input data-expected-result placeholder="Проверяемый результат"></div></div>';
  target.appendChild(row);
}

function renderRoutes() {
  if (!canWorkPrevention(profileRole())) {
    $("routes-list").innerHTML = '<div class="empty">Индивидуальные маршруты доступны социальному педагогу, педагогу-психологу и классному руководителю назначенной группы. Администратор видит только агрегированные показатели.</div>';
    show("route-form-wrap",false);
    return;
  }
  const routeFormVisible = preventionCases.length > 0;
  show("route-form-wrap",routeFormVisible);
  $("route-case").innerHTML = preventionCases.map((c)=>'<option value="'+c.id+'">'+esc(fullStudentName(c.student_id))+' · '+esc(preventionLabels[c.category_code]||c.category_code)+' · '+esc(statusLabels[c.status]||c.status)+'</option>').join("");
  if (!preventionRoutes.length) {
    $("routes-list").innerHTML = '<div class="empty">'+(routeFormVisible?"По выбранной группе маршруты ещё не разработаны.":"Сначала создай карточку профилактического сопровождения, затем можно будет разработать маршрут.")+'</div>';
    return;
  }
  $("routes-list").innerHTML = preventionRoutes.map((r)=>{
    const steps = preventionRouteSteps.filter((x)=>x.route_id===r.id);
    const complete = steps.filter((x)=>x.status==="completed").length;
    const caseRecord = preventionCases.find((x)=>x.id===r.case_id);
    return '<article class="route-card"><div class="route-card-head"><div><span class="eyebrow dark">Маршрут сопровождения</span><h4>'+esc(r.title)+'</h4><span class="muted">'+esc(fullStudentName(caseRecord?.student_id))+' · '+esc(r.start_on)+' · пересмотр: '+esc(r.review_due||"не назначен")+'</span></div><span class="pill">'+fmt(complete)+' / '+fmt(steps.length)+' этапов</span></div>'+
      (r.target?'<p><b>Цель:</b> '+esc(r.target)+'</p>':"")+(r.basis?'<p><b>Основание:</b> '+esc(r.basis)+'</p>':"")+
      '<div class="route-steps-list">'+steps.map((s)=>'<div class="route-step"><div class="route-step-number">'+fmt(s.step_no)+'</div><div><strong>'+esc(routeStageLabels[s.stage_code]||s.stage_code)+'</strong><small>'+esc(s.action_title)+'</small></div><div><strong>'+esc(s.responsible||"Ответственный не указан")+'</strong><small>Срок: '+esc(s.due_on||"не назначен")+'</small><small>Результат: '+esc(s.expected_result||"не указан")+'</small></div><div><select data-route-step-status="'+s.id+'">'+Object.entries(routeStepStatusLabels).map(([v,l])=>'<option value="'+v+'" '+(s.status===v?"selected":"")+'>'+l+'</option>').join("")+'</select><button type="button" class="mini-button" data-save-route-step="'+s.id+'">Сохранить статус</button></div></div>').join("")+'</div></article>';
  }).join("");
}


const preventionProgramTemplates = [
  {
    code:"adaptation",
    title:"Адаптация первокурсников и чувство принадлежности",
    description:"Профилактика изоляции и дезадаптации через безопасное включение в жизнь группы, понятные правила и доступную помощь.",
    level:"universal",context:"adaptation",
    target:"Первокурсники; обучающиеся, испытывающие трудности адаптации",
    need:"Потребность в принятии, ориентации в правилах колледжа, поддержке при переходе на новый этап обучения.",
    risks:"Неопределённость, разрыв прежних социальных связей, трудности общения, страх ошибки, отсутствие понятного маршрута помощи.",
    protection:"Наставничество, доброжелательный куратор, студенческое самоуправление, доступные консультации, включённость в общие дела.",
    activity:"Программа адаптации «Я — часть колледжа»",
    content:"Провести стартовую диагностику адаптации в допустимой и добровольной форме; организовать знакомство с правилами и службами помощи; закрепить наставников; проводить короткие групповые встречи в первые 8–10 недель; отслеживать климат и посещаемость; корректировать поддержку по обратной связи.",
    format:"Адаптационная неделя, встречи с наставниками, командные задания, экскурсия по службам поддержки",
    roles:"Заместитель директора по воспитательной работе, педагог-организатор, куратор, педагог-психолог",
    partners:"Студенческое самоуправление, добровольческие объединения",
    result:"Обучающиеся знают, к кому обратиться, включены в жизнь группы и понимают правила безопасного взаимодействия.",
    indicator:"Охват адаптационной программой; участие в объединениях; обратная связь; динамика пропусков и обращений за поддержкой.",
    safety:"Не публиковать индивидуальные результаты опросов; при выраженном дистрессе предложить конфиденциальную консультацию."
  },
  {
    code:"attendance_academic",
    title:"Пропуски, учебные трудности и риск выпадения из обучения",
    description:"Раннее педагогическое реагирование на длительные пропуски, академическую неуспешность и потерю мотивации без карательной стигматизации.",
    level:"selective",context:"attendance_academic",
    target:"Обучающиеся с повторяющимися пропусками, резким снижением успеваемости или трудностями освоения программы",
    need:"Выяснить причины затруднений и восстановить доступ к обучению и поддержке.",
    risks:"Пробелы в знаниях, тревога перед оцениванием, конфликт, перегрузка, семейные или материальные обстоятельства, проблемы здоровья, транспортная недоступность.",
    protection:"Гибкий план наверстывания, контакт с куратором, тьюторская помощь, понятные требования, доступ к психологу и социальному педагогу.",
    activity:"Команда ранней поддержки посещаемости и учебной успешности",
    content:"Установить нейтральные критерии раннего сигнала; связаться с обучающимся уважительно и конфиденциально; уточнить барьеры; составить короткий план восстановления учебного маршрута; обеспечить консультации по предметам; при необходимости подключить социальную и психологическую поддержку; через 2–4 недели оценить динамику.",
    format:"Индивидуальная беседа, консультации по предметам, междисциплинарное совещание, план учебной поддержки",
    roles:"Куратор, заведующий отделением, социальный педагог, педагог-психолог",
    partners:"Педагогический коллектив, социальные службы при необходимости",
    result:"Снижены барьеры участия в обучении, восстановлена регулярность посещения, определены конкретные меры поддержки.",
    indicator:"Динамика посещаемости; выполнение индивидуального учебного плана; число восстановленных учебных контактов.",
    safety:"Не трактовать пропуски автоматически как нарушение дисциплины; проверять возможные семейные, медицинские и иные причины."
  },
  {
    code:"family_crisis",
    title:"Семейный кризис и дефицит поддержки",
    description:"Поддержка обучающихся при семейных конфликтах, разводе, утрате близкого, уходе за родственниками, небезопасной домашней обстановке.",
    level:"selective",context:"family_crisis",
    target:"Обучающиеся, сообщившие о семейном кризисе или нуждающиеся в дополнительной поддержке",
    need:"Безопасный контакт, эмоциональная поддержка, помощь в доступе к социальным и образовательным ресурсам.",
    risks:"Конфликт и насилие в семье, отсутствие устойчивого взрослого, чрезмерная ответственность за близких, утрата, разрыв отношений.",
    protection:"Доверенный специалист, безопасное место обращения, поддерживающие родственники или иные взрослые, социальная помощь.",
    activity:"Семейный кризис: конфиденциальное сопровождение и межведомственная помощь",
    content:"Предоставить возможность конфиденциально сообщить о потребности; выслушать без обвинений; оценить наличие непосредственной угрозы силами компетентных специалистов; согласовать безопасные меры поддержки; подключить социального педагога и профильные службы; не раскрывать сведения посторонним.",
    format:"Консультация, индивидуальный план поддержки, межведомственное взаимодействие, доступ к службам помощи",
    roles:"Социальный педагог, педагог-психолог, заместитель директора",
    partners:"Органы опеки и попечительства, КДНиЗП, учреждения социальной защиты — по основаниям и в пределах полномочий",
    result:"Обучающийся знает доступный маршрут помощи; снижены препятствия для обучения и безопасности.",
    indicator:"Своевременность обращения; выполнение согласованных мер; доступность безопасного взрослого и служб помощи.",
    safety:"При подозрении на насилие не инициировать контакт с предполагаемым причинителем вреда как стандартную меру; действовать по установленному алгоритму защиты."
  },
  {
    code:"economic_housing",
    title:"Материальные трудности и нестабильность проживания",
    description:"Профилактика исключения из образовательной среды из-за бедности, нехватки питания, жилья, одежды, проезда или средств связи.",
    level:"selective",context:"economic_housing",
    target:"Обучающиеся, испытывающие материальные трудности, проживающие отдельно или нуждающиеся в социальной поддержке",
    need:"Получить доступ к базовым ресурсам и сохранить непрерывность обучения.",
    risks:"Долги, отсутствие стабильного жилья, трудности с питанием и проездом, необходимость работать вместо учёбы, отсутствие устройств и интернета.",
    protection:"Социальные выплаты и льготы, материальная помощь, общежитие, наставничество, доступ к питанию и цифровым ресурсам.",
    activity:"Социальный навигатор: помощь и сохранение образовательного маршрута",
    content:"Организовать конфиденциальную оценку потребностей; разъяснить доступные меры поддержки; помочь собрать документы; при наличии оснований направить в профильные службы; согласовать временные решения по учебному графику в рамках правил колледжа.",
    format:"Консультационный пункт, индивидуальная социальная навигация, информационные встречи",
    roles:"Социальный педагог, куратор, заведующий отделением",
    partners:"Социальная защита, органы местного самоуправления, благотворительные и добровольческие организации",
    result:"Обучающийся информирован о мерах поддержки и может продолжать обучение без вынужденного выпадения из процесса.",
    indicator:"Число обращений и завершённых маршрутов помощи; обеспечение необходимой поддержки; сохранение контингента.",
    safety:"Не раскрывать материальное положение или социальный статус в группе; не использовать бедность как характеристику личности."
  },
  {
    code:"bullying_conflict",
    title:"Травля, конфликты и отвержение в коллективе",
    description:"Системная работа со всеми участниками ситуации: пострадавшим, инициаторами, свидетелями и групповой средой.",
    level:"selective",context:"bullying_conflict",
    target:"Группы с конфликтами, эпизодами травли, исключения из общения или цифровой агрессии",
    need:"Прекратить причинение вреда, обеспечить безопасность и восстановить уважительные нормы взаимодействия.",
    risks:"Дисбаланс сил, групповое давление, стигматизация отличий, отсутствие безопасного канала жалобы, безнаказанность агрессии.",
    protection:"Доступный взрослый, правила против травли, доверительный климат, поддержка сверстников, последовательное реагирование.",
    activity:"Программа безопасной группы: профилактика травли и восстановление климата",
    content:"Фиксировать сообщения о травле по принятому порядку; отдельно обеспечить поддержку пострадавшему; прекратить угрозы и повторное причинение вреда; работать с инициаторами и свидетелями раздельно; обучить группу обращению за помощью; использовать восстановительные практики только при добровольности и безопасности всех сторон.",
    format:"Классные часы, индивидуальные консультации, групповые занятия, соглашение о безопасном взаимодействии",
    roles:"Куратор, педагог-психолог, социальный педагог, администрация",
    partners:"Комиссия по урегулированию споров, родители / законные представители несовершеннолетних по основаниям",
    result:"Снижается повторяемость травли, повышается чувство безопасности и доступность помощи.",
    indicator:"Повторные обращения; сроки реагирования; оценка психологической безопасности группы; выполнение мер защиты.",
    safety:"Не проводить очную «примирительную встречу» при сохраняющейся угрозе, принуждении или существенном неравенстве сил."
  },
  {
    code:"online_harms",
    title:"Цифровые угрозы, манипуляции и онлайн-риски",
    description:"Формирование цифровой безопасности и навыков обращения за помощью при кибербуллинге, шантаже, мошенничестве и манипуляциях.",
    level:"universal",context:"online_harms",
    target:"Все обучающиеся; адресно — участники ситуаций кибербуллинга, обмана, шантажа или давления в сети",
    need:"Уметь распознавать опасное взаимодействие, сохранять личные границы и обращаться за поддержкой.",
    risks:"Недостаток цифровой грамотности, давление сверстников, анонимность агрессора, стыд и страх наказания, утечка личных данных.",
    protection:"Настройки приватности, критическая оценка источников, безопасные взрослые, цифровая гигиена, понятный алгоритм обращения.",
    activity:"Цифровая безопасность и противодействие онлайн-манипуляциям",
    content:"Разобрать типовые сценарии мошенничества, кибербуллинга, шантажа и манипуляций без демонстрации опасного контента; отработать безопасные настройки приватности; обсудить, как прекратить контакт и сообщить о проблеме; дать памятку с каналами помощи.",
    format:"Практикум, разбор учебных кейсов, интерактивная лекция, памятка",
    roles:"Педагог-организатор, педагог-психолог, преподаватель информатики / ОБЗР",
    partners:"Специалисты по информационной безопасности, правоохранительные органы — в просветительском формате",
    result:"Обучающиеся знают базовые правила цифровой безопасности и способы обращения за помощью.",
    indicator:"Охват практикумом; результаты ситуационных заданий; осведомлённость о каналах сообщения.",
    safety:"Не собирать пароли и доступы, не требовать демонстрации личной переписки и не проводить скрытый мониторинг личных аккаунтов."
  },
  {
    code:"substance_use",
    title:"Профилактика употребления психоактивных веществ",
    description:"Ненаказывающая профилактика, развитие навыков отказа, информированность о последствиях и доступность квалифицированной помощи.",
    level:"universal",context:"substance_use",
    target:"Все обучающиеся; адресно — обучающиеся, которым требуется консультация или направление к профильному специалисту",
    need:"Получить достоверную информацию, укрепить навыки безопасного выбора и при необходимости своевременно обратиться за медицинской помощью.",
    risks:"Давление сверстников, стресс, доступность веществ, семейные модели употребления, низкая информированность, трудности саморегуляции.",
    protection:"Поддерживающая среда, навыки отказа, занятия спортом и творчеством, доверительный контакт, доступ к медицинской помощи.",
    activity:"Профилактика ПАВ: информированный выбор и навыки отказа",
    content:"Использовать проверенные возрастные материалы; обсуждать влияние ПАВ без запугивания и стигматизации; тренировать способы отказа и выхода из давления; информировать о конфиденциальной помощи; результаты СПТ анализировать только в пределах компетенций специалистов и установленной процедуры.",
    format:"Интерактивная встреча, тренинг навыков отказа, консультация, тематическая неделя",
    roles:"Педагог-психолог, социальный педагог, куратор, медицинский работник",
    partners:"Медицинские организации, профильные службы профилактики",
    result:"Повышена информированность, сформированы навыки обращения за помощью, при необходимости обеспечена маршрутизация.",
    indicator:"Охват; выполнение ситуационных заданий; число добровольных обращений и завершённых направлений.",
    safety:"СПТ не является диагнозом и не заменяет клиническую оценку; персональные результаты не выводить в групповые отчёты."
  },
  {
    code:"behavioral_addictions",
    title:"Профилактика азартных игр и проблемного цифрового поведения",
    description:"Поддержка саморегуляции, финансовой грамотности и здорового цифрового баланса.",
    level:"universal",context:"behavioral_addictions",
    target:"Все обучающиеся; адресно — те, кто сообщает о потере контроля над игровым, азартным или онлайн-поведением",
    need:"Восстановить баланс времени, финансов и повседневных обязанностей; получить помощь при потере контроля.",
    risks:"Стресс, социальная изоляция, доступность азартных механик, импульсивные траты, отсутствие альтернатив досугу.",
    protection:"Навыки саморегуляции, критическая оценка рекламы, финансовая грамотность, спорт, творчество, живое общение.",
    activity:"Цифровой баланс и финансовая самозащита",
    content:"Провести практикум о механизмах удержания внимания, азартных механиках, микроплатежах и финансовых рисках; обсудить личные цифровые границы; предложить альтернативные формы досуга; обеспечить конфиденциальное обращение к специалисту.",
    format:"Практикум, дискуссия, челлендж цифрового баланса, консультация",
    roles:"Педагог-психолог, куратор, педагог-организатор",
    partners:"Специалисты по финансовой грамотности и профильные службы",
    result:"Обучающиеся распознают рискованные механики и знают способы ограничить вредное поведение.",
    indicator:"Охват; самооценка навыков саморегуляции; участие в альтернативных активностях; обращения за поддержкой.",
    safety:"Не ставить диагноз по времени в сети или увлечению играми; адресную помощь предлагать по ситуации и добровольному запросу."
  },
  {
    code:"emotional_crisis",
    title:"Эмоциональный кризис и психологический дистресс",
    description:"Повышение доступности помощи, раннее обращение и создание безопасного пространства для разговора.",
    level:"selective",context:"emotional_crisis",
    target:"Обучающиеся, переживающие утрату, тревогу, сильный стресс, резкие жизненные изменения или эмоциональные трудности",
    need:"Быть услышанным, получить безопасную первичную поддержку и при необходимости профессиональную помощь.",
    risks:"Накопленный стресс, одиночество, семейные конфликты, насилие, травматические события, отсутствие поддержки.",
    protection:"Доверенный специалист, психологическая служба, поддерживающие отношения, понятный маршрут помощи, навыки обращения за поддержкой.",
    activity:"Открытая психологическая помощь и навыки обращения за поддержкой",
    content:"Обеспечить доступные часы психолога; обучить сотрудников корректному первичному реагированию и перенаправлению; проводить занятия по эмоциональной грамотности и стресс-менеджменту; объяснить, что обращение за помощью не является дисциплинарным проступком.",
    format:"Консультации, тематические занятия, группы психологической грамотности, информационная кампания",
    roles:"Педагог-психолог, социальный педагог, заместитель директора",
    partners:"ППМС-службы и медицинские организации по показаниям и с соблюдением компетенций",
    result:"Увеличена доступность своевременной психологической поддержки и снижены барьеры обращения.",
    indicator:"Доступность консультаций; сроки ожидания; информированность о службе; выполнение рекомендаций.",
    safety:"Педагогические мероприятия не заменяют профессиональную диагностику и лечение; не требовать публичного раскрытия личного опыта."
  },
  {
    code:"self_harm_concern",
    title:"Реагирование на признаки саморазрушительного и суицидального риска",
    description:"Безопасный порядок передачи сигнала, профессиональная оценка и непрерывность поддержки.",
    level:"indicated",context:"self_harm_concern",
    target:"Только случаи, в которых поступили конкретные тревожные сигналы; индивидуальное сопровождение — в закрытом маршруте",
    need:"Немедленно обеспечить безопасность и организовать оценку состояния компетентными специалистами.",
    risks:"Острый кризис, насилие, утрата, выраженная безнадёжность, изоляция, отсутствие доступной помощи.",
    protection:"Надёжный взрослый, доступ к специалисту, безопасная среда, своевременная медицинская и кризисная помощь.",
    activity:"Алгоритм защиты и маршрутизации при признаках самоповреждения / суицидального риска",
    content:"Утвердить локальный алгоритм действий; определить ответственных и контакты экстренной помощи; обучить сотрудников спокойно выслушать, не спорить и не обещать абсолютную тайну; обеспечить немедленную передачу информации ответственному специалисту; при непосредственной угрозе не оставлять человека без безопасного сопровождения и вызвать экстренную помощь согласно локальному порядку.",
    format:"Инструктаж сотрудников, алгоритм реагирования, индивидуальная профессиональная оценка, маршрутизация",
    roles:"Педагог-психолог, администрация, социальный педагог, ответственный за безопасность",
    partners:"Экстренные службы, медицинские организации, кризисные службы",
    result:"Сигналы не остаются без реакции; определены ответственные, безопасный контакт и дальнейшая помощь.",
    indicator:"Время от сигнала до передачи ответственному; наличие актуального алгоритма; выполнение мер безопасности.",
    safety:"Не проводить групповое обсуждение случая; не обещать конфиденциальность при непосредственной угрозе жизни; не поручать оценку риска неподготовленному сотруднику."
  },
  {
    code:"aggression_violence",
    title:"Профилактика агрессии, насилия и угроз безопасности",
    description:"Снижение конфликтности, обучение саморегуляции и защита всех участников образовательного процесса.",
    level:"selective",context:"aggression_violence",
    target:"Группы с повторяющимися конфликтами; участники инцидентов и свидетели — с раздельной поддержкой по потребностям",
    need:"Прекратить насилие, восстановить безопасность и освоить ненасильственные способы разрешения конфликтов.",
    risks:"Эскалация конфликтов, унижение, групповое давление, импульсивность, нормализация насилия.",
    protection:"Чёткие правила, навыки саморегуляции, доверенный взрослый, быстрая реакция, безопасные пространства.",
    activity:"Ненасильственное общение и управление конфликтом",
    content:"Обучать распознаванию эскалации, паузе, саморегуляции и конструктивной коммуникации; определить порядок сообщения об угрозах; отдельно поддерживать пострадавших; применять дисциплинарные и восстановительные меры в соответствии с локальными актами, не заменяя ими защиту пострадавшего.",
    format:"Тренинг, разбор ситуационных кейсов, индивидуальные беседы, работа с климатом группы",
    roles:"Педагог-психолог, куратор, социальный педагог, администрация",
    partners:"Комиссия по урегулированию споров, профильные службы при необходимости",
    result:"Сокращены повторные инциденты и повышена безопасность общения.",
    indicator:"Число повторных инцидентов; сроки реагирования; оценка безопасности группы; выполнение мер защиты.",
    safety:"При непосредственной угрозе приоритет — прекращение опасной ситуации и защита людей, а не медиация."
  },
  {
    code:"destructive_influence",
    title:"Профилактика манипулятивного вовлечения и деструктивного влияния",
    description:"Развитие критического мышления, чувства принадлежности и устойчивости к давлению, принуждению и вовлечению в опасные группы.",
    level:"universal",context:"destructive_influence",
    target:"Все обучающиеся; адресно — те, кто столкнулся с давлением, угрозами, принуждением или манипулятивным вовлечением",
    need:"Распознавать манипуляции, безопасно отказываться от принуждения и обращаться за поддержкой.",
    risks:"Поиск принадлежности и признания, социальная изоляция, давление сверстников, обещание статуса или быстрых денег, угрозы.",
    protection:"Позитивная идентичность, поддерживающее сообщество, критическое мышление, доверенные взрослые, добровольческая и проектная деятельность.",
    activity:"Критическое мышление, безопасная принадлежность и устойчивость к манипуляциям",
    content:"Разбирать учебные сценарии манипуляции, давления и вербовки; развивать медиаграмотность и навыки проверки информации; создавать позитивные формы принадлежности и самореализации; определить конфиденциальный канал сообщения о принуждении и угрозах.",
    format:"Интерактивный семинар, дебаты, медиапрактикум, проектная и добровольческая деятельность",
    roles:"Педагог-организатор, педагог-психолог, социальный педагог, куратор",
    partners:"Молодёжные объединения, центры профилактики, правоохранительные и социальные службы в пределах полномочий",
    result:"У обучающихся развиты навыки распознавания манипуляции и доступен безопасный способ попросить о помощи.",
    indicator:"Охват; результаты ситуационных заданий; число своевременно обработанных сообщений; участие в созидательных проектах.",
    safety:"Не приравнивать взгляды, стиль, символику или принадлежность к субкультуре к доказательству опасности; оценивать конкретные действия и достоверные угрозы."
  },
  {
    code:"legal_difficulties",
    title:"Профилактика правонарушений и восстановление правового маршрута",
    description:"Правовое просвещение и поддержка обучающихся, столкнувшихся с правовыми трудностями или профилактическим учётом.",
    level:"selective",context:"legal_difficulties",
    target:"Обучающиеся, которым требуется правовая консультация или помощь в восстановлении образовательного и социального маршрута",
    need:"Понять права и обязанности, получить юридически корректную помощь и снизить повторяемость нарушений.",
    risks:"Правовая неосведомлённость, давление окружения, конфликт, исключение из позитивной деятельности, отсутствие сопровождения.",
    protection:"Доступная правовая помощь, наставник, обучение, занятость, социально значимая деятельность.",
    activity:"Правовая грамотность и индивидуальная социальная навигация",
    content:"Проводить практические занятия о правах, обязанностях и последствиях поступков; организовать доступ к консультациям; при наличии оснований координировать сопровождение с уполномоченными субъектами профилактики; согласовать меры сохранения обучения и позитивной занятости.",
    format:"Правовой практикум, консультация, индивидуальный план поддержки, наставничество",
    roles:"Социальный педагог, куратор, заместитель директора",
    partners:"КДНиЗП, ПДН, органы опеки, юридические службы — по законным основаниям",
    result:"Обучающийся понимает правовой маршрут и получает поддержку для продолжения обучения и социальной адаптации.",
    indicator:"Охват правовым просвещением; выполнение согласованных шагов; динамика повторных нарушений в агрегированном виде.",
    safety:"Не раскрывать сведения о профилактическом учёте широкому кругу сотрудников и обучающихся; учитывать возраст и правовой статус."
  },
  {
    code:"social_isolation",
    title:"Профилактика одиночества, изоляции и дискриминации",
    description:"Развитие принимающей среды, равного участия и связей поддержки.",
    level:"universal",context:"social_isolation",
    target:"Все группы; адресно — обучающиеся, сообщающие об одиночестве, исключении, дискриминации или трудностях общения",
    need:"Безопасное включение в коллектив и доступ к поддерживающим отношениям.",
    risks:"Отвержение, предубеждения, стигматизация, отсутствие друзей, языковые и коммуникационные барьеры.",
    protection:"Доступные объединения, наставничество, взаимопомощь, поддерживающий куратор, разнообразие форм участия.",
    activity:"Колледж без барьеров: взаимопомощь и культура принятия",
    content:"Проводить проекты кооперации и взаимопомощи; организовать наставничество; обеспечить несколько форм участия — очную, проектную, творческую, спортивную; реагировать на дискриминационные высказывания; регулярно собирать обратную связь о климате.",
    format:"Командные проекты, клубы по интересам, волонтёрство, наставнические пары, групповые встречи",
    roles:"Педагог-организатор, куратор, педагог-психолог, студенческий актив",
    partners:"Молодёжные и добровольческие объединения, учреждения культуры и спорта",
    result:"Повышены чувство принадлежности, доступность участия и взаимная поддержка.",
    indicator:"Участие в объединениях; оценка климата; число инициатив взаимопомощи; повторные сообщения об исключении.",
    safety:"Не принуждать обучающегося к публичному рассказу о личной ситуации и не выделять его как «проблемного»."
  },
  {
    code:"special_support_needs",
    title:"Инклюзивная поддержка и специальные образовательные условия",
    description:"Снижение риска исключения и конфликтов через доступную среду и своевременную поддержку индивидуальных потребностей.",
    level:"universal",context:"special_support_needs",
    target:"Обучающиеся, которым необходимы специальные условия, адаптация среды или дополнительные образовательные ресурсы",
    need:"Обеспечить реальное участие, безопасность и равный доступ к обучению и внеучебной жизни.",
    risks:"Недоступная инфраструктура, непонимание особенностей коммуникации, дискриминация, перегрузка, барьеры в оценивании.",
    protection:"Разумная адаптация, согласование потребностей, доступная среда, подготовленные сотрудники, поддерживающее сообщество.",
    activity:"Доступная образовательная среда и профилактика стигматизации",
    content:"Проверить доступность учебных и внеучебных пространств; согласовать необходимые адаптации в пределах полномочий; обучить сотрудников уважительной коммуникации; включить обучающихся в общие активности с учётом индивидуальных потребностей.",
    format:"Аудит доступности, консультации, методические встречи, адаптация мероприятий",
    roles:"Администрация, педагог-психолог, социальный педагог, преподаватели",
    partners:"Профильные центры сопровождения и организации социальной поддержки",
    result:"Снижены организационные барьеры и повышено безопасное участие обучающихся.",
    indicator:"Выполненные меры доступности; обратная связь; участие в мероприятиях; число устранённых барьеров.",
    safety:"Не раскрывать диагнозы и медицинские сведения в общем плане; фиксировать только необходимые условия и меры поддержки."
  },
  {
    code:"trauma_loss",
    title:"Поддержка после утраты, травматического события или резкого жизненного изменения",
    description:"Создание предсказуемого, бережного образовательного пространства без принуждения к раскрытию личного опыта.",
    level:"selective",context:"trauma_loss",
    target:"Обучающиеся, пережившие утрату, чрезвычайное событие, перемены в семье или иной тяжёлый жизненный опыт",
    need:"Восстановить чувство безопасности, получить гибкую учебную и эмоциональную поддержку.",
    risks:"Острое переживание, нарушение привычного уклада, изоляция, стигматизация, перегрузка.",
    protection:"Стабильный распорядок, поддерживающий специалист, понятные договорённости, гибкость в пределах правил, профессиональная помощь.",
    activity:"Бережное сопровождение в период жизненного кризиса",
    content:"Согласовать с обучающимся безопасный объём информации для кураторов; обеспечить контакт с психологом; определить временные учебные послабления в рамках локальных актов; отслеживать потребность в дальнейшей помощи; избегать публичных обсуждений.",
    format:"Индивидуальная консультация, согласованный учебный план поддержки, информирование педагогов по принципу необходимого минимума",
    roles:"Педагог-психолог, куратор, социальный педагог, заведующий отделением",
    partners:"Медицинские и социальные службы при необходимости",
    result:"Обучающийся сохраняет доступ к обучению и имеет безопасный маршрут поддержки.",
    indicator:"Выполнение согласованных адаптаций; доступность консультаций; динамика посещаемости и обратной связи.",
    safety:"Не требовать повторного рассказа о травме и не проводить публичные групповые обсуждения конкретного случая."
  },
  {
    code:"coercion_exploitation",
    title:"Защита от принуждения, эксплуатации и нарушения личных границ",
    description:"Профилактика насилия, шантажа, эксплуатации и небезопасных отношений; понятный путь обращения за защитой.",
    level:"selective",context:"coercion_exploitation",
    target:"Все обучающиеся; адресно — лица, сообщившие о давлении, угрозах, шантаже или нарушении границ",
    need:"Обеспечить безопасность, поддержку без обвинения и доступ к специализированной помощи.",
    risks:"Зависимость от взрослого или партнёра, угрозы, манипуляция, изоляция, цифровой шантаж, материальная зависимость.",
    protection:"Доверенный специалист, безопасное обращение, знание личных границ, внешние службы защиты, поддержка сверстников.",
    activity:"Личные границы, безопасность и доступ к помощи",
    content:"Провести занятия о согласии, границах, принуждении и безопасном обращении за помощью; обозначить доверенные контакты и порядок передачи сообщений; при раскрытии конкретного случая действовать через уполномоченных специалистов и профильные службы.",
    format:"Интерактивные занятия, консультации, памятки, инструктаж сотрудников",
    roles:"Педагог-психолог, социальный педагог, администрация",
    partners:"Органы опеки, кризисные центры, правоохранительные и медицинские службы по основаниям",
    result:"Обучающиеся знают, как сообщить об угрозе и где получить поддержку; сотрудники знают порядок реагирования.",
    indicator:"Охват; осведомлённость о каналах помощи; своевременность передачи сообщений ответственным лицам.",
    safety:"Не проводить самостоятельное расследование и повторные подробные опросы; не обещать тайну при непосредственной угрозе безопасности."
  },
  {
    code:"transition_independent_living",
    title:"Переход к самостоятельной жизни и поддержка выпускников системы опеки",
    description:"Профилактика социальной изоляции и потери устойчивости через наставничество и доступ к жизненным ресурсам.",
    level:"selective",context:"transition_independent_living",
    target:"Обучающиеся, которым требуется поддержка при самостоятельном проживании или переходе к взрослой жизни",
    need:"Овладеть практическими навыками, получить понятные контакты социальных и правовых служб.",
    risks:"Недостаток устойчивого взрослого, жилищные и финансовые трудности, административные барьеры, одиночество.",
    protection:"Наставник, социальная навигация, поддерживающее окружение, развитие бытовых и финансовых навыков.",
    activity:"Навыки самостоятельной жизни и наставническая поддержка",
    content:"Проводить практические занятия по бюджету, документам, жилью, безопасному быту, трудоустройству и обращению в службы; предложить наставника; формировать персональную карту доступных ресурсов в отдельном защищённом сопровождении.",
    format:"Практикумы, наставничество, социальная навигация, встречи со специалистами",
    roles:"Социальный педагог, куратор, педагог-организатор",
    partners:"Органы опеки, социальная защита, центры занятости, юридические службы",
    result:"Обучающийся знает доступные ресурсы и увереннее решает практические задачи самостоятельной жизни.",
    indicator:"Освоенные практические навыки; завершённые обращения; наличие согласованного списка контактов и ресурсов.",
    safety:"Не публиковать сведения о статусе сиротства или опеки; учитывать совершеннолетие и согласие самого обучающегося."
  },
  {
    code:"migration_adaptation",
    title:"Переезд, миграция и культурно-языковая адаптация",
    description:"Поддержка при смене региона, языка, культурной среды или привычного социального окружения без стигматизации.",
    level:"selective",context:"migration_adaptation",
    target:"Обучающиеся, которым требуется помощь в освоении новой образовательной, языковой или культурной среды",
    need:"Понимать правила колледжа, успешно коммуницировать и чувствовать себя принятым.",
    risks:"Языковые барьеры, незнакомые правила, предубеждения, потеря социальных связей, сложности с документами.",
    protection:"Наставничество, доступная информация, взаимопомощь, уважительная среда, языковая поддержка.",
    activity:"Навигация в новой образовательной и культурной среде",
    content:"Подготовить понятную памятку по правилам и службам колледжа; предложить наставника; проводить межкультурные командные проекты; обеспечить корректную языковую и учебную поддержку; реагировать на дискриминацию.",
    format:"Наставничество, практикум, межкультурный проект, языковая поддержка",
    roles:"Куратор, педагог-организатор, преподаватели, социальный педагог",
    partners:"Молодёжные и культурные организации, службы социальной поддержки",
    result:"Снижены коммуникативные барьеры и повышена включённость в образовательную среду.",
    indicator:"Участие; обратная связь; устранённые барьеры; динамика посещаемости.",
    safety:"Не связывать происхождение, язык или национальную культуру с риском девиантного поведения."
  },
  {
    code:"positive_engagement",
    title:"Позитивная занятость, добровольчество и развитие потенциала",
    description:"Системная альтернатива изоляции и деструктивному влиянию через значимую деятельность, признание и участие.",
    level:"universal",context:"social_isolation",
    target:"Все обучающиеся; особенно те, кому важно найти безопасное сообщество и сферу самореализации",
    need:"Найти принимающее окружение, опыт успеха и социально одобряемые способы проявить инициативу.",
    risks:"Дефицит позитивной занятости, одиночество, отсутствие опыта успеха, давление группы, ощущение ненужности.",
    protection:"Студенческое самоуправление, волонтёрство, спорт, творчество, профессиональные пробы, наставничество.",
    activity:"Карта возможностей: клубы, волонтёрство, спорт и профессиональные проекты",
    content:"Составить доступный каталог объединений и проектов; провести ярмарку активности; предложить обучающимся пробные занятия; включить студентов в организацию событий и социально значимых дел; предусмотреть доступные роли для новичков и тех, кто пока не готов к публичности.",
    format:"Ярмарка объединений, волонтёрские проекты, спортивные и творческие секции, профессиональные пробы, наставничество",
    roles:"Педагог-организатор, кураторы, преподаватели, руководители объединений",
    partners:"Молодёжные центры, работодатели, учреждения культуры и спорта, добровольческие организации",
    result:"Увеличены доступные возможности позитивной занятости и участие в созидательных инициативах.",
    indicator:"Число действующих объединений; участие и повторное участие; количество студенческих инициатив; обратная связь.",
    safety:"Участие добровольное; не связывать отказ от активности с уровнем риска или характеристиками личности."
  },
  {
    code:"staff_training",
    title:"Подготовка сотрудников и единый алгоритм педагогического реагирования",
    description:"Повышение компетентности коллектива в раннем замечании затруднений, безопасной коммуникации и маршрутизации.",
    level:"universal",context:"other",
    target:"Педагогические и иные сотрудники, работающие с обучающимися",
    need:"Понимать границы своей роли, порядок реагирования и маршруты передачи информации.",
    risks:"Несогласованные действия, стигматизация, игнорирование сигналов, разглашение сведений, попытки неподготовленного психологического вмешательства.",
    protection:"Единый алгоритм, подготовленные ответственные лица, междисциплинарное взаимодействие, регулярные инструктажи.",
    activity:"Практикум для сотрудников «Замечать, поддерживать, передавать специалисту»",
    content:"Разобрать типовые ситуации: травля, эмоциональный кризис, угрозы безопасности, признаки принуждения, пропуски и семейные трудности; отработать спокойный первичный разговор; определить порядок документирования и передачи сведений; обновить контакты ответственных и внешних служб.",
    format:"Инструктаж, практикум на кейсах, методическое совещание, памятка и схема маршрутизации",
    roles:"Заместитель директора, педагог-психолог, социальный педагог, ответственный за безопасность",
    partners:"Профильные службы и специалисты системы профилактики",
    result:"Сотрудники действуют согласованно, знают границы компетенций и не оставляют сигналы без передачи ответственному.",
    indicator:"Охват инструктажами; результаты практических кейсов; актуальность локального алгоритма; своевременность передачи сигналов.",
    safety:"Педагог не устанавливает диагнозы и не проводит самостоятельную оценку клинического риска; приоритет — безопасность и передача компетентному специалисту."
  },
  {
    code:"family_partnership",
    title:"Психолого-педагогическое просвещение родителей и партнёрство с семьёй",
    description:"Поддержка семейного взаимодействия и укрепление ресурсов семьи в вопросах воспитания, общения и безопасности.",
    level:"universal",context:"family_crisis",
    target:"Родители и законные представители несовершеннолетних обучающихся; совершеннолетние обучающиеся — по их собственному запросу и согласию",
    need:"Повысить компетентность в вопросах возрастных изменений, коммуникации, цифровой безопасности и получения помощи.",
    risks:"Низкая информированность, конфликт поколений, трудности общения, недоверие к образовательной организации.",
    protection:"Партнёрский диалог, доступные консультации, уважение к автономии совершеннолетнего обучающегося, понятные контакты помощи.",
    activity:"Родительский лекторий и консультации по актуальным жизненным ситуациям",
    content:"Проводить тематические встречи о поддерживающей коммуникации, адаптации первокурсников, профилактике травли, ПАВ и цифровых угроз; информировать о службах поддержки; предлагать индивидуальные консультации по запросу; не обсуждать персональные случаи на общих собраниях.",
    format:"Родительские собрания, лекторий, памятки, консультации, встречи со специалистами",
    roles:"Социальный педагог, педагог-психолог, куратор, заместитель директора",
    partners:"Медицинские, социальные, правовые и молодёжные службы в пределах компетенции",
    result:"Повышена информированность семей и качество взаимодействия с колледжем.",
    indicator:"Охват и участие; запросы на консультации; обратная связь; наличие информированных контактов помощи.",
    safety:"Для совершеннолетних студентов не делать передачу информации родителям автоматической; соблюдать согласие и законные основания."
  },
  {
    code:"other",
    title:"Межведомственная координация и индивидуальная маршрутизация",
    description:"Универсальная связка специалистов и внешних партнёров для ситуаций, которые не укладываются в один тематический блок.",
    level:"selective",context:"other",
    target:"Обучающиеся и группы, для которых ресурсов колледжа недостаточно",
    need:"Согласовать помощь, не дублировать действия и обеспечить непрерывность сопровождения.",
    risks:"Фрагментарная помощь, потеря информации между службами, отсутствие ответственного координатора.",
    protection:"Единый контакт, согласованный план, межведомственные связи, понятная фиксация действий и сроков.",
    activity:"Координация помощи и маршрутизация к профильным службам",
    content:"Определить ответственное лицо; согласовать круг участников и необходимые сведения; получить требуемое согласие и соблюдать законные основания передачи данных; определить этапы, сроки и обратную связь; пересматривать план по результатам.",
    format:"Междисциплинарное совещание, консилиум, индивидуальный маршрут, контрольная встреча",
    roles:"Заместитель директора, социальный педагог, педагог-психолог, куратор",
    partners:"Субъекты системы профилактики и социальные / медицинские службы в пределах компетенции",
    result:"Помощь согласована, роли определены, обучающийся не остаётся без ответственного контакта.",
    indicator:"Своевременность маршрутизации; выполнение договорённостей; наличие ответственного и срока пересмотра.",
    safety:"Передавать только необходимый минимум сведений и документировать основания взаимодействия."
  }
];

async function loadPreventionProgramPlans() {
  preventionProgramPlans = [];
  if (!canAccessPreventionProgram(profileRole())) return;
  const {data,error} = await db.schema("okpt").from("prevention_program_plans").select("*")
    .order("updated_at",{ascending:false});
  if (error) {
    if (error.code !== "42501") throw error;
    return;
  }
  preventionProgramPlans = data || [];
  if (!preventionProgramPlans.some((p)=>p.id===selectedPreventionProgramPlanId)) {
    selectedPreventionProgramPlanId = preventionProgramPlans[0]?.id || null;
  }
  if (selectedPreventionProgramPlanId) await loadPreventionProgramItems();
  else preventionProgramItems = [];
}

async function loadPreventionProgramItems() {
  preventionProgramItems = [];
  preventionProgramItemStudents = [];
  preventionProgramStudents = [];
  if (!selectedPreventionProgramPlanId) return;
  const {data,error} = await db.schema("okpt").from("prevention_program_items").select("*")
    .eq("plan_id",selectedPreventionProgramPlanId).order("order_no").order("created_at");
  if (error) throw error;
  preventionProgramItems = data || [];
  const plan=preventionProgramPlans.find((p)=>p.id===selectedPreventionProgramPlanId);
  if(plan?.scope_type==="group" && canWorkPrevention(profileRole())) {
    const studentResult=await db.schema("okpt").from("students").select("id,group_id,full_name")
      .eq("group_id",plan.group_id).eq("is_active",true).order("full_name");
    if(studentResult.error)throw studentResult.error;
    preventionProgramStudents=studentResult.data||[];
    if(preventionProgramItems.length) {
      const linkResult=await db.schema("okpt").from("prevention_program_item_students")
        .select("id,item_id,group_id,student_id").in("item_id",preventionProgramItems.map((x)=>x.id));
      if(linkResult.error)throw linkResult.error;
      preventionProgramItemStudents=linkResult.data||[];
    }
  }
}

function activePreventionProgramPlan() {
  return preventionProgramPlans.find((p)=>p.id===selectedPreventionProgramPlanId)||null;
}
function selectedMultiValues(id) {
  const el=$(id);
  return el?Array.from(el.selectedOptions).map((o)=>o.value):[];
}
function groupsForPreventionPlan(plan) {
  if(!plan)return [];
  if(plan.scope_type==="group")return groups.filter((g)=>g.id===plan.group_id);
  if(plan.scope_type==="department")return groups.filter((g)=>g.department_id===plan.department_id);
  return groups.slice();
}
function fillPreventionProgramGroupChoices(plan,item=null) {
  const target=$("prevention-program-target-groups");
  const targetWrap=$("prevention-program-target-groups-wrap");
  const rpvGroups=$("prevention-program-rpv-groups");
  const students=$("prevention-program-students");
  const studentsWrap=$("prevention-program-students-wrap");
  if(!plan)return;
  const allowed=groupsForPreventionPlan(plan);
  const targetSelected=item?.target_group_ids||((plan.scope_type==="group")?[plan.group_id]:selectedMultiValues("prevention-program-target-groups"));
  if(target) {
    target.innerHTML=allowed.map((g)=>'<option value="'+esc(g.id)+'" '+(targetSelected.includes(g.id)?"selected":"")+'>'+esc(g.code)+' · '+esc(g.specialty||"")+'</option>').join("");
    target.disabled=plan.scope_type==="group";
  }
  show("prevention-program-target-groups-wrap",plan.scope_type!=="group");
  const rpvSelected=item?.rpv_basis?.sources?.map((x)=>x.group_id).filter(Boolean)
    || selectedMultiValues("prevention-program-rpv-groups");
  if(rpvGroups) {
    rpvGroups.innerHTML=allowed.map((g)=>'<option value="'+esc(g.id)+'" '+(rpvSelected.includes(g.id)?"selected":"")+'>'+esc(g.code)+' · '+esc(g.specialty||"")+'</option>').join("");
    if(!rpvSelected.length) {
      const defaults=plan.scope_type==="group"?[plan.group_id]:(targetSelected.length?targetSelected:(selectedGroup&&allowed.some((g)=>g.id===selectedGroup.id)?[selectedGroup.id]:(allowed[0]?[allowed[0].id]:[])));
      Array.from(rpvGroups.options).forEach((o)=>{o.selected=defaults.includes(o.value);});
    }
  }
  const canSelectPeople=plan.scope_type==="group" && canWorkPrevention(profileRole());
  show("prevention-program-students-wrap",canSelectPeople);
  if(students) {
    const chosen=item?preventionProgramItemStudents.filter((x)=>x.item_id===item.id).map((x)=>x.student_id):selectedMultiValues("prevention-program-students");
    students.innerHTML=preventionProgramStudents.map((student)=>
      '<option value="'+esc(student.id)+'" '+(chosen.includes(student.id)?"selected":"")+'>'+esc(student.full_name)+'</option>'
    ).join("");
    students.disabled=!canSelectPeople;
  }
}
async function loadPreventionProgramRpvOptions() {
  const plan=activePreventionProgramPlan();
  if(!plan)return;
  const selectedIds=selectedMultiValues("prevention-program-rpv-groups");
  const chosenGroups=groupsForPreventionPlan(plan).filter((g)=>selectedIds.includes(g.id));
  preventionProgramRpvOptions=[];
  preventionProgramRpvSources=[];
  $("prevention-program-rpv-outcomes").innerHTML="";
  if(!chosenGroups.length) {
    $("prevention-program-rpv-status").textContent="Выбери хотя бы одну группу/специальность.";
    return;
  }
  const uniquePrograms=new Map();
  chosenGroups.forEach((g)=>{
    const dept=departments.find((d)=>d.id===g.department_id);
    const key=(dept?.code||"")+"|"+(g.specialty||"");
    if(!uniquePrograms.has(key))uniquePrograms.set(key,{groups:[],department:dept,key});
    uniquePrograms.get(key).groups.push(g);
  });
  let savedPrograms=0,missingPrograms=0,variableCount=0,extraCount=0,invariantCount=0;
  for(const entry of uniquePrograms.values()) {
    if(!entry.department?.code||!entry.group.specialty)continue;
    const academicYear=String($("prevention-program-year").value||"2026-2027").replace(/[–—]/g,"-");
    let program=null,revision=0,updatedAt=null;
    try {
      const {data,error}=await db.schema("public").rpc("okpt_rpv_get_program",{
        p_department_code:entry.department.code,
        p_specialty_name:entry.group.specialty,
        p_academic_year:academicYear
      });
      if(error)throw error;
      program=data?.program_data||null;
      revision=Number(data?.revision)||0;
      updatedAt=data?.updated_at||null;
      if(program)savedPrograms++; else missingPrograms++;
    } catch(error) {
      missingPrograms++;
      console.warn("RPV lookup failed",entry.group.code,error);
    }
    for(const group of entry.groups) {
      const source={
        group_id:group.id,group_code:group.code,
        department_code:entry.department.code,department_name:entry.department.name||"",
        specialty_name:group.specialty,academic_year:academicYear,
        revision,saved_program:!!program,updated_at:updatedAt
      };
      preventionProgramRpvSources.push(source);

      // One saved RPV belongs to every active group with the same department
      // and specialty, not only to the first group in the selected list.
      INV_CO.forEach((row,index)=>{
        const dir=DIRS.find((d)=>d.k===row[0]);
        preventionProgramRpvOptions.push({
          id:group.id+"::inv::"+index,source_kind:"invariant_target",
          source_code:"INV-"+String(index+1),source_label:"Инвариантный целевой ориентир",
          group_id:group.id,group_code:group.code,
          direction:dir?.n||row[0],text:row[1],invariant:true,revision:0,
          saved_program:!!program
        });
        invariantCount++;
      });

      // Specialty-specific target orientations are loaded only from a saved RPV.
      if(!program)continue;
      (program.vco||[]).filter((x)=>String(x.t||"").trim()).forEach((x,index)=>{
        const dir=DIRS.find((d)=>d.k===x.d);
        preventionProgramRpvOptions.push({
          id:group.id+"::vco::"+index,source_kind:"variable_target",
          source_code:"ВЦО-"+String(index+1),source_label:"Вариативный целевой ориентир",
          group_id:group.id,group_code:group.code,
          direction:dir?.n||x.d||"",text:String(x.t).trim(),invariant:false,revision
        });
        variableCount++;
      });
      EXTRA_MODS.filter((m)=>program.extras?.[m.k]?.on).forEach((m)=>{
        const goal=String(program.extras?.[m.k]?.goal||m.goal||"").trim();
        if(goal) {
          preventionProgramRpvOptions.push({
            id:group.id+"::extra::"+m.k,source_kind:"additional_module_goal",
            source_code:m.k,source_label:"Цель дополнительного модуля",
            group_id:group.id,group_code:group.code,
            direction:m.n,text:goal,invariant:false,revision
          });
          extraCount++;
        }
      });
    }
  }
  $("prevention-program-rpv-outcomes").innerHTML=preventionProgramRpvOptions.map((x)=>
    '<option value="'+esc(x.id)+'">'+esc(x.group_code+" · "+x.source_label+" · "+x.direction+" — "+x.text)+'</option>'
  ).join("");
  const baseMessage="Инвариантных ориентиров: "+invariantCount+" · вариативных ориентиров: "+variableCount+" · целей дополнительных модулей: "+extraCount+".";
  const coverageMessage=missingPrograms
    ?" Для "+missingPrograms+" вариантов специальности сохранённая РПВ не найдена: доступны только инвариантные ориентиры."
    :" Все выбранные варианты специальности имеют сохранённую РПВ.";
  $("prevention-program-rpv-status").textContent=
    "Программ с сохранённой индивидуальной частью: "+savedPrograms+". "+baseMessage+coverageMessage;
}
function applyPreventionProgramRpvOutcomes() {
  const selected=new Set(selectedMultiValues("prevention-program-rpv-outcomes"));
  const chosen=preventionProgramRpvOptions.filter((x)=>selected.has(x.id));
  if(!chosen.length) {
    $("prevention-program-rpv-status").textContent="Сначала отметь ожидаемые результаты в списке.";
    return;
  }
  const field=$("prevention-program-result");
  const existing=field.value.trim();
  const lines=chosen.map((x)=>"• "+x.text+" ["+x.direction+"]");
  const next=lines.filter((line)=>!existing.includes(line.replace(/^• /,"")));
  field.value=[existing,next.join("\n")].filter(Boolean).join(existing?"\n":"");
  $("prevention-program-rpv-status").textContent="Добавлено результатов: "+next.length+"; всего выбрано: "+chosen.length+".";
}
function selectedPreventionProgramRpvBasis() {
  const selected=new Set(selectedMultiValues("prevention-program-rpv-outcomes"));
  const outcomes=preventionProgramRpvOptions.filter((x)=>selected.has(x.id));
  const sources=preventionProgramRpvSources.filter((source)=>outcomes.some((x)=>x.group_id===source.group_id));
  return {sources,selected_outcomes:outcomes};
}

function populatePreventionProgramSelects() {
  const role = profileRole();
  const scope = $("prevention-program-scope");
  const global = canManageGlobalPreventionProgram(role);
  Array.from(scope.options).forEach((o)=>{
    o.disabled = (!global && o.value==="college") || (!global && ["department_head","department_curator"].includes(role) && o.value==="college");
  });
  if (role==="class_leader") scope.value="group";
  else if (["department_head","department_curator"].includes(role) && scope.value==="college") scope.value="department";

  const dept = $("prevention-program-department");
  dept.innerHTML = departments.map((d)=>'<option value="'+d.id+'">'+esc(d.name)+'</option>').join("");
  if (["department_head","department_curator"].includes(role) && profile.department_id) {
    dept.value=profile.department_id;
    dept.disabled=true;
  } else dept.disabled=false;

  const refreshGroups=()=>{
    const departmentId=dept.value;
    const available=groups.filter((g)=>g.department_id===departmentId);
    $("prevention-program-group").innerHTML=available.map((g)=>'<option value="'+g.id+'">'+esc(g.code)+'</option>').join("");
    const currentPlan=preventionProgramPlans.find((p)=>p.id===selectedPreventionProgramPlanId);
    const preferredGroupId=currentPlan?.group_id || selectedGroup?.id;
    if (preferredGroupId && available.some((g)=>g.id===preferredGroupId)) $("prevention-program-group").value=preferredGroupId;
    if (role==="class_leader" && preferredGroupId) {
      const preferredGroup=groups.find((g)=>g.id===preferredGroupId);
      if(preferredGroup)dept.value=preferredGroup.department_id;
      dept.disabled=true;
      $("prevention-program-group").value=preferredGroupId;
      $("prevention-program-group").disabled=true;
    } else $("prevention-program-group").disabled=false;
  };
  const existingPlan=preventionProgramPlans.find((p)=>p.id===selectedPreventionProgramPlanId);
  if (role==="class_leader" && (existingPlan?.group_id || selectedGroup?.id)) {
    const preferredGroup=groups.find((g)=>g.id===(existingPlan?.group_id||selectedGroup.id));
    if(preferredGroup)dept.value=preferredGroup.department_id;
    scope.value="group";
  }
  refreshGroups();
  dept.onchange=refreshGroups;
  $("prevention-program-group").onchange=()=>{
    const g=groups.find((x)=>x.id===$("prevention-program-group").value);
    if(g && dept.value!==g.department_id) dept.value=g.department_id;
  };
  scope.onchange=()=>{
    const selected=scope.value;
    show("prevention-program-department-wrap",selected!=="college");
    show("prevention-program-group-wrap",selected==="group");
    if(selected==="group") refreshGroups();
  };
  scope.onchange();
}

function resetPreventionProgramPlanForm() {
  $("prevention-program-plan-form").reset();
  $("prevention-program-plan-id").value="";
  $("prevention-program-year").value="2026–2027";
  $("prevention-program-title").value="Комплексный план профилактики деструктивных проявлений и девиантного поведения";
  $("prevention-program-goal").value="Создание безопасной и поддерживающей образовательной среды, предупреждение деструктивных проявлений и девиантного поведения через развитие факторов защиты, своевременное выявление потребностей и координацию адресной помощи.";
  $("prevention-program-tasks").value=[
    "Развивать безопасную и поддерживающую образовательную среду, чувство принадлежности и взаимное уважение.",
    "Своевременно выявлять образовательные и жизненные затруднения, не подменяя профессиональную диагностику педагогическими оценками.",
    "Формировать навыки безопасного поведения, критического мышления, эмоциональной саморегуляции и обращения за помощью.",
    "Организовать адресную поддержку по различным жизненным ситуациям и факторам риска.",
    "Обеспечить междисциплинарное взаимодействие, маршрутизацию и оценку эффективности профилактических мер."
  ].join("\\n");
  $("prevention-program-basis").value="Федеральный закон от 24.06.1999 № 120-ФЗ; Федеральный закон от 23.06.2016 № 182-ФЗ; Федеральный закон от 29.12.2012 № 273-ФЗ; методические рекомендации Минпросвещения России от 08.10.2024 № 07-4851 и от 23.10.2025 № 07-5724; региональные и локальные акты колледжа.";
  $("prevention-program-coordinator").value="Заместитель директора по воспитательной работе";
  $("prevention-program-status").value="draft";
  if (profileRole()==="class_leader") $("prevention-program-scope").value="group";
  else if (["department_head","department_curator"].includes(profileRole())) $("prevention-program-scope").value="department";
  else $("prevention-program-scope").value="college";
  populatePreventionProgramSelects();
  $("save-prevention-program-plan").textContent="Создать план";
  setMessage("prevention-program-plan-message","");
}

function fillPreventionProgramPlanForm(plan) {
  $("prevention-program-plan-id").value=plan.id;
  $("prevention-program-title").value=plan.title||"";
  $("prevention-program-year").value=plan.academic_year||"2026–2027";
  $("prevention-program-scope").value=plan.scope_type;
  populatePreventionProgramSelects();
  if(plan.department_id) {
    $("prevention-program-department").value=plan.department_id;
    $("prevention-program-department").dispatchEvent(new Event("change"));
  }
  if(plan.group_id) $("prevention-program-group").value=plan.group_id;
  $("prevention-program-goal").value=plan.goal||"";
  $("prevention-program-tasks").value=plan.tasks||"";
  $("prevention-program-basis").value=plan.legal_basis||"";
  $("prevention-program-coordinator").value=plan.coordinator||"";
  $("prevention-program-status").value=plan.status||"draft";
  $("save-prevention-program-plan").textContent="Сохранить изменения плана";
}

function renderPreventionProgramGroupGenerator(plan,editable) {
  const allowed=!!plan && plan.scope_type!=="group" && editable;
  show("prevention-program-generate-panel",allowed);
  const select=$("prevention-program-generate-groups");
  if(!select)return;
  if(!plan || plan.scope_type==="group") {select.innerHTML="";return;}
  const existingSelection=selectedMultiValues("prevention-program-generate-groups");
  const available=groupsForPreventionPlan(plan);
  select.innerHTML=available.map((g)=>{
    const generated=preventionProgramPlans.some((p)=>p.source_plan_id===plan.id && p.group_id===g.id);
    return '<option value="'+esc(g.id)+'" '+(existingSelection.includes(g.id)?"selected":"")+'>'+esc(g.code)+' · '+esc(g.specialty||"")+(generated?" · план уже сформирован":"")+'</option>';
  }).join("");
  $("generate-prevention-group-plans").disabled=!allowed || !available.length || !preventionProgramItems.length;
  if(allowed && !preventionProgramItems.length) {
    $("prevention-program-generate-status").textContent="Сначала добавь хотя бы одно мероприятие в общий план.";
  }
}
async function generatePreventionGroupPlans() {
  const source=activePreventionProgramPlan();
  if(!source || source.scope_type==="group" || !canEditPreventionProgramPlanUI(source))return;
  const ids=selectedMultiValues("prevention-program-generate-groups");
  const chosen=groupsForPreventionPlan(source).filter((g)=>ids.includes(g.id));
  if(!chosen.length) {
    $("prevention-program-generate-status").textContent="Выбери хотя бы одну учебную группу.";
    return;
  }
  const createdCodes=[],skippedCodes=[];
  $("generate-prevention-group-plans").disabled=true;
  $("prevention-program-generate-status").textContent="Формирую планы групп…";
  try {
    for(const group of chosen) {
      if(preventionProgramPlans.some((p)=>p.source_plan_id===source.id && p.group_id===group.id)) {
        skippedCodes.push(group.code);
        continue;
      }
      const newPlanPayload={
        title:source.title+" — "+group.code,
        academic_year:source.academic_year,
        scope_type:"group",department_id:group.department_id,group_id:group.id,
        source_plan_id:source.id,goal:source.goal,tasks:source.tasks,
        legal_basis:source.legal_basis,coordinator:source.coordinator,
        status:"draft",created_by:profile.id,updated_by:profile.id
      };
      const planResult=await db.schema("okpt").from("prevention_program_plans")
        .insert(newPlanPayload).select("*").single();
      if(planResult.error)throw planResult.error;
      const childItems=preventionProgramItems
        .filter((item)=>!Array.isArray(item.target_group_ids) || !item.target_group_ids.length || item.target_group_ids.includes(group.id))
        .map((item,index)=>{
          const sourceOutcomes=item.rpv_basis?.selected_outcomes||[];
          const compatibleOutcomes=sourceOutcomes.filter((outcome)=>{
            const outcomeGroup=groups.find((g)=>g.id===outcome.group_id);
            return outcomeGroup && outcomeGroup.department_id===group.department_id && outcomeGroup.specialty===group.specialty;
          }).map((outcome)=>({
            ...outcome,
            id:group.id+"::"+String(outcome.id||"").split("::").slice(1).join("::"),
            group_id:group.id,group_code:group.code
          }));
          const compatibleSources=(item.rpv_basis?.sources||[]).filter((source)=>{
            const sourceGroup=groups.find((g)=>g.id===source.group_id);
            return sourceGroup && sourceGroup.department_id===group.department_id && sourceGroup.specialty===group.specialty;
          }).map((source)=>({...source,group_id:group.id,group_code:group.code}));
          const generatedRpvLines=sourceOutcomes.map((outcome)=>"• "+outcome.text+" ["+(outcome.direction||"")+"]");
          const manualResultLines=String(item.expected_result||"").split("\n").filter((line)=>line.trim() && !generatedRpvLines.includes(line.trim()));
          const groupRpvLines=compatibleOutcomes.map((outcome)=>"• "+outcome.text+" ["+(outcome.direction||"")+"]");
          return {
            plan_id:planResult.data.id,source_item_id:item.id,order_no:index+1,
            prevention_level:item.prevention_level,context_code:item.context_code,
            target_group:item.target_group,support_need:item.support_need,
            assessment_basis:item.assessment_basis,risk_factors:item.risk_factors,
            protective_factors:item.protective_factors,activity_title:item.activity_title,
            activity_content:item.activity_content,activity_format:item.activity_format,
            responsible_roles:item.responsible_roles,partners:item.partners,
            start_on:item.start_on,end_on:item.end_on,
            expected_result:[...manualResultLines,...groupRpvLines].join("\n"),
            performance_indicator:item.performance_indicator,
            referral_or_safety_note:item.referral_or_safety_note,
            target_group_ids:[group.id],
            rpv_basis:{sources:compatibleSources,selected_outcomes:compatibleOutcomes},
            status:"planned",created_by:profile.id,updated_by:profile.id
          };
        });
      if(childItems.length) {
        const itemsResult=await db.schema("okpt").from("prevention_program_items").insert(childItems);
        if(itemsResult.error)throw itemsResult.error;
      }
      preventionProgramPlans.push(planResult.data);
      createdCodes.push(group.code);
    }
    await loadPreventionProgramPlans();
    renderPreventionProgramPlans();
    $("prevention-program-generate-status").textContent=
      "Созданы планы: "+(createdCodes.join(", ")||"нет")+
      (skippedCodes.length?"; уже существовали: "+skippedCodes.join(", "):"");
  } catch(error) {
    $("prevention-program-generate-status").textContent="Ошибка формирования: "+(error.message||"проверь права и связь с базой.");
  } finally {
    $("generate-prevention-group-plans").disabled=false;
  }
}

function renderPreventionProgramPlans() {
  const select=$("prevention-program-plan-select");
  const selected=selectedPreventionProgramPlanId;
  select.innerHTML=preventionProgramPlans.length
    ? preventionProgramPlans.map((p)=>'<option value="'+p.id+'" '+(p.id===selected?"selected":"")+'>'+esc(p.title)+' · '+esc(p.academic_year)+' · '+esc(preventionProgramScopeLabels[p.scope_type]||p.scope_type)+' · '+esc(preventionProgramStatusLabels[p.status]||p.status)+'</option>').join("")
    : '<option value="">Планы пока не созданы</option>';
  const plan=preventionProgramPlans.find((p)=>p.id===selected);
  show("prevention-program-builder",!!plan);
  $("download-prevention-program").disabled=!plan;
  $("print-prevention-program").disabled=!plan;
  if(plan) {
    fillPreventionProgramPlanForm(plan);
    fillPreventionProgramGroupChoices(plan);
    const levels=preventionProgramItems.reduce((acc,item)=>{acc[item.prevention_level]=(acc[item.prevention_level]||0)+1;return acc;},{});
    $("prevention-program-summary").textContent=preventionProgramScopeLabels[plan.scope_type]+" · "+plan.academic_year+" · всего мероприятий: "+preventionProgramItems.length+" · общая: "+(levels.universal||0)+" · адресная: "+(levels.selective||0)+" · индивидуально-ориентированная: "+(levels.indicated||0);
  } else {
    $("prevention-program-summary").textContent="Создай новый план, чтобы добавлять и редактировать мероприятия.";
    if(!$("prevention-program-plan-id").value) populatePreventionProgramSelects();
  }
  const editable=canEditPreventionProgramPlanUI(plan);
  $("prevention-program-plan-form").querySelectorAll("input,textarea,select").forEach((el)=>{el.disabled=!editable;});
  $("save-prevention-program-plan").disabled=!editable;
  $("new-prevention-program-plan").disabled=false;
  show("prevention-program-item-editor",!!plan && editable);
  renderPreventionProgramGroupGenerator(plan,editable);
  renderPreventionProgramItems();
}

function renderPreventionProgram() {
  if(!canAccessPreventionProgram(profileRole())) {
    $("prevention-program-access").textContent="Нет доступа";
    $("prevention-program-plan-select").innerHTML='<option value="">Нет доступных планов</option>';
    show("prevention-program-builder",false);
    return;
  }
  $("prevention-program-access").textContent="Доступ по роли";
  populatePreventionProgramSelects();
  $("prevention-program-context").innerHTML=Object.entries(preventionProgramContextLabels).map(([v,l])=>'<option value="'+v+'">'+esc(l)+'</option>').join("");
  $("prevention-program-template-select").innerHTML=preventionProgramTemplates.map((t,i)=>'<option value="'+i+'">'+esc(t.title)+'</option>').join("");
  const role=profileRole();
  $("prevention-program-status").querySelectorAll("option").forEach((o)=>{
    o.disabled = o.value==="approved" && !["admin","deputy_director_education"].includes(role);
  });
  renderPreventionProgramPlans();
}

function applyPreventionProgramTemplate() {
  const template=preventionProgramTemplates[Number($("prevention-program-template-select").value)];
  if(!template)return;
  $("prevention-program-level").value=template.level;
  $("prevention-program-context").value=template.context;
  $("prevention-program-target").value=template.target;
  $("prevention-program-need").value=template.need;
  $("prevention-program-assessment").value=template.assessmentBasis||"";
  $("prevention-program-risks").value=template.risks;
  $("prevention-program-protection").value=template.protection;
  $("prevention-program-activity-title").value=template.activity;
  $("prevention-program-content").value=template.content;
  $("prevention-program-format").value=template.format;
  $("prevention-program-roles").value=template.roles;
  $("prevention-program-partners").value=template.partners;
  $("prevention-program-result").value=template.result;
  $("prevention-program-indicator").value=template.indicator;
  $("prevention-program-safety").value=template.safety;
  $("prevention-program-item-id").value="";
  $("prevention-program-item-heading").textContent="Добавить мероприятие в план";
  $("save-prevention-program-item").textContent="Добавить мероприятие";
  $("prevention-program-template-description").textContent=template.description;
  show("prevention-program-template-description",true);
  $("prevention-program-activity-title").focus();
}

function resetPreventionProgramItemForm() {
  $("prevention-program-item-form").reset();
  $("prevention-program-item-id").value="";
  $("prevention-program-level").value="universal";
  $("prevention-program-context").value="other";
  $("prevention-program-item-heading").textContent="Добавить мероприятие в план";
  $("save-prevention-program-item").textContent="Добавить мероприятие";
  const plan=activePreventionProgramPlan();
  if(plan)fillPreventionProgramGroupChoices(plan);
  $("prevention-program-rpv-outcomes").innerHTML="";
  preventionProgramRpvOptions=[];
  preventionProgramRpvSources=[];
  $("prevention-program-rpv-status").textContent="";
}

function renderPreventionProgramItems() {
  $("prevention-program-item-count").textContent=fmt(preventionProgramItems.length)+" мероприятий";
  const activePlan=activePreventionProgramPlan();
  const editable=canEditPreventionProgramPlanUI(activePlan);
  if(!selectedPreventionProgramPlanId) {
    $("prevention-program-items").innerHTML='<div class="empty">Выбери или создай план, чтобы добавить мероприятия.</div>';
    return;
  }
  if(!preventionProgramItems.length) {
    $("prevention-program-items").innerHTML='<div class="empty">В выбранном плане пока нет мероприятий. Добавь мероприятие через редактор или загрузи шаблон из банка.</div>';
    return;
  }
  $("prevention-program-items").innerHTML=preventionProgramItems.map((item)=>{
    const editButton=editable?'<button type="button" class="btn ghost" data-edit-prevention-program-item="'+item.id+'">Редактировать</button>':"";
    const statusSelect=editable?'<select data-program-item-status="'+item.id+'">'+Object.entries(preventionProgramItemStatusLabels).map(([v,l])=>'<option value="'+v+'" '+(item.status===v?"selected":"")+'>'+l+'</option>').join("")+'</select><button type="button" class="mini-button" data-save-program-item-status="'+item.id+'">Обновить статус</button>':"";
    const targetGroups=(item.target_group_ids||[]).map((id)=>groups.find((g)=>g.id===id)?.code).filter(Boolean);
    const rpvOutcomes=item.rpv_basis?.selected_outcomes||[];
    const rpvText=rpvOutcomes.map((x)=>x.text).filter(Boolean);
    const linkedStudents=preventionProgramItemStudents.filter((x)=>x.item_id===item.id);
    const routeControls=activePlan?.scope_type==="group" && canWorkPrevention(profileRole()) && linkedStudents.length
      ? '<div class="prevention-program-routing"><div><label>Индивидуальный маршрут для обучающегося</label><select data-route-student-for-item="'+item.id+'">'+linkedStudents.map((link)=>{const student=preventionProgramStudents.find((x)=>x.id===link.student_id);return student?'<option value="'+esc(student.id)+'">'+esc(student.full_name)+'</option>':"";}).join("")+'</select></div><button type="button" class="btn secondary" data-create-route-for-item="'+item.id+'">Сформировать маршрут</button></div>'
      : "";
    return '<article class="prevention-program-item"><div class="prevention-program-item-header"><div><span class="prevention-program-badge">'+esc(preventionProgramLevelLabels[item.prevention_level]||item.prevention_level)+'</span> <span class="prevention-program-context">'+esc(preventionProgramContextLabels[item.context_code]||item.context_code)+'</span><h4>'+fmt(item.order_no)+'. '+esc(item.activity_title)+'</h4><p class="muted">'+esc(item.target_group)+'</p></div><span class="status '+(item.status==="completed"?"completed":"")+'">'+esc(preventionProgramItemStatusLabels[item.status]||item.status)+'</span></div>'+
      (targetGroups.length?'<p><b>Группы-участники:</b> '+esc(targetGroups.join(", "))+'</p>':"")+
      (item.support_need?'<p><b>Потребность:</b> '+esc(item.support_need)+'</p>':"")+
      (item.assessment_basis?'<p><b>Основание:</b> '+esc(item.assessment_basis)+'</p>':"")+
      (item.activity_content?'<p>'+esc(item.activity_content)+'</p>':"")+
      '<div class="prevention-program-item-details">'+
      '<div class="prevention-program-item-detail"><b>Факторы риска</b>'+esc(item.risk_factors||"Не указаны")+'</div>'+
      '<div class="prevention-program-item-detail"><b>Факторы защиты</b>'+esc(item.protective_factors||"Не указаны")+'</div>'+
      '<div class="prevention-program-item-detail"><b>Форма и сроки</b>'+esc(item.activity_format||"Не указана")+'<br>'+esc(item.start_on||"—")+' — '+esc(item.end_on||"—")+'</div>'+
      '<div class="prevention-program-item-detail"><b>Ответственные и партнёры</b>'+esc(item.responsible_roles||"Не указаны")+'<br>'+esc(item.partners||"")+'</div>'+
      '<div class="prevention-program-item-detail"><b>Ожидаемый результат</b>'+esc(item.expected_result||"Не указан")+'</div>'+
      '<div class="prevention-program-item-detail"><b>Показатель эффективности</b>'+esc(item.performance_indicator||"Не указан")+'</div>'+
      '</div>'+
      (rpvText.length?'<p class="prevention-program-source"><b>Связь с РПВ:</b> '+esc(rpvText.join(" · "))+'</p>':"")+
      (item.rpv_basis?.sources?.length?'<p class="prevention-program-source">Источник: '+esc(item.rpv_basis.sources.map((x)=>x.specialty_name+" / "+x.group_code+" / "+(x.saved_program?"сохранённая РПВ, версия "+x.revision:"только инвариантный блок; РПВ специальности не сохранена")).join("; "))+'</p>':"")+
      (item.referral_or_safety_note?'<p><b>Маршрут помощи / безопасность:</b> '+esc(item.referral_or_safety_note)+'</p>':"")+
      routeControls+
      '<div class="prevention-program-item-actions">'+editButton+statusSelect+'</div></article>';
  }).join("");
}

async function savePreventionProgramPlan(event) {
  event.preventDefault();
  if(!canAccessPreventionProgram(profileRole()))return;
  const scope=$("prevention-program-scope").value;
  const groupId=scope==="group"?$("prevention-program-group").value:null;
  const group=groupId?groups.find((g)=>g.id===groupId):null;
  const departmentId=scope==="college"?null:(scope==="group"?group?.department_id:$("prevention-program-department").value);
  if(scope==="group"&&!group) {
    setMessage("prevention-program-plan-message","Выбери учебную группу.",true);return;
  }
  if(scope==="department"&&!departmentId) {
    setMessage("prevention-program-plan-message","Выбери отделение.",true);return;
  }
  const id=$("prevention-program-plan-id").value;
  const payload={
    title:$("prevention-program-title").value.trim(),
    academic_year:$("prevention-program-year").value.trim(),
    scope_type:scope,department_id:departmentId,group_id:groupId,
    goal:$("prevention-program-goal").value.trim(),
    tasks:$("prevention-program-tasks").value.trim(),
    legal_basis:$("prevention-program-basis").value.trim(),
    coordinator:$("prevention-program-coordinator").value.trim(),
    status:$("prevention-program-status").value,
    updated_by:profile.id,updated_at:new Date().toISOString()
  };
  if(!payload.title||!payload.academic_year||!payload.goal) {
    setMessage("prevention-program-plan-message","Заполни название, период и цель плана.",true);return;
  }
  try {
    let result;
    if(id) result=await db.schema("okpt").from("prevention_program_plans").update(payload).eq("id",id).select("*").single();
    else result=await db.schema("okpt").from("prevention_program_plans").insert({...payload,created_by:profile.id}).select("*").single();
    if(result.error)throw result.error;
    selectedPreventionProgramPlanId=result.data.id;
    await loadPreventionProgramPlans();
    renderPreventionProgramPlans();
    setMessage("prevention-program-plan-message",id?"План обновлён.":"План создан. Теперь добавляй мероприятия из банка или вручную.");
  } catch(error) {
    setMessage("prevention-program-plan-message",error.message||"Не удалось сохранить план.",true);
  }
}

async function savePreventionProgramItem(event) {
  event.preventDefault();
  const plan=activePreventionProgramPlan();
  if(!plan)return;
  const id=$("prevention-program-item-id").value;
  const targetGroupIds=plan.scope_type==="group"?[plan.group_id]:selectedMultiValues("prevention-program-target-groups");
  const studentIds=plan.scope_type==="group" && canWorkPrevention(profileRole())
    ? selectedMultiValues("prevention-program-students") : [];
  const selectedBasis=selectedPreventionProgramRpvBasis();
  const existingItem=id?preventionProgramItems.find((x)=>x.id===id):null;
  const rpvBasis=selectedBasis.selected_outcomes.length?selectedBasis:(existingItem?.rpv_basis||{sources:[],selected_outcomes:[]});
  const payload={
    plan_id:plan.id,
    order_no:id?(existingItem?.order_no||preventionProgramItems.length+1):preventionProgramItems.length+1,
    prevention_level:$("prevention-program-level").value,
    context_code:$("prevention-program-context").value,
    target_group:$("prevention-program-target").value.trim(),
    support_need:$("prevention-program-need").value.trim(),
    assessment_basis:$("prevention-program-assessment").value.trim(),
    risk_factors:$("prevention-program-risks").value.trim(),
    protective_factors:$("prevention-program-protection").value.trim(),
    activity_title:$("prevention-program-activity-title").value.trim(),
    activity_content:$("prevention-program-content").value.trim(),
    activity_format:$("prevention-program-format").value.trim(),
    responsible_roles:$("prevention-program-roles").value.trim(),
    partners:$("prevention-program-partners").value.trim(),
    start_on:$("prevention-program-start").value||null,
    end_on:$("prevention-program-end").value||null,
    expected_result:$("prevention-program-result").value.trim(),
    performance_indicator:$("prevention-program-indicator").value.trim(),
    referral_or_safety_note:$("prevention-program-safety").value.trim(),
    target_group_ids:targetGroupIds,
    rpv_basis:rpvBasis,
    updated_by:profile.id,updated_at:new Date().toISOString()
  };
  if(!payload.activity_title||!payload.target_group) {
    setMessage("app-message","Укажи название мероприятия и целевую аудиторию.",true);return;
  }
  if(payload.start_on&&payload.end_on&&payload.end_on<payload.start_on) {
    setMessage("app-message","Дата завершения не может быть раньше даты начала.",true);return;
  }
  try {
    let result;
    if(id) result=await db.schema("okpt").from("prevention_program_items").update(payload).eq("id",id).select("id").single();
    else result=await db.schema("okpt").from("prevention_program_items").insert({...payload,created_by:profile.id}).select("id").single();
    if(result.error)throw result.error;
    const savedItemId=result.data.id;
    if(plan.scope_type==="group" && canWorkPrevention(profileRole())) {
      const deleteResult=await db.schema("okpt").from("prevention_program_item_students").delete().eq("item_id",savedItemId);
      if(deleteResult.error)throw deleteResult.error;
      if(studentIds.length) {
        const links=studentIds.map((studentId)=>({
          item_id:savedItemId,group_id:plan.group_id,student_id:studentId,created_by:profile.id
        }));
        const linkResult=await db.schema("okpt").from("prevention_program_item_students").insert(links);
        if(linkResult.error)throw linkResult.error;
      }
    }
    resetPreventionProgramItemForm();
    await loadPreventionProgramItems();
    renderPreventionProgramPlans();
    setMessage("app-message",id?"Мероприятие обновлено.":"Мероприятие добавлено в план.");
  } catch(error) {
    setMessage("app-message",error.message||"Не удалось сохранить мероприятие.",true);
  }
}

async function editPreventionProgramItem(id) {
  const item=preventionProgramItems.find((x)=>x.id===id);
  if(!item)return;
  const plan=activePreventionProgramPlan();
  if(plan)fillPreventionProgramGroupChoices(plan,item);
  $("prevention-program-item-id").value=item.id;
  $("prevention-program-level").value=item.prevention_level;
  $("prevention-program-context").value=item.context_code;
  $("prevention-program-target").value=item.target_group;
  $("prevention-program-need").value=item.support_need;
  $("prevention-program-assessment").value=item.assessment_basis||"";
  $("prevention-program-risks").value=item.risk_factors;
  $("prevention-program-protection").value=item.protective_factors;
  $("prevention-program-activity-title").value=item.activity_title;
  $("prevention-program-content").value=item.activity_content;
  $("prevention-program-format").value=item.activity_format;
  $("prevention-program-roles").value=item.responsible_roles;
  $("prevention-program-partners").value=item.partners;
  $("prevention-program-start").value=item.start_on||"";
  $("prevention-program-end").value=item.end_on||"";
  $("prevention-program-result").value=item.expected_result;
  $("prevention-program-indicator").value=item.performance_indicator;
  $("prevention-program-safety").value=item.referral_or_safety_note;
  $("prevention-program-item-heading").textContent="Редактировать мероприятие";
  $("save-prevention-program-item").textContent="Сохранить изменения";
  if(item.rpv_basis?.sources?.length) {
    const sourceIds=item.rpv_basis.sources.map((x)=>x.group_id);
    Array.from($("prevention-program-rpv-groups").options).forEach((o)=>{o.selected=sourceIds.includes(o.value);});
    await loadPreventionProgramRpvOptions();
    const outcomeIds=new Set((item.rpv_basis.selected_outcomes||[]).map((x)=>x.id));
    Array.from($("prevention-program-rpv-outcomes").options).forEach((o)=>{o.selected=outcomeIds.has(o.value);});
  }
  $("prevention-program-activity-title").scrollIntoView({behavior:"smooth",block:"center"});
}

async function createIndividualRouteFromProgramItem(button) {
  if(!canWorkPrevention(profileRole()))return;
  const item=preventionProgramItems.find((x)=>x.id===button.dataset.createRouteForItem);
  const plan=activePreventionProgramPlan();
  const select=document.querySelector('[data-route-student-for-item="'+button.dataset.createRouteForItem+'"]');
  const studentId=select?.value;
  if(!item||!plan||plan.scope_type!=="group"||!studentId)return;
  const student=preventionProgramStudents.find((x)=>x.id===studentId);
  if(!student)return;
  button.disabled=true;
  try {
    const {data:cases,error:caseError}=await db.schema("okpt").from("prevention_cases")
      .select("id,status,opened_on").eq("group_id",plan.group_id).eq("student_id",studentId)
      .in("status",["active","monitoring"]).order("opened_on",{ascending:false}).limit(1);
    if(caseError)throw caseError;
    if(!cases?.length) {
      const routeGroup=groups.find((g)=>g.id===plan.group_id);
      if(routeGroup && selectedGroup?.id!==routeGroup.id) {
        selectedGroup=routeGroup;
        $("group-select").value=routeGroup.id;
        currentTab="prevention";
        await loadSelectedGroup();
      }
      setTab("prevention");
      setMessage("app-message","Для выбранного обучающегося ещё нет защищённой карточки профилактического случая в этой группе. Сначала создай её во вкладке «Профилактическая работа», затем вернись к мероприятию и сформируй индивидуальный маршрут.",true);
      return;
    }
    const startOn=item.start_on||today();
    const startDate=new Date(startOn+"T00:00:00");
    startDate.setDate(startDate.getDate()+30);
    const reviewDue=item.end_on||startDate.toISOString().slice(0,10);
    const routeTitle="Индивидуальный маршрут: "+item.activity_title;
    const {data:route,error:routeError}=await db.schema("okpt").from("prevention_routes").insert({
      case_id:cases[0].id,group_id:plan.group_id,title:routeTitle,
      target:item.expected_result||item.support_need||"Положительная динамика по итогам индивидуального сопровождения.",
      basis:"Связан с мероприятием «"+item.activity_title+"» плана профилактики группы "+(groups.find((g)=>g.id===plan.group_id)?.code||"")+". "+(item.assessment_basis||""),
      start_on:startOn,review_due:reviewDue,status:"draft",
      responsible_profile_id:profile.id,created_by:profile.id,updated_by:profile.id
    }).select("id").single();
    if(routeError)throw routeError;
    const owner=item.responsible_roles||roles[profileRole()]||"Ответственный специалист";
    const stepRows=[
      {stage_code:"assessment",action_title:"Уточнить актуальную потребность, ресурсы и исходную ситуацию обучающегося.",responsible:owner,due_on:startOn,expected_result:item.support_need||"Зафиксированы актуальная потребность и ресурсы поддержки."},
      {stage_code:"goal_setting",action_title:"Согласовать индивидуальную цель и ожидаемое изменение.",responsible:owner,due_on:startOn,expected_result:item.expected_result||"Определены индивидуальная цель и критерии положительной динамики."},
      {stage_code:"individual_work",action_title:item.activity_title,responsible:owner,due_on:item.end_on||reviewDue,expected_result:item.expected_result||item.activity_content||"Реализовано запланированное индивидуальное действие."},
      {stage_code:"specialist_support",action_title:item.activity_content||"Организовать необходимую консультационную и междисциплинарную поддержку.",responsible:owner,due_on:reviewDue,expected_result:item.referral_or_safety_note||"Обеспечен доступ к необходимой помощи и соблюдены меры безопасности."},
      {stage_code:"monitoring",action_title:"Провести промежуточный мониторинг выполнения маршрута.",responsible:owner,due_on:reviewDue,expected_result:item.performance_indicator||"Зафиксирована динамика по согласованным показателям."},
      {stage_code:"evaluation",action_title:"Оценить результаты сопровождения и определить дальнейшие действия.",responsible:owner,due_on:reviewDue,expected_result:item.expected_result||"Принято решение о завершении, продолжении или изменении маршрута."}
    ].map((step,index)=>({...step,step_no:index+1,route_id:route.id,group_id:plan.group_id}));
    const stepResult=await db.schema("okpt").from("prevention_route_steps").insert(stepRows);
    if(stepResult.error)throw stepResult.error;
    const routeGroup=groups.find((g)=>g.id===plan.group_id);
    if(routeGroup && selectedGroup?.id!==routeGroup.id) {
      selectedGroup=routeGroup;
      $("group-select").value=routeGroup.id;
      currentTab="routes";
      await loadSelectedGroup();
    } else {
      await loadRoutes();
      renderRoutes();
    }
    setTab("routes");
    setMessage("app-message","Индивидуальный маршрут создан для выбранного обучающегося. Он связан с его защищённым профилактическим случаем и не включается в общий план.");
  } catch(error) {
    setMessage("app-message",error.message||"Не удалось сформировать индивидуальный маршрут. Проверь доступ к карточке обучающегося.",true);
  } finally {
    button.disabled=false;
  }
}

async function updatePreventionProgramItemStatus(event) {
  const button=event.target.closest("[data-save-program-item-status]");
  if(!button)return;
  const id=button.dataset.saveProgramItemStatus;
  const select=document.querySelector('[data-program-item-status="'+id+'"]');
  if(!select)return;
  try {
    const {error}=await db.schema("okpt").from("prevention_program_items").update({
      status:select.value,updated_by:profile.id,updated_at:new Date().toISOString()
    }).eq("id",id);
    if(error)throw error;
    await loadPreventionProgramItems();
    renderPreventionProgramItems();
    setMessage("app-message","Статус мероприятия обновлён.");
  } catch(error) {
    setMessage("app-message",error.message||"Не удалось обновить статус.",true);
  }
}

function buildPreventionProgramReport() {
  const plan=preventionProgramPlans.find((x)=>x.id===selectedPreventionProgramPlanId);
  if(!plan)return "";
  const dept=departments.find((x)=>x.id===plan.department_id)?.name||"";
  const group=groups.find((x)=>x.id===plan.group_id)?.code||"";
  const scope=plan.scope_type==="college"?"Колледж":(plan.scope_type==="department"?"Отделение: "+dept:"Группа: "+group+" · "+dept);
  const sourcePlan=plan.source_plan_id?preventionProgramPlans.find((x)=>x.id===plan.source_plan_id):null;
  const items=preventionProgramItems.slice().sort((a,b)=>a.order_no-b.order_no);
  let body="<h1>"+esc(plan.title)+"</h1><h2>План профилактической работы · "+esc(plan.academic_year)+"</h2>";
  body+="<p><b>Уровень:</b> "+esc(scope)+"<br><b>Координатор:</b> "+esc(plan.coordinator||"—")+"<br><b>Статус:</b> "+esc(preventionProgramStatusLabels[plan.status]||plan.status)+"</p>";
  if(sourcePlan)body+="<p><b>Сформирован на основе:</b> "+esc(sourcePlan.title)+"</p>";
  body+="<h2>Цель</h2><p>"+esc(plan.goal)+"</p><h2>Задачи</h2><p>"+esc((plan.tasks||"").replace(/\n/g,"<br>"))+"</p><h2>Нормативная и методическая основа</h2><p>"+esc(plan.legal_basis||"—")+"</p>";
  body+="<h2>Мероприятия плана</h2><table><thead><tr><th>№</th><th>Уровень / ситуация</th><th>Группы-участники</th><th>Целевая аудитория и потребность</th><th>Основание, риски и защита</th><th>Мероприятие и содержание</th><th>Ответственные, партнёры, сроки</th><th>Ожидаемый результат и показатели</th><th>Связь с РПВ</th></tr></thead><tbody>";
  body+=items.map((x,i)=>{
    const targetGroups=(x.target_group_ids||[]).map((id)=>groups.find((g)=>g.id===id)?.code).filter(Boolean);
    const groupLabel=targetGroups.length?targetGroups.join(", "):(plan.scope_type==="group"?group:"Все группы уровня плана");
    const rpv=(x.rpv_basis?.selected_outcomes||[]).map((o)=>o.text+" ["+(o.direction||o.source_label||"") +"]");
    const rpvSource=(x.rpv_basis?.sources||[]).map((o)=>o.specialty_name+" / "+o.group_code+" / "+(o.saved_program?"сохранённая РПВ, версия "+o.revision:"только инвариантный блок; РПВ специальности не сохранена"));
    return "<tr><td>"+(i+1)+"</td><td>"+esc(preventionProgramLevelLabels[x.prevention_level])+"<br>"+esc(preventionProgramContextLabels[x.context_code])+"</td><td>"+esc(groupLabel)+"</td><td>"+esc(x.target_group)+"<br>"+esc(x.support_need||"")+"</td><td><b>Основание:</b> "+esc(x.assessment_basis||"—")+"<br><b>Риски:</b> "+esc(x.risk_factors||"—")+"<br><b>Защита:</b> "+esc(x.protective_factors||"—")+"</td><td><b>"+esc(x.activity_title)+"</b><br>"+esc(x.activity_content||"")+"<br><b>Форма:</b> "+esc(x.activity_format||"—")+"</td><td>"+esc(x.responsible_roles||"—")+"<br>"+esc(x.partners||"")+"<br>"+esc(x.start_on||"—")+" — "+esc(x.end_on||"—")+"</td><td>"+esc(x.expected_result||"—")+"<br><b>Показатель:</b> "+esc(x.performance_indicator||"—")+"<br><b>Маршрут помощи:</b> "+esc(x.referral_or_safety_note||"—")+"</td><td>"+esc(rpv.join("; ")||"Не выбрано")+(rpvSource.length?"<br><small>Источник: "+esc(rpvSource.join("; "))+"</small>":"")+"</td></tr>";
  }).join("");
  body+="</tbody></table><p><b>Итого мероприятий:</b> "+items.length+"</p><p><i>В общую печатную выгрузку не включаются ФИО, идентификаторы обучающихся, диагнозы, индивидуальные результаты СПТ и иные персональные сведения. Список выбранных обучающихся хранится отдельно в защищённом контуре. Индивидуальные маршруты формируются в защищённых карточках.</i></p>";
  return wrapDocument(body);
}

function bindPreventionProgramHandlers() {
  $("prevention-program-plan-form").addEventListener("submit",savePreventionProgramPlan);
  $("new-prevention-program-plan").addEventListener("click",()=>{
    selectedPreventionProgramPlanId=null;
    $("prevention-program-plan-select").value="";
    resetPreventionProgramPlanForm();
    preventionProgramItems=[];
    preventionProgramItemStudents=[];
    preventionProgramStudents=[];
    renderPreventionProgramPlans();
  });
  $("prevention-program-plan-select").addEventListener("change",async()=>{
    selectedPreventionProgramPlanId=$("prevention-program-plan-select").value||null;
    const plan=preventionProgramPlans.find((x)=>x.id===selectedPreventionProgramPlanId);
    if(plan)fillPreventionProgramPlanForm(plan); else resetPreventionProgramPlanForm();
    await loadPreventionProgramItems();
    renderPreventionProgramPlans();
  });
  $("prevention-program-item-form").addEventListener("submit",savePreventionProgramItem);
  $("load-prevention-program-rpv").addEventListener("click",loadPreventionProgramRpvOptions);
  $("apply-prevention-program-rpv-outcomes").addEventListener("click",applyPreventionProgramRpvOutcomes);
  $("generate-prevention-group-plans").addEventListener("click",generatePreventionGroupPlans);
  $("prevention-program-target-groups").addEventListener("change",()=>{
    const plan=activePreventionProgramPlan();
    if(plan)fillPreventionProgramGroupChoices(plan);
  });
  $("prevention-program-template-select").addEventListener("change",()=>{
    const t=preventionProgramTemplates[Number($("prevention-program-template-select").value)];
    $("prevention-program-template-description").textContent=t?.description||"";
    show("prevention-program-template-description",!!t);
  });
  $("apply-prevention-program-template").addEventListener("click",applyPreventionProgramTemplate);
  $("cancel-prevention-program-item").addEventListener("click",resetPreventionProgramItemForm);
  $("prevention-program-items").addEventListener("click",(e)=>{
    const route=e.target.closest("[data-create-route-for-item]");
    if(route)createIndividualRouteFromProgramItem(route);
    else {
      const edit=e.target.closest("[data-edit-prevention-program-item]");
      if(edit)editPreventionProgramItem(edit.dataset.editPreventionProgramItem);
      else updatePreventionProgramItemStatus(e);
    }
  });
  $("print-prevention-program").addEventListener("click",()=>{
    if(!selectedPreventionProgramPlanId)return;
    printHtml(buildPreventionProgramReport());
  });
  $("download-prevention-program").addEventListener("click",()=>{
    if(!selectedPreventionProgramPlanId)return;
    const plan=preventionProgramPlans.find((x)=>x.id===selectedPreventionProgramPlanId);
    downloadHtml("План_профилактики_"+(plan?.academic_year||"").replace(/[^\p{L}\p{N}-]+/gu,"_")+".doc",buildPreventionProgramReport());
  });
  resetPreventionProgramPlanForm();
  $("prevention-program-context").innerHTML=Object.entries(preventionProgramContextLabels).map(([v,l])=>'<option value="'+v+'">'+esc(l)+'</option>').join("");
  $("prevention-program-template-select").innerHTML=preventionProgramTemplates.map((t,i)=>'<option value="'+i+'">'+esc(t.title)+'</option>').join("");
}

async function createMonitoringSession(event) {
  event.preventDefault();
  if (!canManageTesting(profileRole()) || !selectedGroup) return;
  const eligible = Number($("test-eligible").value);
  const participants = Number($("test-participants").value);
  if (participants > eligible) {
    setMessage("app-message","Число участников не может превышать число обучающихся, подлежащих обследованию.",true);
    return;
  }
  try {
    const {error} = await db.schema("okpt").from("test_monitoring_sessions").insert({
      group_id:selectedGroup.id,test_kind:$("test-kind").value,test_period:$("test-period").value.trim(),
      test_date:$("test-date").value,eligible_count:eligible,participants_count:participants,
      general_result:$("test-general-result").value.trim(),source_reference:$("test-source").value.trim(),
      notes:$("test-notes").value.trim(),created_by:profile.id,updated_by:profile.id
    });
    if (error) throw error;
    $("test-session-form").reset();
    $("test-date").value=today();
    await loadTesting();
    renderTesting();
    setMessage("app-message","Групповые результаты обследования сохранены.");
  } catch(error) {
    setMessage("app-message",error.message||"Не удалось сохранить результаты.",true);
  }
}

async function createTestIndicator(event) {
  const form = event.target.closest(".test-indicator-form");
  if (!form) return;
  event.preventDefault();
  if (!canManageTesting(profileRole()) || !selectedGroup) return;
  const fd = new FormData(form);
  try {
    const value = fd.get("indicator_value");
    const {error} = await db.schema("okpt").from("test_monitoring_indicators").insert({
      session_id:form.dataset.sessionId,group_id:selectedGroup.id,
      indicator_name:String(fd.get("indicator_name")||"").trim(),
      indicator_value:value===""?null:Number(value),
      indicator_unit:String(fd.get("indicator_unit")||"").trim(),
      result_level:fd.get("result_level"),
      respondents_count:Number(fd.get("respondents_count")||0),
      comment:String(fd.get("comment")||"").trim(),
      created_by:profile.id
    });
    if (error) throw error;
    await loadTesting();
    renderTesting();
    setMessage("app-message","Показатель добавлен к результатам обследования.");
  } catch(error) {
    setMessage("app-message",error.message||"Не удалось сохранить показатель.",true);
  }
}

async function createPreventionRoute(event) {
  event.preventDefault();
  if (!canWorkPrevention(profileRole()) || !selectedGroup) return;
  const caseId = $("route-case").value;
  const rows = Array.from($("route-step-rows").querySelectorAll(".route-step-row"));
  const steps = rows.map((row,index)=>({
    step_no:index+1,
    stage_code:row.querySelector("[data-stage-code]").value,
    action_title:row.querySelector("[data-action-title]").value.trim(),
    responsible:row.querySelector("[data-responsible]").value.trim(),
    due_on:row.querySelector("[data-due-on]").value||null,
    expected_result:row.querySelector("[data-expected-result]").value.trim()
  })).filter((x)=>x.action_title);
  if (!steps.length) {
    setMessage("app-message","Добавь хотя бы один этап маршрута.",true);
    return;
  }
  try {
    const {data,error} = await db.schema("okpt").from("prevention_routes").insert({
      case_id:caseId,group_id:selectedGroup.id,title:$("route-title").value.trim(),
      target:$("route-target").value.trim(),basis:$("route-basis").value.trim(),
      start_on:$("route-start").value,review_due:$("route-review").value||null,
      status:"draft",responsible_profile_id:profile.id,created_by:profile.id,updated_by:profile.id
    }).select("id").single();
    if (error) throw error;
    const stepRows = steps.map((step)=>({...step,route_id:data.id,group_id:selectedGroup.id}));
    const stepResult = await db.schema("okpt").from("prevention_route_steps").insert(stepRows);
    if (stepResult.error) throw stepResult.error;
    $("prevention-route-form").reset();
    $("route-step-rows").innerHTML="";
    addRouteStepRow();
    await loadRoutes();
    renderRoutes();
    setMessage("app-message","Маршрут профилактической работы создан.");
  } catch(error) {
    setMessage("app-message",error.message||"Не удалось сохранить маршрут. Проверь права доступа и обязательные поля.",true);
  }
}

async function saveRouteStepStatus(event) {
  const button = event.target.closest("[data-save-route-step]");
  if (!button || !canWorkPrevention(profileRole())) return;
  const id = button.dataset.saveRouteStep;
  const select = document.querySelector('[data-route-step-status="'+id+'"]');
  if (!select) return;
  const status = select.value;
  try {
    const {error} = await db.schema("okpt").from("prevention_route_steps").update({
      status,completed_on:status==="completed"?today():null,updated_at:new Date().toISOString()
    }).eq("id",id);
    if (error) throw error;
    await loadRoutes();
    renderRoutes();
    setMessage("app-message","Статус этапа маршрута обновлён.");
  } catch(error) {
    setMessage("app-message",error.message||"Не удалось обновить этап.",true);
  }
}

function renderOverview() {
  const activeCases = preventionCases.filter((c) => c.status !== "completed").length;
  $("overview-kpis").innerHTML = [
    stat("Обучающихся", students.length, "в активном реестре"),
    stat("Социальных показателей", passport.length, "записей в паспорте"),
    stat("Категорий сопровождения", categories.length, "поимённых отметок"),
    stat("Мероприятий", events.length, "в связанном плане"),
    stat("Профилактических записей", activeCases, "активно / на контроле")
  ].join("");
  $("overview-group").innerHTML = detail("Группа",selectedGroup.code) +
    detail("Отделение",groupDepartment(selectedGroup)) +
    detail("Специальность",selectedGroup.specialty) +
    detail("Курс",selectedGroup.course || "—") +
    detail("Классный руководитель",selectedGroup.class_leader_name || "Не назначен") +
    detail("По ведомости",selectedGroup.summary_total);
  $("overview-health").innerHTML = detail("Реестр ФИО",students.length ? "Загружен" : "Пока пуст") +
    detail("Социальные категории",categories.length ? "Доступны" : "Пока нет поимённых отметок") +
    detail("План группы",Object.keys(workspacePlan).length ? "Сохранён" : "Не заполнен") +
    detail("Профилактика",canWorkPrevention(profileRole()) ? "Доступна по роли" : "Нет индивидуального доступа") +
    detail("Права доступа","Проверяются на стороне базы данных");
}
function stat(label,value,note) {
  return '<div class="stat"><span>'+esc(label)+'</span><strong>'+esc(fmt(value))+'</strong><small>'+esc(note||"")+'</small></div>';
}
function detail(label,value) {
  return '<div class="detail-row"><span>'+esc(label)+'</span><strong>'+esc(value ?? "—")+'</strong></div>';
}

function renderStudents() {
  $("student-count").textContent = students.length + " обучающихся";
  if (!students.length) {
    $("student-list").innerHTML = '<div class="empty">Список обучающихся пока не загружен. Администратор или социальный педагог может добавить его через блок загрузки.</div>';
    return;
  }
  $("student-list").innerHTML = '<table class="data-table"><thead><tr><th>№</th><th>Фамилия, имя, отчество</th><th>Возрастная категория</th><th>Социальные отметки</th></tr></thead><tbody>' +
    students.map((s,i) => {
      const flags = categories.filter((c) => c.student_id === s.id);
      return '<tr><td>'+ (i+1) +'</td><td><strong>'+esc(s.full_name)+'</strong></td><td>'+esc(({minor:"Несовершеннолетний",adult:"Совершеннолетний",unknown:"Не указано"})[s.age_status]||"—")+'</td><td>'+esc(flags.map((c)=>categoryLabels[c.category_code]||c.category_code).join("; ")||"—")+'</td></tr>';
    }).join("") + "</tbody></table>";
}

function renderPassport() {
  const latest = passport.reduce((v,p) => !v || String(p.source_date||p.period_start||"") > String(v.source_date||v.period_start||"") ? p : v, null);
  $("passport-period").textContent = latest ? "Срез " + (latest.source_date || latest.period_start || "—") : "Нет даты среза";
  $("passport-metrics").innerHTML = passport.map((p) => stat(metricLabels[p.metric_code] || p.metric_code, p.metric_value, p.source_label || "Агрегированный источник")).join("") ||
    '<div class="empty">Агрегированные показатели по этой группе не найдены.</div>';

  show("category-entry-panel",canEditRoster(profileRole()));
  if (canEditRoster(profileRole())) {
    $("category-student").innerHTML=students.map((s)=>'<option value="'+s.id+'">'+esc(s.full_name)+'</option>').join("");
    $("category-code").innerHTML=Object.entries(categoryLabels).map(([v,l])=>'<option value="'+v+'">'+esc(l)+'</option>').join("");
  }

  const categoryGroups = categories.length
    ? Object.entries(groupBy(categories, (c) => c.category_code)).sort((a,b) => (categoryLabels[a[0]]||a[0]).localeCompare(categoryLabels[b[0]]||b[0],"ru")).map(([code,items]) =>
        '<div class="category-group"><h4>'+esc(categoryLabels[code]||code)+' · '+items.length+'</h4><div class="name-list">'+
        items.map((c) => '<span class="name-chip-wrap"><span class="name-chip">'+esc(fullStudentName(c.student_id))+(c.is_verified ? " · подтверждено" : " · требует проверки")+'</span>'+(canEditRoster(profileRole())?'<button type="button" class="mini-button" data-verify-category="'+c.id+'" data-verified="'+c.is_verified+'">'+(c.is_verified?"Снять подтверждение":"Подтвердить")+'</button>':"")+'</span>').join("")+
        '</div></div>'
      ).join("")
    : '<p class="muted">Социальные категории пока не внесены.</p>';

  const roster = students.length
    ? students.map((s)=>'<span class="name-chip">'+esc(s.full_name)+'</span>').join("")
    : '<span class="muted">Реестр пока не загружен.</span>';

  $("passport-named").innerHTML =
    '<h4>Поимённые приложения социального паспорта</h4>'+categoryGroups+
    '<div class="category-group"><h4>Полный поимённый состав группы · '+students.length+'</h4><div class="name-list">'+roster+'</div></div>';
}
function groupBy(array, keyFn) {
  return array.reduce((obj,item) => {const k=keyFn(item);(obj[k] ||= []).push(item);return obj;},{});
}

$("passport-named").addEventListener("click",async (e)=>{
  const button=e.target.closest("[data-verify-category]");
  if(!button||!canEditRoster(profileRole()))return;
  const verified=button.dataset.verified==="true";
  try{
    const {error}=await db.schema("okpt").from("student_categories").update({
      is_verified:!verified,verified_by:!verified?profile.id:null,updated_at:new Date().toISOString()
    }).eq("id",button.dataset.verifyCategory);
    if(error)throw error;
    await loadSelectedGroup();
    setMessage("app-message",!verified?"Категория подтверждена.":"Подтверждение снято.");
  }catch(error){setMessage("app-message",error.message||"Не удалось изменить подтверждение.",true);}
});

function renderPlan() {
  const editable = canEditPlan(profileRole());
  $("plan-permission").textContent = editable
    ? "Вы редактируете план своей группы. Поимённый список и социальный паспорт подставляются из защищённого реестра."
    : "Режим просмотра. Изменять план может назначенный классный руководитель группы.";
  show("plan-permission", true);
  $("save-plan").disabled = !editable;
  $("plan-editor").innerHTML = chapters.map((chapter,index) => {
    const fields = chapter[1] || [];
    let inner = fields.map(([key,label]) =>
      '<div class="'+(fields.length===1?"full":"")+'"><label for="plan-'+index+'-'+key+'">'+esc(label)+'</label><textarea id="plan-'+index+'-'+key+'" data-plan-chapter="'+index+'" data-plan-field="'+key+'" '+(!editable?"disabled":"")+'>'+esc(workspacePlan[index]?.[key]||"")+'</textarea></div>'
    ).join("");
    if (index === 10) inner = passportAppendixHtml();
    if (index === 13) inner += rosterAppendixHtml();
    if (!fields.length && index !== 10 && index !== 13) inner = '<p class="muted">Специальная структурированная часть главы заполняется данными из других разделов кабинета.</p>';
    return '<details class="chapter" '+(index===0||index===4||index===10||index===13?"open":"")+'><summary><span class="chapter-header"><span>'+(index+1)+'. '+esc(chapter[0])+'</span><span class="pill">'+(index===10?categories.length+" категорий":index===13?students.length+" ФИО":"")+'</span></span></summary><div class="chapter-fields">'+inner+'</div></details>';
  }).join("");
  $("plan-editor").querySelectorAll("[data-plan-field]").forEach((el) => {
    el.addEventListener("input", () => {
      const c = el.dataset.planChapter, f = el.dataset.planField;
      workspacePlan[c] ||= {};
      workspacePlan[c][f] = el.value;
    });
  });
  renderPlanEvents();
}
function passportAppendixHtml() {
  const categoryHtml = categories.length
    ? Object.entries(groupBy(categories,(c)=>c.category_code)).map(([code,list]) =>
        '<p><b>'+esc(categoryLabels[code]||code)+':</b> '+esc(list.map((c)=>fullStudentName(c.student_id)).join("; "))+'</p>'
      ).join("")
    : '<p>Поимённые социальные категории пока не внесены.</p>';
  const rosterHtml = students.length
    ? '<ol>'+students.map((s)=>'<li>'+esc(s.full_name)+'</li>').join("")+'</ol>'
    : '<p>Список обучающихся пока не загружен.</p>';
  return '<div class="full"><h4>Поимённые социальные категории</h4>'+categoryHtml+
    '<h4>Полный список обучающихся группы</h4>'+rosterHtml+'</div>';
}
function rosterAppendixHtml() {
  return '<div class="full"><label>Поимённый список группы · '+students.length+' обучающихся</label><div class="name-list">'+
    (students.map((s) => '<span class="name-chip">'+esc(s.full_name)+'</span>').join("") || '<span class="muted">Список пока не загружен.</span>')+
    '</div></div>';
}
async function savePlan() {
  if (!canEditPlan(profileRole())) return;
  try {
    const { data: old, error: readError } = await db.schema("okpt").from("group_education_plans")
      .select("created_by").eq("group_id",selectedGroup.id).maybeSingle();
    if (readError) throw readError;
    const payload = {
      group_id:selectedGroup.id,
      plan_data:{plan:workspacePlan,events,updatedAt:new Date().toISOString()},
      created_by:old?.created_by || profile.id,
      updated_by:profile.id,
      updated_at:new Date().toISOString()
    };
    const { error } = await db.schema("okpt").from("group_education_plans").upsert(payload,{onConflict:"group_id"});
    if (error) throw error;
    setMessage("app-message","План группы сохранён в защищённой базе данных.");
  } catch (error) {
    setMessage("app-message",error.message || "Не удалось сохранить план.",true);
  }
}
function renderPlanEvents() {
  $("plan-events").innerHTML = events.length ? events.map((e,i) =>
    '<div class="event-row"><b>'+esc(e.title||"Запись")+'</b><span class="pill">'+esc(e.date||"Дата не указана")+'</span><p class="muted">'+esc(e.kind||"Мероприятие")+' · '+esc((e.participantIds||[]).map(fullStudentName).join(", ") || e.participantsLabel || "Группа")+'</p></div>'
  ).join("") : '<div class="empty">Пока нет календарных записей.</div>';
}
$("entry-participants").addEventListener("change", () => {
  const useStudents = $("entry-participants").value === "selected";
  $("entry-students").disabled = !useStudents;
});
$("add-plan-event").addEventListener("click", () => {
  $("plan-event-form").reset();
  $("entry-date").value = today();
  $("entry-students").innerHTML = students.map((s) => '<option value="'+s.id+'">'+esc(s.full_name)+'</option>').join("");
  $("entry-students").disabled = true;
  show("plan-event-form",true);
});
$("cancel-plan-event").addEventListener("click", () => show("plan-event-form",false));
$("plan-event-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const useSelected = $("entry-participants").value === "selected";
  const participantIds = useSelected ? Array.from($("entry-students").selectedOptions).map((o)=>o.value) : [];
  events.push({
    id:crypto.randomUUID(),title:$("entry-title").value.trim(),date:$("entry-date").value,
    kind:$("entry-kind").value,participantsLabel:$("entry-participants").selectedOptions[0].textContent,
    participantIds,result:$("entry-result").value.trim(),chapterIndex:2
  });
  renderPlanEvents(); show("plan-event-form",false);
});


const importHeaderKey = (value) => String(value??"").toLocaleLowerCase("ru-RU")
  .replace(/ё/g,"е").replace(/[^a-zа-я0-9]+/gi,"");
const importNameKey = (value) => String(value??"").trim().replace(/\s+/g," ").toLocaleLowerCase("ru-RU").replace(/ё/g,"е");
const importCategoryLookup = (() => {
  const map=new Map();
  Object.entries(categoryLabels).forEach(([code,label])=>{
    map.set(importHeaderKey(code),code);
    map.set(importHeaderKey(label),code);
  });
  const aliases={
    "детисироты":"orphansList",
    "ребеноксирота":"orphansList",
    "детиоставшиесябезпопеченияродителей":"orphansList",
    "опекаемые":"orphansGuardians",
    "внешнийучет":"externalPreventiveRegister",
    "внешнийпрофилактическийучет":"externalPreventiveRegister",
    "внутреннийучет":"internalRegister",
    "внутреннийпрофилактическийучет":"internalRegister",
    "кдн":"kdn",
    "овд":"police",
    "увд":"police",
    "инвалидность":"invalid",
    "овз":"ovz",
    "инвалидовз":"invalidOvz",
    "многодетные":"largeFamily",
    "малоимущие":"lowIncome",
    "неполнаясемья":"singleParent",
    "общежитие":"dormOct",
    "социальнаястипендия":"socialStipend"
  };
  Object.entries(aliases).forEach(([alias,code])=>map.set(importHeaderKey(alias),code));
  return map;
})();
const genericCategoryHeaders=new Set([
  "категория","категории","социальнаякатегория","социальныекатегории","соцкатегория","соцкатегории",
  "socialcategory","socialcategories","socialcategorycode","socialcategoryname","category","categories","categorycode","categoryname","category1","category2"
]);
function importField(row,aliases) {
  const keys=new Map(Object.keys(row||{}).map(key=>[importHeaderKey(key),row[key]]));
  for(const alias of aliases){
    const key=importHeaderKey(alias);
    if(keys.has(key)&&String(keys.get(key)??"").trim()!=="")return keys.get(key);
  }
  return "";
}
function importDateValue(value) {
  if(value instanceof Date&&!Number.isNaN(value.getTime()))return value.toISOString().slice(0,10);
  const text=String(value??"").trim();
  if(!text)return null;
  let match=text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if(match){const year=+match[1],month=+match[2],day=+match[3],d=new Date(Date.UTC(year,month-1,day));if(d.getUTCFullYear()!==year||d.getUTCMonth()!==month-1||d.getUTCDate()!==day)return null;return year+"-"+String(month).padStart(2,"0")+"-"+String(day).padStart(2,"0");}
  match=text.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
  if(match){
    const day=+match[1],month=+match[2],year=+match[3],d=new Date(Date.UTC(year,month-1,day));
    if(d.getUTCFullYear()!==year||d.getUTCMonth()!==month-1||d.getUTCDate()!==day)return null;
    return year+"-"+String(month).padStart(2,"0")+"-"+String(day).padStart(2,"0");
  }
  return null;
}
function importAgeStatus(value,ageValue="") {
  const text=String(value??"").trim().toLocaleLowerCase("ru-RU").replace(/ё/g,"е");
  if(["minor","несовершеннолетний","несовершеннолетняя","несовершеннолетние","до 18","до18"].includes(text))return "minor";
  if(["adult","совершеннолетний","совершеннолетняя","совершеннолетние","18+","от 18","от18"].includes(text))return "adult";
  if(["unknown","не указано","неизвестно","нет данных"].includes(text))return "unknown";
  const ageText=String(ageValue??"").trim().replace(",",".");
  const age=Number.parseInt(ageText,10);
  if(Number.isFinite(age)&&age>=0&&age<=100)return age<18?"minor":"adult";
  return "unknown";
}
function importCategoryTokens(value) {
  return String(value??"").split(/[;|,\n]+/).map(x=>x.trim()).filter(Boolean);
}
function importCategoryFlag(value) {
  if(value===true||value===1)return true;
  const text=String(value??"").trim().toLocaleLowerCase("ru-RU");
  if(!text)return false;
  return !["нет","не состоит","не указано","нет данных","false","no","0","-","—"].includes(text);
}
function importRowsFromWorkbook(workbook,fileName,XLSX) {
  const merged=new Map(),errors=[],warnings=[];
  const groupByCode=new Map(groups.map(group=>[importHeaderKey(group.code),group]));
  const coveredGroups=new Map();
  let seenRows=0;
  for(const sheetName of workbook.SheetNames){
    const sheetGroup=groupByCode.get(importHeaderKey(sheetName));
    if(sheetGroup)coveredGroups.set(sheetGroup.id,sheetGroup);
    const sheet=workbook.Sheets[sheetName];
    const rows=XLSX.utils.sheet_to_json(sheet,{defval:"",raw:false,blankrows:false});
    for(let index=0;index<rows.length;index++){
      const row=rows[index];
      if(!Object.values(row).some(value=>String(value??"").trim()))continue;
      seenRows++;
      const rawName=importField(row,["ФИО","ФИО обучающегося","Фамилия имя отчество","Полное имя","full_name","full name","student name","student","обучающийся","студент"]);
      const fullName=String(rawName||[
        importField(row,["Фамилия","surname","last name"]),
        importField(row,["Имя","first name","given name"]),
        importField(row,["Отчество","patronymic","middle name"])
      ].filter(Boolean).join(" ")).trim().replace(/\s+/g," ");
      if(!fullName){errors.push(sheetName+" · строка "+(index+2)+": не найдено ФИО.");continue;}
      let rawGroup=importField(row,["Код группы","Код учебной группы","Группа","Учебная группа","Учебная группа код","group_code","group code","group"]);
      if(!String(rawGroup||"").trim())rawGroup=groupByCode.has(importHeaderKey(sheetName))?sheetName:(selectedGroup?.code||"");
      const groupText=String(rawGroup||"").trim().split(/[·—–]/)[0].trim();
      const group=groupByCode.get(importHeaderKey(groupText));
      if(!group){errors.push(sheetName+" · строка "+(index+2)+": группа «"+groupText+"» не найдена в каталоге ОКПТ.");continue;}
      coveredGroups.set(group.id,group);
      const ageStatus=importAgeStatus(importField(row,["Возрастная категория","Возрастной статус","age_status","age status","совершеннолетие"]),importField(row,["Возраст","age"]));
      const previousGroupRaw=String(importField(row,["Предыдущая группа","Исходная группа","Откуда переведён","Откуда переведен","previous_group","previous group"])||"").trim();
      const previousGroupCode=previousGroupRaw.split(/[·—–]/)[0].trim();
      const previousGroup=previousGroupCode?groupByCode.get(importHeaderKey(previousGroupCode)):null;
      if(previousGroupRaw&&!previousGroup)warnings.push(sheetName+" · строка "+(index+2)+": предыдущая группа «"+previousGroupCode+"» не найдена в каталоге ОКПТ.");
      const sourceLabel=String(importField(row,["Основание","Источник категории","Основание категории","source_label","category source"])||"Импорт локального реестра").trim();
      const sourceDateRaw=importField(row,["Дата основания","Дата документа","Дата категории","Дата постановки на учет","source_date","category date","дата"]);
      const sourceDate=importDateValue(sourceDateRaw);
      if(String(sourceDateRaw??"").trim()&&!sourceDate)warnings.push(sheetName+" · строка "+(index+2)+": дата основания «"+String(sourceDateRaw)+"» не распознана, дата не будет записана.");
      const categoryItems=[],unknown=[];
      for(const [header,value] of Object.entries(row)){
        const headerKey=importHeaderKey(header);
        if(genericCategoryHeaders.has(headerKey)||/^категория\d+$/.test(headerKey)||/^category\d+$/.test(headerKey)){
          for(const token of importCategoryTokens(value)){
            const code=importCategoryLookup.get(importHeaderKey(token));
            if(code)categoryItems.push({category_code:code,source_label:sourceLabel,source_date:sourceDate});
            else unknown.push(token);
          }
        }else if(importCategoryLookup.has(headerKey)&&importCategoryFlag(value)){
          categoryItems.push({category_code:importCategoryLookup.get(headerKey),source_label:sourceLabel,source_date:sourceDate});
        }
      }
      const key=group.id+"::"+importNameKey(fullName);
      let person=merged.get(key);
      if(!person){
        person={group,group_id:group.id,full_name:fullName,age_status:ageStatus,previousGroupId:previousGroup?.id||null,previousGroupCode:previousGroup?.code||"",previousGroupConflict:false,categories:[],unknownCategories:[],sheets:new Set()};
        merged.set(key,person);
      }else{
        if(person.age_status==="unknown"&&ageStatus!=="unknown")person.age_status=ageStatus;
        if(previousGroup?.id&&person.previousGroupId&&previousGroup.id!==person.previousGroupId)person.previousGroupConflict=true;
        else if(previousGroup?.id&&!person.previousGroupId){person.previousGroupId=previousGroup.id;person.previousGroupCode=previousGroup.code;}
      }
      person.sheets.add(sheetName);
      person.categories.push(...categoryItems);
      person.unknownCategories.push(...unknown);
    }
  }
  const people=[...merged.values()];
  people.forEach(person=>{
    const seen=new Set();
    person.categories=person.categories.filter(item=>{
      const key=[item.category_code,item.source_label,item.source_date||""].join("::");
      if(seen.has(key))return false;
      seen.add(key);return true;
    });
    person.unknownCategories=[...new Set(person.unknownCategories)];
    if(person.unknownCategories.length)warnings.push(person.full_name+" · неизвестные категории: "+person.unknownCategories.join(", "));
    person.sheets=[...person.sheets].join(", ");
  });
  return {people,errors,warnings,seenRows,coveredGroupIds:[...coveredGroups.keys()],coveredGroupCodes:[...coveredGroups.values()].map(group=>group.code)};
}

function renderStudentImportPreview() {
  const node=$("desktop-student-import-preview-panel");
  const button=$("desktop-student-import-confirm");
  if(!node||!button)return;
  if(!pendingStudentImport){node.classList.add("hidden");node.innerHTML="";button.disabled=true;return;}
  const data=pendingStudentImport;
  const newStudents=data.people.filter(person=>person.matchAction==="new").length;
  const transferStudents=data.people.filter(person=>person.matchAction==="transfer").length;
  const reactivatedStudents=data.people.filter(person=>person.matchAction==="reactivate").length;
  const unchangedStudents=data.people.filter(person=>person.matchAction==="existing").length;
  const ambiguous=data.people.filter(person=>person.matchAction==="ambiguous");
  const categoryCount=data.people.reduce((sum,person)=>sum+(person.categoriesToAdd||[]).length,0);
  const alreadyKnownCategories=data.people.reduce((sum,person)=>sum+(person.duplicateCategories||0),0);
  const reconcile=$("desktop-roster-reconcile")?.checked===true;
  const archiveCandidates=data.archiveCandidates||[];
  const archivedCount=reconcile?archiveCandidates.length:0;
  const previewRows=data.people.slice(0,12).map(person=>{
    const status={new:"Будет добавлен",existing:"Уже в группе",transfer:"Перевод из "+(person.transferFromGroupCode||"другой группы"),reactivate:"Будет восстановлен",ambiguous:"Требует ручного сопоставления"}[person.matchAction]||"Проверить";
    return "<tr><td>"+esc(person.group.code)+"</td><td>"+esc(person.full_name)+"</td><td>"+esc(({minor:"Несовершеннолетний",adult:"Совершеннолетний",unknown:"Не указано"})[person.age_status])+"</td><td>"+fmt(person.categories.length)+"</td><td>"+esc(status)+"</td></tr>";
  }).join("");
  node.innerHTML='<div class="section-title"><div><h4>Проверка перед обновлением · '+esc(data.fileName)+'</h4><p class="muted">Строк файла: '+fmt(data.seenRows)+' · новых: '+fmt(newStudents)+' · без изменений: '+fmt(unchangedStudents)+' · переводов: '+fmt(transferStudents)+' · восстановлений: '+fmt(reactivatedStudents)+' · новых категорий: '+fmt(categoryCount)+' · повторов категорий: '+fmt(alreadyKnownCategories)+'</p></div><span class="pill">'+fmt(data.people.length)+' записей</span></div>'+
    (previewRows?'<div class="table-wrap"><table class="data-table"><thead><tr><th>Группа</th><th>ФИО</th><th>Возраст</th><th>Категорий</th><th>Действие</th></tr></thead><tbody>'+previewRows+'</tbody></table>'+(data.people.length>12?'<p class="muted">Показаны первые 12 строк из '+fmt(data.people.length)+'.</p>':"")+'</div>':'<div class="empty">В выбранных листах нет строк студентов. Можно выполнить сверку пустых списков только при явном подтверждении полной выгрузки.</div>')+
    (reconcile?'<div class="roster-reconcile-summary"><b>Будут архивированы отсутствующие:</b> '+fmt(archivedCount)+' · проверяемые группы: '+esc((data.coveredGroupCodes||[]).join(", ")||"не определены")+'</div>':'<p class="muted">Сверка состава выключена. Отсутствующие студенты останутся в активном списке.</p>')+
    (ambiguous.length?'<div class="import-warning"><b>Нужно ручное сопоставление ('+fmt(ambiguous.length)+'):</b><ul>'+ambiguous.slice(0,12).map(person=>'<li>'+esc(person.full_name)+' · группа '+esc(person.group.code)+' · '+esc(person.matchNote||"найдено несколько совпадений")+'</li>').join("")+'</ul><p>Импорт заблокирован, пока неоднозначные совпадения не разрешены. Это предотвращает случайный перевод или создание дублей.</p></div>':"")+
    (data.errors.length?'<div class="import-warning"><b>Строки, которые не будут импортированы ('+fmt(data.errors.length)+'):</b><ul>'+data.errors.slice(0,12).map(item=>'<li>'+esc(item)+'</li>').join("")+'</ul></div>':"")+
    (data.warnings.length?'<div class="import-warning"><b>Предупреждения ('+fmt(data.warnings.length)+'):</b><ul>'+data.warnings.slice(0,12).map(item=>'<li>'+esc(item)+'</li>').join("")+'</ul></div>':"")+
    '<p class="muted">История переводов и архивирования сохраняется отдельно. Категории добавляются без удаления прежних отметок и получают статус «требует проверки».</p>';
  node.classList.remove("hidden");
  const hasChanges=newStudents+transferStudents+reactivatedStudents+categoryCount+archivedCount>0;
  button.disabled=ambiguous.length>0||!hasChanges;
}

async function checkDesktopStudentImport() {
  if(!isDesktopLocal){setMessage("app-message","Импорт Excel/CSV доступен только в настольной локальной версии.",true);return;}
  const file=$("desktop-student-file")?.files?.[0];
  if(!file){$("desktop-student-import-status").textContent="Сначала выбери файл Excel или CSV.";return;}
  const checkButton=$("desktop-student-import-check");
  checkButton.disabled=true;
  $("desktop-student-import-status").textContent="Читаю файл и сопоставляю студентов, группы и категории…";
  try{
    const XLSX=await import("xlsx");
    const workbook=XLSX.read(await file.arrayBuffer(),{type:"array",cellDates:true});
    const parsed=importRowsFromWorkbook(workbook,file.name,XLSX);
    if(!parsed.people.length&&!parsed.coveredGroupIds.length){
      pendingStudentImport=null;
      $("desktop-student-import-status").textContent="Не найдено групп или строк. Проверь заголовки столбцов и коды листов.";
      renderStudentImportPreview();return;
    }
    const studentsResult=await db.schema("okpt").from("students").select("id,group_id,full_name,age_status,is_active");
    if(studentsResult.error)throw studentsResult.error;
    const currentStudents=studentsResult.data||[];
    const sameGroupIndex=new Map(),activeNameIndex=new Map();
    currentStudents.forEach(student=>{
      const nameKey=importNameKey(student.full_name);
      const groupKey=student.group_id+"::"+nameKey;
      if(!sameGroupIndex.has(groupKey))sameGroupIndex.set(groupKey,[]);
      sameGroupIndex.get(groupKey).push(student);
      if(student.is_active!==false){
        if(!activeNameIndex.has(nameKey))activeNameIndex.set(nameKey,[]);
        activeNameIndex.get(nameKey).push(student);
      }
    });
    const assignedStudentIds=new Set();
    parsed.people.forEach(person=>{
      const nameKey=importNameKey(person.full_name);
      const exact=sameGroupIndex.get(person.group_id+"::"+nameKey)||[];
      let candidate=null,action="new",note="";
      if(exact.length===1){
        candidate=exact[0];
        action=candidate.is_active===false?"reactivate":"existing";
      }else if(exact.length>1){
        action="ambiguous";note="В этой группе уже несколько записей с одинаковым ФИО.";
      }else if(person.previousGroupConflict){
        action="ambiguous";note="В строках одного обучающегося указаны разные предыдущие группы.";
      }else if(person.previousGroupId){
        const previousMatches=(sameGroupIndex.get(person.previousGroupId+"::"+nameKey)||[]);
        const previousActive=previousMatches.filter(student=>student.is_active!==false);
        if(previousActive.length===1){candidate=previousActive[0];action="transfer";}
        else if(previousMatches.length===1&&previousMatches[0].is_active===false){
          action="ambiguous";note="Запись из предыдущей группы уже находится в архиве. Используй ручное восстановление/перевод.";
        }else{
          action="ambiguous";note="В предыдущей группе не найдено единственной активной записи с таким ФИО.";
        }
      }else{
        const matches=activeNameIndex.get(nameKey)||[];
        if(matches.length){
          action="ambiguous";
          note=matches.length===1
            ?"ФИО найдено в другой группе. Укажи столбец «Предыдущая группа» или выполни ручной перевод."
            :"Такое ФИО встречается в нескольких активных группах. Выполни ручное сопоставление.";
        }
      }
      if(candidate&&assignedStudentIds.has(candidate.id)){
        candidate=null;action="ambiguous";note="Одна запись уже сопоставлена другой строке файла.";
      }
      if(candidate){
        assignedStudentIds.add(candidate.id);
        person.existingStudentId=candidate.id;person.existing=true;
        if(action==="transfer"){
          person.transferFromGroupId=candidate.group_id;
          person.transferFromGroupCode=groups.find(group=>group.id===candidate.group_id)?.code||"другая группа";
        }
      }else{person.existingStudentId=null;person.existing=false;}
      person.matchAction=action;person.matchNote=note;
      person.categoriesToAdd=person.categories.slice();person.duplicateCategories=0;
    });
    const studentIds=parsed.people.map(person=>person.existingStudentId).filter(Boolean);
    if(studentIds.length){
      const categoriesResult=await db.schema("okpt").from("student_categories")
        .select("student_id,category_code,source_label,source_date").in("student_id",studentIds);
      if(categoriesResult.error)throw categoriesResult.error;
      const existingCategoryKeys=new Set((categoriesResult.data||[]).map(item=>[item.student_id,item.category_code,item.source_label||"",item.source_date||""].join("::")));
      parsed.people.forEach(person=>{
        if(!person.existingStudentId)return;
        person.categoriesToAdd=person.categoriesToAdd.filter(item=>{
          const key=[person.existingStudentId,item.category_code,item.source_label||"",item.source_date||""].join("::");
          if(existingCategoryKeys.has(key)){person.duplicateCategories++;return false;}
          existingCategoryKeys.add(key);return true;
        });
      });
    }
    const importedKeys=new Set(parsed.people.filter(person=>person.matchAction!=="ambiguous").map(person=>person.group_id+"::"+importNameKey(person.full_name)));
    const movedIds=new Set(parsed.people.filter(person=>person.matchAction==="transfer").map(person=>person.existingStudentId));
    parsed.archiveCandidates=currentStudents.filter(student=>
      student.is_active!==false&&parsed.coveredGroupIds.includes(student.group_id)&&
      !importedKeys.has(student.group_id+"::"+importNameKey(student.full_name))&&!movedIds.has(student.id)
    );
    pendingStudentImport={...parsed,currentStudents,fileName:file.name};
    $("desktop-student-import-status").textContent="Проверка завершена. Проверь переводы, новые категории и список возможного архивирования.";
    renderStudentImportPreview();
  }catch(error){
    pendingStudentImport=null;renderStudentImportPreview();
    $("desktop-student-import-status").textContent="Не удалось проверить файл: "+(error?.message||"ошибка формата");
  }finally{checkButton.disabled=false;}
}

async function importDesktopStudentFile() {
  if(!isDesktopLocal||!pendingStudentImport)return;
  const confirmButton=$("desktop-student-import-confirm");
  confirmButton.disabled=true;
  const reconcile=$("desktop-roster-reconcile")?.checked===true;
  $("desktop-student-import-status").textContent="Обновляю локальный реестр и сохраняю историю изменений…";
  try{
    const data=pendingStudentImport;
    const ambiguous=data.people.filter(person=>person.matchAction==="ambiguous");
    if(ambiguous.length)throw new Error("Сначала разреши неоднозначные совпадения ФИО.");
    const groupIds=[...new Set(data.people.map(person=>person.group_id))];
    let addedStudents=0,transferredStudents=0,reactivatedStudents=0,addedCategories=0,archivedStudents=0;
    const historyRows=[];
    const newPeople=data.people.filter(person=>person.matchAction==="new");
    const studentRows=newPeople.map(person=>({group_id:person.group_id,full_name:person.full_name,age_status:person.age_status,is_active:true}));
    for(let i=0;i<studentRows.length;i+=200){
      const result=await db.schema("okpt").from("students").insert(studentRows.slice(i,i+200));
      if(result.error)throw result.error;
      addedStudents+=result.data?.length??Math.min(200,studentRows.length-i);
    }
    for(const person of data.people){
      if(!person.existingStudentId)continue;
      const prior=data.currentStudents.find(student=>student.id===person.existingStudentId);
      const patch={is_active:true};
      if(person.age_status!=="unknown")patch.age_status=person.age_status;
      if(person.matchAction==="transfer")patch.group_id=person.group_id;
      const updateResult=await db.schema("okpt").from("students").update(patch).eq("id",person.existingStudentId);
      if(updateResult.error)throw updateResult.error;
      if(person.matchAction==="transfer"){
        transferredStudents++;
        historyRows.push({student_id:person.existingStudentId,full_name:person.full_name,change_type:"transfer",from_group_id:prior?.group_id||person.transferFromGroupId,to_group_id:person.group_id,from_group_code:person.transferFromGroupCode||"",to_group_code:person.group.code,source_file:data.fileName,changed_at:new Date().toISOString(),note:"Перевод обнаружен при сопоставлении полного списка контингента."});
      }else if(person.matchAction==="reactivate"){
        reactivatedStudents++;
        historyRows.push({student_id:person.existingStudentId,full_name:person.full_name,change_type:"reactivate",from_group_id:prior?.group_id||person.group_id,to_group_id:person.group_id,from_group_code:person.group.code,to_group_code:person.group.code,source_file:data.fileName,changed_at:new Date().toISOString(),note:"Повторно включён в активный состав по файлу импорта."});
      }
    }
    const archiveRows=reconcile?(data.archiveCandidates||[]):[];
    for(const student of archiveRows){
      const result=await db.schema("okpt").from("students").update({is_active:false}).eq("id",student.id);
      if(result.error)throw result.error;
      historyRows.push({student_id:student.id,full_name:student.full_name,change_type:"archive",from_group_id:student.group_id,to_group_id:null,from_group_code:groups.find(group=>group.id===student.group_id)?.code||"",to_group_code:"",source_file:data.fileName,changed_at:new Date().toISOString(),note:"Отсутствовал в подтверждённой полной выгрузке группы; запись архивирована без удаления истории."});
      archivedStudents++;
    }
    const studentsResult=groupIds.length?await db.schema("okpt").from("students").select("id,group_id,full_name,is_active").in("group_id",groupIds):{data:[],error:null};
    if(studentsResult.error)throw studentsResult.error;
    const studentByKey=new Map((studentsResult.data||[]).filter(student=>student.is_active!==false).map(student=>[student.group_id+"::"+importNameKey(student.full_name),student]));
    const studentIds=[...studentByKey.values()].map(student=>student.id);
    let knownCategoryKeys=new Set();
    if(studentIds.length){
      const categoriesResult=await db.schema("okpt").from("student_categories").select("student_id,category_code,source_label,source_date").in("student_id",studentIds);
      if(categoriesResult.error)throw categoriesResult.error;
      knownCategoryKeys=new Set((categoriesResult.data||[]).map(item=>[item.student_id,item.category_code,item.source_label||"",item.source_date||""].join("::")));
    }
    const categoryRows=[];
    for(const person of data.people){
      const student=studentByKey.get(person.group_id+"::"+importNameKey(person.full_name));
      if(!student)continue;
      for(const item of person.categoriesToAdd||[]){
        const sourceLabel=item.source_label||"Импорт локального реестра";
        const key=[student.id,item.category_code,sourceLabel,item.source_date||""].join("::");
        if(knownCategoryKeys.has(key))continue;
        knownCategoryKeys.add(key);
        categoryRows.push({student_id:student.id,category_code:item.category_code,source_label:sourceLabel,source_date:item.source_date||null,valid_from:item.source_date||null,valid_until:null,created_by:profile?.id||db.localProfile.id,is_verified:false});
      }
    }
    for(let i=0;i<categoryRows.length;i+=200){
      const result=await db.schema("okpt").from("student_categories").insert(categoryRows.slice(i,i+200));
      if(result.error)throw result.error;
      addedCategories+=result.data?.length??Math.min(200,categoryRows.length-i);
    }
    if(historyRows.length){
      for(let i=0;i<historyRows.length;i+=200){
        const result=await db.schema("okpt").from("student_roster_history").insert(historyRows.slice(i,i+200));
        if(result.error)throw result.error;
      }
    }
    const importedPeople=data.people.length;
    pendingStudentImport=null;renderStudentImportPreview();
    $("desktop-student-file").value="";$("desktop-roster-reconcile").checked=false;
    $("desktop-student-import-status").textContent="Готово: добавлено — "+addedStudents+"; переведено — "+transferredStudents+"; восстановлено — "+reactivatedStudents+"; архивировано — "+archivedStudents+"; категорий добавлено — "+addedCategories+"; обработано строк — "+importedPeople+". История сохранена.";
    await loadBaseData();await renderRosterManualActions();await renderRosterHistory();
    if(selectedGroup)await loadSelectedGroup();
  }catch(error){
    $("desktop-student-import-status").textContent="Ошибка сохранения: "+(error?.message||"неизвестная ошибка")+". Проверь журнал перед повторной загрузкой.";
    confirmButton.disabled=false;
  }
}

async function renderRosterManualActions() {
  if(!isDesktopLocal)return;
  const [activeResult,archiveResult]=await Promise.all([
    db.schema("okpt").from("students").select("id,group_id,full_name").eq("is_active",true).order("full_name"),
    db.schema("okpt").from("students").select("id,group_id,full_name").eq("is_active",false).order("full_name")
  ]);
  if(activeResult.error)throw activeResult.error;
  if(archiveResult.error)throw archiveResult.error;
  const active=activeResult.data||[],archived=archiveResult.data||[];
  const groupOptions=groups.map(group=>'<option value="'+esc(group.id)+'">'+esc(group.code)+' · '+esc(group.specialty||"")+'</option>').join("");
  const activeOptions=active.map(student=>{
    const groupCode=groups.find(group=>group.id===student.group_id)?.code||"группа не определена";
    return '<option value="'+esc(student.id)+'">'+esc(student.full_name)+' · '+esc(groupCode)+'</option>';
  }).join("");
  const archiveOptions=archived.map(student=>{
    const groupCode=groups.find(group=>group.id===student.group_id)?.code||"группа не определена";
    return '<option value="'+esc(student.id)+'">'+esc(student.full_name)+' · '+esc(groupCode)+'</option>';
  }).join("");
  $("desktop-roster-transfer-student").innerHTML=activeOptions||'<option value="">Нет активных записей</option>';
  $("desktop-roster-archive-student").innerHTML=activeOptions||'<option value="">Нет активных записей</option>';
  $("desktop-roster-transfer-group").innerHTML=groupOptions||'<option value="">Группы не загружены</option>';
  $("desktop-roster-restore-group").innerHTML=groupOptions||'<option value="">Группы не загружены</option>';
  $("desktop-roster-restore-student").innerHTML=archiveOptions||'<option value="">Архив пуст</option>';
  $("desktop-roster-transfer-confirm").disabled=!active.length||!groups.length;
  $("desktop-roster-archive-confirm").disabled=!active.length;
  $("desktop-roster-restore-confirm").disabled=!archived.length||!groups.length;
}

async function manuallyTransferRosterStudent() {
  const studentId=$("desktop-roster-transfer-student").value;
  const targetGroupId=$("desktop-roster-transfer-group").value;
  const status=$("desktop-roster-manual-status");
  if(!studentId||!targetGroupId)return;
  const [studentResult]=await Promise.all([
    db.schema("okpt").from("students").select("id,group_id,full_name").eq("id",studentId).maybeSingle()
  ]);
  if(studentResult.error)throw studentResult.error;
  const student=studentResult.data;
  const targetGroup=groups.find(group=>group.id===targetGroupId);
  if(!student||!targetGroup)throw new Error("Не удалось определить обучающегося или целевую группу.");
  if(student.group_id===targetGroupId){status.textContent="Обучающийся уже относится к этой группе.";return;}
  const fromGroupCode=groups.find(group=>group.id===student.group_id)?.code||"";
  if(!confirm("Перевести "+student.full_name+" из группы "+fromGroupCode+" в группу "+targetGroup.code+"? Прежние категории и записи сопровождения сохранятся."))return;
  const update=await db.schema("okpt").from("students").update({group_id:targetGroupId}).eq("id",student.id);
  if(update.error)throw update.error;
  const log=await db.schema("okpt").from("student_roster_history").insert({
    student_id:student.id,full_name:student.full_name,change_type:"transfer",
    from_group_id:student.group_id,to_group_id:targetGroupId,
    from_group_code:fromGroupCode,to_group_code:targetGroup.code,
    source_file:"Ручная операция в центре контингента",
    changed_at:new Date().toISOString(),
    note:"Перевод вручную. История профилактического сопровождения и социальные отметки сохранены."
  });
  if(log.error)throw log.error;
  status.textContent="Перевод выполнен. Связанные записи и категории сохранены.";
  await loadBaseData();
  await renderRosterManualActions();
  await renderRosterHistory();
  if(selectedGroup)await loadSelectedGroup();
}

async function manuallyArchiveRosterStudent() {
  const studentId=$("desktop-roster-archive-student").value;
  const status=$("desktop-roster-manual-status");
  if(!studentId)return;
  const result=await db.schema("okpt").from("students").select("id,group_id,full_name").eq("id",studentId).maybeSingle();
  if(result.error)throw result.error;
  const student=result.data;
  if(!student)throw new Error("Запись обучающегося не найдена.");
  const groupCode=groups.find(group=>group.id===student.group_id)?.code||"";
  if(!confirm("Архивировать запись «"+student.full_name+"» из группы "+groupCode+"? Данные и история сопровождения останутся в локальной базе."))return;
  const update=await db.schema("okpt").from("students").update({is_active:false}).eq("id",student.id);
  if(update.error)throw update.error;
  const log=await db.schema("okpt").from("student_roster_history").insert({
    student_id:student.id,full_name:student.full_name,change_type:"archive",
    from_group_id:student.group_id,to_group_id:null,
    from_group_code:groupCode,to_group_code:"",
    source_file:"Ручная операция в центре контингента",
    changed_at:new Date().toISOString(),
    note:"Запись архивирована вручную. Социальные категории и история сопровождения не удалялись."
  });
  if(log.error)throw log.error;
  status.textContent="Запись перенесена в архив. История сохранена.";
  await loadBaseData();
  await renderRosterManualActions();
  await renderRosterHistory();
  if(selectedGroup)await loadSelectedGroup();
}

async function manuallyRestoreRosterStudent() {
  const studentId=$("desktop-roster-restore-student").value;
  const targetGroupId=$("desktop-roster-restore-group").value;
  const status=$("desktop-roster-manual-status");
  if(!studentId||!targetGroupId)return;
  const result=await db.schema("okpt").from("students").select("id,group_id,full_name").eq("id",studentId).maybeSingle();
  if(result.error)throw result.error;
  const student=result.data,targetGroup=groups.find(group=>group.id===targetGroupId);
  if(!student||!targetGroup)throw new Error("Не удалось определить архивную запись или целевую группу.");
  if(!confirm("Восстановить "+student.full_name+" в активный состав группы "+targetGroup.code+"? Существующие категории и история останутся привязаны к записи."))return;
  const fromGroupCode=groups.find(group=>group.id===student.group_id)?.code||"";
  const update=await db.schema("okpt").from("students").update({is_active:true,group_id:targetGroupId}).eq("id",student.id);
  if(update.error)throw update.error;
  const log=await db.schema("okpt").from("student_roster_history").insert({
    student_id:student.id,full_name:student.full_name,change_type:"reactivate",
    from_group_id:student.group_id,to_group_id:targetGroupId,
    from_group_code:fromGroupCode,to_group_code:targetGroup.code,
    source_file:"Ручная операция в центре контингента",
    changed_at:new Date().toISOString(),
    note:"Запись восстановлена вручную из архива."
  });
  if(log.error)throw log.error;
  status.textContent="Запись восстановлена в группу "+targetGroup.code+".";
  await loadBaseData();
  await renderRosterManualActions();
  await renderRosterHistory();
  if(selectedGroup)await loadSelectedGroup();
}

async function renderRosterHistory() {
  const node=$("desktop-roster-history-list");
  const archiveNode=$("desktop-roster-archive-list");
  const caption=$("desktop-roster-history-caption");
  if(!node||!isDesktopLocal)return;
  try{
    const [historyResult,archiveResult]=await Promise.all([
      db.schema("okpt").from("student_roster_history").select("*").order("changed_at",{ascending:false}).limit(100),
      db.schema("okpt").from("students").select("id,group_id,full_name,age_status").eq("is_active",false).order("full_name")
    ]);
    if(historyResult.error)throw historyResult.error;
    if(archiveResult.error)throw archiveResult.error;
    const rows=historyResult.data||[];
    const archived=archiveResult.data||[];
    if(caption)caption.textContent="Записей в журнале: "+fmt(rows.length)+" · архивных записей: "+fmt(archived.length)+" · последние 100 событий";
    if(!rows.length)node.innerHTML='<div class="empty">Переводов и архивирований пока нет.</div>';
    else{
      const labels={transfer:"Перевод",archive:"Архивирование",reactivate:"Восстановление"};
      node.innerHTML='<div class="table-wrap"><table class="data-table"><thead><tr><th>Дата</th><th>Студент</th><th>Операция</th><th>Откуда</th><th>Куда</th><th>Источник</th></tr></thead><tbody>'+
        rows.map(row=>'<tr><td>'+esc(new Date(row.changed_at||row.created_at||Date.now()).toLocaleString("ru-RU"))+'</td><td>'+esc(row.full_name||"")+'</td><td>'+esc(labels[row.change_type]||row.change_type)+'</td><td>'+esc(row.from_group_code||"—")+'</td><td>'+esc(row.to_group_code||"—")+'</td><td>'+esc(row.source_file||"")+'</td></tr>').join("")+
        '</tbody></table></div>';
    }
    if(archiveNode){
      if(!archived.length)archiveNode.innerHTML='<div class="empty">Архивных записей пока нет.</div>';
      else{
        const studentIds=archived.map(student=>student.id);
        const [categoryResult,caseResult]=await Promise.all([
          db.schema("okpt").from("student_categories").select("student_id,category_code").in("student_id",studentIds),
          db.schema("okpt").from("prevention_cases").select("id,student_id").in("student_id",studentIds)
        ]);
        if(categoryResult.error)throw categoryResult.error;
        if(caseResult.error)throw caseResult.error;
        const categoryCounts=new Map(),caseCounts=new Map(),actionCounts=new Map();
        (categoryResult.data||[]).forEach(item=>categoryCounts.set(item.student_id,(categoryCounts.get(item.student_id)||0)+1));
        const caseIds=(caseResult.data||[]).map(item=>item.id);
        (caseResult.data||[]).forEach(item=>caseCounts.set(item.student_id,(caseCounts.get(item.student_id)||0)+1));
        if(caseIds.length){
          const actionResult=await db.schema("okpt").from("prevention_actions").select("case_id").in("case_id",caseIds);
          if(actionResult.error)throw actionResult.error;
          const ownerByCase=new Map((caseResult.data||[]).map(item=>[item.id,item.student_id]));
          (actionResult.data||[]).forEach(item=>{
            const owner=ownerByCase.get(item.case_id);
            if(owner)actionCounts.set(owner,(actionCounts.get(owner)||0)+1);
          });
        }
        archiveNode.innerHTML='<div class="table-wrap"><table class="data-table"><thead><tr><th>ФИО</th><th>Группа</th><th>Возраст</th><th>Социальных отметок</th><th>Случаев сопровождения</th><th>Действий</th><th>Статус</th></tr></thead><tbody>'+
          archived.map(student=>'<tr><td><strong>'+esc(student.full_name)+'</strong></td><td>'+esc(groups.find(group=>group.id===student.group_id)?.code||"Группа не найдена")+'</td><td>'+esc(({minor:"Несовершеннолетний",adult:"Совершеннолетний",unknown:"Не указано"})[student.age_status]||"Не указано")+'</td><td>'+fmt(categoryCounts.get(student.id)||0)+'</td><td>'+fmt(caseCounts.get(student.id)||0)+'</td><td>'+fmt(actionCounts.get(student.id)||0)+'</td><td><span class="status">В архиве · история сохранена</span></td></tr>').join("")+
          '</tbody></table></div>';
      }
    }
  }catch(error){
    node.innerHTML='<div class="empty">Не удалось загрузить журнал: '+esc(error?.message||"ошибка")+'</div>';
    if(archiveNode)archiveNode.innerHTML='<div class="empty">Архив не загружен.</div>';
  }
}

async function downloadStudentImportTemplate() {
  try{
    const XLSX=await import("xlsx");
    const workbook=XLSX.utils.book_new();
    const sheet=XLSX.utils.aoa_to_sheet([
      ["Код группы","Предыдущая группа (если перевод)","ФИО","Возрастная категория","Категории","Основание","Дата основания"],
      ["","","","","","",""]
    ]);
    XLSX.utils.book_append_sheet(workbook,sheet,"Импорт");
    const instructions=XLSX.utils.aoa_to_sheet([
      ["Как подготовить файл для локального импорта ОКПТ"],
      ["Обязательные столбцы: ФИО. Если код группы не указан, используется выбранная в приложении группа."],
      ["Для импорта нескольких групп укажи точный код группы из каталога ОКПТ в каждой строке."],
      ["Категории: перечисляй несколько значений через точку с запятой. Используй названия из социального паспорта или системные коды."],
      ["Можно также сделать отдельный столбец для каждой категории: заголовок — точное название категории, значение — Да / 1 / X."],
      ["Возрастная категория: minor / adult / unknown либо Несовершеннолетний / Совершеннолетний."],
      ["Основание и дата основания относятся к категориям этой строки. Не указывай лишние персональные сведения."],
      ["Импорт локальный: файл и данные сохраняются только в зашифрованной базе текущего Windows-профиля."],
      ["Сверка полного списка включается отдельным флажком. Не включай её для частичной выгрузки."],
      ["При автоматическом переводе укажи в столбце «Предыдущая группа» точный код исходной группы. Совпадение только по ФИО не выполняет перевод автоматически."],
      ["Одинаковые ФИО, запись в архиве или неуказанная предыдущая группа требуют ручной операции."],
      ["Отсутствующие архивируются только для групп, явно обнаруженных по коду группы в строках или названию листа. История не удаляется."]
    ]);
    XLSX.utils.book_append_sheet(workbook,instructions,"Инструкция");
    XLSX.writeFile(workbook,"Шаблон_импорта_студентов_ОКПТ.xlsx");
    $("desktop-student-import-status").textContent="Шаблон Excel скачан.";
  }catch(error){
    $("desktop-student-import-status").textContent="Не удалось создать шаблон: "+(error?.message||"ошибка");
  }
}

async function importRoster() {
  if (!canEditRoster(profileRole())) return;
  const raw = $("roster-input").value.trim();
  if (!raw) return;
  const rows = raw.split(/\r?\n/).map((line)=>line.trim()).filter(Boolean);
  const values = rows.map((line)=>{
    const parts = line.split(/[\t;]/).map((x)=>x.trim());
    const full_name = parts[0];
    const rawAge = (parts[1]||"").toLowerCase();
    const age_status = ["minor","adult","unknown"].includes(rawAge) ? rawAge : "unknown";
    return {group_id:selectedGroup.id,full_name,age_status,is_active:true};
  }).filter((x)=>x.full_name);
  if (!values.length) return;
  try {
    const {error} = await db.schema("okpt").from("students").upsert(values,{
      onConflict:"group_id,full_name",ignoreDuplicates:true
    });
    if (error) throw error;
    $("roster-input").value = "";
    $("roster-status").textContent = "Обработано строк: "+values.length+".";
    await loadSelectedGroup();
  } catch (error) {
    $("roster-status").textContent = error.message || "Ошибка загрузки.";
  }
}

function renderPrevention() {
  if (!canWorkPrevention(profileRole())) {
    $("prevention-access").textContent = "Сводка недоступна в этой роли";
    $("prevention-summary").innerHTML = '<div class="empty">Индивидуальные профилактические записи доступны классному руководителю назначенной группы, социальному педагогу и педагогу-психологу.</div>';
    $("prevention-cases").innerHTML = "";
    return;
  }
  $("prevention-access").textContent = "Защищённый модуль";
  const active = preventionCases.filter((c)=>c.status==="active").length;
  const monitoring = preventionCases.filter((c)=>c.status==="monitoring").length;
  const completed = preventionCases.filter((c)=>c.status==="completed").length;
  $("prevention-summary").innerHTML = stat("Активные",active,"требуют действий")+
    stat("На контроле",monitoring,"назначены контрольные даты")+
    stat("Завершено",completed,"закрытые записи")+
    stat("Действия",preventionActions.length,"зафиксированные шаги");
  if (!preventionCases.length) {
    $("prevention-cases").innerHTML = '<div class="empty">По выбранной группе нет открытых профилактических записей.</div>';
    return;
  }
  $("prevention-cases").innerHTML = preventionCases.map((c) => {
    const acts = preventionActions.filter((a)=>a.case_id===c.id);
    return '<article class="case-card"><div class="case-top"><div><span class="eyebrow dark">'+esc(preventionLabels[c.category_code]||c.category_code)+'</span><h4>'+esc(fullStudentName(c.student_id))+'</h4><span class="muted">Открыто: '+esc(c.opened_on)+' · Повторное рассмотрение: '+esc(c.review_due||"не назначено")+'</span></div><span class="status '+(c.status==="completed"?"completed":"")+'">'+esc(statusLabels[c.status])+'</span></div>'+
      (c.goal?'<p><b>Цель:</b> '+esc(c.goal)+'</p>':"")+
      (c.support_plan?'<p><b>План поддержки:</b> '+esc(c.support_plan)+'</p>':"")+
      (c.result_summary?'<p><b>Результат:</b> '+esc(c.result_summary)+'</p>':"")+
      '<div class="action-list">'+(acts.map((a)=>'<div class="action-item"><b>'+esc(actionLabels[a.action_type]||a.action_type)+'</b> · '+esc(a.action_date)+'<br>'+esc(a.action_note||"")+(a.outcome?"<br><b>Итог:</b> "+esc(a.outcome):"")+(a.next_step?"<br><b>Следующий шаг:</b> "+esc(a.next_step):"")+'</div>').join("")||'<span class="muted">Действия пока не зарегистрированы.</span>')+'</div>'+
      '<form class="event-form prevention-action-form" data-case-id="'+c.id+'"><div class="form-grid"><div><label>Действие</label><select name="action_type">'+Object.entries(actionLabels).map(([v,l])=>'<option value="'+v+'">'+esc(l)+'</option>').join("")+'</select></div><div><label>Дата</label><input name="action_date" type="date" value="'+today()+'" required></div><div class="full"><label>Что сделано</label><textarea name="action_note" rows="2"></textarea></div><div><label>Результат</label><input name="outcome"></div><div><label>Следующий шаг</label><input name="next_step"></div></div><div class="toolbar"><button class="btn secondary" type="submit">Добавить действие</button></div></form>'+
      '<div class="toolbar"><select data-case-status="'+c.id+'">'+Object.entries(statusLabels).map(([v,l])=>'<option value="'+v+'" '+(c.status===v?"selected":"")+'>'+l+'</option>').join("")+'</select><button class="btn ghost" data-case-update="'+c.id+'">Обновить статус</button></div>'+
      '</article>';
  }).join("");
}



$("method-search").addEventListener("input",renderMethodLibrary);

bindPreventionProgramHandlers();
$("test-session-form").addEventListener("submit",createMonitoringSession);
$("test-sessions").addEventListener("submit",createTestIndicator);
$("add-route-step").addEventListener("click",addRouteStepRow);
$("prevention-route-form").addEventListener("submit",createPreventionRoute);
$("routes-list").addEventListener("click",saveRouteStepStatus);
addRouteStepRow();

$("category-entry-form").addEventListener("submit",async (e)=>{
  e.preventDefault();
  if (!canEditRoster(profileRole())) return;
  const studentId=$("category-student").value;
  const code=$("category-code").value;
  const source=$("category-source").value.trim();
  const sourceDate=$("category-date").value||null;
  if(!studentId||!code||!source){setMessage("app-message","Заполни обучающегося, категорию и основание.",true);return;}
  try {
    const {error}=await db.schema("okpt").from("student_categories").insert({
      student_id:studentId,category_code:code,source_label:source,source_date:sourceDate,
      valid_from:sourceDate,created_by:profile.id,is_verified:false
    });
    if(error) throw error;
    $("category-source").value="";
    $("category-date").value="";
    await loadSelectedGroup();
    setMessage("app-message","Социальная отметка добавлена в поимённое приложение паспорта.");
  } catch(error) {
    setMessage("app-message",error.message||"Не удалось сохранить категорию.",true);
  }
});

$("prevention-form").addEventListener("submit",async (e)=>{
  e.preventDefault();
  const studentId=$("prevention-student").value;
  if (!studentId) { setMessage("app-message","Сначала загрузи список обучающихся.",true); return; }
  try {
    const {error} = await db.schema("okpt").from("prevention_cases").insert({
      group_id:selectedGroup.id,student_id:studentId,category_code:$("prevention-category").value,
      status:"active",opened_on:today(),review_due:$("prevention-due").value||null,
      responsible_profile_id:profile.id,goal:$("prevention-goal").value.trim(),
      support_plan:$("prevention-plan").value.trim(),created_by:profile.id,updated_by:profile.id
    });
    if (error) throw error;
    $("prevention-form").reset();
    await loadPrevention(); renderPrevention();
    setMessage("app-message","Запись профилактического сопровождения создана.");
  } catch (error) { setMessage("app-message",error.message || "Не удалось создать запись.",true); }
});
$("prevention-cases").addEventListener("submit",async (e)=>{
  const form=e.target.closest(".prevention-action-form");
  if (!form) return;
  e.preventDefault();
  const fd=new FormData(form);
  try {
    const {error}=await db.schema("okpt").from("prevention_actions").insert({
      case_id:form.dataset.caseId,group_id:selectedGroup.id,
      action_type:fd.get("action_type"),action_date:fd.get("action_date"),
      action_note:fd.get("action_note"),outcome:fd.get("outcome"),
      next_step:fd.get("next_step"),performed_by:profile.id
    });
    if (error) throw error;
    await loadPrevention(); renderPrevention();
    setMessage("app-message","Действие добавлено в историю сопровождения.");
  } catch (error) { setMessage("app-message",error.message || "Не удалось добавить действие.",true); }
});
$("prevention-cases").addEventListener("click",async (e)=>{
  const button=e.target.closest("[data-case-update]");
  if (!button) return;
  const id=button.dataset.caseUpdate;
  const status=document.querySelector("[data-case-status='"+id+"']").value;
  try {
    const {error}=await db.schema("okpt").from("prevention_cases").update({
      status,closed_on:status==="completed"?today():null,updated_by:profile.id,updated_at:new Date().toISOString()
    }).eq("id",id);
    if (error) throw error;
    await loadPrevention(); renderPrevention();
  } catch (error) { setMessage("app-message",error.message || "Не удалось обновить статус.",true); }
});

function buildGroupReport() {
  const from=$("report-from").value, to=$("report-to").value;
  const visibleEvents=events.filter((e)=> (!from||!e.date||e.date>=from) && (!to||!e.date||e.date<=to));
  const body = [];
  body.push("<h1>Отчёт о воспитательной работе</h1><h2>ОКПТ · 2026–2027 учебный год</h2>");
  body.push("<p><b>Отделение:</b> "+esc(groupDepartment(selectedGroup))+"<br><b>Группа:</b> "+esc(selectedGroup.code)+
    "<br><b>Специальность:</b> "+esc(selectedGroup.specialty)+"<br><b>Классный руководитель:</b> "+esc(selectedGroup.class_leader_name||"—")+
    "<br><b>Период:</b> "+esc(from||"—")+" — "+esc(to||"—")+"</p>");
  body.push("<h2>Цель и задачи</h2><p><b>Цель:</b> "+esc(workspacePlan[0]?.goal||"Не заполнена")+"</p><p><b>Задачи:</b> "+esc(workspacePlan[0]?.tasks||"Не заполнены")+"</p>");
  body.push("<h2>Проведённые мероприятия и записи</h2><p>Количество: "+visibleEvents.length+"</p>");
  body.push("<table><thead><tr><th>№</th><th>Дата</th><th>Направление</th><th>Наименование</th><th>Участники</th><th>Результат</th></tr></thead><tbody>"+
    visibleEvents.map((e,i)=>"<tr><td>"+(i+1)+"</td><td>"+esc(e.date||"—")+"</td><td>"+esc(e.kind||"—")+"</td><td>"+esc(e.title||"—")+"</td><td>"+esc((e.participantIds||[]).map(fullStudentName).join(", ")||e.participantsLabel||"Группа")+"</td><td>"+esc(e.result||"—")+"</td></tr>").join("")+
    "</tbody></table>");
  body.push("<h2>Содержание рабочего плана по 14 главам</h2>"+chapters.map((chapter,index)=>{const vals=(chapter[1]||[]).map(([key,label])=>workspacePlan[index]?.[key]?"<p><b>"+esc(label)+":</b> "+esc(workspacePlan[index][key]).replace(/\n/g,"<br>")+"</p>":"").join("");return "<h3>"+(index+1)+". "+esc(chapter[0])+"</h3>"+vals+(index===10?passportAppendixHtml():"");}).join(""));
  body.push("<h2>Социальный паспорт группы</h2><table><thead><tr><th>Показатель</th><th>Количество</th></tr></thead><tbody>"+
    passport.map((p)=>"<tr><td>"+esc(metricLabels[p.metric_code]||p.metric_code)+"</td><td>"+fmt(p.metric_value)+"</td></tr>").join("")+"</tbody></table>");
  body.push("<h2>Поимённые приложения к социальному паспорту</h2>"+namedAppendixHtml(students,categories));
  body.push("<h2>Список обучающихся группы</h2><p>Полный список приведён в приложении к социальному паспорту.</p>");
  const activeCases=preventionCases.filter((c)=>c.status==="active").length;
  const monitoringCases=preventionCases.filter((c)=>c.status==="monitoring").length;
  const completedCases=preventionCases.filter((c)=>c.status==="completed").length;
  body.push("<h2>Профилактическая работа — свод по группе</h2><p>Активных записей: "+activeCases+"; на контроле: "+monitoringCases+"; завершено: "+completedCases+"; выполнено действий сопровождения: "+preventionActions.length+". Индивидуальные записи и заметки доступны в отдельном защищённом модуле.</p>");
  body.push("<h2>Самоанализ</h2><p>"+esc(workspacePlan[11]?.achievements||"Не заполнен")+"</p><p><b>Затруднения:</b> "+esc(workspacePlan[11]?.difficulties||"—")+"</p><p><b>Дальнейшие шаги:</b> "+esc(workspacePlan[11]?.nextSteps||"—")+"</p>");
  reportHtml = wrapDocument(body.join(""));
  $("group-report-preview").innerHTML = body.join("");
  return reportHtml;
}
function namedAppendixHtml(studentsList,cats) {
  const map=new Map(studentsList.map((s)=>[s.id,s.full_name]));
  const valid=cats.filter((c)=>map.has(c.student_id));
  const categoryHtml = valid.length
    ? Object.entries(groupBy(valid,(c)=>c.category_code)).map(([code,list]) =>
        "<p><b>"+esc(categoryLabels[code]||code)+" ("+list.length+"):</b> "+esc(list.map((c)=>map.get(c.student_id)).join("; "))+"</p>"
      ).join("")
    : "<p>Поимённые категориальные отметки не внесены.</p>";
  const rosterHtml = studentsList.length
    ? "<ol>"+studentsList.map((s)=>"<li>"+esc(s.full_name)+"</li>").join("")+"</ol>"
    : "<p>Список обучающихся не загружен.</p>";
  return "<h3>Социальные категории</h3>"+categoryHtml+
    "<h3>Полный поимённый список группы</h3>"+rosterHtml;
}
function wrapDocument(body) {
  return '<!doctype html><html lang="ru"><head><meta charset="utf-8"><style>body{font-family:Arial,sans-serif;font-size:11pt;line-height:1.45;margin:25px}h1,h2{text-align:center}h2{margin-top:24px}table{width:100%;border-collapse:collapse;margin:12px 0}td,th{border:1px solid #8798a7;padding:6px;vertical-align:top}th{background:#edf2f6}</style></head><body>'+body+'</body></html>';
}
function downloadHtml(filename,html) {
  const blob=new Blob(["\ufeff",html],{type:"application/msword"});
  const url=URL.createObjectURL(blob);
  const a=document.createElement("a");a.href=url;a.download=filename;a.click();URL.revokeObjectURL(url);
}
function printHtml(html) {
  const win=window.open("","_blank");
  if(!win){setMessage("app-message","Разреши всплывающие окна для печати.",true);return;}
  win.document.open();win.document.write(html);win.document.close();win.focus();win.print();
}
function renderReports() { buildGroupReport(); }
$("make-report").addEventListener("click",buildGroupReport);
$("download-group-report").addEventListener("click",()=>downloadHtml("Отчёт_"+selectedGroup.code+".doc",buildGroupReport()));
$("print-group-report").addEventListener("click",()=>printHtml(buildGroupReport()));

async function loadAdminData() {
  const {data,error}=await db.schema("public").rpc("okpt_admin_prevention_summary");
  if (error) {
    adminPrevention=null;
    setMessage("app-message","Не удалось загрузить сводную профилактическую статистику: "+error.message,true);
  } else adminPrevention=data;
  const [sRes,cRes,pRes,tRes]=await Promise.all([
    db.schema("okpt").from("students").select("id,group_id,full_name,age_status,is_active").eq("is_active",true),
    db.schema("okpt").from("student_categories").select("id,student_id,category_code,is_verified"),
    db.schema("okpt").from("group_social_passports").select("group_id,metric_code,metric_value,source_date"),
    db.schema("okpt").from("test_monitoring_sessions").select("id,group_id,test_kind,test_date,participants_count,eligible_count")
  ]);
  if (sRes.error) throw sRes.error;
  if (cRes.error) throw cRes.error;
  if (pRes.error) throw pRes.error;
  if (tRes.error) throw tRes.error;
  allAdminData={students:sRes.data||[],categories:cRes.data||[],passport:pRes.data||[],testSessions:tRes.data||[]};
}
function getAdminCategoryStats(d) {
  const departmentList = departments.slice().sort((a,b)=>a.name.localeCompare(b.name,"ru"));
  const groupById = new Map(groups.map((g)=>[g.id,g]));
  const studentById = new Map(d.students.map((s)=>[s.id,s]));
  const peopleByCategoryDepartment = new Map();

  // A student is counted once per category and department.
  // If duplicate source rows exist, a verified row takes precedence.
  d.categories.forEach((category)=>{
    const student = studentById.get(category.student_id);
    if (!student) return;
    const group = groupById.get(student.group_id);
    if (!group) return;
    const departmentId = group.department_id;
    const key = category.category_code + "::" + departmentId;
    if (!peopleByCategoryDepartment.has(key)) peopleByCategoryDepartment.set(key,new Map());
    const people = peopleByCategoryDepartment.get(key);
    people.set(student.id,Boolean(people.get(student.id)) || Boolean(category.is_verified));
  });

  const categoryCodes = Array.from(new Set(d.categories.map((x)=>x.category_code)))
    .sort((a,b)=>(categoryLabels[a]||a).localeCompare(categoryLabels[b]||b,"ru"));
  const rows = categoryCodes.map((code)=>{
    const cells = departmentList.map((department)=>{
      const people = peopleByCategoryDepartment.get(code + "::" + department.id) || new Map();
      let confirmed = 0;
      people.forEach((isVerified)=>{if(isVerified) confirmed++;});
      const total = people.size;
      return {departmentId:department.id,total,confirmed,pending:total-confirmed};
    });
    return {
      code,
      label:categoryLabels[code]||code,
      cells,
      total:cells.reduce((sum,x)=>sum+x.total,0)
    };
  });
  const totals = rows.reduce((acc,row)=>{
    row.cells.forEach((cell)=>{
      acc.total += cell.total;
      acc.confirmed += cell.confirmed;
      acc.pending += cell.pending;
    });
    return acc;
  },{total:0,confirmed:0,pending:0});
  return {departmentList,rows,totals};
}

function renderAdminCategoryChart(d) {
  const node = $("admin-category-chart");
  if (!node) return;
  const summary = getAdminCategoryStats(d);
  const {departmentList,rows,totals} = summary;
  if (!rows.length) {
    node.innerHTML = "<h4>Особые категории обучающихся · по отделениям</h4><div class='empty'>Индивидуальные отметки пока не загружены.</div>";
    return;
  }

  const departmentColors = ["#2563a6","#16836e","#bd812b","#8064a8","#b15d72"];
  const maxValue = Math.max(1,...rows.flatMap((row)=>row.cells.map((cell)=>cell.total)));
  const headers = departmentList.map((department,index)=>
    "<div class='category-matrix-department'><span class='category-dot' style='background:"+departmentColors[index%departmentColors.length]+"'></span>"+esc(department.name)+"</div>"
  ).join("");
  const body = rows.map((row)=>{
    const cells = row.cells.map((cell,index)=>{
      const max = maxValue;
      const confirmedWidth = cell.confirmed / max * 100;
      const pendingWidth = cell.pending / max * 100;
      return "<div class='category-matrix-cell'>"+
        "<div class='category-matrix-value'><strong>"+fmt(cell.total)+"</strong><small>подтв. "+fmt(cell.confirmed)+" · проверка "+fmt(cell.pending)+"</small></div>"+
        "<div class='category-matrix-track' aria-label='"+esc(departmentList[index].name)+": "+fmt(cell.total)+" студентов'>"+
          "<span class='category-matrix-confirmed' style='width:"+confirmedWidth.toFixed(2)+"%;background:"+departmentColors[index%departmentColors.length]+"'></span>"+
          "<span class='category-matrix-pending' style='width:"+pendingWidth.toFixed(2)+"%;background:"+departmentColors[index%departmentColors.length]+"'></span>"+
        "</div></div>";
    }).join("");
    return "<div class='category-matrix-row'><div class='category-matrix-label'>"+esc(row.label)+"</div>"+cells+"</div>";
  }).join("");

  node.innerHTML = "<div class='section-title'><div><h3>Особые категории обучающихся · по отделениям</h3>"+
    "<p class='muted'>Количество уникальных студентов в каждой категории. Один студент может учитываться в нескольких разных категориях.</p></div>"+
    "<span class='pill'>"+fmt(rows.length)+" категорий</span></div>"+
    "<div class='category-chart-summary'><span class='pill'>Всего отметок: "+fmt(totals.total)+"</span>"+
    "<span class='pill category-pill-confirmed'>Подтверждено: "+fmt(totals.confirmed)+"</span>"+
    "<span class='pill category-pill-pending'>Требует проверки: "+fmt(totals.pending)+"</span></div>"+
    "<div class='category-matrix-scroll'><div class='category-matrix'>"+
      "<div class='category-matrix-header'><div>Категория</div>"+headers+"</div>"+
      body+
    "</div></div>"+
    "<div class='category-chart-legend'><span><i class='legend-solid'></i>Подтверждённые записи</span><span><i class='legend-soft'></i>Записи на проверке</span></div>"+
    (totals.pending ? "<p class='notice category-chart-notice'>В диаграмме есть предварительные социальные отметки. Они не считаются подтверждёнными до проверки основания ответственным сотрудником.</p>" : "");
}

function renderAdmin() {
  if (profileRole()!=="admin") return;
  const d=allAdminData||{students:[],categories:[],passport:[]};
  const t=d.students.length, counts=d.categories.length;
  $("admin-kpis").innerHTML = stat("Учебных групп",groups.length,"доступны в реестре")+
    stat("Обучающихся",t,"поимённый реестр")+
    stat("Социальных категорий",counts,"поимённые отметки")+
    stat("Записей паспорта",d.passport.length,"агрегированные показатели")+
    stat("Профилактических случаев",adminPrevention?.cases_total||0,"всего в системе");
  renderAdminCategoryChart(d);
  const testRows = d.testSessions || [];
  const sptRows = testRows.filter((x)=>x.test_kind==="spt");
  const mbosRows = testRows.filter((x)=>x.test_kind==="mbos");
  const testParticipants = testRows.reduce((sum,x)=>sum+Number(x.participants_count||0),0);
  const testByDepartment = departments.map((department)=>{
    const ids = new Set(groups.filter((g)=>g.department_id===department.id).map((g)=>g.id));
    const rows = testRows.filter((x)=>ids.has(x.group_id));
    return {name:department.name,spt:rows.filter((x)=>x.test_kind==="spt").length,mbos:rows.filter((x)=>x.test_kind==="mbos").length};
  });
  $("admin-testing-summary").innerHTML = "<h4>СПТ и МБОС · агрегированная статистика</h4>"+
    '<div class="stats-grid">'+stat("СПТ",sptRows.length,"групповых обследований")+stat("МБОС",mbosRows.length,"мониторингов среды")+stat("Участий",testParticipants,"суммарно по волнам")+'</div>'+
    '<div class="table-wrap"><table class="data-table"><thead><tr><th>Отделение</th><th>СПТ</th><th>МБОС</th></tr></thead><tbody>'+
    testByDepartment.map((x)=>"<tr><td>"+esc(x.name)+"</td><td>"+fmt(x.spt)+"</td><td>"+fmt(x.mbos)+"</td></tr>").join("")+
    '</tbody></table></div><p class="muted">Показываются только агрегированные записи по группам; индивидуальные ответы и персональные профили не раскрываются.</p>';
  $("admin-prevention").innerHTML = "<h4>Профилактическая работа · агрегировано</h4>"+
    detail("Активные случаи",adminPrevention?.active||0)+
    detail("На контроле",adminPrevention?.monitoring||0)+
    detail("Завершённые",adminPrevention?.completed||0)+
    detail("Действий за 30 дней",adminPrevention?.actions_last_30_days||0)+
    '<p class="muted">Административная панель не раскрывает содержание индивидуальных профилактических случаев.</p>';
  const byGroup=new Map();
  d.students.forEach((s)=>byGroup.set(s.group_id,(byGroup.get(s.group_id)||0)+1));
  $("admin-groups").innerHTML = "<h4>Групповые сведения и поимённые приложения</h4><div class='table-wrap'><table class='data-table'><thead><tr><th>Группа</th><th>Отделение</th><th>Руководитель</th><th>Фактический список</th><th>Категории / фамилии</th></tr></thead><tbody>"+
    groups.map((g)=>{
      const roster=d.students.filter((s)=>s.group_id===g.id);
      const groupCats=d.categories.filter((c)=>roster.some((s)=>s.id===c.student_id));
      return "<tr><td><b>"+esc(g.code)+"</b></td><td>"+esc(groupDepartment(g))+"</td><td>"+esc(g.class_leader_name)+"</td><td>"+fmt(roster.length)+" / "+fmt(g.summary_total)+"</td><td><details><summary>"+groupCats.length+" отметок · открыть</summary><p><b>Обучающиеся:</b> "+esc(roster.map((s)=>s.full_name).join("; ")||"Список не загружен")+"</p>"+namedAppendixHtml(roster,groupCats)+"</details></td></tr>";
    }).join("")+
    "</tbody></table></div>";
}
function buildAdminReport() {
  const d=allAdminData||{students:[],categories:[],passport:[]};
  const byGroup = new Map(groups.map((g)=>[g.id,g]));
  const body=["<h1>Сводный отчёт по воспитательной работе</h1><h2>ОКПТ · 2026–2027 учебный год</h2>"];
  body.push("<p>Учебных групп: "+groups.length+"; активных карточек обучающихся: "+d.students.length+"; категорийных отметок: "+d.categories.length+".</p>");
  body.push("<h2>Свод по группам</h2><table><thead><tr><th>Группа</th><th>Отделение</th><th>Классный руководитель</th><th>Поимённый реестр</th><th>Отметки соцпаспорта</th></tr></thead><tbody>"+
    groups.map((g)=>{
      const roster=d.students.filter((s)=>s.group_id===g.id);
      const cats=d.categories.filter((c)=>roster.some((s)=>s.id===c.student_id));
      return "<tr><td>"+esc(g.code)+"</td><td>"+esc(groupDepartment(g))+"</td><td>"+esc(g.class_leader_name)+"</td><td>"+roster.length+"</td><td>"+cats.length+"</td></tr>";
    }).join("")+"</tbody></table>");
  body.push("<h2>Профилактическая работа — агрегированные показатели</h2><p>Всего записей: "+fmt(adminPrevention?.cases_total||0)+
    "; активные: "+fmt(adminPrevention?.active||0)+"; на контроле: "+fmt(adminPrevention?.monitoring||0)+
    "; завершено: "+fmt(adminPrevention?.completed||0)+"; действий за 30 дней: "+fmt(adminPrevention?.actions_last_30_days||0)+".</p>");
  (adminPrevention?.departments||[]).forEach((x)=>body.push("<p>"+esc(x.department)+": всего "+fmt(x.cases)+", активных "+fmt(x.active)+", на контроле "+fmt(x.monitoring)+", завершено "+fmt(x.completed)+".</p>"));
  body.push("<h2>Поимённые приложения по социальным категориям</h2>");
  groups.forEach((g)=>{
    const roster=d.students.filter((s)=>s.group_id===g.id);
    const cats=d.categories.filter((c)=>roster.some((s)=>s.id===c.student_id));
    body.push("<h3>"+esc(g.code)+" · "+esc(groupDepartment(g))+"</h3>");

    const groupMetrics=d.passport.filter((p)=>p.group_id===g.id);
    if(groupMetrics.length){body.push("<p><b>Агрегированные показатели социального паспорта:</b></p><table><thead><tr><th>Показатель</th><th>Значение</th></tr></thead><tbody>"+groupMetrics.map((p)=>"<tr><td>"+esc(metricLabels[p.metric_code]||p.metric_code)+"</td><td>"+fmt(p.metric_value)+"</td></tr>").join("")+"</tbody></table>");}
    body.push(namedAppendixHtml(roster,cats));
  });
  return wrapDocument(body.join(""));
}
$("download-admin-report").addEventListener("click",()=>downloadHtml("Сводный_отчёт_ОКПТ.doc",buildAdminReport()));

async function loadStaffDirectory() {
  if (profileRole()!=="admin") return;
  if(isDesktopLocal){
    $("staff-invite-form").classList.add("hidden");
    $("staff-invite-list").innerHTML="<p class='muted'>В локальном режиме отдельные учётные записи не создаются. Доступ к файлу базы привязан к текущей учётной записи Windows.</p>";
    return;
  }
  const {data,error}=await db.schema("okpt").from("staff_directory")
    .select("id,full_name,role,department_id,auth_user_id,profile_id,is_active")
    .eq("is_active",true).order("full_name");
  if (error) throw error;
  staff=data||[];
  const eligible=staff.filter((s)=>!s.auth_user_id&&!s.profile_id&&
    (!["class_leader","department_head","department_curator"].includes(s.role)||s.department_id));
  $("staff-select").innerHTML=eligible.map((s)=>'<option value="'+s.id+'">'+esc(s.full_name)+' · '+esc(roles[s.role]||s.role)+'</option>').join("");
  $("staff-invite-list").innerHTML="<table class='data-table'><thead><tr><th>Сотрудник</th><th>Роль</th><th>Учётная запись</th></tr></thead><tbody>"+
    staff.map((s)=>"<tr><td>"+esc(s.full_name)+"</td><td>"+esc(roles[s.role]||s.role)+"</td><td>"+(s.auth_user_id||s.profile_id?"Связана":"Не приглашён")+"</td></tr>").join("")+
    "</tbody></table>";
}
$("staff-invite-form").addEventListener("submit",async (e)=>{
  e.preventDefault();
  const staffId=$("staff-select").value;
  const email=$("staff-email").value.trim();
  if(!staffId||!email)return;
  $("staff-invite-status").textContent="Отправка приглашения…";
  const {data,error}=await db.functions.invoke("okpt-staff-invite",{body:{staff_id:staffId,email}});
  if(error) {
    $("staff-invite-status").textContent=error.message||"Не удалось отправить приглашение.";
    return;
  }
  $("staff-invite-status").textContent="Приглашение отправлено: "+(data?.staff_name||email)+".";
  $("staff-email").value="";
  await loadStaffDirectory();
});

$("department-filter").addEventListener("change",()=>{
  $("course-filter").value="all";
  renderGroupPicker();
});
$("course-filter").addEventListener("change",renderGroupPicker);
$("group-search").addEventListener("input",renderGroupPicker);
$("group-filter-reset").addEventListener("click",()=>{
  $("department-filter").value="all";
  $("course-filter").value="all";
  $("group-search").value="";
  renderGroupPicker();
});
$("group-select").addEventListener("change",async ()=>{
  selectedGroup=groups.find((g)=>g.id===$("group-select").value)||null;
  if (!selectedGroup) return;
  renderGroupPicker();
  await loadSelectedGroup();
});
document.addEventListener("click",(event)=>{
  const button=event.target.closest("#workspace-tabs button[data-tab]");
  if(!button||button.classList.contains("hidden"))return;
  event.preventDefault();
  setTab(button.dataset.tab);
});
$("save-plan").addEventListener("click",savePlan);
$("import-roster").addEventListener("click",importRoster);
$("desktop-student-import-check").addEventListener("click",checkDesktopStudentImport);
$("desktop-student-import-confirm").addEventListener("click",importDesktopStudentFile);
$("desktop-student-template").addEventListener("click",downloadStudentImportTemplate);
$("desktop-roster-reconcile").addEventListener("change",renderStudentImportPreview);
$("desktop-roster-history-refresh").addEventListener("click",renderRosterHistory);
$("desktop-roster-transfer-confirm").addEventListener("click",()=>manuallyTransferRosterStudent().catch(error=>$("desktop-roster-manual-status").textContent=error?.message||"Ошибка перевода."));
$("desktop-roster-archive-confirm").addEventListener("click",()=>manuallyArchiveRosterStudent().catch(error=>$("desktop-roster-manual-status").textContent=error?.message||"Ошибка архивирования."));
$("desktop-roster-restore-confirm").addEventListener("click",()=>manuallyRestoreRosterStudent().catch(error=>$("desktop-roster-manual-status").textContent=error?.message||"Ошибка восстановления."));

$("forgot-password").addEventListener("click",async()=>{
  const email=$("email").value.trim();
  if(!email){setMessage("auth-message","Сначала введи рабочую электронную почту, для которой создана учётная запись.",true);return;}
  try{
    const {error}=await db.auth.resetPasswordForEmail(email,{redirectTo:window.location.href.split("?")[0]});
    if(error)throw error;
    setMessage("auth-message","Если для этого адреса есть учётная запись, Supabase отправит письмо со ссылкой для сброса пароля. Проверь входящие и папку «Спам».");
  }catch(error){setMessage("auth-message",error.message||"Не удалось отправить ссылку для сброса пароля.",true);}
});
$("password-recovery-form").addEventListener("submit",async(e)=>{
  e.preventDefault();
  const password=$("new-password").value;
  if(password.length<10){setMessage("recovery-message","Пароль должен содержать не менее 10 символов.",true);return;}
  if(password!==$("confirm-password").value){setMessage("recovery-message","Пароли не совпадают.",true);return;}
  try{
    const {error}=await db.auth.updateUser({password});
    if(error)throw error;
    recoveryMode=false;
    await db.auth.signOut({scope:"local"});
    show("password-recovery-view",false);show("auth-view",true);
    setMessage("auth-message","Пароль изменён. Теперь войди в кабинет с новым паролем.");
    $("password-recovery-form").reset();
  }catch(error){setMessage("recovery-message",error.message||"Не удалось изменить пароль.",true);}
});

function renderDemoTesting(){
  $("demo-session-list").innerHTML=demoTestRecords.map((x)=>'<article class="demo-session"><div class="test-session-head"><div><span class="eyebrow dark">'+esc(testKindLabels[x.kind])+'</span><h4>'+esc(x.group)+' · '+esc(x.period)+'</h4><span class="muted">'+esc(x.date)+' · прошли '+fmt(x.participants)+' из '+fmt(x.eligible)+'</span></div><span class="pill">'+(x.eligible?Math.round(x.participants/x.eligible*100):0)+'%</span></div><p>'+esc(x.result)+'</p></article>').join("");
}
function renderDemoRoute(){
  if($("demo-route-title")) $("demo-route-title").textContent=demoRouteTitle;
  $("demo-route-list").innerHTML=demoRouteSteps.map((x,i)=>'<div class="route-step"><div class="route-step-number">'+(i+1)+'</div><div><strong>'+esc(x.stage)+'</strong><small>'+esc(x.action)+'</small></div><div><strong>'+esc(x.owner||"Ответственный не назначен")+'</strong><small>Срок: '+esc(x.due||"не указан")+'</small></div><div class="muted">Ожидаемый результат:<small>'+esc(x.result||"не указан")+'</small></div></div>').join("");
}
let demoDepartments = [];
let demoStudyGroups = [];
let demoRpvOutcomes = [];
const demoPreventiveHours = [
 {id:"2026-09",month:"2026-09",direction:"Адаптация",methodTopicIds:["adaptation"],title:"Мы — часть колледжа: адаптация, чувство принадлежности и помощь",summary:"Правила безопасного взаимодействия, значимые взрослые и службы колледжа, способы обратиться за поддержкой."},
 {id:"2026-10",month:"2026-10",direction:"Цифровая безопасность",methodTopicIds:["digital-safety"],title:"Цифровая безопасность: личные данные, мошенничество и кибербуллинг",summary:"Цифровой след, фишинг, защита аккаунта, кибербуллинг и безопасное обращение за помощью."},
 {id:"2026-11",month:"2026-11",direction:"Травля и конфликты",methodTopicIds:["bullying-conflict"],title:"Конфликт без травли: уважение, личные границы и восстановительный диалог",summary:"Различие конфликта и травли, роль свидетелей, безопасное обращение к взрослому, добровольный восстановительный диалог."},
 {id:"2026-12",month:"2026-12",direction:"Правовая грамотность",methodTopicIds:["legal-literacy"],title:"Права, обязанности и ответственность: как принимать безопасные решения",summary:"Права обучающихся, ответственность в реальной и цифровой среде, защита чести и достоинства."},
 {id:"2027-01",month:"2027-01",direction:"Профилактика ПАВ",methodTopicIds:["substances"],title:"Здоровые привычки и профилактика ПАВ: мифы, влияние, поддержка",summary:"Факторы защиты, групповое давление, мифы о безопасности, навыки отказа и поиск помощи."},
 {id:"2027-02",month:"2027-02",direction:"Эмоциональная грамотность",methodTopicIds:["crisis-support","family-partnership"],title:"Эмоциональная грамотность: стресс, саморегуляция и обращение за помощью",summary:"Распознавание эмоционального напряжения, саморегуляция, поддерживающее общение и доступные маршруты помощи."},
 {id:"2027-03",month:"2027-03",direction:"Личные границы",methodTopicIds:["bullying-conflict","family-partnership"],title:"Личные границы и отношения без давления",summary:"Уважение, согласие, давление и манипуляции, безопасное прекращение нежелательного контакта."},
 {id:"2027-04",month:"2027-04",direction:"Кризисная грамотность",methodTopicIds:["crisis-support"],title:"Когда нужна помощь: как заметить кризис и не оставлять человека одного",summary:"Как заметить неблагополучие, безопасно выслушать, передать сигнал специалисту и действовать при угрозе."},
 {id:"2027-05",month:"2027-05",direction:"Защита от манипуляций",methodTopicIds:["digital-safety","legal-literacy"],title:"Критическое мышление и защита от манипуляций и опасного вовлечения",summary:"Проверка источников, распознавание обмана, давления, принуждения и опасных предложений."},
 {id:"2027-06",month:"2027-06",direction:"Летняя безопасность",methodTopicIds:["adaptation","legal-literacy"],title:"Летняя безопасность, ответственная занятость и безопасный досуг",summary:"Безопасность в общественных местах, цифровые риски, трудовые права молодых работников и безопасный досуг."}
];
let demoHourCompletions=[];
let demoMonthlyReports=[];
function demoMonthLabel(value) {
 const d=new Date(value+"-01T00:00:00");
 return Number.isNaN(d.getTime())?value:d.toLocaleDateString("ru-RU",{month:"long",year:"numeric"});
}
function renderDemoPreventionHours() {
 const month=$("demo-hour-month").value||preventionMonthValue();
 const group=demoStudyGroups.find(g=>g.code===$("demo-hour-group").value);
 const hours=demoPreventiveHours.filter(x=>x.month===month);
 const done=hours.filter(h=>demoHourCompletions.some(x=>x.hourId===h.id&&x.groupCode===group?.code));
 $("demo-hour-summary").innerHTML=
  stat("Тем месяца",hours.length,"учебный план 2026–2027")+
  stat("Проведено группой",done.length,"локальные демо-отметки")+
  stat("Группа",group?.code||"—","из актуального каталога ОКПТ")+
  stat("Обучающихся по каталогу",group?.roster_total??group?.summary_total??"—","только численность, без ФИО");
 $("demo-hour-list").innerHTML=hours.map(h=>{
  const record=demoHourCompletions.find(x=>x.hourId===h.id&&x.groupCode===group?.code);
  const rawHeadcount=group?.roster_total??group?.summary_total??0;
  const parsedHeadcount=Number(rawHeadcount);
  const headcount=Number.isFinite(parsedHeadcount)?Math.max(0,parsedHeadcount):0;
  return '<article class="prevention-hour-card"><div class="prevention-hour-header"><div><span class="eyebrow dark">'+esc(demoMonthLabel(h.month))+' · '+esc(h.direction)+'</span><h4>'+esc(h.title)+'</h4></div><span class="pill">'+(record?"Проведено · демо":"Проект темы · демо")+'</span></div>'+
   '<div class="prevention-hour-body">'+esc(h.summary)+'<br><b>Адаптация:</b> 1 курс — адаптация и базовые навыки; 2–4 курсы — профессиональные ситуации, самостоятельность и ответственность.</div>'+
   methodSourceBlock(h.methodTopicIds)+
   '<form class="prevention-delivery form-grid" data-demo-hour-form="'+esc(h.id)+'"><div><label>Подлежало участию</label><input name="eligible" type="number" min="0" value="'+esc(record?.eligible??headcount)+'" readonly></div><div><label>Приняли участие</label><input name="participants" type="number" min="0" max="'+esc(headcount)+'" value="'+esc(record?.participants??0)+'"></div><div><label>Дата</label><input name="actual_on" type="date" value="'+esc(record?.actualOn||"")+'"></div><div class="full"><label>Краткий результат</label><textarea name="result" rows="2">'+esc(record?.result||"")+'</textarea></div><div class="full toolbar"><button type="submit" class="btn secondary">Сохранить отметку (демо)</button></div></form></article>';
 }).join("")||'<div class="empty">На выбранный месяц тема не заведена.</div>';
}
function saveDemoHourCompletion(event,form) {
 event.preventDefault();
 const hourId=form.dataset.demoHourForm;
 const hour=demoPreventiveHours.find(x=>x.id===hourId);
 const groupCode=$("demo-hour-group").value;
 const group=demoStudyGroups.find(g=>g.code===groupCode);
 const fd=new FormData(form);
 const eligible=Number(fd.get("eligible")||0),participants=Number(fd.get("participants")||0);
 const actualOn=String(fd.get("actual_on")||"");
 if(participants>eligible){alert("Число участников не может превышать численность выбранной группы.");return;}
 if(!actualOn){alert("Укажи примерную дату проведения в демонстрационной записи.");return;}
 demoHourCompletions=demoHourCompletions.filter(x=>!(x.hourId===hourId&&x.groupCode===groupCode));
 demoHourCompletions.push({hourId,month:hour.month,groupCode,eligible,participants,actualOn,result:String(fd.get("result")||"")});
 renderDemoPreventionHours();
 renderDemoMonthlyReport();
}
function renderDemoMonthlyReport() {
 const month=$("demo-monthly-month").value||preventionMonthValue();
 const groupCode=$("demo-monthly-group").value;
 const group=demoStudyGroups.find(g=>g.code===groupCode);
 const hours=demoPreventiveHours.filter(x=>x.month===month);
 const records=demoHourCompletions.filter(x=>x.month===month&&x.groupCode===groupCode);
 $("demo-monthly-planned").value=hours.length;
 $("demo-monthly-completed").value=records.length;
 const saved=demoMonthlyReports.find(x=>x.month===month&&x.groupCode===groupCode);
 if(saved) {
  $("demo-monthly-other").value=saved.other;
  $("demo-monthly-participants").value=saved.participants;
  $("demo-monthly-summary").value=saved.summary;
  $("demo-monthly-dynamics").value=saved.dynamics;
  $("demo-monthly-difficulties").value=saved.difficulties;
  $("demo-monthly-next").value=saved.next;
  $("demo-monthly-status").textContent="Демо-отчёт сохранён локально.";
 } else {
  $("demo-monthly-other").value=0;
  $("demo-monthly-participants").value=records.reduce((n,x)=>n+x.participants,0);
  $("demo-monthly-summary").value="";
  $("demo-monthly-dynamics").value="";
  $("demo-monthly-difficulties").value="";
  $("demo-monthly-next").value="";
  $("demo-monthly-status").textContent="Черновик не создан.";
 }
 $("demo-monthly-preview").innerHTML=saved
  ?'<h3>Отчёт · '+esc(demoMonthLabel(month))+'</h3><p><b>Группа:</b> '+esc(groupCode)+' · '+esc(group?.department||"")+'</p><p><b>Часы общения:</b> '+records.length+' из '+hours.length+' проведено.</p><p><b>Дополнительные мероприятия:</b> '+fmt(saved.other)+' · <b>Участники:</b> '+fmt(saved.participants)+'</p><h4>Что проведено</h4><p>'+esc(saved.summary||"—")+'</p><h4>Результаты</h4><p>'+esc(saved.dynamics||"—")+'</p><h4>Затруднения</h4><p>'+esc(saved.difficulties||"—")+'</p><h4>План на следующий месяц</h4><p>'+esc(saved.next||"—")+'</p><p class="monthly-report-note">Учебная демо-запись. Не является отчётом ОКПТ.</p>'
  :'<div class="empty">Заполни форму и сформируй локальный пример отчёта.</div>';
}
function saveDemoMonthlyReport(event) {
 event.preventDefault();
 const month=$("demo-monthly-month").value||preventionMonthValue();
 const groupCode=$("demo-monthly-group").value;
 const row={
  month,groupCode,other:Number($("demo-monthly-other").value||0),
  participants:Number($("demo-monthly-participants").value||0),
  summary:$("demo-monthly-summary").value.trim(),
  dynamics:$("demo-monthly-dynamics").value.trim(),
  difficulties:$("demo-monthly-difficulties").value.trim(),
  next:$("demo-monthly-next").value.trim()
 };
 demoMonthlyReports=demoMonthlyReports.filter(x=>!(x.month===month&&x.groupCode===groupCode));
 demoMonthlyReports.push(row);
 $("demo-monthly-status").textContent="Пример сохранён в памяти текущей вкладки браузера. В общую базу не отправлялся.";
 renderDemoMonthlyReport();
}

function buildDemoRpvOutcomes(catalog) {
  const templates = [
    {direction:"Социальное и гражданское воспитание",text:"Уважает достоинство и права других людей, знает безопасные способы обращения за помощью."},
    {direction:"Духовно-нравственное воспитание",text:"Умеет выстраивать уважительное взаимодействие и ответственно относится к собственным решениям."},
    {direction:"Здоровьесберегающее воспитание",text:"Знает доступные способы сохранения физического и психологического благополучия."},
    {direction:"Профессионально-трудовое воспитание",text:"Сотрудничает в учебной и проектной деятельности, соблюдает правила безопасного взаимодействия."}
  ];
  return catalog.flatMap((group)=>templates.map((item)=>({group:group.id,direction:item.direction,text:item.text})));
}
let demoPreventionPlans = [];
let demoPreventionCurrentPlanId = null;
let demoPreventionSequence = 1;
let demoSelectedRpvOutcomes = [];
let demoRouteTitle = "Демонстрационный пример маршрута профилактической работы";

function demoStudentsForGroup(groupId) {
  const group=demoStudyGroups.find(g=>g.id===groupId);
  const countRaw=Number(group?.roster_total??group?.summary_total??0);
  const count=Number.isFinite(countRaw)?Math.max(0,Math.min(60,Math.round(countRaw))):0;
  return Array.from({length:count},(_,i)=>({id:groupId+"-student-"+(i+1),full_name:"Обучающийся №"+String(i+1).padStart(2,"0")}));
}
function activeDemoPreventionPlan() {
  return demoPreventionPlans.find((p)=>p.id===demoPreventionCurrentPlanId)||null;
}
function demoGroupsAllowed(plan) {
  if(!plan)return [];
  if(plan.scope==="group")return demoStudyGroups.filter((g)=>g.id===plan.groupId);
  if(plan.scope==="department")return demoStudyGroups.filter((g)=>g.department_id===plan.departmentId);
  return demoStudyGroups.slice();
}
function selectedDemoValues(id) {
  const el=$(id);
  return el?Array.from(el.selectedOptions).map((o)=>o.value):[];
}
function fillDemoPlanGroupSelects(plan) {
  const allowed=demoGroupsAllowed(plan);
  const target=$("demo-prevention-item-groups");
  const wasSelected=selectedDemoValues("demo-prevention-item-groups");
  if(target) {
    target.innerHTML=allowed.map((g)=>'<option value="'+esc(g.id)+'" '+(wasSelected.includes(g.id)?"selected":"")+'>'+esc(g.code+" · "+g.specialty)+'</option>').join("");
    target.disabled=plan?.scope==="group";
  }
  show("demo-prevention-item-groups-wrap",plan?.scope!=="group");
  const canChooseStudents=plan?.scope==="group";
  show("demo-prevention-students-wrap",canChooseStudents);
  const students=$("demo-prevention-students");
  if(students) {
    const people=canChooseStudents?demoStudentsForGroup(plan.groupId):[];
    students.innerHTML=people.map((p)=>'<option value="'+esc(p.id)+'">'+esc(p.full_name)+'</option>').join("");
  }
}
function renderDemoPreventionPlan() {
  if(!demoPreventionPlans.length) {
    const id="demo-plan-college";
    demoPreventionPlans=[{
      id,title:"Комплексный план профилактики · ОКПТ (демо)",
      year:"2026–2027",scope:"college",departmentId:null,groupId:null,
      goal:"Создание безопасной и поддерживающей образовательной среды.",
      sourcePlanId:null,items:[]
    }];
    demoPreventionCurrentPlanId=id;
  }
  const plan=activeDemoPreventionPlan();
  $("demo-prevention-plan-select").innerHTML=demoPreventionPlans.map((p)=>
    '<option value="'+esc(p.id)+'" '+(p.id===demoPreventionCurrentPlanId?"selected":"")+'>'+esc(p.title+" · "+p.year+" · "+(p.scope==="college"?"колледж":p.scope==="department"?"отделение":"группа"))+'</option>'
  ).join("");
  $("demo-prevention-plan-summary").textContent=plan
    ?(plan.scope==="college"?"Общий план ОКПТ":plan.scope==="department"?"План отделения: "+(demoDepartments.find((d)=>d.code===plan.departmentId)?.name||"не выбрано"):"План группы: "+(demoStudyGroups.find((g)=>g.id===plan.groupId)?.code||""))
      +" · мероприятий: "+plan.items.length+(plan.sourcePlanId?" · создан на основе общего плана":"")
    :"План не выбран.";
  $("demo-prevention-group-generator").classList.toggle("hidden",!plan||plan.scope==="group");
  $("demo-prevention-builder").classList.toggle("hidden",!plan);
  if(plan) {
    $("demo-prevention-groups-to-create").innerHTML=demoGroupsAllowed(plan).map((g)=>
      '<option value="'+esc(g.id)+'">'+esc(g.code+" · "+g.specialty)+'</option>'
    ).join("");
    fillDemoPlanGroupSelects(plan);
    $("demo-prevention-item-count").textContent=plan.items.length+" мероприятий";
    $("demo-prevention-plan-items").innerHTML=plan.items.length?plan.items.map((item)=>{
      const groupLabels=(item.groupIds||[]).map((id)=>demoStudyGroups.find((g)=>g.id===id)?.code).filter(Boolean);
      const studentButtons=(plan.scope==="group"?(item.studentIds||[]):[]).map((studentId)=>{
        const student=demoStudentsForGroup(plan.groupId).find((p)=>p.id===studentId);
        return student?'<button type="button" class="mini-button" data-demo-route-item="'+esc(item.id)+'" data-demo-route-student="'+esc(student.id)+'">'+esc("Маршрут · "+student.full_name)+'</button>':"";
      }).join("");
      const outcomes=(item.rpvOutcomes||[]).map((x)=>x.text+" ["+x.direction+"]");
      return '<article class="prevention-program-item"><div class="prevention-program-item-header"><div><span class="prevention-program-badge">'+esc(item.level||"Адресная профилактика")+'</span><h4>'+esc(item.title)+'</h4><p class="muted">'+esc(item.target)+'</p></div><span class="status">Демо</span></div>'+
        (groupLabels.length?'<p><b>Группы:</b> '+esc(groupLabels.join(", "))+'</p>':(plan.scope!=="group"?'<p><b>Группы:</b> все группы уровня плана</p>':""))+
        (item.studentIds?.length?'<p><b>Отдельные участники:</b> '+esc(item.studentIds.map((id)=>demoStudentsForGroup(plan.groupId).find((p)=>p.id===id)?.full_name||"Обучающийся").join(", "))+'</p>':"")+
        '<div class="prevention-program-item-details"><div class="prevention-program-item-detail"><b>Форма и ответственные</b>'+esc(item.format||"Не указана")+'<br>'+esc(item.roles||"Не указаны")+'</div><div class="prevention-program-item-detail"><b>Ожидаемый результат</b>'+esc(item.result||"Не указан")+'</div></div>'+
        (outcomes.length?'<p class="prevention-program-source"><b>Связь с РПВ:</b> '+esc(outcomes.join(" · "))+'</p>':"")+
        (studentButtons?'<div class="prevention-program-item-actions">'+studentButtons+'</div>':"")+'</article>';
    }).join(""):'<div class="empty">В плане пока нет мероприятий. Добавь первое через форму выше.</div>';
  } else {
    $("demo-prevention-item-count").textContent="0 мероприятий";
    $("demo-prevention-plan-items").innerHTML='<div class="empty">Создай или выбери план.</div>';
  }
}
function demoCreatePreventionPlan(event) {
  event.preventDefault();
  const scope=$("demo-prevention-plan-scope").value;
  const departmentId=scope==="department"?$("demo-prevention-plan-department").value:null;
  const groupId=scope==="group"?$("demo-prevention-plan-group").value:null;
  const group=groupId?demoStudyGroups.find((g)=>g.id===groupId):null;
  if(scope==="group"&&!group) {
    $("demo-prevention-plan-status").textContent="Сначала выбери учебную группу.";
    return;
  }
  const plan={
    id:"demo-plan-"+demoPreventionSequence++,title:$("demo-prevention-plan-title").value.trim(),
    year:$("demo-prevention-plan-year").value.trim(),scope,departmentId:scope==="group"?group.department_id:departmentId,
    groupId,sourcePlanId:null,items:[]
  };
  if(!plan.title||!plan.year) {
    $("demo-prevention-plan-status").textContent="Укажи название плана и учебный год.";
    return;
  }
  demoPreventionPlans.push(plan);
  demoPreventionCurrentPlanId=plan.id;
  $("demo-prevention-plan-status").textContent="Демо-план создан. Теперь добавляй мероприятия.";
  $("demo-prevention-plan-title").value="План профилактики";
  renderDemoPreventionPlan();
}
function updateDemoPlanScopeFields() {
  const scope=$("demo-prevention-plan-scope").value;
  show("demo-prevention-plan-department-wrap",scope==="department");
  show("demo-prevention-plan-group-wrap",scope==="group");
  const departmentSelect=$("demo-prevention-plan-department");
  const currentDepartment=departmentSelect.value;
  if(demoDepartments.length) {
    departmentSelect.innerHTML=demoDepartments.map((d)=>'<option value="'+esc(d.code)+'">'+esc(d.name)+'</option>').join("");
    departmentSelect.value=demoDepartments.some((d)=>d.code===currentDepartment)?currentDepartment:demoDepartments[0].code;
  } else {
    departmentSelect.innerHTML="";
  }
  const groupSelect=$("demo-prevention-plan-group");
  const departmentId=departmentSelect.value;
  const allowed=scope==="group"?demoStudyGroups:demoStudyGroups.filter((g)=>g.department_id===departmentId);
  groupSelect.innerHTML=allowed.map((g)=>'<option value="'+esc(g.id)+'">'+esc(g.code)+' · '+esc(g.specialty)+'</option>').join("");
}
function loadDemoRpvOutcomes() {
  const plan=activeDemoPreventionPlan();
  if(!plan)return;
  const selectedGroups=plan.scope==="group"?[plan.groupId]:selectedDemoValues("demo-prevention-item-groups");
  const allowedIds=selectedGroups.length?selectedGroups:demoGroupsAllowed(plan).map((g)=>g.id);
  demoSelectedRpvOutcomes=demoRpvOutcomes.filter((x)=>allowedIds.includes(x.group));
  $("demo-prevention-rpv-outcomes").innerHTML=demoSelectedRpvOutcomes.map((x,i)=>
    '<option value="'+i+'">'+esc((demoStudyGroups.find((g)=>g.id===x.group)?.code||"Группа")+" · "+x.direction+" — "+x.text)+'</option>'
  ).join("");
  $("demo-prevention-rpv-status").textContent=demoSelectedRpvOutcomes.length
    ?"Загружено ориентиров/результатов из синтетической демо-РПВ: "+demoSelectedRpvOutcomes.length+"."
    :"Для выбранных демо-групп ориентиры не заданы.";
}
function applyDemoRpvOutcomes() {
  const selected=selectedDemoValues("demo-prevention-rpv-outcomes").map((x)=>demoSelectedRpvOutcomes[Number(x)]).filter(Boolean);
  if(!selected.length) {
    $("demo-prevention-rpv-status").textContent="Сначала выбери один или несколько результатов.";
    return;
  }
  const field=$("demo-prevention-item-result");
  const existing=field.value.trim();
  const lines=selected.map((x)=>"• "+x.text+" ["+x.direction+"]");
  const additions=lines.filter((line)=>!existing.includes(line.slice(2)));
  field.value=[existing,additions.join("\n")].filter(Boolean).join(existing?"\n":"");
  $("demo-prevention-rpv-status").textContent="Добавлено результатов: "+additions.length+".";
}
function saveDemoPreventionItem(event) {
  event.preventDefault();
  const plan=activeDemoPreventionPlan();
  if(!plan)return;
  const groupIds=plan.scope==="group"?[plan.groupId]:selectedDemoValues("demo-prevention-item-groups");
  const studentIds=plan.scope==="group"?selectedDemoValues("demo-prevention-students"):[];
  const rpvOutcomes=selectedDemoValues("demo-prevention-rpv-outcomes").map((x)=>demoSelectedRpvOutcomes[Number(x)]).filter(Boolean);
  const item={
    id:"demo-item-"+demoPreventionSequence++,title:$("demo-prevention-item-title").value.trim(),
    format:$("demo-prevention-item-format").value.trim(),target:$("demo-prevention-item-target").value.trim(),
    groupIds,studentIds,rpvOutcomes,result:$("demo-prevention-item-result").value.trim(),
    roles:$("demo-prevention-item-roles").value.trim(),date:$("demo-prevention-item-date").value
  };
  if(!item.title||!item.target) {
    $("demo-prevention-rpv-status").textContent="Укажи название мероприятия и целевую аудиторию.";
    return;
  }
  plan.items.push(item);
  $("demo-prevention-item-form").reset();
  demoSelectedRpvOutcomes=[];
  $("demo-prevention-rpv-outcomes").innerHTML="";
  $("demo-prevention-rpv-status").textContent="";
  renderDemoPreventionPlan();
}
function generateDemoGroupPlans() {
  const source=activeDemoPreventionPlan();
  if(!source||source.scope==="group")return;
  const ids=selectedDemoValues("demo-prevention-groups-to-create");
  const selected=demoGroupsAllowed(source).filter((g)=>ids.includes(g.id));
  if(!selected.length) {
    $("demo-prevention-generate-status").textContent="Выбери хотя бы одну учебную группу.";
    return;
  }
  const created=[];
  for(const group of selected) {
    if(demoPreventionPlans.some((p)=>p.sourcePlanId===source.id&&p.groupId===group.id))continue;
    const items=source.items.filter((item)=>!item.groupIds.length||item.groupIds.includes(group.id)).map((item)=>({
      ...item,id:"demo-item-"+demoPreventionSequence++,groupIds:[group.id],studentIds:[],
      rpvOutcomes:(item.rpvOutcomes||[]).filter((outcome)=>outcome.group===group.id)
    }));
    const plan={
      id:"demo-plan-"+demoPreventionSequence++,title:source.title+" — "+group.code,
      year:source.year,scope:"group",departmentId:group.department_id,groupId:group.id,
      sourcePlanId:source.id,items
    };
    demoPreventionPlans.push(plan);
    created.push(group.code);
  }
  $("demo-prevention-generate-status").textContent=created.length
    ?"Созданы планы групп: "+created.join(", ")+". Выбери нужный план в списке выше."
    :"Для выбранных групп планы уже сформированы.";
  renderDemoPreventionPlan();
}
function createDemoIndividualRoute(button) {
  const plan=activeDemoPreventionPlan();
  const item=plan?.items.find((x)=>x.id===button.dataset.demoRouteItem);
  const student=demoStudentsForGroup(plan?.groupId).find((x)=>x.id===button.dataset.demoRouteStudent);
  if(!plan||plan.scope!=="group"||!item||!student)return;
  demoRouteTitle="Демо-маршрут: "+student.full_name+" · "+item.title;
  const due=item.date||"2027-02-15";
  demoRouteSteps=[
    {stage:"Первичная оценка ситуации",action:"Уточнить запрос, обстоятельства, потребности и ресурсы поддержки.",owner:"Педагог-психолог / социальный педагог",due,result:"Определены исходная ситуация и необходимые меры поддержки."},
    {stage:"Постановка цели",action:"Согласовать индивидуальную цель и ожидаемые изменения.",owner:"Ответственный специалист",due,result:item.result||"Определены индивидуальная цель и критерии положительной динамики."},
    {stage:"Индивидуальная работа",action:item.title,owner:item.roles||"Ответственный специалист",due,result:item.result||"Выполнено согласованное действие поддержки."},
    {stage:"Подключение специалистов",action:"При необходимости организовать консультацию и междисциплинарное взаимодействие.",owner:"Профильные специалисты",due,result:"Обеспечен доступ к необходимой помощи."},
    {stage:"Мониторинг динамики",action:"Проверить ход выполнения и изменение ситуации.",owner:"Ответственный специалист",due,result:"Зафиксирована динамика по согласованным критериям."},
    {stage:"Оценка результатов",action:"Определить дальнейшие действия: завершить, продолжить или скорректировать маршрут.",owner:"Команда сопровождения",due,result:"Согласовано дальнейшее решение."}
  ];
  renderDemoRoute();
  document.querySelector('#demo-tabs [data-demo-tab="route"]').click();
}

async function openDemo(){
  const button=$("open-demo");
  button.disabled=true;
  const status=$("demo-data-status");
  status.textContent="Загружаю актуальный каталог учебных групп ОКПТ…";
  demoDepartments=[];
  demoStudyGroups=[];
  demoRpvOutcomes=[];
  demoTestRecords=[];
  demoHourCompletions=[];
  demoMonthlyReports=[];
  demoPreventionPlans=[];
  demoPreventionCurrentPlanId=null;
  demoPreventionSequence=1;
  demoSelectedRpvOutcomes=[];
  $("demo-prevention-plan-select").innerHTML="";
  $("demo-prevention-plan-department").innerHTML="";
  $("demo-test-group").innerHTML="";
  $("demo-hour-group").innerHTML="";
  $("demo-monthly-group").innerHTML="";
  $("demo-hour-list").innerHTML="";
  $("demo-monthly-preview").innerHTML="";
  $("demo-prevention-plan-items").innerHTML="";
  $("demo-prevention-plan-status").textContent="";
  $("demo-monthly-status").textContent="";
  show("auth-view",false);show("password-recovery-view",false);show("access-view",false);show("app-view",false);show("demo-view",true);
  $("session-name").textContent="Демонстрационный режим";
  try {
    const {data,error}=await db.schema("public").rpc("okpt_demo_snapshot");
    if(error)throw error;
    if(!data||!Array.isArray(data.departments)||!Array.isArray(data.groups)||!data.groups.length) {
      throw new Error("Публичный снимок не вернул действующий каталог ОКПТ.");
    }
    demoDepartments=data.departments.map((d)=>({id:d.id,code:d.code,name:d.name}));
    demoStudyGroups=data.groups.map((g)=>({
      id:"demo:"+g.department_code+":"+g.code,
      code:g.code,
      department_id:g.department_code,
      department:g.department_name,
      specialty:g.specialty,
      course:g.course,
      funding:g.funding,
      roster_total:g.roster_total,
      summary_total:g.summary_total
    }));
    demoRpvOutcomes=buildDemoRpvOutcomes(demoStudyGroups);
    demoTestRecords=[];
    demoHourCompletions=[];
    demoMonthlyReports=[];
    demoPreventionPlans=[];
    demoPreventionCurrentPlanId=null;
    demoPreventionSequence=1;
    demoSelectedRpvOutcomes=[];
    $("demo-prevention-plan-department").innerHTML=demoDepartments.map((d)=>'<option value="'+esc(d.code)+'">'+esc(d.name)+'</option>').join("");
    $("demo-test-group").innerHTML=demoStudyGroups.map((g)=>'<option value="'+esc(g.code)+'">'+esc(g.code)+' · '+esc(g.department)+' · '+esc(g.specialty)+'</option>').join("");
    const demoGroupOptions=demoStudyGroups.map((g)=>'<option value="'+esc(g.code)+'">'+esc(g.code)+' · '+esc(g.department)+'</option>').join("");
    $("demo-hour-group").innerHTML=demoGroupOptions;
    $("demo-monthly-group").innerHTML=demoGroupOptions;
    $("demo-test-group").value=demoStudyGroups[0].code;
    $("demo-hour-group").value=demoStudyGroups[0].code;
    $("demo-monthly-group").value=demoStudyGroups[0].code;
    $("demo-hour-month").value=preventionMonthValue();
    $("demo-monthly-month").value=preventionMonthValue();
    $("demo-test-total").value=Number(demoStudyGroups[0].roster_total??demoStudyGroups[0].summary_total??0);
    status.textContent="Каталог ОКПТ загружен: "+demoDepartments.length+" отделения, "+demoStudyGroups.length+" действующих групп. Тестовые записи, обучающиеся и примеры результатов остаются синтетическими.";
    renderDemoTesting();
    renderDemoRoute();
    updateDemoPlanScopeFields();
    renderDemoPreventionPlan();
    renderDemoPreventionHours();
    renderDemoMonthlyReport();
  } catch(error) {
    demoDepartments=[];
    demoStudyGroups=[];
    demoRpvOutcomes=[];
    demoTestRecords=[];
    demoHourCompletions=[];
    demoMonthlyReports=[];
    demoPreventionPlans=[];
    demoPreventionCurrentPlanId=null;
    $("demo-test-group").innerHTML="";
    $("demo-hour-group").innerHTML="";
    $("demo-monthly-group").innerHTML="";
    $("demo-hour-list").innerHTML='<div class="empty">Каталог ОКПТ не загружен; примеры часов недоступны.</div>';
    $("demo-monthly-preview").innerHTML='<div class="empty">Каталог ОКПТ не загружен; демо-отчёт недоступен.</div>';
    $("demo-prevention-plan-department").innerHTML="";
    $("demo-prevention-plan-select").innerHTML="";
    $("demo-prevention-plan-items").innerHTML="";
    status.textContent="Не удалось загрузить каталог ОКПТ. Демонстрационный конструктор пока недоступен: "+(error.message||"ошибка подключения")+". Нажми «Открыть демонстрационный доступ» ещё раз после восстановления связи.";
    renderDemoTesting();
    renderDemoRoute();
    $("demo-prevention-plan-status").textContent="Каталог ОКПТ не загружен.";
    $("demo-monthly-status").textContent="Каталог ОКПТ не загружен.";
    show("demo-prevention-builder",false);
    show("demo-prevention-group-generator",false);
  } finally {
    button.disabled=false;
  }
}
$("open-demo").addEventListener("click",openDemo);
$("demo-exit").addEventListener("click",()=>{
  show("demo-view",false);show("auth-view",true);$("session-name").textContent="";
});
document.querySelectorAll("#demo-tabs [data-demo-tab]").forEach((button)=>button.addEventListener("click",()=>{
  const tab=button.dataset.demoTab;
  document.querySelectorAll("#demo-tabs [data-demo-tab]").forEach((b)=>b.classList.toggle("active",b===button));
  $("demo-tab-testing").classList.toggle("active",tab==="testing");
  $("demo-tab-testing").classList.toggle("hidden",tab!=="testing");
  $("demo-tab-route").classList.toggle("active",tab==="route");
  $("demo-tab-route").classList.toggle("hidden",tab!=="route");
  $("demo-tab-plan").classList.toggle("active",tab==="plan");
  $("demo-tab-plan").classList.toggle("hidden",tab!=="plan");
  $("demo-tab-hours").classList.toggle("active",tab==="hours");
  $("demo-tab-hours").classList.toggle("hidden",tab!=="hours");
  $("demo-tab-monthly").classList.toggle("active",tab==="monthly");
  $("demo-tab-monthly").classList.toggle("hidden",tab!=="monthly");
}));
$("demo-hour-month").addEventListener("change",renderDemoPreventionHours);
$("demo-hour-group").addEventListener("change",renderDemoPreventionHours);
$("demo-hour-list").addEventListener("submit",(e)=>{
  const form=e.target.closest("[data-demo-hour-form]");
  if(form)saveDemoHourCompletion(e,form);
});
$("demo-monthly-month").addEventListener("change",renderDemoMonthlyReport);
$("demo-monthly-group").addEventListener("change",renderDemoMonthlyReport);
$("demo-monthly-report-form").addEventListener("submit",saveDemoMonthlyReport);
$("demo-test-group").addEventListener("change",()=>{
  const g=demoStudyGroups.find(x=>x.code===$("demo-test-group").value);
  if(g)$("demo-test-total").value=Number(g.roster_total??g.summary_total??0);
});
$("demo-test-form").addEventListener("submit",(e)=>{
  e.preventDefault();
  const eligible=Number($("demo-test-total").value),participants=Number($("demo-test-count").value);
  if(participants>eligible){alert("Число участников не может превышать число подлежащих обследованию.");return;}
  demoTestRecords.unshift({
    kind:$("demo-test-kind").value,period:$("demo-test-period").value,date:$("demo-test-date").value,
    group:$("demo-test-group").value,eligible,participants,result:$("demo-test-note").value||"Демонстрационная запись без интерпретации."
  });
  renderDemoTesting();$("demo-test-form").reset();$("demo-test-date").value=today();
});
$("demo-route-step-form").addEventListener("submit",(e)=>{
  e.preventDefault();
  demoRouteSteps.push({
    stage:$("demo-route-stage").value,action:$("demo-route-action").value,
    owner:$("demo-route-owner").value,due:$("demo-route-deadline").value,
    result:$("demo-route-result").value
  });
  renderDemoRoute();$("demo-route-step-form").reset();
});
$("demo-prevention-plan-scope").addEventListener("change",updateDemoPlanScopeFields);
$("demo-prevention-plan-department").addEventListener("change",updateDemoPlanScopeFields);
$("demo-prevention-plan-form").addEventListener("submit",demoCreatePreventionPlan);
$("demo-prevention-plan-select").addEventListener("change",()=>{
  demoPreventionCurrentPlanId=$("demo-prevention-plan-select").value||null;
  demoSelectedRpvOutcomes=[];
  $("demo-prevention-rpv-outcomes").innerHTML="";
  $("demo-prevention-rpv-status").textContent="";
  renderDemoPreventionPlan();
});
$("demo-prevention-load-rpv").addEventListener("click",loadDemoRpvOutcomes);
$("demo-prevention-apply-rpv").addEventListener("click",applyDemoRpvOutcomes);
$("demo-prevention-item-form").addEventListener("submit",saveDemoPreventionItem);
$("demo-prevention-generate-plans").addEventListener("click",generateDemoGroupPlans);
$("demo-prevention-plan-items").addEventListener("click",(e)=>{
  const button=e.target.closest("[data-demo-route-item]");
  if(button)createDemoIndividualRoute(button);
});
$("login-form").addEventListener("submit",async (e)=>{
  e.preventDefault();
  const {error}=await db.auth.signInWithPassword({email:$("email").value.trim(),password:$("password").value});
  if (error) setMessage("auth-message",error.message,true);
});
async function signOut() {
  await db.auth.signOut({scope:"local"});
  session=null;profile=null;students=[];categories=[];passport=[];preventionCases=[];preventionActions=[];
  show("app-view",false);show("access-view",false);show("auth-view",true);show("logout",false);
  $("session-name").textContent="";
}
$("logout").addEventListener("click",signOut);
$("access-signout").addEventListener("click",signOut);
$("group-select").disabled=false;

let recoveryMode = false;
const {data:authState}=db.auth.onAuthStateChange((event,newSession)=>{
  session=newSession;
  if(isPublicDemo)return;
  if (event==="PASSWORD_RECOVERY") {
    recoveryMode=true;
    show("auth-view",false);show("app-view",false);show("password-recovery-view",true);show("demo-view",false);
  } else if (event==="SIGNED_OUT") {
    show("app-view",false);show("access-view",false);show("auth-view",true);show("logout",false);
    $("session-name").textContent="";
  } else if (newSession && (event==="SIGNED_IN"||event==="INITIAL_SESSION"||event==="TOKEN_REFRESHED")) {
    if (!recoveryMode) queueMicrotask(()=>loadProfile().catch((e)=>setMessage("app-message",e.message,true)));
  }
});
function bindDesktopLocalControls() {
  if(!isDesktopLocal)return;
  show("desktop-local-tools",true);
  $("desktop-local-status").textContent=db.catalogStatus||"Локальная база зашифрована средствами Windows.";
  $("desktop-backup-export").addEventListener("click",async()=>{
    const passphrase=prompt("Придумай пароль для резервной копии (не менее 10 символов). Он не используется для входа в приложение.");
    if(!passphrase)return;
    if(passphrase.length<10){alert("Пароль резервной копии должен содержать не менее 10 символов.");return;}
    const repeated=prompt("Повтори пароль резервной копии.");
    if(passphrase!==repeated){alert("Пароли не совпадают. Копия не создана.");return;}
    const button=$("desktop-backup-export");
    button.disabled=true;
    $("desktop-local-status").textContent="Создаю переносимую зашифрованную резервную копию…";
    try{
      const result=await desktopStorage.exportBackup(passphrase);
      $("desktop-local-status").textContent=result?.canceled?"Создание копии отменено.":"Зашифрованная копия сохранена: "+result.filePath;
    }catch(error){
      $("desktop-local-status").textContent="Не удалось создать резервную копию: "+(error?.message||"ошибка");
    }finally{button.disabled=false;}
  });
  $("desktop-backup-import").addEventListener("click",async()=>{
    if(!confirm("Восстановить локальную базу из резервной копии? Текущие данные на этом компьютере будут заменены."))return;
    const passphrase=prompt("Введи пароль, который использовался при создании резервной копии.");
    if(!passphrase)return;
    const button=$("desktop-backup-import");
    button.disabled=true;
    $("desktop-local-status").textContent="Проверяю резервную копию…";
    try{
      const result=await desktopStorage.importBackup(passphrase);
      if(result?.canceled){$("desktop-local-status").textContent="Восстановление отменено.";return;}
      $("desktop-local-status").textContent="Копия восстановлена. Перезапускаю рабочую область…";
      window.location.reload();
    }catch(error){
      $("desktop-local-status").textContent="Не удалось восстановить копию: "+(error?.message||"ошибка");
    }finally{button.disabled=false;}
  });
}
bindDesktopLocalControls();

if(isDesktopLocal) {
  session={user:{id:"windows-local-user"}};
  show("auth-view",false);show("password-recovery-view",false);show("access-view",false);
  loadProfile().catch(error=>{
    show("app-view",false);show("auth-view",true);
    setMessage("auth-message",error?.message||"Не удалось открыть локальное хранилище Windows.",true);
  });
} else {
  db.auth.getSession().then(({data})=>{
    if(isPublicDemo){session=null;return;}
    session=data.session;
    if (session) {
      if (new URLSearchParams(window.location.hash.slice(1)).get("type")==="recovery") {
        recoveryMode=true;show("auth-view",false);show("password-recovery-view",true);return;
      }
      if (!recoveryMode) return loadProfile();
    }
    show("auth-view",true);show("app-view",false);
  }).catch((e)=>setMessage("auth-message",e.message,true));
}
if ($("test-date")) $("test-date").value=today();
if ($("demo-test-date")) $("demo-test-date").value=today();
bindPreventionMonthlyWorkspaceHandlers();
const initialPreventionMonth=preventionMonthValue();
if ($("prevention-hours-month")) $("prevention-hours-month").value=initialPreventionMonth;
if ($("prevention-hour-month")) $("prevention-hour-month").value=initialPreventionMonth;
if ($("monthly-report-month")) $("monthly-report-month").value=initialPreventionMonth;
if ($("report-month")) $("report-month").value=initialPreventionMonth;
syncGroupReportMonth();
if(isPublicDemo){
  openDemo().then(()=>{
    const requestedTab=new URLSearchParams(window.location.search).get("demoTab")||"";
    const allowedDemoTabs=new Set(["testing","route","plan","hours","monthly"]);
    if(allowedDemoTabs.has(requestedTab)){
      const button=document.querySelector('#demo-tabs [data-demo-tab="'+requestedTab+'"]');
      if(button)button.click();
    }
  });
}
