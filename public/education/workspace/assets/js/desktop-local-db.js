const clone = (value) => value == null ? value : JSON.parse(JSON.stringify(value));
const uuid = () => globalThis.crypto?.randomUUID?.() || "local-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2);
const now = () => new Date().toISOString();

const EMPTY_TABLES = [
  "profiles","study_groups","departments","students","student_categories",
  "group_education_plans","group_social_passports","calendar_events",
  "prevention_cases","prevention_actions","test_monitoring_sessions",
  "test_monitoring_indicators","prevention_routes","prevention_route_steps",
  "prevention_program_plans","prevention_program_items","prevention_program_item_students",
  "prevention_communication_hours","prevention_communication_deliveries",
  "prevention_communication_protocols","prevention_monthly_reports",
  "prevention_monthly_report_directions","staff_directory","education_programs","student_roster_history"
];

function compare(a,b) {
  if(a==null && b==null)return 0;
  if(a==null)return -1;
  if(b==null)return 1;
  if(typeof a==="number"&&typeof b==="number")return a-b;
  return String(a).localeCompare(String(b),"ru",{numeric:true,sensitivity:"base"});
}

class LocalQuery {
  constructor(database,table) {
    this.database=database;
    this.table=table;
    this.action="select";
    this.columns="*";
    this.payload=null;
    this.options={};
    this.filters=[];
    this.orders=[];
    this.rowLimit=null;
    this.singleMode="";
  }
  select(columns="*") {
    this.columns=columns||"*";
    if(this.action!=="select")this.options.returning=true;
    return this;
  }
  insert(values) {this.action="insert";this.payload=values;return this;}
  upsert(values,options={}) {this.action="upsert";this.payload=values;this.options={...this.options,...options};return this;}
  update(values) {this.action="update";this.payload=values;return this;}
  delete() {this.action="delete";return this;}
  eq(column,value) {this.filters.push({column,op:"eq",value});return this;}
  neq(column,value) {this.filters.push({column,op:"neq",value});return this;}
  in(column,values) {this.filters.push({column,op:"in",value:values});return this;}
  is(column,value) {this.filters.push({column,op:"is",value});return this;}
  not(column,operator,value) {this.filters.push({column,op:"not-"+operator,value});return this;}
  gt(column,value) {this.filters.push({column,op:"gt",value});return this;}
  gte(column,value) {this.filters.push({column,op:"gte",value});return this;}
  lt(column,value) {this.filters.push({column,op:"lt",value});return this;}
  lte(column,value) {this.filters.push({column,op:"lte",value});return this;}
  filter(column,operator,value) {this.filters.push({column,op:operator,value});return this;}
  order(column,options={}) {this.orders.push({column,ascending:options.ascending!==false,nullsFirst:options.nullsFirst===true});return this;}
  limit(value) {this.rowLimit=Math.max(0,Number(value)||0);return this;}
  maybeSingle() {this.singleMode="maybe";return this.execute();}
  single() {this.singleMode="single";return this.execute();}
  matches(row) {
    return this.filters.every(({column,op,value})=>{
      const actual=row?.[column];
      switch(op) {
        case "eq":return actual===value;
        case "neq":return actual!==value;
        case "in":return Array.isArray(value)&&value.includes(actual);
        case "is":return value===null?actual==null:actual===value;
        case "gt":return actual>value;
        case "gte":return actual>=value;
        case "lt":return actual<value;
        case "lte":return actual<=value;
        case "like":return new RegExp("^"+String(value).split("%").map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")).join(".*")+"$","i").test(String(actual??""));
        case "ilike":return new RegExp("^"+String(value).split("%").map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")).join(".*")+"$","i").test(String(actual??""));
        case "not-is":return value===null?actual!=null:actual!==value;
        case "not-eq":return actual!==value;
        default:return true;
      }
    });
  }
  project(row) {
    if(this.columns==="*"||!this.columns)return clone(row);
    const keys=String(this.columns).split(",").map(x=>x.trim()).filter(Boolean);
    const result={};
    for(const key of keys) {
      if(key.includes("(")||key.includes("!"))continue;
      const parts=key.split(":");
      const source=parts.at(-1);
      const target=parts.length>1?parts[0]:source;
      if(Object.hasOwn(row,source))result[target]=clone(row[source]);
    }
    return result;
  }
  async execute() {
    try {
      const rows=this.database.table(this.table);
      let result=[];
      if(this.action==="select") {
        result=rows.filter(row=>this.matches(row));
        for(const order of [...this.orders].reverse()) {
          result.sort((a,b)=>{
            const delta=compare(a[order.column],b[order.column]);
            return order.ascending?delta:-delta;
          });
        }
        if(this.rowLimit!=null)result=result.slice(0,this.rowLimit);
        result=result.map(row=>this.project(row));
      } else if(this.action==="insert") {
        const input=Array.isArray(this.payload)?this.payload:[this.payload];
        result=input.filter(Boolean).map(value=>this.database.withDefaults(this.table,value));
        rows.push(...result);
        await this.database.persist();
        result=result.map(row=>this.project(row));
      } else if(this.action==="upsert") {
        const input=Array.isArray(this.payload)?this.payload:[this.payload];
        const conflict=String(this.options.onConflict||"id").split(",").map(x=>x.trim()).filter(Boolean);
        for(const value of input.filter(Boolean)) {
          const candidate=this.database.withDefaults(this.table,value);
          const found=rows.find(row=>conflict.length&&conflict.every(key=>row[key]===candidate[key]));
          if(found) {
            if(!this.options.ignoreDuplicates) {
              Object.assign(found,candidate,{
                id:found.id||candidate.id,
                created_at:found.created_at||candidate.created_at,
                updated_at:now()
              });
              result.push(found);
            }
          } else {
            rows.push(candidate);
            result.push(candidate);
          }
        }
        await this.database.persist();
        result=result.map(row=>this.project(row));
      } else if(this.action==="update") {
        for(const row of rows.filter(row=>this.matches(row))) {
          Object.assign(row,clone(this.payload||{}));
          if(Object.hasOwn(row,"updated_at"))row.updated_at=now();
          result.push(row);
        }
        await this.database.persist();
        result=result.map(row=>this.project(row));
      } else if(this.action==="delete") {
        const removed=rows.filter(row=>this.matches(row));
        const removeIds=new Set(removed);
        this.database.state.tables[this.table]=rows.filter(row=>!removeIds.has(row));
        await this.database.persist();
        result=removed.map(row=>this.project(row));
      }
      if(this.singleMode) {
        if(this.singleMode==="single"&&result.length!==1)return {data:null,error:{message:"Ожидалась ровно одна запись, найдено: "+result.length,code:"PGRST116"}};
        if(this.singleMode==="maybe"&&result.length>1)return {data:null,error:{message:"Ожидалась не более чем одна запись.",code:"PGRST116"}};
        return {data:result[0]??null,error:null,count:result.length};
      }
      return {data:result,error:null,count:result.length};
    } catch(error) {
      return {data:null,error:{message:error?.message||"Ошибка локального хранилища.",code:"LOCAL_STORE_ERROR"}};
    }
  }
  then(resolve,reject) {return this.execute().then(resolve,reject);}
}

class LocalDatabase {
  constructor(state,storage,remote) {
    this.state=state;
    this.storage=storage;
    this.remote=remote;
    this.persistQueue=Promise.resolve();
    this.localProfile={id:"windows-local-user",full_name:"Локальный администратор Windows",role:"admin",department_id:null,is_active:true};
    this.auth={
      getUser:async()=>({data:{user:{id:this.localProfile.id,email:null}},error:null}),
      getSession:async()=>({data:{session:{user:{id:this.localProfile.id},access_token:"local-desktop-session"}},error:null}),
      onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}}),
      signOut:async()=>({error:null})
    };
    this.functions={invoke:async()=>({data:null,error:{message:"Приглашения сотрудников через облачную почту недоступны в локальном режиме."}})};
  }
  table(name) {
    if(!Array.isArray(this.state.tables[name]))this.state.tables[name]=[];
    return this.state.tables[name];
  }
  withDefaults(table,value) {
    const row=clone(value)||{};
    if(!row.id)row.id=uuid();
    const stamp=now();
    if(!row.created_at)row.created_at=stamp;
    if(!row.updated_at)row.updated_at=stamp;
    if(table==="students"&&row.is_active==null)row.is_active=true;
    if(table==="student_categories"&&row.is_verified==null)row.is_verified=false;
    return row;
  }
  persist() {
    const snapshot=clone(this.state);
    this.persistQueue=this.persistQueue.catch(()=>{}).then(()=>this.storage.write(snapshot));
    return this.persistQueue;
  }
  schema() {return this;}
  from(table) {return new LocalQuery(this,table);}
  async rpc(name,args={}) {
    if(name==="okpt_demo_snapshot") {
      const snapshot=this.state.publicSnapshot;
      if(snapshot)return {data:clone(snapshot),error:null};
      return {data:{departments:this.table("departments"),groups:this.table("study_groups")},error:null};
    }
    if(name==="okpt_admin_prevention_summary") {
      const cases=this.table("prevention_cases");
      const actions=this.table("prevention_actions");
      const active=cases.filter(x=>x.status==="active").length;
      const monitoring=cases.filter(x=>x.status==="monitoring").length;
      const completed=cases.filter(x=>x.status==="completed").length;
      const since=Date.now()-30*24*60*60*1000;
      const actionsLast30=actions.filter(x=>new Date(x.action_date||x.created_at||0).getTime()>=since).length;
      const departments=this.table("departments").map(department=>{
        const groupIds=new Set(this.table("study_groups").filter(g=>g.department_id===department.id).map(g=>g.id));
        const departmentCases=cases.filter(item=>groupIds.has(item.group_id));
        return {department:department.name,cases:departmentCases.length,active:departmentCases.filter(x=>x.status==="active").length,monitoring:departmentCases.filter(x=>x.status==="monitoring").length,completed:departmentCases.filter(x=>x.status==="completed").length};
      });
      return {data:{cases_total:cases.length,active,monitoring,completed,actions_last_30_days:actionsLast30,departments},error:null};
    }
    if(name==="okpt_rpv_get_program") {
      const department=this.table("departments").find(item=>item.code===args.p_department_code);
      const row=this.table("education_programs").find(item=>
        (item.department_id===department?.id||item.department_code===args.p_department_code)&&
        item.specialty_name===args.p_specialty_name&&
        item.academic_year===args.p_academic_year
      );
      return {data:row?{program_data:clone(row.program_data),revision:row.revision||1,updated_at:row.updated_at}:null,error:null};
    }
    return {data:null,error:{message:"RPC "+name+" не реализован в локальном хранилище.",code:"LOCAL_RPC_UNAVAILABLE"}};
  }
}

