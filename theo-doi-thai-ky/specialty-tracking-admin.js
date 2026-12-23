const db = window.__BSHUNG_SUPABASE_CLIENT__;
const $ = id => document.getElementById(id);
const today = new Date().toISOString().slice(0,10);
const configs = {
 infertility: {
  table:"infertility_patient_records", visits:"infertility_patient_visits",
  panel:"infertilityAdminPanel", toggle:"toggleInfertilityAdmin",
  search:"infertilitySearch", refresh:"infertilityRefresh", create:"infertilityNew",
  status:"infertilityStatus", form:"infertilityRecordForm", title:"infertilityFormTitle",
  cancel:"infertilityCancel", list:"infertilityRecords", detail:"infertilityDetail",
  detailTitle:"infertilityDetailTitle", info:"infertilityDetailInfo", edit:"infertilityEdit",
  visitForm:"infertilityVisitForm", visitStatus:"infertilityVisitStatus", visitsList:"infertilityVisits",
  fields:["patient_name","date_of_birth","blood_group","height_cm","current_weight_kg","phone","address","partner_name","infertility_duration","infertility_type","menstrual_history","obstetric_history","medical_history","diagnosis","investigation_summary","treatment_plan","status","notes"],
  visitFields:["visit_date","visit_type","diagnosis","investigations","treatment","follow_up_date","notes"],
  labels:{patient_name:"Họ tên",date_of_birth:"Ngày sinh",blood_group:"Nhóm máu",height_cm:"Chiều cao hiện tại (cm)",current_weight_kg:"Cân nặng hiện tại (kg)",bmi:"Chỉ số BMI",phone:"Số điện thoại",address:"Địa chỉ",partner_name:"Chồng / bạn đời",infertility_duration:"Thời gian mong con / vô sinh",infertility_type:"Phân loại vô sinh",menstrual_history:"Tiền sử kinh nguyệt",obstetric_history:"Tiền sử sản khoa",medical_history:"Tiền sử bệnh",diagnosis:"Chẩn đoán",investigation_summary:"Xét nghiệm / siêu âm",treatment_plan:"Kế hoạch điều trị",status:"Trạng thái",notes:"Ghi chú"}
 },
 gynecology: {
  table:"gynecology_patient_records", visits:"gynecology_patient_visits",
  panel:"gynecologyAdminPanel", toggle:"toggleGynecologyAdmin",
  search:"gynecologySearch", refresh:"gynecologyRefresh", create:"gynecologyNew",
  status:"gynecologyStatus", form:"gynecologyRecordForm", title:"gynecologyFormTitle",
  cancel:"gynecologyCancel", list:"gynecologyRecords", detail:"gynecologyDetail",
  detailTitle:"gynecologyDetailTitle", info:"gynecologyDetailInfo", edit:"gynecologyEdit",
  visitForm:"gynecologyVisitForm", visitStatus:"gynecologyVisitStatus", visitsList:"gynecologyVisits",
  fields:["patient_name","date_of_birth","phone","address","para","last_menstrual_period","menstrual_cycle","symptoms","obstetric_history","medical_history","surgical_history","allergies","diagnosis","investigation_summary","treatment_plan","status","notes"],
  visitFields:["visit_date","visit_type","symptoms","diagnosis","investigations","treatment","follow_up_date","notes"],
  labels:{patient_name:"Họ tên",date_of_birth:"Ngày sinh",phone:"Số điện thoại",address:"Địa chỉ",para:"PARA",last_menstrual_period:"Ngày kinh cuối",menstrual_cycle:"Chu kỳ kinh",symptoms:"Triệu chứng",obstetric_history:"Tiền sử sản khoa",medical_history:"Tiền sử bệnh",surgical_history:"Tiền sử phẫu thuật",allergies:"Dị ứng",diagnosis:"Chẩn đoán",investigation_summary:"Xét nghiệm / siêu âm",treatment_plan:"Kế hoạch điều trị",status:"Trạng thái",notes:"Ghi chú"}
 }
};
const state = {infertility:{rows:[],selected:null},gynecology:{rows:[],selected:null}};
const isAdmin = async () => {
 if(!db) return false;
 const {data,error}=await db.auth.getSession();
 return !error && data?.session?.user?.app_metadata?.role==="admin";
};
const dateText = v => v ? new Date(v+"T12:00:00").toLocaleDateString("vi-VN") : "—";
function upperName(value){return String(value??"").toLocaleUpperCase("vi-VN");}
function isoDateToVi(value){
 const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value||""));
 return m?m[3]+"/"+m[2]+"/"+m[1]:(value||"");
}
function viDateToIso(value){
 const raw=String(value||"").trim();if(!raw)return null;
 const compact=raw.replace(/[^0-9]/g,"");
 let dayText,monthText,yearText;
 if(compact.length===8){dayText=compact.slice(0,2);monthText=compact.slice(2,4);yearText=compact.slice(4);}
 else {
  const parts=raw.split(/[/.\-]/);
  if(parts.length!==3||parts[0].length<1||parts[0].length>2||parts[1].length<1||parts[1].length>2||parts[2].length!==4||parts.some(p=>!/^[0-9]+$/.test(p)))return null;
  [dayText,monthText,yearText]=parts;
 }
 const day=Number(dayText),month=Number(monthText),year=Number(yearText);
 const d=new Date(year,month-1,day,12);
 if(year<1900||year>2100||d.getFullYear()!==year||d.getMonth()!==month-1||d.getDate()!==day)return null;
 return year+"-"+String(month).padStart(2,"0")+"-"+String(day).padStart(2,"0");
}
function formatViDateInput(input){
 const digits=String(input.value||"").replace(/\D/g,"").slice(0,8);
 input.value=digits.length>4?digits.slice(0,2)+"/"+digits.slice(2,4)+"/"+digits.slice(4):digits.length>2?digits.slice(0,2)+"/"+digits.slice(2):digits;
}
const DATE_FIELDS=new Set(["date_of_birth","last_menstrual_period","visit_date","follow_up_date"]);
function setFormValues(form,row,fields){
 fields.forEach(k=>{const el=form.elements.namedItem(k);if(el)el.value=DATE_FIELDS.has(k)?isoDateToVi(row?.[k]??""):(k==="patient_name"||k==="partner_name")?upperName(row?.[k]??""):(row?.[k]??"");});
}
function getFormValues(form,fields){
 const out={};fields.forEach(k=>{const el=form.elements.namedItem(k);if(el){const raw=el.value.trim();out[k]=raw===""?null:DATE_FIELDS.has(k)?viDateToIso(raw):raw;}});
 return out;
}
function infoGrid(target,row,labels,fields){
 target.replaceChildren();
 fields.forEach(k=>{
  const box=document.createElement("div"),small=document.createElement("small"),strong=document.createElement("strong");
  small.textContent=labels[k]||k;
  const value=row[k];
  strong.textContent=k==="bmi"?((Number(row.current_weight_kg)>0&&Number(row.height_cm)>0)?(Number(row.current_weight_kg)/Math.pow(Number(row.height_cm)/100,2)).toLocaleString("vi-VN",{minimumFractionDigits:1,maximumFractionDigits:1})+" kg/m²":"Chưa đủ dữ liệu"):DATE_FIELDS.has(k)?dateText(value):(value??"Chưa cập nhật");
  box.append(small,strong);target.append(box);
 });
}
function switchPanel(kind){
 const c=configs[kind];
 // Use the portal's single navigation controller so specialty and general admin
 // sections always close one another, including the patient-access statistics panel.
 if(typeof window.showAdminView==="function") window.showAdminView(kind);
 else {
  ["pregnancyAdmin","adminDueDatePanel","postpartumAdminPanel","registrationApprovalPanel","infertilityAdminPanel","gynecologyAdminPanel","patientAccessStatsPanel"].forEach(id=>{const el=$(id);if(el)el.hidden=id!==c.panel;});
 }
}
async function refreshSpecialtyCounts(){
 if(!await isAdmin())return;
 for(const [kind,id] of [["infertility","infertilityPatientCount"],["gynecology","gynecologyPatientCount"]]){
  const {count,error}=await db.from(configs[kind].table).select("id",{count:"exact",head:true});
  const badge=$(id);if(badge&&!error)badge.textContent=String(count??0);
  if(error)console.error("Không tải được số lượng "+kind,error);
 }
}
async function loadRows(kind){
 const c=configs[kind],s=state[kind];
 const status=$(c.status),list=$(c.list);
 const count=$(kind==="infertility"?"infertilityPatientSearchCount":"gynecologyPatientSearchCount");
 const select=$(kind==="infertility"?"infertilityPatientSelect":"gynecologyPatientSelect");
 const requestId=(s.loadRequestId||0)+1;s.loadRequestId=requestId;
 const isLatest=()=>s.loadRequestId===requestId;
 const setSelectMessage=message=>{
  if(!select)return;
  select.replaceChildren();
  const option=document.createElement("option");option.value="";option.textContent=message;
  select.append(option);
 };
 if(status)status.textContent="Đang tải hồ sơ…";
 if(count)count.textContent="Đang tải danh sách bệnh nhân…";
 setSelectMessage("Đang tải danh sách…");
 if(list){list.replaceChildren();list.hidden=kind==="infertility";list.style.display=kind==="infertility"?"none":"";}
 if($(c.detail))$(c.detail).hidden=true;
 s.selected=null;
 try{
  if(!await isAdmin()){
   if(!isLatest())return;
   if(status)status.textContent="Chỉ tài khoản quản trị của phòng khám mới được truy cập khu vực này.";
   if(count)count.textContent="Không thể tải danh sách khi chưa xác thực quyền quản trị.";
   setSelectMessage("Không có quyền truy cập");
   if(list){list.replaceChildren();list.hidden=true;}
   return;
  }
  const {data,error}=await db.from(c.table).select("*").order("updated_at",{ascending:false});
  if(!isLatest())return;
  if(error)throw error;
  let rows=data||[];
  if(kind==="infertility"){
   const linkedIds=[...new Set(rows.map(r=>r.patient_user_id).filter(Boolean))];
   if(linkedIds.length){
    const {data:profiles,error:profilesError}=await db.from("profiles").select("user_id,username,display_name,phone,created_at").in("user_id",linkedIds);
    if(!isLatest())return;
    if(profilesError)console.error("Không tải được thông tin tài khoản trong danh sách vô sinh:",profilesError);
    else{
     const byId=new Map((profiles||[]).map(p=>[p.user_id,p]));
     rows=rows.map(r=>{const p=byId.get(r.patient_user_id);return p?{...r,username:p.username||"",patient_name:r.patient_name||p.display_name||"",phone:r.phone||p.phone||"",account_created_at:p.created_at||""}:r;});
    }
   }
  }
  if(!isLatest())return;
  s.rows=rows;
  const badge=$(kind==="infertility"?"infertilityPatientCount":"gynecologyPatientCount");
  if(badge)badge.textContent=String(rows.length);
  renderRows(kind);
  if(status)status.textContent="Có "+rows.length+(kind==="infertility"?" hồ sơ trong nhóm theo dõi vô sinh.":" hồ sơ trong nhóm theo dõi phụ khoa.");
 }catch(loadError){
  if(!isLatest())return;
  console.error("Lỗi tải/hiển thị danh sách "+kind,loadError);
  const detail=loadError?.message||loadError?.code||"Lỗi không xác định";
  if(status)status.textContent="Không thể tải đầy đủ danh sách bệnh nhân. Vui lòng bấm Làm mới.";
  if(count)count.textContent="Lỗi tải danh sách: "+detail;
  setSelectMessage("Không tải được danh sách");
  if(list){
   list.replaceChildren();
   const p=document.createElement("p");p.className="muted";
   p.textContent="Chưa thể hiển thị danh sách. Hãy bấm Làm mới để thử lại.";
   list.append(p);
  }
 }
}
function normalizeSpecialtySearch(value){
 return String(value||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d").replace(/Đ/g,"D").toLocaleLowerCase("vi").trim();
}
async function deleteSpecialtyRecord(kind,row,button){
 const c=configs[kind],s=state[kind],status=$(c.status);
 if(!row?.id)return;
 if(!await isAdmin()){if(status)status.textContent="Phiên quản trị không hợp lệ. Vui lòng đăng nhập lại.";return;}
 const hasVisits=!!(s.selected?.id===row.id);
 const message="Bạn có chắc chắn muốn xóa hồ sơ "+(row.patient_name||row.record_code||"")+" và toàn bộ lịch sử khám liên quan? Thao tác không thể hoàn tác. Tài khoản đăng nhập bệnh nhân (nếu có) sẽ không bị xóa.";
 if(!window.confirm(message))return;
 if(button){button.disabled=true;button.textContent="Đang xóa…";}
 try{
  const {error:visitsError}=await db.from(c.visits).delete().eq("record_id",row.id);
  if(visitsError)throw visitsError;
  const {error:recordError}=await db.from(c.table).delete().eq("id",row.id);
  if(recordError)throw recordError;
  if(s.selected?.id===row.id){s.selected=null;$(c.detail).hidden=true;}
  await loadRows(kind);
  if(status)status.textContent="Đã xóa hồ sơ "+(row.patient_name||row.record_code||"")+" và lịch sử khám liên quan.";
 }catch(error){
  console.error("Không xóa được hồ sơ "+kind+":",error);
  if(status)status.textContent="Chưa xóa được hồ sơ: "+(error?.message||"Lỗi không xác định")+". Vui lòng kiểm tra quyền quản trị.";
  if(button){button.disabled=false;button.textContent="Xóa hồ sơ";}
 }
}

function renderRows(kind){
 const c=configs[kind],s=state[kind];
 const search=$(c.search),list=$(c.list);
 const count=$(kind==="infertility"?"infertilityPatientSearchCount":"gynecologyPatientSearchCount");
 const select=$(kind==="infertility"?"infertilityPatientSelect":"gynecologyPatientSelect");
 const profile=$(kind==="infertility"?"infertilityPatientProfile":"gynecologyPatientProfile");
 const q=normalizeSpecialtySearch(search?.value||"");
 const terms=q.split(/\s+/).filter(Boolean);
 const rows=(s.rows||[]).filter(r=>{
  const haystack=normalizeSpecialtySearch([r.patient_name,r.username,r.record_code,r.phone,r.status].filter(Boolean).join(" "));
  return terms.every(term=>haystack.includes(term));
 }).sort((a,b)=>new Date(b.account_created_at||b.updated_at||0).getTime()-new Date(a.account_created_at||a.updated_at||0).getTime());

 if(count){
  count.textContent=q
   ?"Tìm thấy "+rows.length+" / "+s.rows.length+(kind==="infertility"?" bệnh nhân vô sinh.":" hồ sơ phụ khoa.")
   :"Có "+s.rows.length+(kind==="infertility"?" bệnh nhân trong nhóm theo dõi vô sinh.":" hồ sơ trong nhóm theo dõi phụ khoa.");
  if(q&&!rows.length)count.textContent="Không tìm thấy bệnh nhân phù hợp. Thử họ tên không dấu, mã hồ sơ hoặc số điện thoại.";
 }
 if(select){
  const previous=s.selected?.id||select.value||"";
  select.replaceChildren();
  const placeholder=document.createElement("option");placeholder.value="";placeholder.textContent="— Chọn bệnh nhân —";select.append(placeholder);
  rows.forEach(r=>{
   const option=document.createElement("option");option.value=String(r.id);
   const name=r.patient_name||r.username||"Chưa có họ tên";
   const code=r.username||r.record_code||"Chưa có mã hồ sơ";
   option.textContent=name+" · "+code+(r.phone?" · "+r.phone:"");
   select.append(option);
  });
  select.value=rows.some(r=>String(r.id)===String(previous))?String(previous):"";
 }
 if(profile&&!s.selected)profile.replaceChildren();
 if(!list)return;
 list.replaceChildren();
 // In the infertility admin, keep search and the patient selector available,
 // but hide the long patient-card list. Records remain stored and selectable.
 if(kind==="infertility"||kind==="gynecology"){list.hidden=true;list.style.display="none";return;}
 list.hidden=false;list.style.display="";
 if(!rows.length){
  const empty=document.createElement("p");empty.className="muted";
  empty.textContent=s.rows.length?"Không tìm thấy bệnh nhân phù hợp.":(kind==="infertility"?"Chưa có hồ sơ vô sinh.":"Chưa có hồ sơ phụ khoa.");
  list.append(empty);return;
 }
 rows.forEach(r=>{
  const card=document.createElement("article");
  if(kind==="infertility"){
   card.className="specialtyPatientCard";
   const details=document.createElement("details");details.className="specialtyPatientCardDetails";
   const summary=document.createElement("summary");
   const heading=document.createElement("strong");heading.textContent=r.patient_name||r.username||"Chưa có họ tên";
   const meta=document.createElement("small");meta.textContent=(r.username?"Tên đăng nhập: "+r.username+" · ":"")+(r.record_code||"Chưa có mã hồ sơ")+" · "+(r.phone||"Chưa có số điện thoại")+" · "+(r.status||"Đang theo dõi");
   summary.append(heading,meta);
   const body=document.createElement("div");body.className="specialtyPatientCardBody";
   const grid=document.createElement("div");grid.className="specialtyInfo";
   c.fields.forEach(key=>{
    const cell=document.createElement("div"),label=document.createElement("small"),value=document.createElement("strong");
    label.textContent=c.labels[key]||key;
    let shown=r[key];
    if(key==="date_of_birth")shown=dateText(shown);
    if(key==="patient_name"||key==="partner_name")shown=upperName(shown||"");
    value.textContent=shown==null||shown===""?"Chưa cập nhật":String(shown);
    cell.append(label,value);grid.append(cell);
   });
   const bmiCell=document.createElement("div"),bmiLabel=document.createElement("small"),bmiValue=document.createElement("strong");
   bmiLabel.textContent="Chỉ số BMI";
   const height=Number(r.height_cm),weight=Number(r.current_weight_kg);
   bmiValue.textContent=height>0&&weight>0?(weight/Math.pow(height/100,2)).toLocaleString("vi-VN",{minimumFractionDigits:1,maximumFractionDigits:1})+" kg/m²":"Chưa đủ dữ liệu";
   bmiCell.append(bmiLabel,bmiValue);grid.insertBefore(bmiCell,grid.children[2]||null);
   const open=document.createElement("button");open.type="button";open.className="primary";open.textContent="Mở lịch sử khám và xét nghiệm";
   open.addEventListener("click",()=>openRecord(kind,r.id));
   body.append(grid,open);details.append(summary,body);card.append(details);
  }else{
   card.className="specialtyRecordCard";
   const text=document.createElement("div"),name=document.createElement("strong"),meta=document.createElement("small");
   name.textContent=r.patient_name||"Chưa có họ tên";
   meta.textContent=(r.record_code||"Chưa có mã hồ sơ")+" · "+(r.phone||"Chưa có số điện thoại")+" · "+(r.status||"Đang theo dõi");
   text.append(name,meta);
   const actions=document.createElement("div");actions.className="specialtyCardActions";
   const open=document.createElement("button");open.type="button";open.className="secondary";open.textContent="Mở hồ sơ";
   open.addEventListener("click",()=>openRecord(kind,r.id));
   actions.append(open);
   if(kind==="gynecology"){
    const edit=document.createElement("button");edit.type="button";edit.className="secondary";edit.textContent="Sửa hồ sơ";
    edit.addEventListener("click",async()=>{await openRecord(kind,r.id);$(c.edit).click();});
    const remove=document.createElement("button");remove.type="button";remove.className="secondary specialtyDeleteButton";remove.textContent="Xóa hồ sơ";
    remove.addEventListener("click",()=>deleteSpecialtyRecord(kind,r,remove));
    actions.append(edit,remove);
   }
   card.append(text,actions);
  }
  list.append(card);
 });
}
async function openRecord(kind,id){
 const c=configs[kind],s=state[kind],row=s.rows.find(r=>r.id===id);if(!row)return;
 s.selected=row;$(c.detail).hidden=false;$(c.detailTitle).textContent=row.patient_name+" · "+row.record_code;
 const convertButton=$("infertilityConvertPregnancy");if(convertButton)convertButton.hidden=kind!=="infertility"||!row.patient_user_id;
 if(kind==="infertility"){const select=$("infertilityPatientSelect");if(select)select.value=row.id;const profile=$("infertilityPatientProfile");if(profile){profile.replaceChildren();const title=document.createElement("strong");title.textContent=row.patient_name||row.username||"Chưa có họ tên";const meta=document.createElement("p");meta.textContent=(row.username?"Tên đăng nhập: "+row.username+" · ":"")+row.record_code+" · "+(row.phone||"Chưa có số điện thoại")+" · "+(row.status||"Đang theo dõi");profile.append(title,meta);}}
 if(kind==="gynecology"){const select=$("gynecologyPatientSelect");if(select)select.value=row.id;const profile=$("gynecologyPatientProfile");if(profile){profile.replaceChildren();const title=document.createElement("strong");title.textContent=row.patient_name||"Chưa có họ tên";const meta=document.createElement("p");meta.textContent=(row.record_code||"")+" · "+(row.phone||"Chưa có số điện thoại")+" · "+(row.status||"Đang theo dõi");profile.append(title,meta);}}
 infoGrid($(c.info),row,c.labels,c.fields);
 $(c.visitForm).reset();$(c.visitForm).elements.visit_date.value=isoDateToVi(today);
 await loadVisits(kind,id);
 if(kind==="infertility"){const date=$("infertilityTestDate");if(date)date.value=isoDateToVi(today);await loadInfertilityTests();}
 $(c.detail).scrollIntoView({behavior:"smooth",block:"start"});
}
async function loadVisits(kind,id){
 const c=configs[kind],target=$(c.visitsList);target.replaceChildren();
 const {data,error}=await db.from(c.visits).select("*").eq("record_id",id).order("visit_date",{ascending:false});
 if(error){const p=document.createElement("p");p.textContent="Không tải được lịch sử lần khám.";target.append(p);console.error(error);return;}
 if(!data?.length){const p=document.createElement("p");p.className="muted";p.textContent="Chưa có lần khám nào được ghi nhận.";target.append(p);return;}
 let gynecologyFiles=[];
 if(kind==="gynecology"&&state.gynecology.selected?.patient_user_id){
  const dates=[...new Set(data.map(v=>v.visit_date).filter(Boolean))];
  if(dates.length){
   const {data:tests,error:testError}=await db.from("patient_test_records").select("id,test_date,test_name").eq("patient_user_id",state.gynecology.selected.patient_user_id).eq("note","Đính kèm từ lần khám phụ khoa").in("test_date",dates);
   if(testError)console.error("Không tải được tệp xét nghiệm phụ khoa:",testError);
   if(tests?.length){
    const {data:files,error:fileError}=await db.from("patient_test_attachments").select("test_record_id,storage_path,file_name,mime_type").in("test_record_id",tests.map(t=>t.id));
    if(fileError)console.error("Không tải được tệp đính kèm phụ khoa:",fileError);
    gynecologyFiles=files||[];
    const testMap=new Map(tests.map(t=>[t.id,t]));
    gynecologyFiles=gynecologyFiles.map(f=>({...f,test_date:testMap.get(f.test_record_id)?.test_date}));
   }
  }
 }
 for(const v of data){
  const card=document.createElement("article");card.className="specialtyVisitCard";
  const h=document.createElement("strong");h.textContent=dateText(v.visit_date)+" · "+(v.visit_type||"Lần khám");
  card.append(h);
  const keys=kind==="infertility"?["diagnosis","investigations","treatment","follow_up_date","notes"]:["symptoms","diagnosis","investigations","treatment","follow_up_date","notes"];
  const labels={symptoms:"Triệu chứng",diagnosis:"Chẩn đoán",investigations:"Xét nghiệm / kết quả",treatment:"Điều trị / xử trí",follow_up_date:"Tái khám",notes:"Ghi chú"};
  keys.forEach(k=>{if(!v[k])return;const p=document.createElement("p");p.textContent=labels[k]+": "+(k==="follow_up_date"?dateText(v[k]):v[k]);card.append(p);});
  const related=gynecologyFiles.filter(f=>f.test_date===v.visit_date);
  if(related.length){
   const wrap=document.createElement("div");wrap.className="infertilityTestFileLinks";
   const title=document.createElement("strong");title.textContent="Tệp xét nghiệm đính kèm:";wrap.append(title);
   for(const file of related){
    const {data:signed,error:signedError}=await db.storage.from("patient-lab-files").createSignedUrl(file.storage_path,3600);
    if(signedError||!signed?.signedUrl){console.error("Không tạo được liên kết tệp phụ khoa:",signedError);continue;}
    const a=document.createElement("a");a.href=signed.signedUrl;a.target="_blank";a.rel="noopener";a.textContent="📎 "+file.file_name;wrap.append(a);
   }
   if(wrap.childElementCount>1)card.append(wrap);
  }
  target.append(card);
 }
}
async function saveRecord(kind,event){
 event.preventDefault();const c=configs[kind],s=state[kind],form=$(c.form),status=$(c.status);
 if(!await isAdmin()){status.textContent="Phiên quản trị không hợp lệ. Vui lòng đăng nhập lại.";return;}
 const dateErrors=c.fields.filter(k=>DATE_FIELDS.has(k)).map(k=>({key:k,field:form.elements.namedItem(k),value:form.elements.namedItem(k)?.value.trim()||""})).find(x=>x.value&&!viDateToIso(x.value));if(dateErrors){status.textContent=(c.labels[dateErrors.key]||"Ngày tháng")+" không hợp lệ. Vui lòng nhập đủ dd/mm/yyyy.";dateErrors.field?.focus();return;}const values=getFormValues(form,c.fields);values.patient_name=upperName(values.patient_name);if("partner_name" in values)values.partner_name=upperName(values.partner_name);if(!values.patient_name){status.textContent="Vui lòng nhập họ tên bệnh nhân.";return;}
 const {data:auth}=await db.auth.getUser();const payload={...values,updated_at:new Date().toISOString()};
 let query,createdUsername="",createdUserId="";
 const linkingExistingInfertility=kind==="infertility"&&!!s.editingId&&!s.selected?.patient_user_id;
 if(s.editingId&&!linkingExistingInfertility)query=db.from(c.table).update(payload).eq("id",s.editingId).select("*").single();
 else if(kind==="gynecology"||kind==="infertility"){
  const usernameId=kind==="gynecology"?"gynecologyUsername":"infertilityUsername";
  const passwordId=kind==="gynecology"?"gynecologyPassword":"infertilityPassword";
  const username=String($(usernameId)?.value||"").trim().toLowerCase(),password=String($(passwordId)?.value||"");
  if(!/^[a-z0-9._-]{4,32}$/.test(username)){status.textContent="Tên đăng nhập phải có 4–32 ký tự không dấu, số, dấu chấm, gạch dưới hoặc gạch ngang.";return;}
  if(password.length<8||password.length>128){status.textContent="Mật khẩu phải có ít nhất 8 ký tự.";return;}
  const {data:existing,error:existingError}=await db.from("profiles").select("user_id").eq("username",username).maybeSingle();
  if(existingError){status.textContent="Chưa kiểm tra được tên đăng nhập. Vui lòng thử lại.";return;}
  if(existing){status.textContent="Tên đăng nhập đã tồn tại. Vui lòng chọn tên khác.";return;}
  const {data:{session}}=await db.auth.getSession();
  if(!session?.access_token){status.textContent="Phiên quản trị đã hết hạn. Vui lòng đăng nhập lại.";return;}
  status.textContent="Đang tạo tài khoản và hồ sơ bệnh nhân…";
  const {data:created,error:createError}=await db.functions.invoke("admin-create-patient",{body:{display_name:values.patient_name,username,password,phone:values.phone||"",address:values.address||"",para:values.para||"",medical_history:values.medical_history||"",date_of_birth:values.date_of_birth||""},headers:{Authorization:"Bearer "+session.access_token}});
  const serverMessage=created?.error||createError?.message||"";
  if(createError||created?.error||!created?.ok){status.textContent="Không tạo được tài khoản: "+(serverMessage||"Vui lòng kiểm tra lại thông tin.");return;}
  const {data:profile,error:profileError}=await db.from("profiles").select("user_id").eq("username",username).single();
  if(profileError||!profile?.user_id){status.textContent="Tài khoản đã tạo nhưng chưa liên kết được hồ sơ bệnh nhân. Vui lòng liên hệ quản trị để xử lý.";console.error(profileError);return;}
  createdUserId=profile.user_id;
  if(s.editingId)query=db.from(c.table).update({...payload,patient_user_id:profile.user_id}).eq("id",s.editingId).select("*").single();
  else query=db.from(c.table).insert({...payload,patient_user_id:profile.user_id,created_by:auth.user.id}).select("*").single();
  createdUsername=username;
 }else query=db.from(c.table).insert({...payload,created_by:auth.user.id}).select("*").single();
 const {data,error}=await query;
 if(error){
  if(createdUserId){try{await db.functions.invoke("admin-delete-patient",{body:{patient_user_id:createdUserId}});}catch(cleanupError){console.error("Không thu hồi được tài khoản sau lỗi liên kết hồ sơ chuyên khoa",cleanupError);}}
  status.textContent="Không lưu được hồ sơ ("+error.code+"). "+(createdUsername?"Đã thử thu hồi tài khoản vừa tạo; vui lòng kiểm tra danh sách tài khoản. ":"")+"Vui lòng kiểm tra quyền quản trị.";console.error(error);return;
 }
 let bodyMetricsWarning="";
 if(kind==="infertility"&&data?.patient_user_id&&(values.height_cm!==null&&values.height_cm!==undefined&&values.height_cm!==""||values.current_weight_kg!==null&&values.current_weight_kg!==undefined&&values.current_weight_kg!=="")){
  const height=values.height_cm===""?null:Number(values.height_cm),weight=values.current_weight_kg===""?null:Number(values.current_weight_kg);
  const {error:metricsError}=await db.from("patient_body_metrics").upsert({user_id:data.patient_user_id,height_cm:height,current_weight_kg:weight,updated_at:new Date().toISOString()},{onConflict:"user_id"});
  if(metricsError){console.error("Không đồng bộ được thể trạng từ hồ sơ vô sinh sang tài khoản bệnh nhân:",metricsError);bodyMetricsWarning=" Tuy nhiên, chưa đồng bộ được chiều cao/cân nặng sang trang bệnh nhân: "+metricsError.message;}
 }
 s.editingId=null;form.reset();form.hidden=true;const loginFields=$(kind==="infertility"?"infertilityLoginFields":"gynecologyLoginFields");if(loginFields)loginFields.hidden=false;const usernameField=$(kind==="infertility"?"infertilityUsername":"gynecologyUsername"),passwordField=$(kind==="infertility"?"infertilityPassword":"gynecologyPassword");[usernameField,passwordField].forEach(el=>{if(el)el.required=true;});$(c.title).textContent=kind==="infertility"?"Tạo hồ sơ vô sinh mới":"Tạo hồ sơ phụ khoa mới";
 status.textContent="Đã lưu hồ sơ "+data.record_code+"."+(createdUsername?" Tên đăng nhập: "+createdUsername+". Mật khẩu đã thiết lập theo thông tin vừa nhập.":"")+bodyMetricsWarning;
 await loadRows(kind);await openRecord(kind,data.id);
}


function infertilityFileMime(file){
 const allowed=new Set(["image/jpeg","image/png","image/webp","application/pdf","application/msword","application/vnd.openxmlformats-officedocument.wordprocessingml.document"]);
 if(allowed.has(file.type))return file.type;
 const ext=(file.name.split(".").pop()||"").toLowerCase();
 return ({jpg:"image/jpeg",jpeg:"image/jpeg",png:"image/png",webp:"image/webp",pdf:"application/pdf",doc:"application/msword",docx:"application/vnd.openxmlformats-officedocument.wordprocessingml.document"})[ext]||"";
}
async function loadInfertilityTests(){
 const s=state.infertility,row=s.selected,target=$("infertilityTestHistory");
 if(!row||!target)return;
 target.replaceChildren();
 if(!row.patient_user_id){const p=document.createElement("p");p.className="muted";p.textContent="Hồ sơ này chưa liên kết tài khoản bệnh nhân nên chưa thể lưu phiếu xét nghiệm vào cổng bệnh nhân.";target.append(p);return;}
 const {data:tests,error}=await db.from("patient_test_records").select("id,test_date,test_name,result,unit,reference_range,note").eq("patient_user_id",row.patient_user_id).order("test_date",{ascending:false});
 if(error){const p=document.createElement("p");p.textContent="Không tải được lịch sử xét nghiệm.";target.append(p);console.error(error);return;}
 if(!tests?.length){const p=document.createElement("p");p.className="muted";p.textContent="Chưa có xét nghiệm được cập nhật.";target.append(p);return;}
 const ids=tests.map(t=>t.id);
 const {data:attachments,error:attachmentError}=await db.from("patient_test_attachments").select("id,test_record_id,storage_path,file_name,mime_type,size_bytes").in("test_record_id",ids);
 if(attachmentError)console.error("Không tải được tệp xét nghiệm:",attachmentError);
 const files=attachments||[];
 for(const t of tests){
  const line=document.createElement("article");line.className="infertilityTestLine";
  const details=document.createElement("div");details.className="infertilityTestDetails";
  const heading=document.createElement("strong");heading.textContent=dateText(t.test_date)+" · "+(t.test_name||"Phiếu xét nghiệm");details.append(heading);
  if(t.result||t.note){const p=document.createElement("p");p.textContent=[t.result,t.note].filter(Boolean).join(" · ");details.append(p);}
  const links=document.createElement("div");links.className="infertilityTestFileLinks";
  for(const f of files.filter(x=>x.test_record_id===t.id)){
   const {data:signed,error:signedError}=await db.storage.from("patient-lab-files").createSignedUrl(f.storage_path,3600);
   if(signedError||!signed?.signedUrl){console.error("Không tạo được liên kết tệp xét nghiệm:",signedError);continue;}
   if(f.mime_type.startsWith("image/")){const img=document.createElement("img");img.src=signed.signedUrl;img.alt="Phiếu xét nghiệm "+t.test_name;img.loading="lazy";details.append(img);}
   if(f.mime_type==="application/pdf"){const frame=document.createElement("iframe");frame.src=signed.signedUrl;frame.title="Phiếu xét nghiệm "+t.test_name;details.append(frame);}
   const a=document.createElement("a");a.href=signed.signedUrl;a.target="_blank";a.rel="noopener";a.textContent="Mở "+f.file_name;links.append(a);
  }
  if(links.childNodes.length)details.append(links);
  const del=document.createElement("button");del.type="button";del.className="dangerButton";del.textContent="Xóa";
  del.addEventListener("click",async()=>{
   if(!window.confirm("Xóa xét nghiệm "+(t.test_name||"này")+" ngày "+dateText(t.test_date)+" và tệp đính kèm? Thao tác không thể hoàn tác."))return;
   del.disabled=true;del.textContent="Đang xóa…";
   try{
    const related=files.filter(x=>x.test_record_id===t.id);
    if(related.length){
     const {error:removeError}=await db.storage.from("patient-lab-files").remove(related.map(x=>x.storage_path));if(removeError)throw removeError;
     const {error:metaError}=await db.from("patient_test_attachments").delete().eq("test_record_id",t.id).eq("patient_user_id",row.patient_user_id);if(metaError)throw metaError;
    }
    const {error:recordError}=await db.from("patient_test_records").delete().eq("id",t.id).eq("patient_user_id",row.patient_user_id);if(recordError)throw recordError;
    await loadInfertilityTests();
   }catch(err){console.error("Không xóa được xét nghiệm vô sinh:",err);alert("Chưa xóa được xét nghiệm: "+(err?.message||"Lỗi không xác định"));del.disabled=false;del.textContent="Xóa";}
  });
  line.append(details,del);target.append(line);
 }
}
async function uploadInfertilityTest(event){
 event.preventDefault();
 const row=state.infertility.selected,status=$("infertilityTestStatus"),form=$("infertilityTestForm"),file=$("infertilityTestFile")?.files?.[0];
 if(!row?.patient_user_id){status.textContent="Hồ sơ chưa liên kết tài khoản bệnh nhân.";return;}
 if(!await isAdmin()){status.textContent="Phiên quản trị không hợp lệ.";return;}
 const date=viDateToIso($("infertilityTestDate").value),name=$("infertilityTestName").value.trim();
 if(!date||!name||!file){status.textContent="Vui lòng nhập ngày xét nghiệm hợp lệ theo dd/mm/yyyy, tên xét nghiệm và chọn tệp.";return;}
 const mime=infertilityFileMime(file);
 if(!mime){status.textContent="Định dạng không được hỗ trợ. Chọn JPG, PNG, WEBP, PDF, DOC hoặc DOCX.";return;}
 if(file.size<1||file.size>10*1024*1024){status.textContent="Tệp phải lớn hơn 0 và không vượt quá 10 MB.";return;}
 const button=form.querySelector('button[type="submit"]');button.disabled=true;button.textContent="Đang tải lên…";status.textContent="";
 let testId=null,storagePath=null;
 try{
  const {data:auth}=await db.auth.getUser();
  const {data:test,error:testError}=await db.from("patient_test_records").insert({patient_user_id:row.patient_user_id,created_by:auth.user.id,test_date:date,test_name:name}).select("id").single();
  if(testError||!test)throw new Error("Không tạo được bản ghi xét nghiệm: "+(testError?.message||"Lỗi không xác định"));
  testId=test.id;
  const safeName=file.name.normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-zA-Z0-9._-]/g,"_").slice(-100)||"phieu-xet-nghiem";
  storagePath=row.patient_user_id+"/"+test.id+"/"+crypto.randomUUID()+"_"+safeName;
  const {error:uploadError}=await db.storage.from("patient-lab-files").upload(storagePath,file,{contentType:mime,upsert:false});
  if(uploadError)throw new Error("Không tải được tệp lên: "+uploadError.message);
  const {error:metaError}=await db.from("patient_test_attachments").insert({test_record_id:test.id,patient_user_id:row.patient_user_id,created_by:auth.user.id,storage_path:storagePath,file_name:file.name,mime_type:mime,size_bytes:file.size});
  if(metaError)throw new Error("Không lưu được thông tin tệp: "+metaError.message);
  form.reset();$("infertilityTestDate").value=isoDateToVi(today);
  status.textContent="Đã thêm xét nghiệm vào hồ sơ bệnh nhân."; 
  await loadInfertilityTests();
 }catch(err){
  console.error("Thêm xét nghiệm vô sinh thất bại:",err);
  if(storagePath){const {error:cleanup}=await db.storage.from("patient-lab-files").remove([storagePath]);if(cleanup)console.error(cleanup);}
  if(testId){const {error:cleanup}=await db.from("patient_test_records").delete().eq("id",testId).eq("patient_user_id",row.patient_user_id);if(cleanup)console.error(cleanup);}
  status.textContent=err?.message||"Không thể thêm xét nghiệm. Vui lòng thử lại.";
 }finally{button.disabled=false;button.textContent="＋ Thêm xét nghiệm";}
}

