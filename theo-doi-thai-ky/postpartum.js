import {createClient} from "https://esm.sh/@supabase/supabase-js@2";
// Reuse the portal client to share the same Auth state and browser lock.
const db=window.__BSHUNG_SUPABASE_CLIENT__ || createClient("https://ckwhjyzomppsdplnkdeq.supabase.co","sb_publishable_FmJK_HkQxhoQ04dIzI1mCg_eupXeR48");
if(!window.__BSHUNG_SUPABASE_CLIENT__) console.warn("[Theo dõi sau sinh] Main Supabase client not found; using fallback client.");
const $=id=>document.getElementById(id);let user=null,profile=null,postpartum=null,measurements=[],directory=[];
const today=()=>{const d=new Date();return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10)};
function dateToISO(value){
 const parts=(value||"").trim().split("/");
 if(parts.length!==3||parts[0].length!==2||parts[1].length!==2||parts[2].length!==4||parts.some(part=>part.split("").some(ch=>ch<"0"||ch>"9")))return "";
 const day=Number(parts[0]),month=Number(parts[1]),year=Number(parts[2]),d=new Date(Date.UTC(year,month-1,day));
 if(d.getUTCFullYear()!==year||d.getUTCMonth()!==month-1||d.getUTCDate()!==day)return "";
 return year+"-"+String(month).padStart(2,"0")+"-"+String(day).padStart(2,"0");
}
const dateToDMY=iso=>iso?iso.slice(8,10)+"/"+iso.slice(5,7)+"/"+iso.slice(0,4):"";
function formatDateInput(el){const digits=el.value.split("").filter(ch=>ch>="0"&&ch<="9").join("").slice(0,8);el.value=digits.length>4?digits.slice(0,2)+"/"+digits.slice(2,4)+"/"+digits.slice(4):digits.length>2?digits.slice(0,2)+"/"+digits.slice(2):digits;}
function setupDateInput(inputId){
 const input=$(inputId),popup=$("calendar-"+inputId),toggle=document.querySelector('[data-calendar="'+inputId+'"]');if(!input||!popup||!toggle)return;
  // Anchor the popup to the matching date control instead of the page. 
  toggle.parentElement.append(popup);
 let shown=new Date();
 function render(){
  popup.replaceChildren();
  const head=document.createElement("div");head.className="dateCalendarHead";
  const prev=document.createElement("button");prev.type="button";prev.textContent="‹";prev.setAttribute("aria-label","Tháng trước");
  const label=document.createElement("strong");label.textContent=shown.toLocaleDateString("vi-VN",{month:"long",year:"numeric"});
  const next=document.createElement("button");next.type="button";next.textContent="›";next.setAttribute("aria-label","Tháng sau");
  prev.addEventListener("click",e=>{e.preventDefault();e.stopPropagation();shown=new Date(shown.getFullYear(),shown.getMonth()-1,1);render();});
  next.addEventListener("click",e=>{e.preventDefault();e.stopPropagation();shown=new Date(shown.getFullYear(),shown.getMonth()+1,1);render();});
  head.append(prev,label,next);popup.append(head);
  const grid=document.createElement("div");grid.className="dateCalendarGrid";
  ["CN","T2","T3","T4","T5","T6","T7"].forEach(day=>{const el=document.createElement("span");el.className="dateCalendarWeekday";el.textContent=day;grid.append(el);});
  const offset=new Date(shown.getFullYear(),shown.getMonth(),1).getDay(),count=new Date(shown.getFullYear(),shown.getMonth()+1,0).getDate();
  for(let i=0;i<offset;i++)grid.append(document.createElement("span"));
  for(let day=1;day<=count;day++){
   const b=document.createElement("button");b.type="button";b.textContent=String(day);
   const iso=shown.getFullYear()+"-"+String(shown.getMonth()+1).padStart(2,"0")+"-"+String(day).padStart(2,"0");
   if(iso===today())b.classList.add("today");if(dateToISO(input.value)===iso)b.classList.add("selected");
   b.addEventListener("click",()=>{input.value=dateToDMY(iso);input.setCustomValidity("");popup.hidden=true;input.dispatchEvent(new Event("input",{bubbles:true}));input.dispatchEvent(new Event("change",{bubbles:true}));});grid.append(b);
  }
  popup.append(grid);
  const foot=document.createElement("div");foot.className="dateCalendarFoot";
  const clear=document.createElement("button");clear.type="button";clear.textContent="Xóa";clear.addEventListener("click",()=>{input.value="";input.setCustomValidity("");popup.hidden=true;input.dispatchEvent(new Event("input",{bubbles:true}));input.dispatchEvent(new Event("change",{bubbles:true}));});
  const nowBtn=document.createElement("button");nowBtn.type="button";nowBtn.textContent="Hôm nay";nowBtn.addEventListener("click",()=>{input.value=dateToDMY(today());shown=new Date();popup.hidden=true;input.setCustomValidity("");input.dispatchEvent(new Event("input",{bubbles:true}));input.dispatchEvent(new Event("change",{bubbles:true}));});
  foot.append(clear,nowBtn);popup.append(foot);
 }
 toggle.addEventListener("click",e=>{e.preventDefault();e.stopPropagation();popup.hidden=!popup.hidden;if(!popup.hidden){const iso=dateToISO(input.value);shown=iso?new Date(Number(iso.slice(0,4)),Number(iso.slice(5,7))-1,1):new Date();render();}});
 input.addEventListener("input",()=>{input.setCustomValidity("");formatDateInput(input);});
 input.addEventListener("blur",()=>{if(input.value.trim()&&!dateToISO(input.value))input.setCustomValidity("Nhập ngày hợp lệ theo dd/mm/yyyy.");else input.setCustomValidity("");});
}
document.addEventListener("click",e=>{if(!e.target.closest(".dateControl")&&!e.target.closest(".dateCalendar"))document.querySelectorAll(".dateCalendar").forEach(el=>el.hidden=true);});
["birthDate","measureDate","adminBirthDate","vaccinePlannedDate","vaccineAdministeredDate"].forEach(setupDateInput);
const vi=d=>d?new Date(d+"T12:00:00").toLocaleDateString("vi-VN"):"—";
const ageDays=(birth,when)=>Math.floor((Date.parse(when+"T00:00:00Z")-Date.parse(birth+"T00:00:00Z"))/86400000);
const ageText=(birth,when)=>{const n=ageDays(birth,when);return n<0?"Ngày không hợp lệ":Math.floor(n/7)+" tuần "+n%7+" ngày"};
function statusText(p){return p.status==="confirmed"?"Đã xác nhận sinh":"Bệnh nhân tự khai — chờ xác nhận";}
function msg(id,t){$(id).textContent=t;}
function openPostpartumAdminTab(tabId){const group=document.querySelector("#adminArea nav.tabs");if(!group)return;const target=$(tabId);if(!target)return;group.querySelectorAll("[data-tab]").forEach(button=>button.classList.toggle("active",button.dataset.tab===tabId));["adminList","adminMilestones","adminMotherSymptoms","adminPendingBirth","adminBirth"].forEach(id=>{const panel=$(id);if(panel)panel.hidden=id!==tabId;});}
document.querySelectorAll("[data-tab]").forEach(b=>b.addEventListener("click",()=>{const group=b.parentElement,area=$(b.dataset.tab);if(!area)return;const isAdminTab=Boolean(b.closest("#adminArea"));if(isAdminTab){openPostpartumAdminTab(area.id);return;}if(b.closest(".postpartumFeatureGrid")){const shouldOpen=area.hidden;group.querySelectorAll(".postpartumFeatureCard[data-tab]").forEach(card=>{const active=shouldOpen&&card===b;card.classList.toggle("active",active);card.setAttribute("aria-expanded",String(active));});["babyArea","vaccineArea","motherArea","contraceptionArea"].forEach(id=>{const panel=$(id);if(panel)panel.hidden=!shouldOpen||id!==area.id;});return;}group.querySelectorAll(".tab").forEach(x=>x.classList.toggle("active",x===b));[...group.parentElement.querySelectorAll(":scope > section")].forEach(panel=>{if(panel.id===area.id||panel.id==="babyArea"||panel.id==="motherArea"||panel.id==="vaccineArea")panel.hidden=panel.id!==area.id;});}));
async function start(){const status=$("sessionStatus");if(status){status.hidden=false;status.textContent="Đang kiểm tra đăng nhập…";}const sessionResult=await Promise.race([db.auth.getSession(),new Promise((_,reject)=>setTimeout(()=>reject(new Error("Kiểm tra phiên đăng nhập quá thời gian chờ.")),10000))]);const {data,error}=sessionResult;user=data?.session?.user;if(error||!user){$("loginNotice").hidden=false;if(status){status.hidden=false;status.textContent=error?.message||"Chưa đăng nhập. Vui lòng đăng nhập lại rồi tải trang.";}return;}
const {data:p,error:pe}=await db.from("profiles").select("user_id,username,display_name,due_date").eq("user_id",user.id).single();if(pe||!p){$("loginNotice").hidden=false;$("sessionStatus").textContent="Không đọc được hồ sơ.";return;}profile=p;
if(user.app_metadata?.role==="admin"){$("adminArea").hidden=false;$("sessionStatus").textContent="Đăng nhập quản trị.";openPostpartumAdminTab("adminList");await loadDirectory();}else{$("patientArea").hidden=false;$("sessionStatus").textContent="Xin chào "+(p.display_name||p.username);const greeting=$("postpartumPatientGreeting");if(greeting)greeting.textContent="Xin chào, "+(p.display_name||p.username);$("measureDate").value=dateToDMY(today());await loadPatientData();syncVaccineStatusFields();}
}
function renderBirthInfoMode(){const hasInfo=!!postpartum;$("birthSummary").hidden=!hasInfo;$("birthForm").hidden=hasInfo&&!birthFormEditing;$("birthSummaryText").textContent=hasInfo?(postpartum.status==="confirmed"?"Thông tin em bé đã được bác sĩ xác nhận.":"Thông tin em bé đã được lưu và đang chờ bác sĩ xác nhận."):"";if(hasInfo&&!birthFormEditing){$("birthStatus").hidden=true;}else{$("birthStatus").hidden=false;}}
let birthFormEditing=false;
$("editBirthInfo")?.addEventListener("click",()=>{birthFormEditing=true;renderBirthInfoMode();$("birthForm").scrollIntoView({behavior:"smooth",block:"start"});});
$("deleteBirthInfo")?.addEventListener("click",async()=>{
 const baby=activeBaby();if(!baby||!confirm("Bạn có chắc muốn xóa thông tin sinh của "+(baby.full_name||"bé này")+"? Lịch sử cân đo và lịch tiêm chủng sẽ không bị xóa."))return;
 const {error}=await db.from("patient_postpartum_babies").update({birth_date:null,sex:null,birth_weight_g:null,birth_length_cm:null,status:"patient_reported",source:"patient",confirmed_by:null,confirmed_at:null,updated_at:new Date().toISOString()}).eq("id",baby.id).eq("patient_user_id",user.id);
 if(error){msg("birthStatus","Không xóa được thông tin sinh: "+error.message);return;}
 if(Number(baby.baby_number)===1){const legacy=await db.from("patient_postpartum_profiles").delete().eq("patient_user_id",user.id);if(legacy.error)console.warn("[Theo dõi sau sinh] Không đồng bộ được thao tác xóa hồ sơ cũ:",legacy.error.message);}
 msg("birthStatus","Đã xóa thông tin sinh. Lịch sử cân đo và lịch tiêm chủng vẫn được giữ lại.");
 await loadBabyProfiles();
});
let savedBabyNames={baby1_full_name:"",baby2_full_name:""};
let babies=[],activeBabyId=null,activeBabyNumber=1,savingBabyName=false;
function activeBaby(){return babies.find(b=>b.id===activeBabyId)||null;}
function renderBabyProfiles(){
 const clinical=$("babyClinicalContent");
 const box=$("babyProfileCards");if(!box)return;box.replaceChildren();
 [1,2].forEach(number=>{
  const baby=babies.find(x=>Number(x.baby_number)===number),entry=$("baby"+number+"NameEntry");
  if(entry)entry.hidden=Boolean(baby?.full_name);
  if(!baby?.full_name)return;
  const active=baby.id===activeBabyId;
  const card=document.createElement("article");
  card.className="baby-profile-card"+(active?" active":"");
  Object.assign(card.style,{display:"flex",flexDirection:"column",alignItems:"stretch",gap:"12px",width:"100%",minWidth:"0",padding:"14px",margin:"0 0 12px",border:active?"2px solid #b84e79":"1px solid #eadfe5",borderRadius:"18px",background:active?"#fff6fa":"#fff",boxShadow:active?"0 4px 14px rgba(184,78,121,.12)":"0 2px 8px rgba(48,38,48,.04)",boxSizing:"border-box"});
  const head=document.createElement("div");head.className="baby-profile-head";
  Object.assign(head.style,{display:"flex",alignItems:"center",gap:"10px",width:"100%",minWidth:"0"});
  const open=document.createElement("button");open.type="button";open.className="baby-profile-open";
  open.setAttribute("aria-pressed",String(active));open.setAttribute("aria-expanded",String(active));open.setAttribute("aria-controls","babyClinicalContent");
  Object.assign(open.style,{display:"flex",alignItems:"center",gap:"12px",flex:"1 1 auto",minWidth:"0",width:"100%",padding:"6px",margin:"0",border:"0",borderRadius:"12px",background:"transparent",color:"#302630",textAlign:"left",font:"inherit",cursor:"pointer",boxShadow:"none"});
  const icon=document.createElement("span");icon.className="baby-profile-icon";icon.textContent="👶";
  Object.assign(icon.style,{display:"grid",placeItems:"center",width:"48px",height:"48px",minWidth:"48px",borderRadius:"14px",background:"#f9eaf1",fontSize:"25px",flex:"0 0 48px"});
  const info=document.createElement("span");info.className="baby-profile-info";
  Object.assign(info.style,{display:"flex",flexDirection:"column",alignItems:"flex-start",gap:"3px",minWidth:"0",flex:"1 1 auto",lineHeight:"1.35"});
  const name=document.createElement("strong");name.textContent=baby.full_name;
  Object.assign(name.style,{display:"block",fontSize:"17px",fontWeight:"800",lineHeight:"1.35",overflowWrap:"anywhere",color:"#302630"});
  const sub=document.createElement("small");sub.textContent="Bé thứ "+number+" · Chạm để xem hồ sơ";
  Object.assign(sub.style,{display:"block",fontSize:"12px",fontWeight:"500",lineHeight:"1.4",color:"#756a75"});
  info.append(name,sub);const arrow=document.createElement("span");arrow.className="baby-profile-arrow";arrow.textContent="›";
  Object.assign(arrow.style,{fontSize:"28px",lineHeight:"1",color:"#b84e79",padding:"0 5px",flex:"0 0 auto"});
  open.append(icon,info,arrow);head.append(open);
  const edit=document.createElement("button");edit.type="button";edit.className="baby-profile-edit";edit.textContent="Sửa tên";
  Object.assign(edit.style,{flex:"0 0 auto",alignSelf:"center",border:"0",borderRadius:"10px",background:"#f9eaf1",color:"#843651",fontSize:"13px",fontWeight:"700",padding:"9px 11px",cursor:"pointer"});
  edit.addEventListener("click",e=>{e.stopPropagation();const target=$("baby"+number+"NameEntry"),input=$("baby"+number+"FullName");target.hidden=false;input.value=baby.full_name;input.focus();input.select();});
  head.append(edit);card.append(head);
  open.addEventListener("click",()=>{if(activeBabyId!==baby.id)selectBaby(baby.id);});
  card.addEventListener("click",e=>{if(e.target.closest(".baby-profile-edit")||e.target.closest("#babyClinicalContent"))return;if(activeBabyId!==baby.id)selectBaby(baby.id);});
  box.append(card);
 });
 if(clinical){
  const selectedCard=box.querySelector(".baby-profile-card.active");
  if(selectedCard){
   selectedCard.append(clinical);
   Object.assign(clinical.style,{display:"block",width:"100%",minWidth:"0",margin:"4px 0 0",padding:"14px 0 0",borderTop:"1px solid #eadfe5",boxSizing:"border-box"});
  }
  clinical.hidden=!selectedCard;
 }
}
async function selectBaby(id){
 const baby=babies.find(x=>x.id===id);if(!baby)return;activeBabyId=baby.id;activeBabyNumber=Number(baby.baby_number);postpartum=baby;
 renderBabyProfiles();birthFormEditing=false;resetVaccineForm();
 if(baby.birth_date){$("birthDate").value=dateToDMY(baby.birth_date);$("babySex").value=baby.sex||"";$("birthWeight").value=baby.birth_weight_g??"";$("birthLength").value=baby.birth_length_cm??"";msg("birthStatus","Trạng thái: "+statusText(baby)+".");}
 else{$("birthForm").reset();$("birthStatus").textContent="Chưa có thông tin khi sinh. Vui lòng nhập ngày sinh và giới tính của bé.";}
 renderBirthInfoMode();$("measureDate").value=dateToDMY(today());
 await Promise.all([loadMeasurements(),loadVaccineRecords()]);
}
async function loadBabyProfiles(){
 const {data,error}=await db.from("patient_postpartum_babies").select("*").eq("patient_user_id",user.id).order("baby_number");
 if(error){msg("birthStatus","Không tải được danh sách hồ sơ bé. Vui lòng tải lại trang.");console.error("[Theo dõi sau sinh] Tải hồ sơ bé:",error.message);return;}
 babies=data||[];
 const legacy=await db.from("patient_postpartum_baby_names").select("baby1_full_name,baby2_full_name").eq("patient_user_id",user.id).maybeSingle();
 const legacyNames=!legacy.error&&legacy.data?legacy.data:{};
 savedBabyNames={
  baby1_full_name:babies.find(x=>Number(x.baby_number)===1)?.full_name||legacyNames.baby1_full_name||"",
  baby2_full_name:babies.find(x=>Number(x.baby_number)===2)?.full_name||legacyNames.baby2_full_name||""
 };
 [1,2].forEach(number=>{const input=$("baby"+number+"FullName");if(input)input.value=savedBabyNames["baby"+number+"_full_name"]||"";});
 const firstNamed=babies.find(x=>x.full_name)||babies[0];activeBabyId=firstNamed?.id||null;activeBabyNumber=firstNamed?Number(firstNamed.baby_number):1;postpartum=firstNamed||null;
 renderBabyProfiles();
 if(activeBabyId)await selectBaby(activeBabyId);
 else{postpartum=null;$("birthSummary").hidden=true;$("birthForm").hidden=true;$("babyClinicalContent").hidden=true;}
}
async function saveOneBabyName(which){
 if(savingBabyName)return;const input=$("baby"+which+"FullName"),status=$("baby"+which+"NameStatus"),value=input.value.trim();
 if(!value){status.hidden=false;status.dataset.state="error";status.textContent="Vui lòng nhập họ và tên bé trước khi nhấn Enter.";return;}
 if(value.length>120){status.hidden=false;status.dataset.state="error";status.textContent="Họ tên không được vượt quá 120 ký tự.";return;}
 const number=Number(which),existing=babies.find(b=>Number(b.baby_number)===number);
 if(existing?.full_name===value){status.hidden=false;status.dataset.state="ok";status.textContent="Tên bé đã được lưu.";return;}
 savingBabyName=true;input.disabled=true;status.hidden=false;status.dataset.state="ok";status.textContent="Đang lưu tên bé…";
 let result;
 try{if(existing)result=await db.from("patient_postpartum_babies").update({full_name:value,updated_at:new Date().toISOString()}).eq("id",existing.id).eq("patient_user_id",user.id).select("*").single();else result=await db.from("patient_postpartum_babies").insert({patient_user_id:user.id,baby_number:number,full_name:value}).select("*").single();}catch(e){result={error:e};}
 if(result.error){savingBabyName=false;input.disabled=false;status.dataset.state="error";status.textContent="Chưa lưu được tên bé. Vui lòng thử lại.";console.error("[Theo dõi sau sinh] Lưu tên bé:",result.error.message||result.error);return;}
 const updatedNames={patient_user_id:user.id,baby1_full_name:number===1?value:(savedBabyNames.baby1_full_name||null),baby2_full_name:number===2?value:(savedBabyNames.baby2_full_name||null),updated_at:new Date().toISOString()};
 const legacyWrite=await db.from("patient_postpartum_baby_names").upsert(updatedNames,{onConflict:"patient_user_id"});if(legacyWrite.error)console.warn("[Theo dõi sau sinh] Đồng bộ tên bé cũ:",legacyWrite.error.message);
 savedBabyNames["baby"+number+"_full_name"]=value;savingBabyName=false;input.disabled=false;status.dataset.state="ok";status.textContent="Đã lưu tên bé thành công.";
 const {data,error}=await db.from("patient_postpartum_babies").select("*").eq("patient_user_id",user.id).order("baby_number");if(!error)babies=data||babies;
 const saved=babies.find(b=>Number(b.baby_number)===number);if(saved)await selectBaby(saved.id);else renderBabyProfiles();
}
[1,2].forEach(number=>$("baby"+number+"FullName")?.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();saveOneBabyName(number);}}));
async function loadPatientData(){await loadBabyProfiles();await loadPatientSymptoms();}
$("birthForm").addEventListener("submit",async e=>{
 e.preventDefault();const baby=activeBaby();if(!baby){msg("birthStatus","Vui lòng nhập và lưu họ tên bé trước.");return;}
 const birth_date=dateToISO($("birthDate").value),sex=$("babySex").value,weight=$("birthWeight").value,length=$("birthLength").value;
 if(!birth_date){msg("birthStatus","Ngày sinh không hợp lệ. Vui lòng nhập theo ngày/tháng/năm.");return;}
 if(birth_date>today()){msg("birthStatus","Ngày sinh không thể ở tương lai.");return;}
 if(!sex){msg("birthStatus","Vui lòng chọn giới tính.");return;}
 const payload={birth_date,sex,birth_weight_g:weight?Number(weight):null,birth_length_cm:length?Number(length):null,source:baby.status==="confirmed"?"doctor":"patient",status:baby.status==="confirmed"?"confirmed":"patient_reported",confirmed_by:baby.confirmed_by||null,confirmed_at:baby.confirmed_at||null,updated_at:new Date().toISOString()};
 const {error}=await db.from("patient_postpartum_babies").update(payload).eq("id",baby.id).eq("patient_user_id",user.id);
 if(error){msg("birthStatus","Chưa lưu được: "+error.message);return;}
 if(Number(baby.baby_number)===1){const compat=await db.from("patient_postpartum_profiles").upsert({patient_user_id:user.id,...payload},{onConflict:"patient_user_id"});if(compat.error){msg("birthStatus","Đã lưu hồ sơ bé nhưng chưa đồng bộ hồ sơ cũ. Vui lòng báo phòng khám.");console.error(compat.error);}}
 msg("birthStatus","Đã lưu thông tin của "+baby.full_name+". "+(payload.status==="confirmed"?"Hồ sơ đã được bác sĩ xác nhận.":"Hồ sơ đang chờ bác sĩ xác nhận."));
 birthFormEditing=false;await loadBabyProfiles();
});
$("measurementForm").addEventListener("submit",async e=>{
 e.preventDefault();if(!postpartum||!activeBabyId||!postpartum.birth_date){msg("measureStatus","Vui lòng chọn hồ sơ bé và lưu ngày sinh trước.");return;}
 const measured_on=dateToISO($("measureDate").value),w=$("measureWeight").value,l=$("measureLength").value;
 if(!measured_on){msg("measureStatus","Ngày đo không hợp lệ. Vui lòng nhập theo ngày/tháng/năm.");return;}
 if(measured_on<postpartum.birth_date||measured_on>today()){msg("measureStatus","Ngày đo phải nằm trong khoảng từ ngày sinh đến hôm nay.");return;}
 if(!w&&!l){msg("measureStatus","Nhập cân nặng hoặc chiều dài.");return;}
 if(ageDays(postpartum.birth_date,measured_on)>730){msg("measureStatus","Biểu đồ chỉ theo dõi 24 tháng đầu sau sinh.");return;}
 const {error}=await db.from("patient_postpartum_measurements").insert({patient_user_id:user.id,baby_id:activeBabyId,measured_on,weight_kg:w?Number(w):null,length_cm:l?Number(l):null,entered_by:user.id});
 if(error){msg("measureStatus","Chưa lưu được lần đo: "+error.message);return;}
 $("measurementForm").reset();$("measureDate").value=dateToDMY(today());msg("measureStatus","Đã lưu lần đo cho "+activeBaby().full_name+".");await loadMeasurements();
});
async function loadMeasurements(){if(!activeBabyId){measurements=[];renderMeasurements();return;}const r=await db.from("patient_postpartum_measurements").select("*").eq("patient_user_id",user.id).eq("baby_id",activeBabyId).order("measured_on");if(r.error){msg("measureStatus","Không tải được lịch sử: "+r.error.message);return;}measurements=(r.data||[]).filter(m=>!postpartum?.birth_date||ageDays(postpartum.birth_date,m.measured_on)<=730);renderMeasurements();}
function renderMeasurements(){const body=$("measurementRows");body.replaceChildren();const rows=[...measurements];if(postpartum&&(postpartum.birth_weight_g||postpartum.birth_length_cm)){let baseline=rows.find(m=>m.measured_on===postpartum.birth_date);if(!baseline){baseline={id:"birth-baseline",patient_user_id:user.id,measured_on:postpartum.birth_date,weight_kg:null,length_cm:null};rows.unshift(baseline);}if(!baseline.weight_kg&&postpartum.birth_weight_g)baseline.weight_kg=Number(postpartum.birth_weight_g)/1000;if(!baseline.length_cm&&postpartum.birth_length_cm)baseline.length_cm=Number(postpartum.birth_length_cm);}rows.sort((a,b)=>a.measured_on.localeCompare(b.measured_on));rows.forEach(m=>{const tr=document.createElement("tr");[vi(m.measured_on),postpartum?.birth_date?ageText(postpartum.birth_date,m.measured_on):"—",m.weight_kg??"—",m.length_cm??"—"].forEach(v=>{const td=document.createElement("td");td.textContent=String(v);tr.append(td);});const td=document.createElement("td");if(m.id!=="birth-baseline"){const del=document.createElement("button");del.className="danger";del.textContent="Xóa";del.addEventListener("click",async()=>{if(!confirm("Xóa lần đo này?"))return;const {error}=await db.from("patient_postpartum_measurements").delete().eq("id",m.id).eq("patient_user_id",user.id);if(error){msg("measureStatus","Không xóa được bản ghi.");return;}await loadMeasurements();});td.append(del);}else td.textContent="Số đo lúc sinh";tr.append(td);body.append(tr);});const chartRows=measurements.slice();if(postpartum&&(postpartum.birth_weight_g||postpartum.birth_length_cm)){const existing=chartRows.find(m=>m.measured_on===postpartum.birth_date);const base={measured_on:postpartum.birth_date,weight_kg:postpartum.birth_weight_g?Number(postpartum.birth_weight_g)/1000:null,length_cm:postpartum.birth_length_cm?Number(postpartum.birth_length_cm):null};if(existing){if(existing.weight_kg==null)existing.weight_kg=base.weight_kg;if(existing.length_cm==null)existing.length_cm=base.length_cm;}else chartRows.push(base);}const saved=measurements;measurements=chartRows;drawChart("weightChart","weight_kg","Cân nặng (kg)",0,20);drawChart("lengthChart","length_cm","Chiều dài (cm)",40,100);measurements=saved;}