async function fetchPublicSnapshot(url,key) {
  const response=await fetch(url+"/rest/v1/rpc/okpt_demo_snapshot",{
    method:"POST",
    headers:{apikey:key,Authorization:"Bearer "+key,"Content-Type":"application/json"},
    body:"{}"
  });
  if(!response.ok)throw new Error("Не удалось обновить открытый каталог ОКПТ: HTTP "+response.status);
  const data=await response.json();
  if(!data||!Array.isArray(data.groups)||!Array.isArray(data.departments))throw new Error("Открытый снимок не содержит справочники отделений и групп.");
  return data;
}

export function createParentFrameStorageBridge() {
  const pending=new Map();
  let sequence=0;
  window.addEventListener("message",event=>{
    if(event.source!==window.parent||event.data?.channel!=="okpt-local-storage-response")return;
    const request=pending.get(event.data.requestId);
    if(!request)return;
    pending.delete(event.data.requestId);
    clearTimeout(request.timeout);
    if(event.data.ok)request.resolve(event.data.result);
    else request.reject(new Error(event.data.error||"Не удалось обратиться к локальному хранилищу Windows."));
  });
  function request(action,payload=null) {
    return new Promise((resolve,reject)=>{
      const requestId="okpt-local-"+Date.now().toString(36)+"-"+(++sequence);
      const timeout=setTimeout(()=>{
        pending.delete(requestId);
        reject(new Error("Локальное хранилище не ответило. Перезапусти приложение и повтори попытку."));
      },30000);
      pending.set(requestId,{resolve,reject,timeout});
      window.parent.postMessage({channel:"okpt-local-storage-request",requestId,action,payload},"*");
    });
  }
  return {
    read:()=>request("read"),
    write:value=>request("write",value),
    exportBackup:passphrase=>request("exportBackup",{passphrase}),
    importBackup:passphrase=>request("importBackup",{passphrase})
  };
}