async function convertInfertilityToPregnancy(){
 const s=state.infertility,row=s.selected,status=$("infertilityStatus"),button=$("infertilityConvertPregnancy");
 if(!row||!row.patient_user_id){status.textContent="Hồ sơ này chưa được liên kết với tài khoản bệnh nhân nên chưa thể chuyển.";return;}
 if(!await isAdmin()){status.textContent="Phiên quản trị không hợp lệ.";return;}
 const {data:existingProfile,error:profileReadError}=await db.from("profiles").select("user_id,username,display_name,due_date").eq("user_id",row.patient_user_id).maybeSingle();
 if(profileReadError||!existingProfile){status.textContent="Không đọc được tài khoản bệnh nhân. Chưa thay đổi dữ liệu.";return;}
 const {data:postpartum,error:postpartumError}=await db.from("patient_postpartum_profiles").select("status").eq("patient_user_id",row.patient_user_id).maybeSingle();
 if(postpartumError){status.textContent="Không kiểm tra được hồ sơ sau sinh. Chưa thay đổi dữ liệu.";return;}
 if(postpartum?.status==="confirmed"){status.textContent="Tài khoản này đang có hồ sơ sau sinh đã xác nhận. Cần bác sĩ kiểm tra hồ sơ sau sinh trước khi chuyển sang thai kỳ mới để không làm sai trạng thái theo dõi mẹ và bé.";return;}
 const currentDue=existingProfile.due_date||"";
 const entered=prompt("Nhập NGÀY DỰ SINH của thai kỳ mới (dd/mm/yyyy):",currentDue?currentDue.split("-").reverse().join("/"):"");
 if(entered===null)return;
 const match=entered.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
 if(!match){alert("Ngày dự sinh phải theo định dạng dd/mm/yyyy.");return;}
 const y=Number(match[3]),m=Number(match[2]),d=Number(match[1]),date=new Date(Date.UTC(y,m-1,d));
 if(date.getUTCFullYear()!==y||date.getUTCMonth()!==m-1||date.getUTCDate()!==d){alert("Ngày dự sinh không hợp lệ.");return;}
 const dueDate=[String(y).padStart(4,"0"),String(m).padStart(2,"0"),String(d).padStart(2,"0")].join("-");
 const now=new Date(),todayIso=[now.getFullYear(),String(now.getMonth()+1).padStart(2,"0"),String(now.getDate()).padStart(2,"0")].join("-");
 const diff=Math.round((Date.parse(dueDate+"T00:00:00Z")-Date.parse(todayIso+"T00:00:00Z"))/86400000);
 if(diff<0||diff>300){alert("Ngày dự sinh phải từ hôm nay đến 300 ngày tới. Vui lòng kiểm tra lại.");return;}
 const {data:authData}=await db.auth.getUser(),adminId=authData?.user?.id;
 if(!adminId){status.textContent="Không xác định được tài khoản quản trị.";return;}
 button.disabled=true;const oldText=button.textContent;button.textContent="Đang chuyển…";
 const {error:followError}=await db.from("patient_due_date_followups").upsert({patient_user_id:row.patient_user_id,birth_status:"pending",actual_birth_date:null,updated_by:adminId,updated_at:new Date().toISOString()},{onConflict:"patient_user_id"});
 if(followError){button.disabled=false;button.textContent=oldText;status.textContent="Không khởi tạo được theo dõi thai kỳ: "+followError.message;return;}
 const {error:profileError}=await db.from("profiles").update({due_date:dueDate}).eq("user_id",row.patient_user_id);
 if(profileError){
  button.disabled=false;button.textContent=oldText;
  status.textContent="Đã khởi tạo trạng thái theo dõi nhưng chưa cập nhật ngày dự sinh: "+profileError.message+". Vui lòng thử lại; chưa đổi trạng thái hồ sơ vô sinh.";
  return;
 }
 const {data:updatedRecord,error:recordError}=await db.from("infertility_patient_records").update({status:"Đã chuyển sang theo dõi thai kỳ",updated_at:new Date().toISOString()}).eq("id",row.id).select("*").single();
 button.disabled=false;button.textContent=oldText;
 if(recordError){status.textContent="Đã kích hoạt theo dõi thai kỳ nhưng chưa cập nhật nhãn hồ sơ vô sinh. Bác sĩ có thể sửa trạng thái sau.";console.error(recordError);}
 else{Object.assign(row,updatedRecord);s.selected=row;status.textContent="Đã chuyển "+row.patient_name+" sang theo dõi thai kỳ. Tài khoản đăng nhập và toàn bộ lịch sử vô sinh được giữ nguyên.";}
 await loadRows("infertility");
 await openRecord("infertility",row.id);
 status.textContent="Đã chuyển "+row.patient_name+" sang theo dõi thai kỳ. Tài khoản đăng nhập và toàn bộ lịch sử vô sinh được giữ nguyên.";
}