let editingVaccineId=null;
function syncVaccineStatusFields(){const done=$("vaccineStatus").value==="administered";$("vaccinePlannedWrap").hidden=done;$("vaccineAdministeredWrap").hidden=!done;$("vaccinePlannedDate").required=!done;$("vaccineAdministeredDate").required=done;}
$("vaccineStatus").addEventListener("change",syncVaccineStatusFields);
function resetVaccineForm(){editingVaccineId=null;$("vaccineForm").reset();$("vaccineStatus").value="planned";$("vaccineSaveButton").textContent="Lưu mũi tiêm";$("vaccineCancelEdit").hidden=true;syncVaccineStatusFields();}
$("vaccineCancelEdit").addEventListener("click",resetVaccineForm);
$("vaccineForm").addEventListener("submit",async e=>{e.preventDefault();if(!activeBabyId){msg("vaccineStatusMessage","Vui lòng lưu tên và chọn hồ sơ bé trước khi thêm mũi tiêm.");return;}const vaccine_name=$("vaccineName").value.trim(),dose_label=$("vaccineDose").value.trim(),status=$("vaccineStatus").value,planned_date=dateToISO($("vaccinePlannedDate").value)||null,administered_date=dateToISO($("vaccineAdministeredDate").value)||null;if(!vaccine_name){msg("vaccineStatusMessage","Vui lòng nhập tên vắc xin.");return;}if(status==="planned"&&!planned_date){msg("vaccineStatusMessage","Vui lòng chọn ngày hẹn tiêm.");return;}if(status==="administered"&&!administered_date){msg("vaccineStatusMessage","Vui lòng nhập ngày đã tiêm.");return;}if(administered_date&&administered_date>today()){msg("vaccineStatusMessage","Ngày tiêm thực tế không thể ở tương lai.");return;}const payload={patient_user_id:user.id,baby_id:activeBabyId,vaccine_name,dose_label,status,planned_date:status==="planned"?planned_date:null,administered_date:status==="administered"?administered_date:null,provider_name:$("vaccineProvider").value.trim()||null,batch_number:$("vaccineBatch").value.trim()||null,notes:$("vaccineNotes").value.trim()||null,updated_at:new Date().toISOString()};const button=$("vaccineSaveButton"),wasEditing=Boolean(editingVaccineId);button.disabled=true;msg("vaccineStatusMessage","Đang lưu…");let result;if(wasEditing)result=await db.from("patient_vaccination_records").update(payload).eq("id",editingVaccineId).eq("patient_user_id",user.id).eq("baby_id",activeBabyId);else result=await db.from("patient_vaccination_records").insert(payload);button.disabled=false;if(result.error){msg("vaccineStatusMessage","Chưa lưu được. Vui lòng thử lại.");return;}resetVaccineForm();msg("vaccineStatusMessage",wasEditing?"Đã cập nhật thông tin tiêm chủng.":"Đã lưu thông tin tiêm chủng.");await loadVaccineRecords();});
let vaccineRecords=[];
document.querySelectorAll("[data-vaccine-tab]").forEach(button=>button.addEventListener("click",()=>{document.querySelectorAll("[data-vaccine-tab]").forEach(b=>b.classList.toggle("active",b===button));document.querySelectorAll(".vaccineSubPanel").forEach(panel=>panel.hidden=panel.id!==button.dataset.vaccineTab);}));
document.querySelectorAll("[data-vaccine-summary]").forEach(card=>card.addEventListener("click",()=>{const target=card.dataset.vaccineSummary;const tab=document.querySelector(`[data-vaccine-tab="${target}"]`);if(tab)tab.click();const panel=document.getElementById(target);if(panel)panel.scrollIntoView({behavior:"smooth",block:"start"});}));
const NIHE_VACCINE_SCHEDULE=[
 {key:"bcg",ageMonths:0,offsetDays:0,name:"BCG — phòng bệnh lao",dose:"1 liều sơ sinh",detail:"Tiêm sơ sinh càng sớm càng tốt; nhân viên y tế đánh giá điều kiện tiêm."},
 {key:"hepb0",ageMonths:0,offsetDays:0,name:"Viêm gan B (VGB)",dose:"Mũi sơ sinh (mũi 0)",detail:"Trong vòng 24 giờ sau sinh."},
 {key:"pent1",ageMonths:2,offsetDays:0,name:"DPT-VGB-Hib",dose:"Mũi 1",detail:"Vaccine phối hợp phòng bạch hầu, ho gà, uốn ván, viêm gan B và Hib."},
 {key:"opv1",ageMonths:2,offsetDays:0,name:"Bại liệt uống (OPV)",dose:"Lần 1",detail:"Theo lịch TCMR."},
 {key:"rota1",ageMonths:2,offsetDays:0,name:"Rota",dose:"Lần 1",detail:"Tuân thủ giới hạn tuổi và hướng dẫn của vaccine được sử dụng."},
 {key:"pent2",ageMonths:3,offsetDays:0,name:"DPT-VGB-Hib",dose:"Mũi 2",detail:"Vaccine phối hợp."},
 {key:"opv2",ageMonths:3,offsetDays:0,name:"Bại liệt uống (OPV)",dose:"Lần 2",detail:"Theo lịch TCMR."},
 {key:"rota2",ageMonths:3,offsetDays:0,name:"Rota",dose:"Lần 2",detail:"Trang NIHE nêu lịch Rotavin 2 liều ở 2 và 3 tháng; hoàn thành đúng giới hạn tuổi của sản phẩm."},
 {key:"pent3",ageMonths:4,offsetDays:0,name:"DPT-VGB-Hib",dose:"Mũi 3",detail:"Vaccine phối hợp."},
 {key:"opv3",ageMonths:4,offsetDays:0,name:"Bại liệt uống (OPV)",dose:"Lần 3",detail:"Theo lịch TCMR."},
 {key:"ipv1",ageMonths:5,offsetDays:0,name:"Bại liệt tiêm (IPV)",dose:"Mũi 1",detail:"Có thể tiêm cùng thời điểm uống OPV."},
 {key:"measles1",ageMonths:9,offsetDays:0,name:"Sởi",dose:"Mũi 1",detail:"NIHE ghi lịch thường quy 9–11 tháng; bảng lấy mốc 9 tháng để nhắc phụ huynh kiểm tra."},
 {key:"ipv2",ageMonths:9,offsetDays:0,name:"Bại liệt tiêm (IPV)",dose:"Mũi 2",detail:"Có thể tiêm cùng thời điểm với vaccine sởi."},
 {key:"jev1",ageMonths:12,offsetDays:0,name:"Viêm não Nhật Bản",dose:"Mũi 1",detail:"Khi trẻ đủ 12 tháng tuổi."},
 {key:"jev2",ageMonths:12,offsetDays:7,name:"Viêm não Nhật Bản",dose:"Mũi 2",detail:"7–14 ngày sau mũi 1; ngày hiển thị là mốc nhắc tham khảo +7 ngày."},
 {key:"jev3",ageMonths:24,offsetDays:0,name:"Viêm não Nhật Bản",dose:"Mũi 3",detail:"1 năm sau mũi 2; ngày chính xác phụ thuộc ngày tiêm mũi 2 thực tế. Hãy chỉnh theo cơ sở tiêm chủng."},
 {key:"dpt4",ageMonths:18,offsetDays:0,name:"DPT",dose:"Mũi 4 / nhắc lại",detail:"Theo lịch TCMR."},
 {key:"mr",ageMonths:18,offsetDays:0,name:"Sởi–Rubella (MR)",dose:"Mũi TCMR",detail:"NIHE nêu tiêm thường xuyên trong khoảng 18–24 tháng; kiểm tra lịch thực tế tại địa phương."}
];
function vaccineScheduleDate(birth,months,days=0){if(!birth)return "";const [y,m,d]=birth.split("-").map(Number);const targetMonth=m-1+months;const year=y+Math.floor(targetMonth/12),month=((targetMonth%12)+12)%12;const lastDay=new Date(Date.UTC(year,month+1,0)).getUTCDate();const base=new Date(Date.UTC(year,month,Math.min(d,lastDay)));base.setUTCDate(base.getUTCDate()+days);return base.toISOString().slice(0,10);}
document.querySelectorAll("[data-schedule-kind]").forEach(button=>button.addEventListener("click",()=>{document.querySelectorAll("[data-schedule-kind]").forEach(b=>b.classList.toggle("active",b===button));$("expandedScheduleSection").hidden=button.dataset.scheduleKind!=="expanded";$("serviceScheduleSection").hidden=button.dataset.scheduleKind!=="service";}));
const SERVICE_VACCINE_SCHEDULE=[
 {key:"pcv1",ageMonths:2,name:"Phế cầu liên hợp",dose:"Mũi 1",detail:"Mốc tham khảo; số liều phụ thuộc sản phẩm."},
 {key:"pcv2",ageMonths:3,name:"Phế cầu liên hợp",dose:"Mũi 2",detail:"Chỉ lên lịch nếu phù hợp phác đồ sản phẩm."},
 {key:"pcv3",ageMonths:4,name:"Phế cầu liên hợp",dose:"Mũi 3 / theo phác đồ",detail:"Không phải mọi sản phẩm đều cần 3 liều cơ bản."},
 {key:"pcvbooster",ageMonths:12,name:"Phế cầu liên hợp",dose:"Mũi nhắc / theo phác đồ",detail:"Thời điểm nhắc phụ thuộc các liều đã tiêm và sản phẩm."},
 {key:"flu1",ageMonths:6,name:"Cúm mùa",dose:"Liều đầu mùa",detail:"Từ 6 tháng tuổi với sản phẩm phù hợp; trẻ lần đầu tiêm thường cần 2 liều cách nhau ít nhất 4 tuần."},
 {key:"flu2",ageMonths:7,name:"Cúm mùa",dose:"Liều 2 nếu lần đầu tiêm",detail:"Chỉ tạo lịch nếu bác sĩ/cơ sở tiêm xác nhận cần liều 2."},
 {key:"mmr1",ageMonths:12,name:"Sởi–quai bị–rubella (MMR)",dose:"Mũi 1",detail:"Mốc tham khảo từ 12 tháng; xác nhận theo sản phẩm và lịch sởi đã tiêm."},
 {key:"var1",ageMonths:12,name:"Thủy đậu",dose:"Mũi 1",detail:"Tuổi và liều nhắc phụ thuộc sản phẩm được sử dụng."},
 {key:"hepa1",ageMonths:12,name:"Viêm gan A",dose:"Mũi 1",detail:"Tuổi bắt đầu và khoảng cách liều phụ thuộc sản phẩm."},
 {key:"mening",ageMonths:6,name:"Não mô cầu",dose:"Đánh giá vaccine phù hợp",detail:"Không có một mốc chung cho mọi vaccine; tùy nhóm huyết thanh và nhãn sản phẩm."},
 {key:"mmr2",ageMonths:15,name:"MMR / vaccine phối hợp phù hợp",dose:"Liều tiếp theo nếu được chỉ định",detail:"Không tự động lên lịch nếu chưa kiểm tra khoảng cách liều."},
 {key:"var2",ageMonths:15,name:"Thủy đậu",dose:"Liều tiếp theo nếu được chỉ định",detail:"Khoảng cách giữa các liều phụ thuộc sản phẩm và khuyến cáo chuyên môn."},
 {key:"hepa2",ageMonths:18,name:"Viêm gan A",dose:"Mũi 2 nếu sản phẩm yêu cầu",detail:"Chỉ lên lịch theo khoảng cách liều của sản phẩm."}
];
function vaccineAgeGroup(months){if(months<6)return "0–6 tháng";if(months<12)return "6 tháng–1 tuổi";return "1–2 tuổi";}
function renderGroupedVaccineRows(box,items,{kind}){const groups=[{title:"0–6 tháng",test:m=>m<6},{title:"6 tháng–1 tuổi",test:m=>m>=6&&m<12},{title:"1–2 tuổi",test:m=>m>=12&&m<=24}];let count=0;groups.forEach(group=>{const rows=items.filter(item=>group.test(item.ageMonths));if(!rows.length)return;const section=document.createElement("section");section.className="vaccineAgeGroup";const heading=document.createElement("h4");heading.className="vaccineAgeHeading";heading.textContent=group.title;section.append(heading);rows.forEach(item=>{count++;const card=document.createElement("article");card.className="officialVaccineRow";const main=document.createElement("div");main.className="officialVaccineMain";const title=document.createElement("strong");title.textContent=item.name+" — "+item.dose;const date=document.createElement("span");date.className="officialVaccineDate";date.textContent=item.due?(kind==="official"?"Ngày dự kiến: ":"Mốc tham khảo: ")+vi(item.due):(kind==="official"?"Ngày dự kiến: nhập ngày sinh của bé để tính":"Mốc tham khảo: nhập ngày sinh của bé để tính");const detail=document.createElement("p");detail.className="muted";detail.textContent=item.detail;main.append(title,date,detail);const action=document.createElement("button");action.type="button";action.className="btn";action.textContent="Xác nhận đã tiêm";action.disabled=!item.due;action.title=item.due?"Chọn ngày bé thực tế đã tiêm":"Vui lòng nhập và lưu ngày sinh của bé trước.";action.addEventListener("click",()=>{if(!item.due||card.querySelector(".vaccineConfirmDate"))return;const wrap=document.createElement("div");wrap.className="vaccineConfirmDate";const label=document.createElement("label");label.textContent="Ngày bé thực tế đã tiêm";const inputId="vaccineConfirmActualDate-"+document.querySelectorAll(".vaccineConfirmDate").length;const dateWrap=document.createElement("span");dateWrap.className="dateControl";const input=document.createElement("input");input.id=inputId;input.type="text";input.inputMode="numeric";input.placeholder="dd/mm/yyyy";input.maxLength=10;input.required=true;input.setAttribute("aria-label","Ngày bé thực tế đã tiêm");const calendar=document.createElement("button");calendar.type="button";calendar.className="calendarToggle";calendar.dataset.calendar=inputId;calendar.setAttribute("aria-label","Chọn ngày bé thực tế đã tiêm");calendar.textContent="▦";const popup=document.createElement("span");popup.id="calendar-"+inputId;popup.className="dateCalendar";popup.hidden=true;dateWrap.append(input,calendar,popup);const save=document.createElement("button");save.type="button";save.className="btn";save.textContent="Lưu xác nhận";save.addEventListener("click",async()=>{const actual=dateToISO(input.value);if(!actual){msg("vaccineStatusMessage","Ngày bé thực tế đã tiêm không hợp lệ. Vui lòng nhập dd/mm/yyyy.");input.focus();return;}if(actual>today()){msg("vaccineStatusMessage","Ngày tiêm thực tế không thể ở tương lai.");input.focus();return;}save.disabled=true;save.textContent="Đang lưu…";const notes=(kind==="official"?"Lịch tham khảo TCMR — nguồn: Viện Vệ sinh dịch tễ Trung ương (NIHE). ":"Lịch tham khảo tiêm dịch vụ. ")+"Ngày tiêm thực tế do phụ huynh nhập; vui lòng đối chiếu sổ tiêm chủng.";const {error}=await db.from("patient_vaccination_records").insert({patient_user_id:user.id,baby_id:activeBabyId,vaccine_name:item.name,dose_label:item.dose,status:"administered",planned_date:null,administered_date:actual,notes});if(error){save.disabled=false;save.textContent="Thử lại";msg("vaccineStatusMessage","Chưa lưu được xác nhận đã tiêm. Vui lòng thử lại.");return;}msg("vaccineStatusMessage","Đã ghi nhận mũi tiêm ngày "+vi(actual)+". Vui lòng đối chiếu sổ tiêm chủng.");await loadVaccineRecords();});wrap.append(label,dateWrap,save);card.append(wrap);setupDateInput(inputId);input.focus();});card.append(main,action);section.append(card);});box.append(section);});if(!count){const note=document.createElement("p");note.className="muted";note.textContent="Không còn mũi tiêm tham khảo nào trong các nhóm tuổi này chưa được ghi nhận.";box.append(note);}}
function renderServiceVaccineSchedule(){const box=$("serviceVaccineSchedule");if(!box)return;box.replaceChildren();const birth=postpartum?.birth_date||"";const rows=[...SERVICE_VACCINE_SCHEDULE].map(item=>({...item,due:birth?vaccineScheduleDate(birth,item.ageMonths):""})).sort((a,b)=>(a.due||"9999-12-31").localeCompare(b.due||"9999-12-31")||a.name.localeCompare(b.name)).filter(item=>!vaccineRecords.some(r=>r.vaccine_name===item.name&&r.dose_label===item.dose));renderGroupedVaccineRows(box,rows,{kind:"service"});if(!birth){const note=document.createElement("p");note.className="muted";note.textContent="Nhập ngày sinh của bé để tính ngày dự kiến theo từng mốc tuổi.";box.prepend(note);}}
function renderOfficialVaccineSchedule(){const box=$("officialVaccineSchedule");if(!box)return;box.replaceChildren();const birth=postpartum?.birth_date||"";const rows=NIHE_VACCINE_SCHEDULE.map(item=>({...item,due:birth?vaccineScheduleDate(birth,item.ageMonths,item.offsetDays):""})).sort((a,b)=>(a.due||"9999-12-31").localeCompare(b.due||"9999-12-31")||a.name.localeCompare(b.name)).filter(item=>!vaccineRecords.some(r=>r.vaccine_name===item.name&&r.dose_label===item.dose));renderGroupedVaccineRows(box,rows,{kind:"official"});if(!birth){const note=document.createElement("p");note.className="muted";note.textContent="Nhập và lưu ngày sinh của bé trong mục “Theo dõi em bé” để tính ngày dự kiến và thêm mũi vào lịch cá nhân.";box.prepend(note);}}
async function loadVaccineRecords(){const box=$("vaccineRecordsList");if(!box)return;const label=$("vaccineActiveBabyLabel");if(label)label.textContent=activeBaby()?"Đang xem lịch tiêm của: "+activeBaby().full_name:"";if(!activeBabyId){vaccineRecords=[];renderVaccineRecords();return;}const {data,error}=await db.from("patient_vaccination_records").select("id,baby_id,vaccine_name,dose_label,status,planned_date,administered_date,provider_name,batch_number,notes,created_at").eq("patient_user_id",user.id).eq("baby_id",activeBabyId).order("created_at",{ascending:false});if(error){box.textContent="Không tải được lịch tiêm chủng. Vui lòng tải lại trang.";return;}vaccineRecords=data||[];renderVaccineRecords();renderOfficialVaccineSchedule();renderServiceVaccineSchedule();}
function vaccineCard(r,showConfirmButton=false){const card=document.createElement("article");card.className="vaccineRecord";const top=document.createElement("div");top.className="vaccineRecordTop";const title=document.createElement("h4");title.textContent=r.vaccine_name+(r.dose_label?" — "+r.dose_label:"");const badge=document.createElement("span");const now=today();badge.className="vaccineBadge "+(r.status==="administered"?"done":r.planned_date<now?"past":"upcoming");badge.textContent=r.status==="administered"?"Đã tiêm · phụ huynh tự khai":r.planned_date<now?"Đã quá ngày hẹn":"Đã lên lịch";top.append(title,badge);card.append(top);const date=document.createElement("p");date.className="muted";date.textContent=r.status==="administered"?"Ngày tiêm: "+vi(r.administered_date):"Ngày hẹn: "+vi(r.planned_date);card.append(date);[r.provider_name?"Nơi tiêm: "+r.provider_name:"",r.batch_number?"Số lô: "+r.batch_number:"",r.notes?"Ghi chú: "+r.notes:""].filter(Boolean).forEach(t=>{const p=document.createElement("p");p.textContent=t;card.append(p);});const actions=document.createElement("div");actions.className="vaccineRecordActions";const edit=document.createElement("button");edit.type="button";edit.className="btn secondary";edit.textContent="Sửa";edit.addEventListener("click",()=>{editingVaccineId=r.id;$("vaccineName").value=r.vaccine_name;$("vaccineDose").value=r.dose_label||"";$("vaccineStatus").value=r.status;$("vaccinePlannedDate").value=dateToDMY(r.planned_date)||"";$("vaccineAdministeredDate").value=dateToDMY(r.administered_date)||"";$("vaccineProvider").value=r.provider_name||"";$("vaccineBatch").value=r.batch_number||"";$("vaccineNotes").value=r.notes||"";$("vaccineSaveButton").textContent="Cập nhật mũi tiêm";$("vaccineCancelEdit").hidden=false;syncVaccineStatusFields();$("vaccineSchedulePanel").hidden=false;document.querySelectorAll("[data-vaccine-tab]").forEach(b=>b.classList.toggle("active",b.dataset.vaccineTab==="vaccineSchedulePanel"));document.querySelectorAll(".vaccineSubPanel").forEach(panel=>panel.hidden=panel.id!=="vaccineSchedulePanel");$("vaccineForm").scrollIntoView({behavior:"smooth",block:"start"});});const del=document.createElement("button");del.type="button";del.className="danger";del.textContent="Xóa";del.addEventListener("click",async()=>{if(!confirm("Bạn có chắc muốn xóa thông tin mũi tiêm này?"))return;const {error}=await db.from("patient_vaccination_records").delete().eq("id",r.id).eq("patient_user_id",user.id).eq("baby_id",activeBabyId);if(error){msg("vaccineStatusMessage","Không xóa được thông tin mũi tiêm.");return;}msg("vaccineStatusMessage","Đã xóa thông tin mũi tiêm.");await loadVaccineRecords();});if(showConfirmButton&&r.status==="planned"){const confirmDose=document.createElement("button");confirmDose.type="button";confirmDose.className="btn";confirmDose.textContent="Xác nhận đã tiêm";confirmDose.addEventListener("click",async()=>{const defaultDate=vi(today());const enteredDate=prompt("Nhập ngày bé thực tế đã tiêm (dd/mm/yyyy):",defaultDate);if(enteredDate===null)return;const actualDate=dateToISO(enteredDate);if(!actualDate||actualDate>today()){alert("Ngày tiêm không hợp lệ. Vui lòng nhập theo dạng dd/mm/yyyy và không chọn ngày tương lai.");return;}if(!confirm("Xác nhận bé đã tiêm "+r.vaccine_name+(r.dose_label?" — "+r.dose_label:"")+" vào ngày "+vi(actualDate)+"?"))return;confirmDose.disabled=true;confirmDose.textContent="Đang lưu…";const {error}=await db.from("patient_vaccination_records").update({status:"administered",administered_date:actualDate,planned_date:null,updated_at:new Date().toISOString()}).eq("id",r.id).eq("patient_user_id",user.id).eq("baby_id",activeBabyId);if(error){confirmDose.disabled=false;confirmDose.textContent="Xác nhận đã tiêm";msg("vaccineStatusMessage","Chưa cập nhật được trạng thái tiêm. Vui lòng thử lại.");return;}msg("vaccineStatusMessage","Đã xác nhận mũi tiêm. Vui lòng đối chiếu sổ tiêm chủng.");await loadVaccineRecords();});actions.append(confirmDose);}actions.append(edit,del);card.append(actions);return card;}
function renderVaccineRecords(){const schedule=$("vaccineRecordsList"),history=$("vaccineHistoryList"),reminders=$("vaccineReminderList");schedule.replaceChildren();history.replaceChildren();reminders.replaceChildren();const now=today(),planned=vaccineRecords.filter(r=>r.status==="planned").sort((a,b)=>(a.planned_date||"").localeCompare(b.planned_date||"")),done=vaccineRecords.filter(r=>r.status==="administered").sort((a,b)=>(b.administered_date||"").localeCompare(a.administered_date||"")),past=planned.filter(r=>r.planned_date<now),soon=planned.filter(r=>r.planned_date>=now);$("vaccineDoneCount").textContent=String(done.length);$("vaccineUpcomingCount").textContent=String(soon.length);$("vaccinePastCount").textContent=String(past.length);const fill=(box,rows,empty)=>{if(!rows.length){const p=document.createElement("p");p.className="muted";p.textContent=empty;box.append(p);return;}rows.forEach(r=>box.append(vaccineCard(r,box.id==="vaccineReminderList")));};fill(schedule,planned,"Chưa có mũi tiêm nào được lên lịch. Chọn “Thêm vào lịch của bé” trong lịch tiêm để thêm mũi cần theo dõi.");fill(history,done,"Chưa có lịch sử tiêm chủng được ghi nhận.");fill(reminders,[...past,...soon.filter(r=>(Date.parse(r.planned_date+"T00:00:00Z")-Date.parse(now+"T00:00:00Z"))/86400000<=30).sort((a,b)=>a.planned_date.localeCompare(b.planned_date))],"Chưa có lịch hẹn quá hạn hoặc trong 30 ngày tới.");}
async function loadPatientSymptoms(){
 const box=$("patientMaternalSymptomsHistory");if(!box)return;
 const {data,error}=await db.from("patient_postpartum_maternal_symptoms").select("id,symptoms,created_at").eq("patient_user_id",user.id).order("created_at",{ascending:false});
 if(error){box.textContent="Không tải được lịch sử triệu chứng.";return;}
 renderSymptoms(box,data||[],false);
}
function renderSymptoms(box,rows,admin){
 box.replaceChildren();
 if(!rows.length){const p=document.createElement("p");p.className="muted";p.textContent=admin?"Chưa có triệu chứng nào được gửi.":"Bạn chưa gửi triệu chứng nào.";box.append(p);return;}
 rows.forEach(row=>{
  const card=document.createElement("article");card.className="person";
  if(admin){const title=document.createElement("strong");title.textContent=row.patient_name+" · "+row.username;card.append(title);}
  const date=document.createElement("small");date.textContent=new Date(row.created_at).toLocaleString("vi-VN");
  const text=document.createElement("p");text.style.whiteSpace="pre-wrap";text.textContent=row.symptoms;
  card.append(date,text);
  if(admin){const del=document.createElement("button");del.className="danger";del.type="button";del.textContent="Xóa";del.addEventListener("click",async()=>{if(!confirm("Xóa ghi nhận triệu chứng này?"))return;const {error}=await db.from("patient_postpartum_maternal_symptoms").delete().eq("id",row.id);if(error){msg("adminMaternalSymptomsStatus","Không xóa được ghi nhận.");return;}await loadAdminMotherSymptoms();});card.append(del);}
  box.append(card);
 });
}
$("maternalSymptomsForm").addEventListener("submit",async e=>{
 e.preventDefault();const input=$("maternalSymptomsInput"),symptoms=input.value.trim();
 if(!symptoms){msg("maternalSymptomsStatus","Vui lòng nhập triệu chứng trước khi lưu.");return;}
 const button=e.submitter||$("maternalSymptomsForm").querySelector('button[type="submit"]');button.disabled=true;msg("maternalSymptomsStatus","Đang lưu…");
 const {error}=await db.from("patient_postpartum_maternal_symptoms").insert({patient_user_id:user.id,symptoms});
 button.disabled=false;
 if(error){msg("maternalSymptomsStatus","Chưa lưu được triệu chứng. Vui lòng thử lại.");return;}
 input.value="";msg("maternalSymptomsStatus","Đã lưu và gửi thông tin đến phòng khám.");await loadPatientSymptoms();
});
const WHO_LMS=[{"month":0,"boyLength":[1,49.8842,0.03795],"girlLength":[1,49.1477,0.0379],"boyWeight":[0.3487,3.3464,0.14602],"girlWeight":[0.3809,3.2322,0.14171]},{"month":1,"boyLength":[1,54.7244,0.03557],"girlLength":[1,53.6872,0.0364],"boyWeight":[0.2297,4.4709,0.13395],"girlWeight":[0.1714,4.1873,0.13724]},{"month":2,"boyLength":[1,58.4249,0.03424],"girlLength":[1,57.0673,0.03568],"boyWeight":[0.197,5.5675,0.12385],"girlWeight":[0.0962,5.1282,0.13]},{"month":3,"boyLength":[1,61.4292,0.03328],"girlLength":[1,59.8029,0.0352],"boyWeight":[0.1738,6.3762,0.11727],"girlWeight":[0.0402,5.8458,0.12619]},{"month":4,"boyLength":[1,63.886,0.03257],"girlLength":[1,62.0899,0.03486],"boyWeight":[0.1553,7.0023,0.11316],"girlWeight":[-0.005,6.4237,0.12402]},{"month":5,"boyLength":[1,65.9026,0.03204],"girlLength":[1,64.0301,0.03463],"boyWeight":[0.1395,7.5105,0.1108],"girlWeight":[-0.043,6.8985,0.12274]},{"month":6,"boyLength":[1,67.6236,0.03165],"girlLength":[1,65.7311,0.03448],"boyWeight":[0.1257,7.934,0.10958],"girlWeight":[-0.0756,7.297,0.12204]},{"month":7,"boyLength":[1,69.1645,0.03139],"girlLength":[1,67.2873,0.03441],"boyWeight":[0.1134,8.297,0.10902],"girlWeight":[-0.1039,7.6422,0.12178]},{"month":8,"boyLength":[1,70.5994,0.03124],"girlLength":[1,68.7498,0.0344],"boyWeight":[0.1021,8.6151,0.10882],"girlWeight":[-0.1288,7.9487,0.12181]},{"month":9,"boyLength":[1,71.9687,0.03117],"girlLength":[1,70.1435,0.03444],"boyWeight":[0.0917,8.9014,0.10881],"girlWeight":[-0.1507,8.2254,0.12199]},{"month":10,"boyLength":[1,73.2812,0.03118],"girlLength":[1,71.4818,0.03452],"boyWeight":[0.082,9.1649,0.10891],"girlWeight":[-0.17,8.48,0.12223]},{"month":11,"boyLength":[1,74.5388,0.03125],"girlLength":[1,72.771,0.03464],"boyWeight":[0.073,9.4122,0.10906],"girlWeight":[-0.1872,8.7192,0.12247]},{"month":12,"boyLength":[1,75.7488,0.03137],"girlLength":[1,74.015,0.03479],"boyWeight":[0.0644,9.6479,0.10925],"girlWeight":[-0.2024,8.9481,0.12268]},{"month":13,"boyLength":[1,76.9186,0.03154],"girlLength":[1,75.2176,0.03496],"boyWeight":[0.0563,9.8749,0.10949],"girlWeight":[-0.2158,9.1699,0.12283]},{"month":14,"boyLength":[1,78.0497,0.03174],"girlLength":[1,76.3817,0.03514],"boyWeight":[0.0487,10.0953,0.10976],"girlWeight":[-0.2278,9.387,0.12294]},{"month":15,"boyLength":[1,79.1458,0.03197],"girlLength":[1,77.5099,0.03534],"boyWeight":[0.0413,10.3108,0.11007],"girlWeight":[-0.2384,9.6008,0.12299]},{"month":16,"boyLength":[1,80.2113,0.03222],"girlLength":[1,78.6055,0.03555],"boyWeight":[0.0343,10.5228,0.11041],"girlWeight":[-0.2478,9.8124,0.12303]},{"month":17,"boyLength":[1,81.2487,0.0325],"girlLength":[1,79.671,0.03576],"boyWeight":[0.0275,10.7319,0.11079],"girlWeight":[-0.2562,10.0226,0.12306]},{"month":18,"boyLength":[1,82.2587,0.03279],"girlLength":[1,80.7079,0.03598],"boyWeight":[0.0211,10.9385,0.11119],"girlWeight":[-0.2637,10.2315,0.12309]},{"month":19,"boyLength":[1,83.2418,0.0331],"girlLength":[1,81.7182,0.0362],"boyWeight":[0.0148,11.143,0.11164],"girlWeight":[-0.2703,10.4393,0.12315]},{"month":20,"boyLength":[1,84.1996,0.03342],"girlLength":[1,82.7036,0.03643],"boyWeight":[0.0087,11.3462,0.11211],"girlWeight":[-0.2762,10.6464,0.12323]},{"month":21,"boyLength":[1,85.1348,0.03376],"girlLength":[1,83.6654,0.03666],"boyWeight":[0.0029,11.5486,0.11261],"girlWeight":[-0.2815,10.8534,0.12335]},{"month":22,"boyLength":[1,86.0477,0.0341],"girlLength":[1,84.604,0.03688],"boyWeight":[-0.0028,11.7504,0.11314],"girlWeight":[-0.2862,11.0608,0.1235]},{"month":23,"boyLength":[1,86.941,0.03445],"girlLength":[1,85.5202,0.03711],"boyWeight":[-0.0083,11.9514,0.11369],"girlWeight":[-0.2903,11.2688,0.12369]},{"month":24,"boyLength":[1,87.8161,0.03479],"girlLength":[1,86.4153,0.03734],"boyWeight":[-0.0137,12.1515,0.11426],"girlWeight":[-0.2941,11.4775,0.1239]}];
const Z_PERCENTILES=[{p:3,z:-1.880794},{p:15,z:-1.036433},{p:50,z:0},{p:85,z:1.036433},{p:97,z:1.880794}];
function lmsAt(sex,key,monthFloat){
 const arr=WHO_LMS,idx=Math.max(0,Math.min(23,Math.floor(monthFloat))),t=Math.max(0,Math.min(1,monthFloat-idx));
 const field=(sex==="male"?"boy":"girl")+(key==="weight_kg"?"Weight":"Length");
 const a=arr[idx][field],b=arr[idx+1][field];return a.map((v,i)=>v+(b[i]-v)*t);
}
function lmsValue(lms,z){const [L,M,S]=lms;return Math.abs(L)<1e-8?M*Math.exp(S*z):M*Math.pow(1+L*S*z,1/L);}
function drawChart(id,key,label,min,max){const chartId=document.getElementById("postpartumAdminEmbedRoot")&&id==="weightChart"?"postpartumWeightChart":id;const c=$(chartId),ctx=c.getContext("2d"),W=1000,H=460,x0=76,x1=930,y0=35,y1=380;c.width=W;c.height=H;ctx.clearRect(0,0,W,H);const xp=d=>x0+d/730*(x1-x0),yp=v=>y1-(v-min)/(max-min)*(y1-y0);ctx.font="15px Arial";ctx.fillStyle="#756a75";ctx.strokeStyle="#eadfe5";ctx.lineWidth=1;
 for(let mo=0;mo<=24;mo+=2){const x=x0+mo/24*(x1-x0);ctx.beginPath();ctx.moveTo(x,y0);ctx.lineTo(x,y1);ctx.stroke();ctx.textAlign="center";ctx.fillText(mo+" th",x,y1+25);}
 for(let v=min;v<=max+0.001;v+=(max-min)/5){const y=yp(v);ctx.beginPath();ctx.moveTo(x0,y);ctx.lineTo(x1,y);ctx.stroke();ctx.textAlign="right";ctx.fillText(String(Math.round(v*10)/10),x0-10,y+4);}
 ctx.textAlign="left";ctx.fillStyle="#302630";ctx.font="bold 15px Arial";ctx.fillText(label,x0,y0-12);
 const colors={3:"#64748b",15:"#0f766e",50:"#b84e79",85:"#c07826",97:"#9f3d46"};
 for(const centile of Z_PERCENTILES){ctx.beginPath();ctx.strokeStyle=colors[centile.p];ctx.lineWidth=centile.p===50?2.8:1.8;ctx.setLineDash(centile.p===50?[]:[6,4]);for(let day=0;day<=730;day+=2){const month=day/30.4375,ref=lmsValue(lmsAt(postpartum?.sex||"male",key,month),centile.z),x=xp(day),y=yp(ref);if(day===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}ctx.stroke();ctx.setLineDash([]);const ref=lmsValue(lmsAt(postpartum?.sex||"male",key,23.98),centile.z);ctx.fillStyle=colors[centile.p];ctx.font="bold 13px Arial";ctx.textAlign="left";ctx.fillText("P"+centile.p,x1+5,yp(ref)+4);}
 const pts=measurements.filter(m=>m[key]!==null&&m[key]!==undefined&&postpartum&&ageDays(postpartum.birth_date,m.measured_on)>=0&&ageDays(postpartum.birth_date,m.measured_on)<=730).sort((a,b)=>a.measured_on.localeCompare(b.measured_on));
 ctx.beginPath();ctx.strokeStyle="#302630";ctx.lineWidth=2.5;pts.forEach((p,i)=>{const x=xp(ageDays(postpartum.birth_date,p.measured_on)),y=yp(Number(p[key]));if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);});ctx.stroke();pts.forEach(p=>{const x=xp(ageDays(postpartum.birth_date,p.measured_on)),y=yp(Number(p[key]));ctx.beginPath();ctx.fillStyle="#302630";ctx.arc(x,y,5,0,Math.PI*2);ctx.fill();});
 if(!pts.length){ctx.fillStyle="#756a75";ctx.textAlign="center";ctx.fillText("Chưa có số đo trong 24 tháng đầu",W/2,220);}
}function normalizeBirthSearch(value){return String(value||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d").replace(/Đ/g,"D").toLocaleLowerCase("vi-VN").trim();}
function renderBirthPatientOptions(){const select=$("adminPatientSelect");if(!select)return;const query=normalizeBirthSearch($("adminBirthPatientSearch")?.value||"");const terms=query.split(/\s+/).filter(Boolean);const current=select.value;const filtered=directory.filter(p=>{const hay=normalizeBirthSearch([p.display_name,p.username,p.phone].filter(Boolean).join(" "));return terms.every(term=>hay.includes(term));});select.replaceChildren(new Option(query?(filtered.length?"Chọn bệnh nhân phù hợp":"Không tìm thấy bệnh nhân"):"Chọn bệnh nhân",""));filtered.forEach(p=>select.append(new Option((p.display_name||p.username)+(p.username?" · "+p.username:"")+(p.phone?" · "+p.phone:""),p.user_id)));if(current&&filtered.some(p=>p.user_id===current))select.value=current;else select.value="";}
$("adminBirthPatientSearch")?.addEventListener("input",renderBirthPatientOptions);
function renderPendingBirthReports(rows){
 const pending=(rows||[]).filter(row=>row.status==="patient_reported").sort((a,b)=>String(b.updated_at||"").localeCompare(String(a.updated_at||"")));
 const count=$("pendingBirthCount");if(count)count.textContent=String(pending.length);
 const body=$("pendingBirthPatients");if(!body)return;body.replaceChildren();
 if(!pending.length){const tr=document.createElement("tr"),td=document.createElement("td");td.colSpan=3;td.textContent="Hiện không có hồ sơ nào chờ xác nhận sinh.";tr.append(td);body.append(tr);msg("pendingBirthStatus","Không có hồ sơ bệnh nhân tự khai đang chờ xác nhận.");return;}
 const names=new Map(directory.map(p=>[p.user_id,p]));
 pending.forEach(row=>{
  const person=names.get(row.patient_user_id)||{},tr=document.createElement("tr");
  const name=document.createElement("td");name.textContent=(person.display_name||person.username||"Bệnh nhân")+(person.phone?" · "+person.phone:"");tr.append(name);
  const info=document.createElement("td");
  const details=[ "Ngày sinh: "+vi(row.birth_date), "Giới tính: "+(row.sex==="female"?"Bé gái":row.sex==="male"?"Bé trai":"Chưa khai"), "Cân nặng: "+(row.birth_weight_g?row.birth_weight_g+" g":"Chưa khai"), "Chiều dài: "+(row.birth_length_cm?row.birth_length_cm+" cm":"Chưa khai") ];
  info.textContent=details.join(" · ");tr.append(info);
  const action=document.createElement("td"),approve=document.createElement("button");approve.type="button";approve.className="btn";approve.textContent="Xác nhận sinh";
  approve.addEventListener("click",async()=>{
   if(!confirm("Xác nhận bệnh nhân "+(person.display_name||person.username||"này")+" đã sinh với thông tin đã khai?"))return;
   approve.disabled=true;approve.textContent="Đang lưu…";
   const {error}=await db.from("patient_postpartum_profiles").update({status:"confirmed",source:"doctor",confirmed_by:user.id,confirmed_at:new Date().toISOString(),updated_at:new Date().toISOString()}).eq("patient_user_id",row.patient_user_id).eq("status","patient_reported");
   if(error){approve.disabled=false;approve.textContent="Xác nhận sinh";msg("pendingBirthStatus","Không xác nhận được: "+(error.message||"lỗi cập nhật"));return;}
   msg("pendingBirthStatus","Đã xác nhận sinh cho "+(person.display_name||person.username||"bệnh nhân")+". Hồ sơ đã được chuyển vào danh sách bệnh nhân sau sinh.");
   await loadDirectory();
  });
  action.append(approve);tr.append(action);body.append(tr);
 });
 msg("pendingBirthStatus","Có "+pending.length+" hồ sơ đang chờ bác sĩ xác nhận.");
}
function filterPostpartumPatients(){const input=$("postpartumPatientSearch"),body=$("adminPatients");if(!input||!body)return;const q=normalizeBirthSearch(input.value||"");let shown=0;body.querySelectorAll("tr.postpartumPatientRow").forEach(row=>{const match=!q||String(row.dataset.search||"").includes(q);row.hidden=!match;if(match)shown++;const detail=body.querySelector('tr.patient-detail-row[data-detail-for="'+row.dataset.patientId+'"]');if(detail&&!match)detail.hidden=true;});let empty=body.querySelector("#postpartumPatientSearchEmpty");if(!empty){empty=document.createElement("tr");empty.id="postpartumPatientSearchEmpty";const cell=document.createElement("td");cell.colSpan=4;cell.className="muted";empty.append(cell);body.append(empty);}empty.hidden=shown>0;empty.firstElementChild.textContent=shown?"":"Không tìm thấy bệnh nhân phù hợp.";}
 $("postpartumPatientSearch")?.addEventListener("input",filterPostpartumPatients);
async function loadDirectory(){
 const status=$("adminListStatus");if(status)status.textContent="Đang tải danh sách bệnh nhân sau sinh…";
 const {data,error}=await db.from("profiles").select("user_id,username,display_name,phone,address,para,blood_group,medical_history,date_of_birth,due_date,created_at").order("created_at",{ascending:false});
 if(error){console.error("[Theo dõi sau sinh] Không tải được profiles:",error);msg("adminListStatus","Không tải được danh sách bệnh nhân: "+(error.message||"lỗi truy vấn"));return;}
 directory=data||[];const ids=directory.map(p=>p.user_id);let rows=[];
 if(ids.length){const r=await db.from("patient_postpartum_profiles").select("*").in("patient_user_id",ids);if(r.error){msg("adminListStatus","Không tải được hồ sơ sau sinh.");return;}rows=r.data||[];}
 const map=new Map(rows.map(x=>[x.patient_user_id,x]));
 const confirmedRows=rows.filter(row=>row.status==="confirmed");
 const confirmedMap=new Map(confirmedRows.map(row=>[row.patient_user_id,row]));
 const count=$("postpartumPatientCount");if(count)count.textContent=String(confirmedRows.length);
 const countNote=$("postpartumPatientCountNote");if(countNote)countNote.textContent="Có "+confirmedRows.length+" hồ sơ đã được bác sĩ xác nhận sinh.";
 renderPendingBirthReports(rows);
 const body=$("adminPatients");body.replaceChildren();renderBirthPatientOptions();
 // Load child names from the current per-child table; fall back to the legacy two-name record.
 let childNamesByPatient=new Map();
 if(ids.length){
  const [babyResult,legacyResult]=await Promise.all([
   db.from("patient_postpartum_babies").select("patient_user_id,baby_number,full_name").in("patient_user_id",ids).order("baby_number"),
   db.from("patient_postpartum_baby_names").select("patient_user_id,baby1_full_name,baby2_full_name").in("patient_user_id",ids)
  ]);
  if(babyResult.error)console.warn("[Quản trị sau sinh] Không tải được danh sách tên bé theo hồ sơ:",babyResult.error.message);
  if(legacyResult.error)console.warn("[Quản trị sau sinh] Không tải được tên bé từ dữ liệu cũ:",legacyResult.error.message);
  (babyResult.data||[]).forEach(item=>{
   const name=String(item.full_name||"").trim();if(!name)return;
   if(!childNamesByPatient.has(item.patient_user_id))childNamesByPatient.set(item.patient_user_id,[]);
   const list=childNamesByPatient.get(item.patient_user_id);
   if(!list.some(x=>x.number===Number(item.baby_number)))list.push({number:Number(item.baby_number)||list.length+1,name});
  });
  (legacyResult.data||[]).forEach(item=>{
   const list=childNamesByPatient.get(item.patient_user_id)||[];
   [{number:1,name:item.baby1_full_name},{number:2,name:item.baby2_full_name}].forEach(child=>{
    const name=String(child.name||"").trim();
    if(name&&!list.some(x=>x.number===child.number))list.push(child);
   });
   if(list.length)childNamesByPatient.set(item.patient_user_id,list);
  });
 }
 directory.filter(p=>confirmedMap.has(p.user_id))
  .sort((a,b)=>String(map.get(b.user_id).birth_date||"").localeCompare(String(map.get(a.user_id).birth_date||""))||String(a.display_name||a.username||"").localeCompare(String(b.display_name||b.username||""),"vi"))
  .forEach(p=>{
   const pp=confirmedMap.get(p.user_id),childNames=(childNamesByPatient.get(p.user_id)||[]).sort((a,b)=>a.number-b.number);
   const tr=document.createElement("tr");tr.className="postpartumPatientRow";tr.dataset.patientId=p.user_id;
   tr.dataset.search=normalizeBirthSearch([p.display_name,p.username,p.phone,...childNames.map(x=>x.name)].filter(Boolean).join(" "));
   const nameTd=document.createElement("td"),detailBtn=document.createElement("button");
   detailBtn.type="button";detailBtn.className="patient-detail-trigger";detailBtn.textContent=(p.display_name||p.username)+"  ▾";detailBtn.setAttribute("aria-expanded","false");nameTd.append(detailBtn);tr.append(nameTd);
   const childrenTd=document.createElement("td");
   if(childNames.length){
    const list=document.createElement("div");list.className="adminChildNameList";
    childNames.forEach(child=>{const item=document.createElement("div");item.className="adminChildNameItem";item.textContent=(child.number===1?"Bé 1: ":child.number===2?"Bé 2: ":"Bé "+child.number+": ")+child.name;list.append(item);});
    childrenTd.append(list);
   }else{childrenTd.textContent="Chưa cập nhật tên bé";childrenTd.className="muted";}
   tr.append(childrenTd);
   const birthTd=document.createElement("td");birthTd.textContent=vi(pp.birth_date);tr.append(birthTd);
   const td=document.createElement("td"),btn=document.createElement("button");btn.className="btn secondary";btn.textContent="Hủy xác nhận";
   btn.title="Đưa hồ sơ về trạng thái chờ xác nhận; không xóa ngày sinh hay dữ liệu theo dõi";
   btn.addEventListener("click",async e=>{
    e.stopPropagation();if(!confirm("Hủy xác nhận sinh cho "+(p.display_name||p.username)+"? Hồ sơ sẽ rời danh sách theo dõi sau sinh và có thể được xác nhận lại. Dữ liệu ngày sinh, cân nặng và lịch sử vẫn được giữ nguyên."))return;
    btn.disabled=true;btn.textContent="Đang cập nhật…";
    const {error}=await db.from("patient_postpartum_profiles").update({status:"patient_reported",confirmed_by:null,confirmed_at:null,updated_at:new Date().toISOString()}).eq("patient_user_id",p.user_id).eq("status","confirmed");
    if(error){btn.disabled=false;btn.textContent="Hủy xác nhận";msg("adminListStatus","Không hủy được xác nhận sinh: "+(error.message||"lỗi cập nhật"));return;}
    const followupResult=await db.from("patient_due_date_followups").upsert({patient_user_id:p.user_id,birth_status:"pending",actual_birth_date:null,updated_by:user.id,updated_at:new Date().toISOString()},{onConflict:"patient_user_id"});
    if(followupResult.error){
     const rollback=await db.from("patient_postpartum_profiles").update({status:"confirmed",confirmed_by:user.id,confirmed_at:new Date().toISOString(),updated_at:new Date().toISOString()}).eq("patient_user_id",p.user_id);
     if(rollback.error)console.error("Không khôi phục được trạng thái xác nhận sau khi hoàn tác follow-up:",rollback.error);
     btn.disabled=false;btn.textContent="Hủy xác nhận";msg("adminListStatus","Chưa thể chuyển hồ sơ về thai kỳ: "+followupResult.error.message+". Hệ thống đã thử khôi phục trạng thái xác nhận.");return;
    }
    msg("adminListStatus","Đã hủy xác nhận sinh. Hồ sơ trở về trạng thái chờ xác nhận và được đưa lại danh sách thai kỳ; ngày sinh và lịch sử vẫn được lưu trong hồ sơ.");await loadDirectory();
   });
   td.append(btn);tr.append(td);body.append(tr);
   detailBtn.addEventListener("click",async()=>{
    const existing=body.querySelector('[data-detail-for="'+p.user_id+'"]');
    if(existing){existing.remove();detailBtn.setAttribute("aria-expanded","false");detailBtn.textContent=(p.display_name||p.username)+"  ▾";return;}
    body.querySelectorAll(".patient-detail-row").forEach(x=>x.remove());
    body.querySelectorAll(".patient-detail-trigger").forEach(x=>{x.setAttribute("aria-expanded","false");x.textContent=x.textContent.replace("  ▴","  ▾");});
    const detailTr=document.createElement("tr");detailTr.className="patient-detail-row";detailTr.dataset.detailFor=p.user_id;
    const detailTd=document.createElement("td");detailTd.colSpan=4;detailTd.innerHTML='<div class="patient-detail-panel"><p class="muted">Đang tải hồ sơ bé và lịch sử theo dõi…</p></div>';
    detailTr.append(detailTd);tr.after(detailTr);detailBtn.setAttribute("aria-expanded","true");detailBtn.textContent=(p.display_name||p.username)+"  ▴";
    await loadPatientDetail(p,pp,detailTd.firstElementChild);
   });
  });
 filterPostpartumPatients();renderMilestones(map);msg("adminListStatus","Đã tải "+confirmedRows.length+" bệnh nhân sau sinh.");await loadAdminMotherSymptoms();
}
async function loadPatientDetail(person,birthProfile,box){
 const [pr,mr,sr,nr]=await Promise.all([
  db.from("profiles").select("username,display_name,date_of_birth,phone,address,para,blood_group,medical_history").eq("user_id",person.user_id).maybeSingle(),
  db.from("patient_postpartum_measurements").select("id,measured_on,weight_kg,length_cm").eq("patient_user_id",person.user_id).order("measured_on",{ascending:false}),
  db.from("patient_postpartum_maternal_symptoms").select("id,symptoms,created_at").eq("patient_user_id",person.user_id).order("created_at",{ascending:false}),
  db.from("patient_postpartum_baby_names").select("baby1_full_name,baby2_full_name").eq("patient_user_id",person.user_id).maybeSingle()
 ]);
 if(!box.isConnected)return;
 if(pr.error||mr.error||sr.error){box.textContent="Không tải được toàn bộ dữ liệu chi tiết. Vui lòng thử lại.";return;}
 const patient=pr.data||person,measurements=mr.data||[],symptoms=sr.data||[],babyNames=nr.error?null:nr.data;
 box.replaceChildren();
 const motherTitle=document.createElement("h3");motherTitle.textContent="Thông tin cơ bản của mẹ";box.append(motherTitle);
 const motherSummary=document.createElement("div");motherSummary.className="patient-detail-summary";
 const motherFields=[
  ["Họ và tên",patient.display_name||patient.username],
  ["Tên đăng nhập",patient.username||"Chưa cập nhật"],
  ["Ngày sinh",patient.date_of_birth?vi(patient.date_of_birth):"Chưa cập nhật"],
  ["Số điện thoại",patient.phone||"Chưa cập nhật"],
  ["Địa chỉ",patient.address||"Chưa cập nhật"],
  ["PARA",patient.para||"Chưa cập nhật"],
  ["Nhóm máu",patient.blood_group||"Chưa cập nhật"],
  ["Tiền sử bệnh",patient.medical_history||"Chưa cập nhật"]
 ];
 motherFields.forEach(([label,value])=>{const item=document.createElement("div");item.className="patient-detail-field";const l=document.createElement("small");l.textContent=label;const v=document.createElement("strong");v.textContent=String(value);item.append(l,v);motherSummary.append(item);});box.append(motherSummary);
 const babyTitle=document.createElement("h3");babyTitle.textContent="Họ và tên các bé";box.append(babyTitle);
 const babySummary=document.createElement("div");babySummary.className="patient-detail-summary";
 const names=[babyNames?.baby1_full_name,babyNames?.baby2_full_name].map(x=>String(x||"").trim()).filter(Boolean);
 if(names.length){
  names.forEach((name,index)=>{
   const item=document.createElement("div");item.className="patient-detail-field";
   const label=document.createElement("small");label.textContent=names.length===1?"Họ và tên bé":"Họ và tên bé thứ "+(index+1);
   const value=document.createElement("strong");value.textContent=name;
   item.append(label,value);babySummary.append(item);
  });
 }else{
  const item=document.createElement("div");item.className="patient-detail-field";
  const label=document.createElement("small");label.textContent="Họ và tên bé";
  const value=document.createElement("strong");value.textContent=nr.error?"Chưa tải được tên bé":"Chưa cập nhật";
  item.append(label,value);babySummary.append(item);
 }
 box.append(babySummary);
 const title=document.createElement("h3");title.textContent="Thông tin sinh của bé";box.append(title);
 const summary=document.createElement("div");summary.className="patient-detail-summary";
 const fields=[
  ["Ngày sinh",vi(birthProfile.birth_date)],
  ["Giới tính",birthProfile.sex==="female"?"Bé gái":birthProfile.sex==="male"?"Bé trai":"Chưa cập nhật"],
  ["Cân nặng lúc sinh",birthProfile.birth_weight_g!=null?Number(birthProfile.birth_weight_g)+" g":"Chưa cập nhật"],
  ["Chiều dài lúc sinh",birthProfile.birth_length_cm!=null?Number(birthProfile.birth_length_cm)+" cm":"Chưa cập nhật"],
  ["Trạng thái",statusText(birthProfile)]
 ];
 fields.forEach(([label,value])=>{const item=document.createElement("div");item.className="patient-detail-field";const l=document.createElement("small");l.textContent=label;const v=document.createElement("strong");v.textContent=String(value);item.append(l,v);summary.append(item);});box.append(summary);
 const mh=document.createElement("h3");mh.textContent="Lịch sử cân nặng và chiều dài";box.append(mh);
 if(!measurements.length){const empty=document.createElement("p");empty.className="muted";empty.textContent="Bé chưa có lần đo nào được lưu.";box.append(empty);}
 else{const wrap=document.createElement("div");wrap.className="scroll";const table=document.createElement("table");table.innerHTML="<thead><tr><th>Ngày đo</th><th>Tuổi của bé</th><th>Cân nặng (kg)</th><th>Chiều dài (cm)</th></tr></thead>";const tbody=document.createElement("tbody");measurements.forEach(m=>{const tr=document.createElement("tr");const vals=[vi(m.measured_on),ageText(birthProfile.birth_date,m.measured_on),m.weight_kg??"—",m.length_cm??"—"];vals.forEach(v=>{const td=document.createElement("td");td.textContent=String(v);tr.append(td);});tbody.append(tr);});table.append(tbody);wrap.append(table);box.append(wrap);}
 const sh=document.createElement("h3");sh.textContent="Ghi nhận sức khỏe mẹ sau sinh";box.append(sh);
 if(!symptoms.length){const empty=document.createElement("p");empty.className="muted";empty.textContent="Chưa có ghi nhận triệu chứng sức khỏe mẹ.";box.append(empty);}
 else symptoms.forEach(item=>{const card=document.createElement("article");card.className="person";const date=document.createElement("small");date.textContent=new Date(item.created_at).toLocaleString("vi-VN");const content=document.createElement("p");content.style.whiteSpace="pre-wrap";content.textContent=item.symptoms;card.append(date,content);box.append(card);});
}
async function loadAdminMotherSymptoms(){
 const box=$("adminMaternalSymptomsList");if(!box)return;
 const {data,error}=await db.from("patient_postpartum_maternal_symptoms").select("id,patient_user_id,symptoms,created_at").order("created_at",{ascending:false});
 if(error){box.textContent="Không tải được danh sách triệu chứng.";msg("adminMaternalSymptomsStatus","Không tải được dữ liệu.");return;}
 const names=new Map(directory.map(p=>[p.user_id,{patient_name:p.display_name||p.username,username:p.username}]));
 const rows=(data||[]).map(row=>({...row,...(names.get(row.patient_user_id)||{patient_name:"Bệnh nhân",username:""})}));
 renderSymptoms(box,rows,true);msg("adminMaternalSymptomsStatus","Có "+rows.length+" ghi nhận triệu chứng.");
}
function renderMilestones(map){
 const a=$("weeks3to5"),b=$("weeks18to21");a.replaceChildren();b.replaceChildren();
 const groups=[{el:a,min:21,max:35},{el:b,min:126,max:147}];
 for(const group of groups){
  const candidates=directory.map(p=>({p,pp:map.get(p.user_id)}))
   .filter(x=>x.pp&&x.pp.status==="confirmed"&&String(x.pp.birth_date||"").length===10&&String(x.pp.birth_date)[4]==="-"&&String(x.pp.birth_date)[7]==="-")
   .map(x=>({...x,days:ageDays(x.pp.birth_date,today())}))
   .filter(x=>x.days>=group.min&&x.days<=group.max)
   .sort((x,y)=>String(x.pp.birth_date).localeCompare(String(y.pp.birth_date))||
     String(x.p.display_name||x.p.username||"").localeCompare(String(y.p.display_name||y.p.username||""),"vi"));
  for(const {p,pp} of candidates){
   const card=document.createElement("div");card.className="person";
   const detailBtn=document.createElement("button");detailBtn.type="button";detailBtn.className="patient-detail-trigger";
   detailBtn.textContent=(p.display_name||p.username)+"  ▾";detailBtn.setAttribute("aria-expanded","false");
   const small=document.createElement("small");small.textContent=ageText(pp.birth_date,today())+" · Ngày sinh: "+vi(pp.birth_date);
   card.append(detailBtn,small);group.el.append(card);
   detailBtn.addEventListener("click",async()=>{
    const existing=group.el.querySelector('[data-detail-for="'+p.user_id+'"]');
    if(existing){existing.remove();detailBtn.setAttribute("aria-expanded","false");detailBtn.textContent=(p.display_name||p.username)+"  ▾";return;}
    document.querySelectorAll("#adminMilestones .patient-detail-panel").forEach(x=>x.remove());
    document.querySelectorAll("#adminMilestones .patient-detail-trigger").forEach(x=>{x.setAttribute("aria-expanded","false");x.textContent=x.textContent.replace("  ▴","  ▾");});
    const detail=document.createElement("div");detail.className="patient-detail-panel";detail.dataset.detailFor=p.user_id;
    detail.style.margin="8px 0 14px";detail.innerHTML='<p class="muted">Đang tải thông tin bệnh nhân…</p>';
    card.after(detail);detailBtn.setAttribute("aria-expanded","true");detailBtn.textContent=(p.display_name||p.username)+"  ▴";
    await loadPatientDetail(p,pp,detail);
   });
  }
  if(!group.el.children.length)group.el.textContent="Chưa có bệnh nhân trong mốc này.";
 }
}
let adminBirthEditing=true;function renderAdminBirthMode(){const saved=$("adminBirthSummary");const form=$("adminBirthForm");if(saved)saved.hidden=adminBirthEditing||!$("adminPatientSelect").value;if(form)form.hidden=!adminBirthEditing;}$("editAdminBirthInfo")?.addEventListener("click",()=>{adminBirthEditing=true;renderAdminBirthMode();$("adminBirthForm").scrollIntoView({behavior:"smooth",block:"start"});});$("adminPatientSelect")?.addEventListener("change",async()=>{const id=$("adminPatientSelect").value;if(!id){adminBirthEditing=true;renderAdminBirthMode();return;}const {data,error}=await db.from("patient_postpartum_profiles").select("*").eq("patient_user_id",id).maybeSingle();if(error){msg("adminBirthStatus","Không tải được thông tin em bé hiện có.");return;}if(data){$("adminBirthDate").value=dateToDMY(data.birth_date);$("adminBabySex").value=data.sex||"";$("adminBirthWeight").value=data.birth_weight_g??"";$("adminBirthLength").value=data.birth_length_cm??"";$("adminBirthSummaryText").textContent=data.status==="confirmed"?"Thông tin em bé đã được lưu và bác sĩ xác nhận.":"Thông tin em bé đã được lưu, đang chờ xác nhận.";adminBirthEditing=false;}else{$("adminBirthDate").value="";$("adminBabySex").value="";$("adminBirthWeight").value="";$("adminBirthLength").value="";adminBirthEditing=true;}renderAdminBirthMode();});$("adminBirthForm").addEventListener("submit",async e=>{e.preventDefault();const id=$("adminPatientSelect").value,birth_date=dateToISO($("adminBirthDate").value),sex=$("adminBabySex").value;if(!id||!birth_date||birth_date>today()){msg("adminBirthStatus","Chọn bệnh nhân và ngày sinh hợp lệ.");return;}const w=$("adminBirthWeight").value,l=$("adminBirthLength").value;const {error}=await db.from("patient_postpartum_profiles").upsert({patient_user_id:id,birth_date,sex,birth_weight_g:w?Number(w):null,birth_length_cm:l?Number(l):null,status:"confirmed",source:"doctor",confirmed_by:user.id,confirmed_at:new Date().toISOString(),updated_at:new Date().toISOString()},{onConflict:"patient_user_id"});if(error){msg("adminBirthStatus","Không lưu được thông tin sinh: "+error.message);return;}$("adminBirthSummaryText").textContent="Thông tin em bé đã được lưu và bác sĩ xác nhận.";adminBirthEditing=false;renderAdminBirthMode();msg("adminBirthStatus","Đã lưu thông tin em bé.");await loadDirectory();});
start().then(()=>{window.__BSHUNG_POSTPARTUM_BOOT_OK__?.();}).catch(e=>{console.error("[Theo dõi sau sinh] Khởi tạo thất bại:",e);const status=$("sessionStatus");if(status){status.hidden=false;status.textContent=e?.message==="Kiểm tra phiên đăng nhập quá thời gian chờ."?"Không thể xác minh phiên đăng nhập sau 10 giây. Vui lòng đăng nhập lại hoặc tải lại trang.":"Có lỗi khi tải khu vực sau sinh: "+(e?.message||"lỗi không xác định");}});