export async function createDesktopLocalDb({storage,supabaseUrl,supabaseKey}) {
  if(!storage?.read||!storage?.write)throw new Error("Не доступно локальное зашифрованное хранилище Windows.");
  let state=await storage.read();
  if(!state||typeof state!=="object"||!state.tables)state={version:1,tables:{},publicSnapshot:null,createdAt:now()};
  for(const name of EMPTY_TABLES)if(!Array.isArray(state.tables[name]))state.tables[name]=[];
  const database=new LocalDatabase(state,storage,{url:supabaseUrl,key:supabaseKey});

  let catalogStatus="Каталог групп не обновлён.";
  try {
    const snapshot=await fetchPublicSnapshot(supabaseUrl,supabaseKey);
    const departments=clone(snapshot.departments).map(row=>({
      ...row,
      id:row.id||("local-department:"+String(row.code||row.name||"unknown")),
      is_active:true
    }));
    const departmentByCode=new Map(departments.map(row=>[row.code,row]));
    const groups=clone(snapshot.groups).map(row=>({
      ...row,
      id:row.id||("local-group:"+String(row.department_code||row.department_id||"unknown")+":"+String(row.code||"unknown")),
      department_id:row.department_id||departmentByCode.get(row.department_code)?.id||null,
      is_active:true
    }));
    state.publicSnapshot={period_end:snapshot.period_end||null,groups,departments};
    state.tables.departments=departments;
    state.tables.study_groups=groups;
    catalogStatus="Каталог ОКПТ обновлён · "+snapshot.groups.length+" групп · "+(snapshot.period_end||"дата не указана");
    await database.persist();
  } catch(error) {
    if(!state.tables.study_groups.length)catalogStatus="Нет подключения к каталогу ОКПТ. Подключись к интернету для первой загрузки справочника.";
    else catalogStatus="Работаем с локальной копией каталога · "+(state.publicSnapshot?.period_end||"дата не указана");
  }
  const profiles=database.table("profiles");
  if(!profiles.some(row=>row.id===database.localProfile.id)) {
    profiles.push({...database.localProfile,created_at:now(),updated_at:now()});
    await database.persist();
  }
  database.catalogStatus=catalogStatus;
  return database;
}
