import { createClient } from "https://esm.sh/@supabase/supabase-js@2.121.0";

const SUPABASE_URL = "https://myasyolkvsiskbpjfkjl.supabase.co";
const SUPABASE_KEY = "sb_publishable_nqw-KD7Osx065qZGzusVBw_V5iTr6ov";
const db = createClient(SUPABASE_URL, SUPABASE_KEY);
const $ = (id) => document.getElementById(id);
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[c]));
const fmt = (v) => Number(v || 0).toLocaleString("ru-RU");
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
const canEditPlan = (r) => r === "class_leader";
const canWorkPrevention = (r) => ["class_leader", "social_pedagogue", "pedagogical_psychologist"].includes(r);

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

let session = null;
let profile = null;
let groups = [];
let departments = [];
let staff = [];
let selectedGroup = null;
let students = [];
let categories = [];
let passport = [];
let workspacePlan = {};
let events = [];
let preventionCases = [];
let preventionActions = [];
let adminPrevention = null;
let currentTab = "overview";
let reportHtml = "";
let allAdminData = null;

function show(id, visible = true) { $(id).classList.toggle("hidden", !visible); }
function setMessage(id, message, error = false) {
  const node = $(id);
  if (!node) return;
  node.textContent = message;
  node.classList.toggle("error", !!error);
  show(id, !!message);
}
function profileRole() { return profile?.role || ""; }
function fullStudentName(id) { return students.find((s) => s.id === id)?.full_name || "Обучающийся не найден"; }
function groupDepartment(g) { return departments.find((d) => d.id === g.department_id)?.name || "Отделение не определено"; }
function setTab(tab) {
  currentTab = tab;
  document.querySelectorAll(".tabs button[data-tab]").forEach((b) => b.classList.toggle("active", b.dataset.tab === tab));
  document.querySelectorAll(".tab-panel").forEach((el) => el.classList.toggle("active", el.id === "tab-" + tab));
  renderTab();
}
function renderTab() {
  if (!selectedGroup && !["admin"].includes(currentTab)) return;
  if (currentTab === "overview") renderOverview();
  if (currentTab === "students") renderStudents();
  if (currentTab === "passport") renderPassport();
  if (currentTab === "plan") renderPlan();
  if (currentTab === "prevention") renderPrevention();
  if (currentTab === "reports") renderReports();
  if (currentTab === "admin") renderAdmin();
}

async function loadProfile() {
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
  await loadBaseData();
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
    $("group-select").innerHTML = '<option value="">Нет доступных групп</option>';
    selectedGroup = null;
    return;
  }
  const old = selectedGroup?.id;
  selectedGroup = groups.find((g) => g.id === old) || groups[0];
  $("group-select").innerHTML = groups.map((g) =>
    '<option value="' + esc(g.id) + '">' + esc(g.code) + " · " + esc(groupDepartment(g)) + "</option>"
  ).join("");
  $("group-select").value = selectedGroup.id;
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
    renderTab();
  } catch (error) {
    setMessage("app-message", error.message || "Не удалось загрузить данные группы.", true);
  }
}

async function loadPrevention() {
  preventionCases = [];
  preventionActions = [];
  if (!canWorkPrevention(profileRole())) return;
  const { data, error } = await db.schema("okpt").from("prevention_cases").select("*")
    .eq("group_id", selectedGroup.id).order("opened_on", {ascending:false});
  if (error) {
    if (error.code !== "42501") throw error;
    return;
  }
  preventionCases = data || [];
  if (!preventionCases.length) return;
  const caseIds = preventionCases.map((x) => x.id);
  const aRes = await db.schema("okpt").from("prevention_actions").select("*")
    .eq("group_id", selectedGroup.id).in("case_id", caseIds).order("action_date", {ascending:false});
  if (aRes.error && aRes.error.code !== "42501") throw aRes.error;
  preventionActions = aRes.data || [];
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
  body.push("<h2>Содержание рабочего плана по 14 главам</h2>"+chapters.map((chapter,index)=>{const vals=(chapter[1]||[]).map(([key,label])=>workspacePlan[index]?.[key]?"<p><b>"+esc(label)+":</b> "+esc(workspacePlan[index][key]).replace(/\\n/g,"<br>")+"</p>":"").join("");return "<h3>"+(index+1)+". "+esc(chapter[0])+"</h3>"+vals+(index===10?passportAppendixHtml():"");}).join(""));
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
  const [sRes,cRes,pRes]=await Promise.all([
    db.schema("okpt").from("students").select("id,group_id,full_name,age_status,is_active").eq("is_active",true),
    db.schema("okpt").from("student_categories").select("id,student_id,category_code,is_verified"),
    db.schema("okpt").from("group_social_passports").select("group_id,metric_code,metric_value,source_date")
  ]);
  if (sRes.error) throw sRes.error;
  if (cRes.error) throw cRes.error;
  if (pRes.error) throw pRes.error;
  allAdminData={students:sRes.data||[],categories:cRes.data||[],passport:pRes.data||[]};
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

$("group-select").addEventListener("change",async ()=>{
  selectedGroup=groups.find((g)=>g.id===$("group-select").value)||null;
  if (!selectedGroup) return;
  await loadSelectedGroup();
});
document.querySelectorAll(".tabs button[data-tab]").forEach((b)=>b.addEventListener("click",()=>setTab(b.dataset.tab)));
$("save-plan").addEventListener("click",savePlan);
$("import-roster").addEventListener("click",importRoster);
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

const {data:authState}=db.auth.onAuthStateChange((event,newSession)=>{
  session=newSession;
  if (event==="SIGNED_OUT") {
    show("app-view",false);show("access-view",false);show("auth-view",true);show("logout",false);
    $("session-name").textContent="";
  } else if (newSession && (event==="SIGNED_IN"||event==="INITIAL_SESSION"||event==="TOKEN_REFRESHED")) {
    queueMicrotask(()=>loadProfile().catch((e)=>setMessage("app-message",e.message,true)));
  }
});
db.auth.getSession().then(({data})=>{
  session=data.session;
  if (session) return loadProfile();
  show("auth-view",true);show("app-view",false);
}).catch((e)=>setMessage("auth-message",e.message,true));