async function saveVisit(kind,event){
 event.preventDefault();const c=configs[kind],s=state[kind],form=$(c.visitForm),status=$(c.visitStatus);
 if(!s.selected){status.textContent="Hãy chọn hồ sơ bệnh nhân trước.";return;}
 if(!await isAdmin()){status.textContent="Phiên quản trị không hợp lệ.";return;}
 const {data:auth}=await db.auth.getUser();const rawVisit=form.elements.namedItem("visit_date")?.value.trim()||"",rawFollow=form.elements.namedItem("follow_up_date")?.value.trim()||"";
 if(!viDateToIso(rawVisit)){status.textContent="Vui lòng nhập ngày khám hợp lệ theo dd/mm/yyyy.";return;}
 if(rawFollow&&!viDateToIso(rawFollow)){status.textContent="Ngày tái khám không hợp lệ. Vui lòng nhập dd/mm/yyyy.";return;}
 const files=kind==="gynecology"?Array.from($("gynecologyVisitFiles")?.files||[]):[];
 if(files.length&&!s.selected.patient_user_id){status.textContent="Hồ sơ này chưa liên kết tài khoản bệnh nhân nên chưa thể lưu tệp xét nghiệm.";return;}
 for(const file of files){
  if(!infertilityFileMime(file)){status.textContent="Tệp "+file.name+" không đúng định dạng. Chọn JPG, PNG, WEBP, PDF, DOC hoặc DOCX.";return;}
  if(file.size<1||file.size>10*1024*1024){status.textContent="Tệp "+file.name+" phải lớn hơn 0 và không vượt quá 10 MB.";return;}
 }
 const values=getFormValues(form,c.visitFields);
 const button=form.querySelector('button[type="submit"]');button.disabled=true;button.textContent="Đang lưu…";status.textContent="";
 const {data:visit,error}=await db.from(c.visits).insert({...values,record_id:s.selected.id,created_by:auth.user.id}).select("id,visit_date").single();
 if(error||!visit){status.textContent="Không lưu được lần khám ("+(error?.code||"lỗi không xác định")+").";console.error(error);button.disabled=false;button.textContent="＋ Lưu lần khám";return;}
 const failures=[];
 if(files.length){
  for(const file of files){
   let testId=null,storagePath=null;
   try{
    const testName="Phụ khoa - "+file.name.slice(0,110);
    const {data:test,error:testError}=await db.from("patient_test_records").insert({patient_user_id:s.selected.patient_user_id,created_by:auth.user.id,test_date:visit.visit_date,test_name:testName,note:"Đính kèm từ lần khám phụ khoa"}).select("id").single();
    if(testError||!test)throw new Error(testError?.message||"Không tạo được hồ sơ tệp xét nghiệm.");
    testId=test.id;
    const safeName=file.name.normalize("NFKD").replace(/[\\u0300-\\u036f]/g,"").replace(/[^a-zA-Z0-9._-]/g,"_").slice(-100)||"phieu-xet-nghiem";
    storagePath=s.selected.patient_user_id+"/"+test.id+"/"+crypto.randomUUID()+"_"+safeName;
    const {error:uploadError}=await db.storage.from("patient-lab-files").upload(storagePath,file,{contentType:infertilityFileMime(file),upsert:false});
    if(uploadError)throw new Error("Không tải được "+file.name+": "+uploadError.message);
    const {error:metaError}=await db.from("patient_test_attachments").insert({test_record_id:test.id,patient_user_id:s.selected.patient_user_id,created_by:auth.user.id,storage_path:storagePath,file_name:file.name,mime_type:infertilityFileMime(file),size_bytes:file.size});
    if(metaError)throw new Error("Không lưu được thông tin tệp "+file.name+": "+metaError.message);
   }catch(err){
    failures.push(err?.message||("Lỗi tải "+file.name));
    if(storagePath){const {error:cleanup}=await db.storage.from("patient-lab-files").remove([storagePath]);if(cleanup)console.error(cleanup);}
    if(testId){const {error:cleanup}=await db.from("patient_test_records").delete().eq("id",testId);if(cleanup)console.error(cleanup);}
   }
  }
 }
 form.reset();form.elements.visit_date.value=isoDateToVi(today);
 status.textContent=failures.length?"Đã lưu lần khám, nhưng chưa tải được "+failures.length+" tệp: "+failures.join(" · "):"Đã lưu lần khám"+(files.length?" và "+files.length+" tệp xét nghiệm.":" .");
 await loadVisits(kind,s.selected.id);
 button.disabled=false;button.textContent="＋ Lưu lần khám";
}
function init(kind){
 const c=configs[kind],s=state[kind];
 const detailHead=$(c.detail).querySelector(".specialtyDetailHead");
 if(detailHead&&!detailHead.querySelector(".specialtyBackToList")){
  const back=document.createElement("button");back.type="button";back.className="secondary specialtyBackToList";back.textContent="← Quay lại danh sách";
  back.addEventListener("click",()=>{$(c.detail).hidden=true;s.selected=null;$(c.list).scrollIntoView({behavior:"smooth",block:"start"});});
  detailHead.append(back);
 }
 if(kind==="infertility"){
  // Date input formatting and calendar are handled only by the shared
  // pregnancy date component in app-centiles-fix.js. Avoid duplicate validation.
  const height=$(c.form).elements.namedItem("height_cm"),weight=$(c.form).elements.namedItem("current_weight_kg"),preview=$("infertilityBmiPreview");
  const updateBmi=()=>{
   const h=Number(height?.value),w=Number(weight?.value);
   if(!height?.value||!weight?.value||!Number.isFinite(h)||!Number.isFinite(w)||h<=0||w<=0){preview.textContent="BMI: Chưa đủ dữ liệu";return;}
   const bmi=w/Math.pow(h/100,2),category=bmi<18.5?"Thiếu cân":bmi<23?"Bình thường":bmi<25?"Thừa cân":"Béo phì";
   preview.textContent="BMI: "+bmi.toLocaleString("vi-VN",{minimumFractionDigits:1,maximumFractionDigits:1})+" kg/m² · "+category;
  };
  height?.addEventListener("input",updateBmi);weight?.addEventListener("input",updateBmi);
 }
 if(kind==="gynecology"){
  const para=$(c.form).elements.namedItem("para");
  para?.addEventListener("input",()=>{const digits=String(para.value||"").replace(/\D/g,"").slice(0,4);para.value=digits;});
 }
 ["patient_name","partner_name"].forEach(name=>{
  const field=$(c.form).elements.namedItem(name);
  if(field){field.addEventListener("input",()=>{const start=field.selectionStart,end=field.selectionEnd;field.value=upperName(field.value);try{field.setSelectionRange(start,end);}catch(_){};});}
 });
 $(c.toggle).addEventListener("click",async()=>{if(!await isAdmin()){alert("Khu vực này chỉ dành cho tài khoản quản trị.");return;}switchPanel(kind);await loadRows(kind);});
 $(c.refresh).addEventListener("click",()=>loadRows(kind));
 $(c.search).addEventListener("input",()=>renderRows(kind));
 if(kind==="infertility")$("infertilityPatientSelect")?.addEventListener("change",async()=>{const id=$("infertilityPatientSelect").value;if(!id){s.selected=null;$("infertilityDetail").hidden=true;$("infertilityPatientProfile").replaceChildren();return;}await openRecord("infertility",id);});
 if(kind==="gynecology")$("gynecologyPatientSelect")?.addEventListener("change",async()=>{const id=$("gynecologyPatientSelect").value;if(!id){s.selected=null;$("gynecologyDetail").hidden=true;$("gynecologyPatientProfile").replaceChildren();return;}await openRecord("gynecology",id);});
 $(c.create).addEventListener("click",()=>{if(!$(c.form).hidden){$(c.form).hidden=true;const button=$(c.create);button.setAttribute("aria-expanded","false");button.textContent="＋ Tạo tài khoản mới";return;}s.editingId=null;$(c.form).reset();const defaultPassword=$(kind==="infertility"?"infertilityPassword":"gynecologyPassword");if(defaultPassword){defaultPassword.type="text";defaultPassword.value="abcd";defaultPassword.setAttribute("value","abcd");}$(c.title).textContent=kind==="infertility"?"Tạo hồ sơ vô sinh mới":"Tạo hồ sơ phụ khoa mới";const loginFields=$(kind==="infertility"?"infertilityLoginFields":"gynecologyLoginFields");if(loginFields)loginFields.hidden=false;const usernameId=kind==="infertility"?"infertilityUsername":"gynecologyUsername",passwordId=kind==="infertility"?"infertilityPassword":"gynecologyPassword";[usernameId,passwordId].forEach(id=>{const el=$(id);if(el)el.required=true;});$(c.form).hidden=false;const button=$(c.create);button.setAttribute("aria-expanded","true");button.textContent="Đóng biểu mẫu tạo tài khoản";$(c.form).scrollIntoView({behavior:"smooth",block:"start"});});
 $(c.cancel).addEventListener("click",()=>{s.editingId=null;$(c.form).hidden=true;$(c.form).reset();const button=$(c.create);button.setAttribute("aria-expanded","false");button.textContent="＋ Tạo tài khoản mới";const loginFields=$(kind==="infertility"?"infertilityLoginFields":"gynecologyLoginFields");if(loginFields)loginFields.hidden=false;const usernameId=kind==="infertility"?"infertilityUsername":"gynecologyUsername",passwordId=kind==="infertility"?"infertilityPassword":"gynecologyPassword";[usernameId,passwordId].forEach(id=>{const el=$(id);if(el)el.required=true;});});
 $(c.form).addEventListener("submit",e=>saveRecord(kind,e));
 $(c.edit).addEventListener("click",()=>{if(!s.selected)return;s.editingId=s.selected.id;setFormValues($(c.form),s.selected,c.fields);const loginFields=$(kind==="infertility"?"infertilityLoginFields":"gynecologyLoginFields");const needsInfertilityAccount=kind==="infertility"&&!s.selected.patient_user_id;if(loginFields)loginFields.hidden=!needsInfertilityAccount;const usernameId=kind==="infertility"?"infertilityUsername":"gynecologyUsername",passwordId=kind==="infertility"?"infertilityPassword":"gynecologyPassword";[usernameId,passwordId].forEach(id=>{const el=$(id);if(el){el.required=needsInfertilityAccount;el.value="";}});$(c.title).textContent=needsInfertilityAccount?"Bổ sung tài khoản cho hồ sơ "+s.selected.record_code:"Cập nhật hồ sơ "+s.selected.record_code;$(c.form).hidden=false;$(c.form).scrollIntoView({behavior:"smooth",block:"start"});});
 if(kind==="infertility")$("infertilityConvertPregnancy")?.addEventListener("click",convertInfertilityToPregnancy);
 if(kind==="infertility")$("infertilityTestForm")?.addEventListener("submit",uploadInfertilityTest);
 $(c.visitForm).addEventListener("submit",e=>saveVisit(kind,e));
}
["togglePregnancyAdmin","toggleObstetricTracking","togglePostpartumAdmin","toggleRegistrationApproval"].forEach(id=>$(id)?.addEventListener("click",()=>{["infertilityAdminPanel","gynecologyAdminPanel"].forEach(panelId=>{const panel=$(panelId);if(panel)panel.hidden=true;});}));
const adminTileIds=["togglePregnancyAdmin","toggleObstetricTracking","togglePostpartumAdmin","toggleRegistrationApproval","toggleInfertilityAdmin","toggleGynecologyAdmin"];
adminTileIds.forEach(id=>$(id)?.addEventListener("click",event=>{
 adminTileIds.forEach(otherId=>$(otherId)?.classList.toggle("active",otherId===event.currentTarget.id));
}));
if(db){init("infertility");init("gynecology");refreshSpecialtyCounts();}
