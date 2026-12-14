import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const SUPABASE_URL = "https://ckwhjyzomppsdplnkdeq.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_FmJK_HkQxhoQ04dIzI1mCg_eupXeR48";
const db = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
window.__BSHUNG_SUPABASE_CLIENT__ = db; // Shared Auth client for the postpartum module.
const $ = id => document.getElementById(id);

// Public patient registration: create a pending request only; no auth account is created here.
(function setupPatientRegistration(){
 const trigger=$("showRegistrationForm"),panel=$("patientRegistrationPanel"),form=$("patientRegistrationForm"),cancel=$("cancelPatientRegistration"),message=$("patientRegistrationMessage"),submit=$("submitPatientRegistration");
 if(!trigger||!panel||!form)return;
 const dob=form.elements.date_of_birth,due=form.elements.due_date;
 const today=new Date();const localToday=new Date(today.getTime()-today.getTimezoneOffset()*60000).toISOString().slice(0,10);
 // Date calendars are initialized once below, after all calendar helpers are defined.
 // The registration button toggle is handled by a small inline handler in index.html,
 // so it still works if this module has a later initialization error.

 cancel?.addEventListener("click",()=>{panel.hidden=true;trigger.setAttribute("aria-expanded","false");trigger.focus();});
 form.addEventListener("submit",async event=>{
  event.preventDefault();message.textContent="";
  const values=new FormData(form);
  const display_name=String(values.get("display_name")||"").trim();
  const phone=String(values.get("phone")||"").trim();
  const address=String(values.get("address")||"").trim();
  const date_of_birth_raw=String(values.get("date_of_birth")||"").trim();
  const date_of_birth=date_of_birth_raw?dueDateIso(date_of_birth_raw):null;
  const due_date_raw=String(values.get("due_date")||"").trim();
  const due_date=due_date_raw?dueDateIso(due_date_raw):null;
  const medical_history=String(values.get("medical_history")||"").trim()||null;
  if(!display_name||!phone||!address){message.textContent="Vui lòng điền họ tên, số điện thoại và địa chỉ.";return;}
  if(date_of_birth_raw&&!date_of_birth){message.textContent="Ngày sinh không hợp lệ. Vui lòng nhập theo dạng dd/mm/yyyy.";return;}
  if(due_date_raw&&!due_date){message.textContent="Ngày dự sinh không hợp lệ. Vui lòng nhập theo dạng dd/mm/yyyy.";return;}
  if(date_of_birth&&date_of_birth>localToday){message.textContent="Ngày sinh không thể ở tương lai.";return;}
  if(date_of_birth&&due_date&&date_of_birth>due_date){message.textContent="Ngày dự sinh cần sau ngày sinh.";return;}
  if(submit){submit.disabled=true;submit.querySelector("span").textContent="Đang gửi…";}
  try{
   const {error}=await db.from("patient_registration_requests").insert({display_name,phone,address,date_of_birth,due_date,medical_history,status:"pending"});
   if(error)throw error;
   form.reset();
   message.textContent="Đã gửi đăng ký thành công. Vui lòng chờ phòng khám xem xét và cấp thông tin đăng nhập.";
   message.style.color="#187044";
  }catch(error){
   console.error("Patient registration request failed",error);
   const code=String(error?.code||"");
   const detail=String(error?.message||"");
   let friendly="Chưa gửi được đăng ký.";
   if(code==="42501")friendly="Cơ sở dữ liệu đang từ chối quyền gửi đăng ký (RLS).";
   else if(code==="23502")friendly="Thiếu trường bắt buộc. Vui lòng kiểm tra họ tên, số điện thoại và địa chỉ.";
   else if(code==="23514")friendly="Thông tin chưa đúng định dạng. Số điện thoại cần ít nhất 6 ký tự; hãy kiểm tra lại các trường.";
   else if(code==="23505")friendly="Yêu cầu này đã tồn tại. Vui lòng liên hệ phòng khám.";
   else if(/fetch|network|load failed|timeout/i.test(detail))friendly="Kết nối mạng không ổn định. Hãy kiểm tra Internet rồi gửi lại.";
   message.textContent=friendly+" Mã lỗi: "+(code||"NETWORK/UNKNOWN")+".";
   message.style.color="#a51c51";
  }finally{
   if(submit){submit.disabled=false;submit.querySelector("span").textContent="Gửi đăng ký";}
  }
 });
})();
let user = null, profile = null, records = [], selectedPatient = null, patientDirectory = [];
const emailFor = username => username.trim().toLowerCase() + "@patients.bs-hung.invalid";
const fmt = n => new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 0 }).format(n);
function prePregnancyBmi(weightKg,heightCm) {
 const w=Number(weightKg),h=Number(heightCm);
 if(weightKg===null||weightKg===undefined||weightKg===""||heightCm===null||heightCm===undefined||heightCm===""||!Number.isFinite(w)||!Number.isFinite(h)||w<=0||h<=0)return null;
 const value=w/Math.pow(h/100,2);
 if(!Number.isFinite(value))return null;
 const category=value<18.5?"thiếu cân":value<23?"bình thường":value<25?"thừa cân":"béo phì";
 return {value,category,text:value.toLocaleString("vi-VN",{minimumFractionDigits:1,maximumFractionDigits:1})+" kg/m² ("+category+" theo ngưỡng tham khảo châu Á)"};
}
const ga = r => r.ga_days ? r.ga_weeks + " tuần " + r.ga_days + " ngày" : r.ga_weeks + " tuần";
const dateVi = s => s ? new Date(s + "T12:00:00").toLocaleDateString("vi-VN") : "—";
function gestationAt(dueDate,onDate) {
 if(!dueDate||!onDate)return null;
 const diff=Math.round((Date.parse(dueDate+"T00:00:00Z")-Date.parse(onDate+"T00:00:00Z"))/86400000);
 const ageDays=280-diff;
 if(!Number.isFinite(ageDays)||ageDays<0||ageDays>294)return {invalid:true};
 return {weeks:Math.floor(ageDays/7),days:ageDays%7,ageDays};
}
const todayLocal=()=>{const n=new Date();return new Date(n.getTime()-n.getTimezoneOffset()*60000).toISOString().slice(0,10)};
const gestationText=g=>g&&!g.invalid?g.weeks+" tuần "+g.days+" ngày":"Không tính được tuổi thai (kiểm tra ngày dự sinh)";
const allowedTypes = ["application/pdf","image/jpeg","image/png","image/webp","application/msword","application/vnd.openxmlformats-officedocument.wordprocessingml.document"];
const maxFileBytes = 10 * 1024 * 1024;
function effectiveTestMimeType(file) {
  const known = new Map([
    ["pdf","application/pdf"],["jpg","image/jpeg"],["jpeg","image/jpeg"],["png","image/png"],
    ["webp","image/webp"],["doc","application/msword"],
    ["docx","application/vnd.openxmlformats-officedocument.wordprocessingml.document"]
  ]);
  const ext = (file?.name || "").split(".").pop()?.toLowerCase() || "";
  const fromExtension = known.get(ext);
  if (file?.type && allowedTypes.includes(file.type)) return file.type;
  if ((!file?.type || file.type === "application/octet-stream") && fromExtension) return fromExtension;
  return "";
}
function view(id) { ["loginView","patientView","adminView"].forEach(k => $(k).hidden = k !== id); const qaButton=$("floatingPatientQaButton"); if(qaButton) qaButton.hidden = !["patientView","adminView"].includes(id); }
function toast(msg) { $("globalMessage").textContent = msg; $("globalMessage").hidden = false; }
function fail(el, msg) { $(el).textContent = msg; }
function addHistoryLine(container, text) { const d=document.createElement("div"); d.textContent=text; container.append(d); }
function makeLink(url, name, mime) {
  const a = document.createElement("a");
  a.href = url; a.target = "_blank"; a.rel = "noopener noreferrer";
  a.textContent = (mime === "application/pdf" ? "📄 " : "🖼 ") + name;
  a.className = "attachmentLink";
  return a;
}
async function attachmentsFor(testIds) {
  if (!testIds?.length) return [];
  const { data, error } = await db.from("patient_test_attachments")
    .select("id,test_record_id,storage_path,file_name,mime_type,size_bytes")
    .in("test_record_id", testIds).order("created_at");
  if (error) throw error;
  // Sign attachment URLs concurrently instead of waiting for each file in sequence.
  const signedFiles = await Promise.all((data || []).map(async file => {
    const { data: signed, error: signError } = await db.storage.from("patient-lab-files").createSignedUrl(file.storage_path, 600);
    return !signError && signed?.signedUrl ? {...file, signedUrl:signed.signedUrl} : null;
  }));
  return signedFiles.filter(Boolean);
}
function renderPatientFiles(rows, files) {
  const gallery = $("patientTestGallery"); gallery.replaceChildren();
  (rows || []).forEach(r => {
    const related = (files || []).filter(f => f.test_record_id === r.id);
    related.forEach(f => {
      const card = document.createElement("article"); card.className = "testFileCard";
      const heading = document.createElement("div"); heading.className = "testFileHeading";
      heading.textContent = dateVi(r.test_date) + " · Phiếu xét nghiệm"; card.append(heading);
      if (f.mime_type.startsWith("image/")) {
        const img = document.createElement("img"); img.src = f.signedUrl; img.alt = "Ảnh phiếu xét nghiệm"; img.loading = "lazy"; img.className = "testPreviewImage"; card.append(img);
      } else if (f.mime_type === "application/pdf") {
        const frame = document.createElement("iframe"); frame.src = f.signedUrl; frame.title = "Phiếu xét nghiệm PDF"; frame.className = "testPdfPreview"; card.append(frame);
        card.append(makeLink(f.signedUrl, "Mở hoặc tải PDF", f.mime_type));
      } else {
        card.append(makeLink(f.signedUrl, "Mở hoặc tải tệp Word: " + f.file_name, f.mime_type));
      }
      gallery.append(card);
    });
  });
}
const rememberedLoginKey="bsHungRememberedLogin";
try{const remembered=localStorage.getItem(rememberedLoginKey);if(remembered){$("username").value=remembered;$("rememberLogin").checked=true;}}catch(_){}
$("rememberLogin").addEventListener("change",()=>{if(!$("rememberLogin").checked){try{localStorage.removeItem(rememberedLoginKey);}catch(_){}}});
const togglePasswordButton=$("togglePassword");
if(togglePasswordButton)togglePasswordButton.addEventListener("click",()=>{
  const passwordField=$("password");
  if(!passwordField)return;
  const showing=passwordField.type==="text";
  passwordField.type=showing?"password":"text";
  togglePasswordButton.setAttribute("aria-label",showing?"Hiện mật khẩu":"Ẩn mật khẩu");
});
$("loginForm").addEventListener("submit", async e => {
  e.preventDefault();
  const form=$("loginForm"), submit=form.querySelector('button[type="submit"]');
  if(submit?.disabled)return;
  fail("loginError", "Đang kiểm tra thông tin đăng nhập…");
  if(submit){submit.disabled=true;submit.dataset.originalText=submit.textContent;submit.textContent="Đang đăng nhập…";}
  const raw=$("username").value.trim();
  try{
    try{if($("rememberLogin").checked)localStorage.setItem(rememberedLoginKey,raw);else localStorage.removeItem(rememberedLoginKey);}catch(_){}
    const email=raw.includes("@")?raw:emailFor(raw);
    const {data,error}=await db.auth.signInWithPassword({email,password:$("password").value});
    if(error)throw error;
    if(!data?.user)throw new Error("Supabase không trả về tài khoản sau đăng nhập.");
    user=data.user;
    if(user.app_metadata?.role==="patient"){
      try{
        const {error:accessLogError}=await db.from("patient_access_events").insert({user_id:user.id});
        if(accessLogError)console.warn("Không ghi nhận được lượt đăng nhập bệnh nhân:",accessLogError);
      }catch(accessLogError){console.warn("Không ghi nhận được lượt đăng nhập bệnh nhân:",accessLogError);}
    }
    await routeUser();
  }catch(error){
    console.error("Portal login failed",error);
    const detail=String(error?.message||"");
    let message="Đăng nhập chưa hoàn tất. Vui lòng thử lại.";
    if(/invalid login credentials|invalid email or password/i.test(detail))message="Tên đăng nhập hoặc mật khẩu không đúng.";
    else if(/network|fetch|timeout|load failed/i.test(detail))message="Không kết nối được máy chủ. Hãy kiểm tra mạng và thử lại.";
    else if(detail)message="Không thể hoàn tất đăng nhập: "+detail;
    fail("loginError",message);
  }finally{
    if(submit){submit.disabled=false;submit.textContent=submit.dataset.originalText||"Đăng nhập";delete submit.dataset.originalText;}
  }
});
async function routeUser() {
  if(!user?.id){view("loginView");fail("loginError","Phiên đăng nhập chưa có thông tin tài khoản. Vui lòng đăng nhập lại.");return;}
  let data,error;
  try{
    const result=await db.from("profiles").select("user_id,username,display_name,phone,address,para,blood_group,medical_history,pre_pregnancy_weight_kg,height_cm,ultrasound_abnormalities,due_date,date_of_birth").eq("user_id",user.id).maybeSingle();
    data=result.data;error=result.error;
  }catch(err){error=err;}
  if(error){
    console.error("Profile lookup after login failed",error);
    view("loginView");
    fail("loginError","Đăng nhập đã được xác thực nhưng chưa tải được hồ sơ. Phiên đăng nhập được giữ lại; hãy tải lại trang hoặc liên hệ quản trị viên.");
    return;
  }
  if(!data){
    view("loginView");
    fail("loginError","Tài khoản đã xác thực nhưng chưa có hồ sơ bệnh nhân tương ứng. Phiên đăng nhập được giữ lại; vui lòng liên hệ quản trị viên.");
    return;
  }
  profile=data;
  try{
    if(user.app_metadata?.role==="admin"){
      view("adminView");
      await loadPatients(); // Load the admin patient directory first; secondary queues load only when opened.
    }else{
      view("patientView");
      await Promise.all([loadPatient(),loadPatientQaThreads(false)]);
      // Keep the installed PWA URL/scope unchanged; render the new patient app inside this route.
      const patientAppFrame=document.getElementById("patientAppFrame");
      if(patientAppFrame){
        document.body.classList.add("patient-app-mode");
        patientAppFrame.addEventListener("error",()=>{
          document.body.classList.remove("patient-app-mode");
          console.error("Không tải được ứng dụng bệnh nhân mới; giữ nguyên cổng bệnh nhân hiện tại.");
        },{once:true});
      }
      window.dispatchEvent(new CustomEvent("bs-hung-patient-authenticated",{detail:{userId:user.id}}));
    }
  }catch(err){
    console.error("Portal post-login data loading failed",err);
    toast("Đã đăng nhập, nhưng một số dữ liệu chưa tải được. Vui lòng tải lại trang.");
  }
}
async function loadWeeklyClinicSchedule(){
 const panel=$("weeklyPatientSchedulePanel"),img=$("patientWeeklyScheduleImage"),imgLink=$("patientScheduleImageLink");
 if(!panel||!img||!imgLink)return;
 panel.hidden=false;imgLink.hidden=false;
 imgLink.href="https://bslenamhung.github.io/#weeklyScheduleWrap";
 try{
  let data=null;
  try{
   const response=await fetch("https://tufzlxfrtdhestbemcly.supabase.co/rest/v1/site_content_public?id=eq.1&select=content",{cache:"no-store",headers:{apikey:"sb_publishable_gsKYsz40vs6iyWqkb6zyqg_OwoM8k87",Authorization:"Bearer sb_publishable_gsKYsz40vs6iyWqkb6zyqg_OwoM8k87"}});
   if(response.ok){const rows=await response.json();data=rows?.[0]?.content||null;}
  }catch(publicContentError){console.warn("Không đọc được lịch từ dữ liệu website mới nhất; thử bản dự phòng.",publicContentError);}
  if(!data){
   const fallback=await fetch("../data.json",{cache:"no-store"});
   if(!fallback.ok)throw new Error("Không tải được ảnh lịch phòng khám");
   data=await fallback.json();
  }
  const clinic=data?.clinic||{};
  const src=typeof clinic.weeklyScheduleImage==="string"?clinic.weeklyScheduleImage.trim():"";
  if(!src){
   img.removeAttribute("src");
   img.alt="Chưa có ảnh lịch khám tuần này. Nhấn để xem lịch trên website phòng khám.";
   return;
  }
  img.alt="Ảnh lịch khám hàng tuần của Phòng khám chuyên khoa Phụ sản BS Hùng";
  img.onerror=()=>{panel.hidden=false;imgLink.hidden=false;img.alt="Không tải được ảnh lịch khám. Nhấn để xem trên website phòng khám.";};
  img.src=src;
 }catch(error){
  panel.hidden=false;imgLink.hidden=false;
  img.alt="Không tải được ảnh lịch khám. Nhấn để xem trên website phòng khám.";
  console.error("Không tải được ảnh lịch khám tuần này:",error);
 }
}
async function renderFollowUpReminder(patientRecords) {
 const card=$("patientFollowUpReminder"), dateEl=$("followUpReminderDate"), messageEl=$("followUpReminderMessage"), button=$("acknowledgeFollowUpReminder");
 if(!card||!dateEl||!messageEl||!button)return;
 card.hidden=true;
 const today=todayLocal();
 const todayMs=Date.parse(today+"T00:00:00Z");
 const candidates=[...new Set((patientRecords||[]).map(r=>r.follow_up_date).filter(d=>{
  if(!d)return false;
  const age=Math.round((todayMs-Date.parse(d+"T00:00:00Z"))/86400000);
  return age>=0&&age<=7;
 }))].sort((a,b)=>a.localeCompare(b));
 if(!candidates.length)return;
 const {data:acknowledged,error}=await db.from("patient_follow_up_reminder_acknowledgements")
  .select("follow_up_date").eq("patient_user_id",user.id).in("follow_up_date",candidates);
 if(error){console.error("Không tải được trạng thái nhắc tái khám:",error);return;}
 const seen=new Set((acknowledged||[]).map(x=>x.follow_up_date));
 const nextDate=candidates.find(d=>!seen.has(d));
 if(!nextDate)return;
 dateEl.textContent=dateVi(nextDate);
 messageEl.textContent="Hôm nay là ngày hẹn hoặc đã qua ngày hẹn không quá 7 ngày. Vui lòng liên hệ phòng khám nếu bạn chưa tái khám hoặc cần đổi lịch.";
 card.hidden=false;
 button.onclick=async()=>{
  button.disabled=true;
  const oldText=button.textContent;
  button.textContent="Đang lưu…";
  const {error:saveError}=await db.from("patient_follow_up_reminder_acknowledgements")
   .insert({patient_user_id:user.id,follow_up_date:nextDate});
  if(saveError&&saveError.code!=="23505"){
   console.error("Không lưu được xác nhận đã xem nhắc tái khám:",saveError);
   button.disabled=false;button.textContent=oldText;
   toast("Chưa lưu được trạng thái đã xem. Vui lòng thử lại.");
   return;
  }
  await renderFollowUpReminder(patientRecords);
 };
}

function pregnancyWeightGainGuidance(bmi,gaWeeks) {
 if(!bmi||!Number.isFinite(gaWeeks)||gaWeeks<1||gaWeeks>42)return null;
 let category, total, weekly;
 if(bmi.value<18.5){category="thiếu cân";total=[12.5,18];weekly=[0.44,0.58];}
 else if(bmi.value<25){category="BMI bình thường theo ngưỡng dùng cho khuyến cáo tăng cân";total=[11.5,16];weekly=[0.40,0.50];}
 else if(bmi.value<30){category="thừa cân";total=[7,11.5];weekly=[0.23,0.33];}
 else {category="béo phì";total=[5,9];weekly=[0.17,0.27];}
 const elapsed=Math.max(0,gaWeeks-13);
 const current=[0.5+weekly[0]*elapsed,2+weekly[1]*elapsed];
 return {category,total,weekly,current,gaWeeks};
}
const kgText=n=>Number(n).toLocaleString("vi-VN",{minimumFractionDigits:1,maximumFractionDigits:1})+" kg";
function maternalDateToISO(value){
 const raw=String(value||"").trim(),m=/^(\d{2})\/(\d{2})\/(\d{4})$/.exec(raw);
 if(!m)return "";
 const day=Number(m[1]),month=Number(m[2]),year=Number(m[3]),d=new Date(Date.UTC(year,month-1,day));
 return year>=1900&&year<=2100&&d.getUTCFullYear()===year&&d.getUTCMonth()===month-1&&d.getUTCDate()===day?year+"-"+String(month).padStart(2,"0")+"-"+String(day).padStart(2,"0"):"";
}
function maternalISOToDate(value){return /^\d{4}-\d{2}-\d{2}$/.test(String(value||""))?value.slice(8,10)+"/"+value.slice(5,7)+"/"+value.slice(0,4):"";}

async function loadMaternalWeightEntries() {
 const dateInput=$("maternalWeightDate"),typeInput=$("maternalPregnancyType");
 if(dateInput&&!dateInput.value)dateInput.value=maternalISOToDate(todayLocal());
 const {data,error}=await db.from("patient_weight_entries").select("id,measured_on,weight_kg,pregnancy_type").eq("patient_user_id",user.id).order("measured_on",{ascending:false});
 if(error){console.error("Không tải được lịch sử cân nặng của mẹ:",error);fail("maternalWeightMessage","Chưa tải được lịch sử cân nặng. Vui lòng tải lại trang.");return;}
 const entries=data||[],today=todayLocal();
 const latest=entries[0];
 $("maternalWeightDate").value=maternalISOToDate(today);
 $("maternalWeightKg").value=latest&&latest.measured_on===today?String(latest.weight_kg):"";
 $("maternalPregnancyType").value=latest?.pregnancy_type||"singleton";
 renderMaternalWeightAdvice(entries);
 const body=$("maternalWeightRows");body.replaceChildren();
 entries.forEach(entry=>{
  const tr=document.createElement("tr");
  const g=profile?.due_date?gestationAt(profile.due_date,entry.measured_on):null;
  const gain=Number(entry.weight_kg)-Number(profile?.pre_pregnancy_weight_kg);
  const vals=[dateVi(entry.measured_on),kgText(entry.weight_kg),Number.isFinite(gain)&&profile?.pre_pregnancy_weight_kg!=null?((gain>0?"+":"")+kgText(gain)):"Chưa đủ dữ liệu",entry.pregnancy_type==="multiple"?"Song thai / đa thai":"Đơn thai"];
  vals.forEach(v=>{const td=document.createElement("td");td.textContent=v;tr.append(td);});
  const actionCell=document.createElement("td");
  const deleteButton=document.createElement("button");
  deleteButton.type="button";deleteButton.className="dangerButton maternalWeightDeleteButton";deleteButton.textContent="Xóa";deleteButton.setAttribute("aria-label","Xóa cân nặng ngày "+dateVi(entry.measured_on));
  deleteButton.addEventListener("click",async()=>{
   if(!confirm("Bạn có chắc muốn xóa lần cân nặng ngày "+dateVi(entry.measured_on)+" ("+kgText(entry.weight_kg)+")? Dữ liệu đã xóa không thể khôi phục."))return;
   deleteButton.disabled=true;deleteButton.textContent="Đang xóa…";
   const {error}=await db.from("patient_weight_entries").delete().eq("id",entry.id).eq("patient_user_id",user.id);
   if(error){console.error("Không xóa được lịch sử cân nặng:",error);deleteButton.disabled=false;deleteButton.textContent="Xóa";fail("maternalWeightMessage","Chưa xóa được lần cân này. Vui lòng thử lại.");return;}
   fail("maternalWeightMessage","Đã xóa lần cân ngày "+dateVi(entry.measured_on)+".");
   await loadMaternalWeightEntries();
  });
  actionCell.append(deleteButton);tr.append(actionCell);body.append(tr);
 });
 if(!entries.length){const tr=document.createElement("tr"),td=document.createElement("td");td.colSpan=5;td.textContent="Chưa có dữ liệu cân nặng của mẹ.";tr.append(td);body.append(tr);}
}
function renderMaternalWeightAdvice(entries=[]) {
 const box=$("maternalWeightAdvice");if(!box)return;
 box.replaceChildren();
 const heading=document.createElement("h3");heading.textContent="Tư vấn tăng cân";box.append(heading);
 const weight=Number($("maternalWeightKg").value),date=maternalDateToISO($("maternalWeightDate").value)||todayLocal(),type=$("maternalPregnancyType").value;
 const prep=Number(profile?.pre_pregnancy_weight_kg),bmi=prePregnancyBmi(profile?.pre_pregnancy_weight_kg,profile?.height_cm);
 const g=profile?.due_date?gestationAt(profile.due_date,date):null;
 const p=text=>{const el=document.createElement("p");el.textContent=text;box.append(el);return el;};
 if(!Number.isFinite(weight)||weight<20||weight>300){p("Nhập cân nặng hiện tại từ 20 đến 300 kg để xem tư vấn.");return;}
 if(profile?.pre_pregnancy_weight_kg==null||profile?.height_cm==null||!bmi){p("Hồ sơ chưa có đủ cân nặng trước mang thai và chiều cao. Hãy liên hệ phòng khám để cập nhật BMI ban đầu; cân nặng đã nhập vẫn có thể được lưu.");return;}
 if(!g||g.invalid){p("Chưa tính được tuổi thai cho ngày cân này. Vui lòng kiểm tra ngày dự sinh trong hồ sơ với phòng khám.");return;}
 const gained=weight-prep;
 const line=document.createElement("p");line.innerHTML="BMI trước mang thai: <strong>"+bmi.value.toLocaleString("vi-VN",{minimumFractionDigits:1,maximumFractionDigits:1})+"</strong> · Tăng cân từ đầu thai kỳ: <strong>"+(gained>=0?"+":"")+kgText(gained)+"</strong>.";box.append(line);
 p("Tuổi thai tại ngày cân: "+g.weeks+" tuần "+g.days+" ngày.");
 if(type==="multiple"){p("Bạn chọn song thai/đa thai. Không áp dụng mức tăng cân đơn thai bên dưới; mục tiêu tăng cân cần được bác sĩ xác định riêng theo loại thai và tình trạng mẹ, thai.");return;}
 const guidance=pregnancyWeightGainGuidance(bmi,g.weeks);
 p("Nhóm BMI dùng cho khuyến cáo tăng cân: "+guidance.category+".");
 p("Mục tiêu tham khảo cho cả thai kỳ đơn thai: tăng khoảng "+kgText(guidance.total[0])+"–"+kgText(guidance.total[1])+".");
 const min=guidance.current[0],max=guidance.current[1];
 p("Ước tính tăng cân tích lũy tham khảo đến "+g.weeks+" tuần: khoảng "+kgText(min)+"–"+kgText(max)+". Đây là khoảng ước tính theo tốc độ trung bình từ tam cá nguyệt II, không phải ngưỡng chẩn đoán.");
 if(gained<min-0.5)p("Nhận xét tham khảo: mức tăng hiện tại thấp hơn khoảng ước tính. Hãy trao đổi với bác sĩ khi khám; không tự ép tăng cân hoặc thay đổi chế độ ăn quá mức.");
 else if(gained>max+0.5)p("Nhận xét tham khảo: mức tăng hiện tại cao hơn khoảng ước tính. Cân nhắc trao đổi với bác sĩ để đánh giá xu hướng cân nặng và phù, không tự ăn kiêng khi mang thai.");
 else p("Nhận xét tham khảo: mức tăng hiện tại nằm trong khoảng ước tính. Tiếp tục theo dõi xu hướng cân nặng và khám thai định kỳ.");
 p("Khuyến cáo này áp dụng cho thai kỳ đơn thai và là công cụ tham khảo; cần cá thể hóa theo tình trạng sức khỏe và đánh giá lâm sàng.");
}
$("maternalWeightKg")?.addEventListener("input",()=>renderMaternalWeightAdvice());
$("maternalWeightDate")?.addEventListener("change",()=>renderMaternalWeightAdvice());
$("maternalPregnancyType")?.addEventListener("change",()=>renderMaternalWeightAdvice());
$("maternalWeightForm")?.addEventListener("submit",async e=>{
 e.preventDefault();fail("maternalWeightMessage","");
 const weight=Number($("maternalWeightKg").value),dateRaw=$("maternalWeightDate").value.trim(),measured_on=dateRaw?maternalDateToISO(dateRaw):todayLocal(),pregnancy_type=$("maternalPregnancyType").value;
 if(dateRaw&&!measured_on){fail("maternalWeightMessage","Ngày cân không hợp lệ. Vui lòng nhập theo dd/mm/yyyy.");return;}
 if(!Number.isFinite(weight)||weight<20||weight>300){fail("maternalWeightMessage","Cân nặng phải từ 20 đến 300 kg.");return;}
 if(measured_on>todayLocal()){fail("maternalWeightMessage","Ngày cân không thể ở tương lai.");return;}
 const button=$("saveMaternalWeight");button.disabled=true;const old=button.textContent;button.textContent="Đang lưu…";
 const {error}=await db.from("patient_weight_entries").upsert({patient_user_id:user.id,measured_on,weight_kg:weight,pregnancy_type,updated_at:new Date().toISOString()},{onConflict:"patient_user_id,measured_on"});
 button.disabled=false;button.textContent=old;
 if(error){console.error("Không lưu được cân nặng:",error);fail("maternalWeightMessage","Chưa lưu được cân nặng. Vui lòng thử lại.");return;}
 fail("maternalWeightMessage","Đã lưu cân nặng ngày "+dateVi(measured_on)+". Tư vấn đã được cập nhật.");
 await loadMaternalWeightEntries();
});

async function loadPatientBodyMetrics(){
 const heightValue=$("patientHeightCm"),weightValue=$("patientCurrentWeightKg"),bmiValue=$("patientCurrentBMI"),category=$("patientCurrentBMICategory"),message=$("patientBodyMetricsMessage");
 if(!heightValue||!weightValue||!bmiValue||!category||!message)return;
 message.textContent="Đang tải thông tin thể trạng…";
 const {data,error}=await db.from("patient_body_metrics").select("height_cm,current_weight_kg,updated_at").eq("user_id",user.id).maybeSingle();
 if(error){
  console.error("Không tải được thông tin thể trạng:",error);
  message.textContent="Chưa tải được thông tin thể trạng. Vui lòng thử lại sau.";
  return;
 }
 const h=Number(data?.height_cm),w=Number(data?.current_weight_kg);
 heightValue.textContent=Number.isFinite(h)&&h>0?h.toLocaleString("vi-VN",{maximumFractionDigits:1}):"Chưa cập nhật";
 weightValue.textContent=Number.isFinite(w)&&w>0?w.toLocaleString("vi-VN",{maximumFractionDigits:1}):"Chưa cập nhật";
 if(!Number.isFinite(h)||h<=0||!Number.isFinite(w)||w<=0){
  bmiValue.textContent="Chưa đủ dữ liệu";
  category.textContent="Chờ bác sĩ cập nhật chiều cao và cân nặng";
 }else{
  const bmi=w/Math.pow(h/100,2);
  const kind=bmi<18.5?"Thiếu cân":bmi<23?"Bình thường":bmi<25?"Thừa cân":"Béo phì";
  bmiValue.textContent=bmi.toLocaleString("vi-VN",{minimumFractionDigits:1,maximumFractionDigits:1})+" kg/m²";
  category.textContent=kind+" · Ngưỡng tham khảo cho người trưởng thành châu Á";
 }
 message.textContent=data?.updated_at?"Cập nhật lần cuối: "+new Date(data.updated_at).toLocaleDateString("vi-VN"):"Bác sĩ chưa cập nhật thông tin thể trạng.";
}

async function loadPatient() {
  // Tải phần thiết yếu trước: hồ sơ bệnh nhân và giao diện chính.
  loadWeeklyClinicSchedule().catch(error=>console.error("Không tải được lịch khám tuần này:",error));
  const greetingSource = String(profile.display_name || profile.username || "").trim();
  const greetingFirstName = greetingSource ? greetingSource.split(/\s+/).pop().toLocaleLowerCase("vi-VN") : "";
  $("patientName").textContent = greetingFirstName ? greetingFirstName.charAt(0).toLocaleUpperCase("vi-VN") + greetingFirstName.slice(1) : "";
  $("patientProfileName").textContent = profile.display_name || "Chưa cập nhật";
  $("patientProfileDob").textContent = profile.date_of_birth ? dateVi(profile.date_of_birth) : "Chưa cập nhật";
  window.bsHungPatientProfile = { dateOfBirth: profile.date_of_birth || null, dueDate: profile.due_date || null, displayName: profile.display_name || "", userId: user.id };
  try {
    const {data:parentDates,error:parentDatesError}=await db.from("patient_parent_birth_dates").select("mother_date_of_birth,father_date_of_birth").eq("user_id",user.id).maybeSingle();
    if(parentDatesError)throw parentDatesError;
    window.bsHungParentBirthDates={motherDateOfBirth:parentDates?.mother_date_of_birth||profile.date_of_birth||null,fatherDateOfBirth:parentDates?.father_date_of_birth||null};
  } catch(parentDatesError) {
    console.warn("Không tải được ngày sinh bố mẹ:",parentDatesError);
    window.bsHungParentBirthDates={motherDateOfBirth:profile.date_of_birth||null,fatherDateOfBirth:null};
  }
  window.dispatchEvent(new CustomEvent("bs-hung-patient-profile-ready", { detail: window.bsHungPatientProfile }));
  await loadPatientBodyMetrics();
  $("patientProfileUsername").textContent = profile.username || "—";
  $("patientProfilePhone").textContent = profile.phone || "Chưa cập nhật";
  $("patientProfileAddress").textContent = profile.address || "Chưa cập nhật";
  $("patientProfilePara").textContent = profile.para || "Chưa cập nhật";
  $("patientProfileBloodGroup").textContent = profile.blood_group || "Chưa cập nhật";
  $("patientProfileHistory").textContent = profile.medical_history || "Chưa cập nhật";
  $("patientProfilePreWeight").textContent = profile.pre_pregnancy_weight_kg != null ? String(profile.pre_pregnancy_weight_kg).replace(".", ",") + " kg" : "Chưa cập nhật";
  $("patientProfileHeight").textContent = profile.height_cm != null ? String(profile.height_cm).replace(".", ",") + " cm" : "Chưa cập nhật";
  const patientBmi=prePregnancyBmi(profile.pre_pregnancy_weight_kg,profile.height_cm);
  $("patientProfileBMI").textContent=patientBmi?patientBmi.text:"Chưa đủ dữ liệu cân nặng và chiều cao trước mang thai";
  $("patientProfileUltrasoundAbnormalities").textContent = profile.ultrasound_abnormalities || "Chưa cập nhật";
  $("patientProfileDueDate").textContent = profile.due_date ? dateVi(profile.due_date) : "Chưa cập nhật";
  const profileGestation = profile.due_date ? gestationText(gestationAt(profile.due_date,todayLocal())) : "Chưa cập nhật";
  $("patientProfileGestation").textContent = profileGestation;
  const compactGestation = $("patientProfileGestationCompact"); if (compactGestation) compactGestation.textContent = profileGestation;
  $("lastVisit").textContent = "Mở mục theo dõi để tải dữ liệu";
  $("lastGa").textContent = "—";
  $("lastWeight").textContent = "—";
  $("visitCount").textContent = "—";
  $("patientNextFollowUp").textContent = "Mở mục Lịch khám thai để tải lịch sử và lịch hẹn.";
}
let pregnancyRecordsLoaded=false, patientTestsLoaded=false, maternalWeightsLoaded=false;
async function loadPregnancyRecords(){
 if(pregnancyRecordsLoaded){return records;}
 const {data,error}=await db.from("fetal_weight_records").select("scan_date,follow_up_date,ga_weeks,ga_days,efw_grams,note").eq("patient_user_id",user.id).order("scan_date");
 if(error){toast("Không tải được lịch sử khám.");throw error;}
 records=data||[];pregnancyRecordsLoaded=true;
 const today=todayLocal(),future=records.filter(r=>r.follow_up_date&&r.follow_up_date>=today).sort((a,b)=>a.follow_up_date.localeCompare(b.follow_up_date));
 const next=future[0],followEl=$("patientNextFollowUp");
 followEl.textContent=next?dateVi(next.follow_up_date)+(future.length>1?" (ngày hẹn gần nhất)":""):"Chưa có lịch hẹn tái khám được cập nhật.";
 followEl.classList.toggle("hasFollowUp",!!next);
 const latest=[...records].sort((a,b)=>b.scan_date.localeCompare(a.scan_date))[0];
 $("lastVisit").textContent=latest?dateVi(latest.scan_date):"—";
 $("lastGa").textContent=latest?ga(latest):"Chưa có dữ liệu";
 $("lastWeight").textContent=latest?(latest.efw_grams==null?"Chưa nhập EFW":fmt(latest.efw_grams)+" g"):"—";
 $("visitCount").textContent=records.length;
 const body=$("patientRows");body.replaceChildren();
 [...records].sort((a,b)=>b.scan_date.localeCompare(a.scan_date)).forEach(r=>{
  const tr=document.createElement("tr");
  [dateVi(r.scan_date),r.efw_grams==null?"Chưa nhập cân nặng":fmt(r.efw_grams)+" g"].forEach(v=>{const td=document.createElement("td");td.textContent=v;tr.append(td);});
  body.append(tr);
 });
 drawChart(records);
 renderFollowUpReminder(records).catch(error=>console.error("Không tải được nhắc tái khám:",error));
 return records;
}
async function loadPatientTests(){
 if(patientTestsLoaded)return;
 const {data,error}=await db.from("patient_test_records").select("id,test_date").eq("patient_user_id",user.id).order("test_date",{ascending:false});
 if(error){toast("Không tải được phiếu xét nghiệm.");throw error;}
 let files=[];
 try{files=await attachmentsFor((data||[]).map(t=>t.id));}catch(error){console.error("Không tải được tệp xét nghiệm:",error);toast("Không tải được tệp xét nghiệm.");}
 renderPatientFiles(data||[],files);$("patientTestsEmpty").hidden=files.length>0;patientTestsLoaded=true;
}
window.addEventListener("pregnancy-feature-open",async event=>{
 if(!user||user.app_metadata?.role==="admin")return;
 const key=event.detail?.key;
 try{
  if(key==="fetal"){await Promise.all([loadPregnancyRecords(),loadPatientTests()]);}
  else if(key==="maternal"&&!maternalWeightsLoaded){await loadMaternalWeightEntries();maternalWeightsLoaded=true;}
  else if(key==="visits"){await loadPregnancyRecords();}
 }catch(error){console.error("Không tải được dữ liệu mục theo dõi:",error);}
});
window.addEventListener("patient-open-personal",async()=>{
 if(!user||user.app_metadata?.role==="admin")return;
 const view=document.getElementById("patientView");
 const extra=document.getElementById("patientPersonalExtra");
 const pregnancyPanel=document.getElementById("patientPersonalPregnancy");
 const testsPanel=document.getElementById("patientPersonalTests");
 const postpartumPanel=document.getElementById("patientPersonalPostpartum");
 const postpartumFrame=document.getElementById("patientPersonalPostpartumFrame");
 if(!view||!extra||!pregnancyPanel||!testsPanel||!postpartumPanel||!postpartumFrame)return;
 view.classList.remove("patient-personal-pregnancy");
 pregnancyPanel.hidden=true;testsPanel.hidden=true;postpartumPanel.hidden=true;
 extra.hidden=false;
 try{
  const {data:birth,error:birthError}=await db.from("patient_postpartum_profiles")
   .select("patient_user_id,status,birth_date").eq("patient_user_id",user.id).maybeSingle();
  if(birthError)throw birthError;
  if(birth&&birth.status==="confirmed"){
   postpartumPanel.hidden=false;
   if(postpartumFrame.getAttribute("src")==="about:blank"){
    postpartumFrame.src="postpartum.html?embed=patient&personal=1&v=20261211";
   }
   const revealBaby=()=>{
    try{
     const doc=postpartumFrame.contentDocument;if(!doc)return;
     const grid=doc.querySelector(".postpartumFeatureGrid");
     const compact=doc.querySelector(".postpartumCompactProfile");
     const babyCard=doc.querySelector('.postpartumFeatureCard[data-tab="babyArea"]');
     const baby=doc.getElementById("babyArea");
     if(baby&&baby.hidden&&babyCard)babyCard.click();
     if(grid)grid.hidden=true;if(compact)compact.hidden=true;
     ["vaccineArea","motherArea","contraceptionArea"].forEach(id=>{const el=doc.getElementById(id);if(el)el.hidden=true;});
     if(baby)baby.hidden=false;
     const resize=()=>{
      try{
       const doc=postpartumFrame.contentDocument;if(!doc)return;
       const height=Math.max(doc.body.scrollHeight,doc.documentElement.scrollHeight,500);
       postpartumFrame.style.height=(height+24)+"px";
      }catch(e){}
     };
     resize();
     if(!postpartumFrame.dataset.autoHeight){
      postpartumFrame.dataset.autoHeight="1";
      const doc=postpartumFrame.contentDocument;
      if(doc&&doc.documentElement&&"ResizeObserver" in window){
       const observer=new ResizeObserver(resize);observer.observe(doc.documentElement);
       postpartumFrame._personalResizeObserver=observer;
      }
      setTimeout(resize,300);setTimeout(resize,1000);setTimeout(resize,2200);
     }
    }catch(e){console.warn("Không thể mở khu vực theo dõi em bé:",e);}
   };
   postpartumFrame.addEventListener("load",revealBaby,{once:true});
   if(postpartumFrame.contentDocument?.readyState==="complete")revealBaby();
   return;
  }
  const due=profile?.due_date;
  const g=due?gestationAt(due,todayLocal()):null;
  if(due&&g&&!g.invalid&&g.weeks>=1&&g.weeks<=42){
   view.classList.add("patient-personal-pregnancy");
   const tracking=document.getElementById("pregnancyTracking");if(tracking)tracking.hidden=false;
   pregnancyPanel.hidden=false;
   await Promise.all([loadPregnancyRecords(),loadPatientTests()]);
  }else{
   testsPanel.hidden=false;
   await loadPatientTests();
   const source=document.getElementById("patientTestGallery");
   const target=document.getElementById("patientPersonalTestsContent");
   const empty=document.getElementById("patientPersonalTestsEmpty");
   if(source&&target){target.replaceChildren(...Array.from(source.children).map(node=>node.cloneNode(true)));}
   if(empty)empty.hidden=!!(source&&source.children.length);
  }
 }catch(error){
  console.error("Không tải được hồ sơ cá nhân:",error);
  testsPanel.hidden=false;
  try{await loadPatientTests();}catch(_){}
 }
});
function normalizePatientSearch(value) {
 return String(value||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d").replace(/Đ/g,"D").toLowerCase().trim();
}
function renderPatientOptions() {
 const select=$("patientSelect"), query=normalizePatientSearch($("patientSearch").value);
 const terms=query.split(/\s+/).filter(Boolean);
 const baseDirectory=staleObstetricFilterIds
  ? patientDirectory.filter(p=>staleObstetricFilterIds.has(p.user_id))
  : patientDirectory;
 const filtered=baseDirectory.filter(p=>{
  const haystack=normalizePatientSearch([p.username,p.display_name,p.phone].filter(Boolean).join(" "));
  return terms.every(term=>haystack.includes(term));
 }).sort((a,b)=>new Date(b.created_at||0)-new Date(a.created_at||0));
 const selected=patientDirectory.find(p=>p.user_id===selectedPatient);
 select.replaceChildren();
 select.add(new Option("— Chọn bệnh nhân —",""));
 if(selected && !filtered.some(p=>p.user_id===selected.user_id)) select.add(new Option("Đang chọn: "+(selected.display_name||selected.username)+" ("+selected.username+")",selected.user_id));
 filtered.forEach(p=>{
  const label=(p.display_name||p.username)+" · "+p.username+(p.phone?" · "+p.phone:"");
  select.add(new Option(label,p.user_id));
 });
 select.value=selectedPatient||"";
 $("patientSearchCount").textContent=staleObstetricFilterIds
  ? (query
    ? "Tìm thấy "+filtered.length+" / "+baseDirectory.length+" bệnh nhân chưa cập nhật trong nhóm theo dõi sản khoa."
    : "Đang lọc "+baseDirectory.length+" bệnh nhân sản khoa quá 7 ngày chưa cập nhật. Xóa bộ lọc bằng cách bấm lại mục Theo dõi sản khoa.")
  : (query
    ? "Tìm thấy "+filtered.length+" / "+patientDirectory.length+" bệnh nhân. Tên đăng nhập phù hợp được tìm cả khi chỉ nhập một phần; kết quả xếp từ tài khoản tạo gần nhất."
    : "Có "+patientDirectory.length+" bệnh nhân. Gõ không dấu cũng tìm được.");
 if(query && filtered.length===0) $("patientSearchCount").textContent="Không tìm thấy bệnh nhân phù hợp. Thử họ tên không dấu, tên đăng nhập hoặc số điện thoại.";
}
function setAdminPatientCount(mode, counts){
 const label=$("adminPatientCountLabel"),value=$("adminPatientCountValue"),note=$("adminPatientCountNote");
 if(!label||!value||!note)return;
 const configs={
  pregnancy:["Số bệnh nhân đang theo dõi thai kỳ",counts.pregnancy,"Hồ sơ có ngày dự sinh và chưa xác nhận sinh."],
  obstetric:["Số bệnh nhân đang theo dõi sản khoa",counts.obstetric,"Thai từ 37 tuần, trong 3 tuần trước ngày dự sinh hoặc đã quá ngày dự sinh; chưa xác nhận sinh."],
  postpartum:["Số bệnh nhân đang theo dõi sau sinh",counts.postpartum,"Hồ sơ đã khai báo ngày sinh của bé, gồm hồ sơ chờ bác sĩ xác nhận."]
 };
 const item=configs[mode]||configs.pregnancy;
 label.textContent=item[0];value.textContent=String(item[1]);note.textContent=item[2];
}
let adminPatientCounts={pregnancy:0,obstetric:0,postpartum:0};
let stalePregnancyPatients=[];
let staleObstetricPatients=[];
let staleObstetricFilterIds=null;

function renderStalePregnancyPatients(){
 const list=$("stalePregnancyPatientList"),status=$("stalePregnancyPanelStatus");
 if(!list||!status)return;
 list.replaceChildren();
 const patients=stalePregnancyPatients||[];
 status.textContent="Có "+patients.length+" bệnh nhân đang mang thai quá 4 tuần chưa có số liệu cân nặng thai nhi mới.";
 if(!patients.length){const empty=document.createElement("p");empty.className="muted";empty.textContent="Hiện chưa tìm thấy bệnh nhân thuộc nhóm theo dõi sản khoa quá 7 ngày chưa nhập số liệu. Danh sách chỉ tính hồ sơ đang có ngày dự sinh, chưa xác nhận sinh và có ngày cập nhật gần nhất quá 7 ngày.";list.append(empty);return;}
 patients.forEach(p=>{
  const card=document.createElement("article");card.className="stalePregnancyPatient";
  const details=document.createElement("div");details.className="stalePregnancyPatientDetails";
  const name=document.createElement("strong");name.textContent=p.display_name||p.username||"Chưa có họ tên";
  const account=document.createElement("span");account.textContent="Tài khoản: "+(p.username||"Chưa cập nhật");
  const phone=document.createElement("span");phone.textContent="Điện thoại: "+(p.phone||"Chưa cập nhật");
  const last=document.createElement("span");last.textContent=p.neverMeasured?"Chưa từng nhập số liệu cân nặng thai nhi":"Ngày nhập số liệu gần nhất: "+(p.latestVisitDate?dateVi(p.latestVisitDate):"Chưa cập nhật");
  const age=document.createElement("span");age.className="stalePregnancyAge";age.textContent="Đã "+p.daysSince+" ngày chưa cập nhật";
  details.append(name,account,phone,last,age);
  const open=document.createElement("button");open.type="button";open.className="primary";open.textContent="Mở hồ sơ";
  open.addEventListener("click",async()=>{
   showAdminView("pregnancy");
   $("patientSearch").value=p.username||p.display_name||"";
   renderPatientOptions();
   $("patientSelect").value=p.user_id;
   await loadSelectedPatient();
   await refreshRecordGestation();
   $("adminPatientProfile").scrollIntoView({behavior:"smooth",block:"center"});
  });
  card.append(details,open);list.append(card);
 });
}
$("stalePregnancyAlert")?.addEventListener("click",()=>{
 showAdminView("pregnancy");
 const panel=$("stalePregnancyPanel");panel.hidden=false;
 renderStalePregnancyPatients();
 panel.scrollIntoView({behavior:"smooth",block:"start"});
});
$("closeStalePregnancyPanel")?.addEventListener("click",()=>{$("stalePregnancyPanel").hidden=true;});
function renderStaleObstetricPatients(){
 const list=$("staleObstetricPatientList"),status=$("staleObstetricPanelStatus");
 if(!list||!status)return;
 list.replaceChildren();
 const patients=staleObstetricPatients||[];
 status.textContent="Có "+patients.length+" bệnh nhân thuộc danh sách theo dõi sản khoa đã quá 7 ngày chưa có số liệu cân nặng thai nhi mới.";
 if(!patients.length){const empty=document.createElement("p");empty.className="muted";empty.textContent="Hiện không có bệnh nhân nào cần cảnh báo.";list.append(empty);return;}
 patients.forEach(p=>{
  const card=document.createElement("article");card.className="stalePregnancyPatient";
  const details=document.createElement("div");details.className="stalePregnancyPatientDetails";
  const name=document.createElement("strong");name.textContent=p.display_name||p.username||"Chưa có họ tên";
  const account=document.createElement("span");account.textContent="Tài khoản: "+(p.username||"Chưa cập nhật");
  const phone=document.createElement("span");phone.textContent="Điện thoại: "+(p.phone||"Chưa cập nhật");
  const last=document.createElement("span");last.textContent=p.neverMeasured?"Chưa từng nhập số liệu cân nặng thai nhi":"Ngày nhập số liệu gần nhất: "+(p.latestVisitDate?dateVi(p.latestVisitDate):"Chưa cập nhật");
  const age=document.createElement("span");age.className="stalePregnancyAge";age.textContent="Đã "+p.daysSince+" ngày chưa cập nhật";
  details.append(name,account,phone,last,age);
  const open=document.createElement("button");open.type="button";open.className="primary";open.textContent="Mở hồ sơ";
  open.addEventListener("click",async()=>{
   showAdminView("pregnancy");
   $("patientSearch").value=p.username||p.display_name||"";
   renderPatientOptions();$("patientSelect").value=p.user_id;
   await loadSelectedPatient();await refreshRecordGestation();
   $("adminPatientProfile").scrollIntoView({behavior:"smooth",block:"center"});
  });
  card.append(details,open);list.append(card);
 });
}
$("staleObstetricAlert")?.addEventListener("click",async(e)=>{
 e.preventDefault();
 e.stopPropagation();
 const panel=$("staleObstetricPanel");
 if(!panel)return;
 staleObstetricFilterIds=null;
 showAdminView("obstetric");
 panel.hidden=false;
 renderStaleObstetricPatients();
 panel.scrollIntoView({behavior:"smooth",block:"start"});
 // Refresh the overdue list so the bell always opens the current patient list.
 try{
  await loadPatients();
  renderStaleObstetricPatients();
 }catch(error){
  console.error("Không tải được danh sách bệnh nhân sản khoa quá hạn:",error);
  const status=$("staleObstetricPanelStatus");
  if(status)status.textContent="Không tải được danh sách mới nhất. Vui lòng bấm Làm mới trang quản trị.";
 }
});
$("closeStaleObstetricPanel")?.addEventListener("click",()=>{$("staleObstetricPanel").hidden=true;});


async function refreshAdminPatientCounts(){
 if(user?.app_metadata?.role!=="admin")return;
 const today=todayLocal();
 const [followupResult,postpartumResult]=await Promise.all([
  db.from("patient_due_date_followups").select("patient_user_id,birth_status"),
  db.from("patient_postpartum_profiles").select("patient_user_id")
 ]);
 // A failure in one auxiliary table must not leave all dashboard counters at "—".
 const followups=followupResult.data||[];
 const birthMap=new Map(followups.map(r=>[r.patient_user_id,r.birth_status]));
 const activePregnancies=(patientDirectory||[]).filter(p=>p.due_date&&birthMap.get(p.user_id)!=="delivered");
 const obstetric=activePregnancies.filter(p=>{
  const diff=Math.round((Date.parse(p.due_date+"T00:00:00Z")-Date.parse(today+"T00:00:00Z"))/86400000);
  return diff<0||diff<=35;
 });
 adminPatientCounts={pregnancy:activePregnancies.length,obstetric:obstetric.length,postpartum:(postpartumResult.data||[]).length};
 const set=(id,n)=>{const el=$(id);if(el)el.textContent=String(n);};
 set("pregnancyNavCount",adminPatientCounts.pregnancy);
 set("obstetricNavCount",adminPatientCounts.obstetric);
 set("postpartumNavCount",adminPatientCounts.postpartum);
 if(followupResult.error||postpartumResult.error){
  const note=$("adminPatientCountNote");if(note)note.textContent="Một nguồn dữ liệu phụ chưa tải được; số đếm đã hiển thị từ dữ liệu truy cập được. Kiểm tra kết nối/bảng theo dõi sau sinh.";
 }

 // Alert active pregnancies with no fetal measurement for more than 28 days.
 // Use latest scan_date; for patients without any measurement, use profile created_at.
 const staleAlert=$("stalePregnancyAlert"),staleCount=$("stalePregnancyAlertCount");
 if(staleAlert&&staleCount){
  const activeIds=activePregnancies.map(p=>p.user_id);
  if(activeIds.length){
   const {data:visits,error:visitError}=await db.from("fetal_weight_records").select("patient_user_id,scan_date").in("patient_user_id",activeIds).order("scan_date",{ascending:false});
   if(!visitError){
    const latestByPatient=new Map();
    (visits||[]).forEach(row=>{if(row.patient_user_id&&!latestByPatient.has(row.patient_user_id))latestByPatient.set(row.patient_user_id,row.scan_date);});
    const cutoff=Date.parse(today+"T00:00:00");
    stalePregnancyPatients=activePregnancies.map(p=>{
     const latestVisitDate=latestByPatient.get(p.user_id)||null;
     const referenceDate=latestVisitDate||String(p.created_at||"").slice(0,10);
     if(!referenceDate)return null;
     const stamp=Date.parse(referenceDate+"T00:00:00");
     const daysSince=Number.isFinite(stamp)?Math.floor((cutoff-stamp)/86400000):0;
     return daysSince>28?{...p,latestVisitDate,referenceDate,daysSince,neverMeasured:!latestVisitDate}:null;
    }).filter(Boolean).sort((a,b)=>b.daysSince-a.daysSince);
    staleCount.textContent=String(stalePregnancyPatients.length);
    if(!$("stalePregnancyPanel").hidden)renderStalePregnancyPatients();
    staleAlert.hidden=stalePregnancyPatients.length===0;
    staleAlert.title=stalePregnancyPatients.length+" thai kỳ đã quá 4 tuần chưa có số liệu theo dõi mới";
    const obstetricAlert=$("staleObstetricAlert"),obstetricCount=$("staleObstetricAlertCount");
    if(obstetricAlert&&obstetricCount){
     const candidates=activePregnancies.filter(p=>{
      const dueDiff=Math.round((Date.parse(p.due_date+"T00:00:00Z")-Date.parse(today+"T00:00:00Z"))/86400000);
      return dueDiff<0||dueDiff<=35;
     });
     staleObstetricPatients=candidates.map(p=>{
      const latestVisitDate=latestByPatient.get(p.user_id)||null;
      const referenceDate=latestVisitDate||String(p.created_at||"").slice(0,10);
      if(!referenceDate)return null;
      const stamp=Date.parse(referenceDate+"T00:00:00");
      const daysSince=Number.isFinite(stamp)?Math.floor((cutoff-stamp)/86400000):0;
      return daysSince>7?{...p,latestVisitDate,referenceDate,daysSince,neverMeasured:!latestVisitDate}:null;
     }).filter(Boolean).sort((a,b)=>b.daysSince-a.daysSince);
     obstetricCount.textContent=String(staleObstetricPatients.length);
     obstetricAlert.hidden=staleObstetricPatients.length===0;
     obstetricAlert.title=staleObstetricPatients.length+" bệnh nhân sản khoa đã quá 1 tuần chưa có số liệu mới";
     if(!$("staleObstetricPanel").hidden)renderStaleObstetricPatients();
    }
   }else{
    stalePregnancyPatients=[];staleObstetricPatients=[];
    staleAlert.hidden=true;
    const oa=$("staleObstetricAlert");if(oa)oa.hidden=true;
    const os=$("staleObstetricPanelStatus");if(os)os.textContent="Lỗi khi tải ngày nhập số liệu gần nhất: "+(visitError.message||"Không rõ nguyên nhân")+".";
    console.error("Không tải được dữ liệu để kiểm tra cảnh báo quá hạn nhập số liệu:",visitError);
   }
  }else{
   stalePregnancyPatients=[];staleObstetricPatients=[];staleCount.textContent="0";staleAlert.hidden=true;
   const oa=$("staleObstetricAlert"),oc=$("staleObstetricAlertCount");if(oa)oa.hidden=true;if(oc)oc.textContent="0";
  }
 }
 const active=$("adminDueDatePanel")&&!$("adminDueDatePanel").hidden?"obstetric":"pregnancy";
 setAdminPatientCount(active,adminPatientCounts);
}
async function loadPatients() {
 // Keep confirmed births in the postpartum workflow, not in the active pregnancy list.
 // Read confirmation status first; if this check fails, do not silently show a misleading list.
 const { data: postpartumRows, error: postpartumError } = await db
  .from("patient_postpartum_profiles")
  .select("patient_user_id")
  .eq("status","confirmed");
 if (postpartumError) {
  console.error("Không kiểm tra được trạng thái xác nhận sinh:", postpartumError);
  toast("Không thể kiểm tra trạng thái sau sinh. Vui lòng tải lại trang.");
  return;
 }
 const confirmedBirthIds = new Set((postpartumRows||[]).map(row=>row.patient_user_id).filter(Boolean));
 const { data, error } = await db.from("profiles").select("user_id,username,display_name,phone,due_date,created_at").order("created_at",{ascending:false});
 if (error) { toast("Không tải được danh sách hồ sơ."); return; }
 patientDirectory=(data||[]).filter(p=>p.user_id!==user.id&&!confirmedBirthIds.has(p.user_id));
 renderPatientOptions();
 await Promise.all([loadDueDateReminders(),refreshAdminPatientCounts()]);
}
window.bsHungRefreshPatientDirectory=loadPatients;
async function loadSelectedPatient() {
  selectedPatient = $("patientSelect").value || null;
  $("adminPatientRecords").hidden = !selectedPatient;
  $("recordEntryPanel").hidden = !selectedPatient;
  $("testUploadPanel").hidden = !selectedPatient;
  $("adminPatientHistory").replaceChildren(); $("adminTestHistory").replaceChildren(); $("adminPatientProfile").replaceChildren(); drawChart([], "adminWeightChart", "adminWeightChartEmpty");
  $("editPatientForm").hidden=true; $("editPatientButton").hidden=true; $("deletePatientButton").hidden=true;
  fail("recordMessage",""); fail("testMessage",""); fail("editPatientMessage","");
  if (!selectedPatient) return;
  const { data: p, error: pError } = await db.from("profiles").select("username,display_name,phone,address,para,blood_group,medical_history,pre_pregnancy_weight_kg,height_cm,ultrasound_abnormalities,due_date,date_of_birth").eq("user_id",selectedPatient).single();
  if (pError) { toast("Không tải được thông tin bệnh nhân."); return; }
  [["Họ tên",p.display_name],["Ngày sinh",p.date_of_birth?dateVi(p.date_of_birth):null],["Tên đăng nhập",p.username],["Số điện thoại",p.phone],["Địa chỉ",p.address],["PARA",p.para],["Nhóm máu",p.blood_group],["Tiền sử bệnh",p.medical_history],["Cân nặng trước mang thai",p.pre_pregnancy_weight_kg!=null?String(p.pre_pregnancy_weight_kg).replace(".",",")+" kg":null],["Chiều cao",p.height_cm!=null?String(p.height_cm).replace(".",",")+" cm":null],["BMI trước mang thai",prePregnancyBmi(p.pre_pregnancy_weight_kg,p.height_cm)?.text||"Chưa đủ dữ liệu cân nặng và chiều cao trước mang thai"],["Chú ý thai kỳ lần này",p.ultrasound_abnormalities],["Ngày dự sinh",p.due_date?dateVi(p.due_date):null],["Tuổi thai theo ngày khám",p.due_date?gestationText(gestationAt(p.due_date,dueDateIso($("scanDate").value)||todayLocal())):null]].forEach(([label,value])=>{
    const line=document.createElement("div"); if(label==="PARA"||label==="Tiền sử bệnh") line.classList.add("adminImportantPatientField"); const strong=document.createElement("strong"); strong.textContent=label+": "; line.append(strong,document.createTextNode(value || "Chưa cập nhật")); $("adminPatientProfile").append(line);
  });
  $("editPatientName").value=p.display_name||""; $("editPatientDob").value=isoToDateVi(p.date_of_birth); $("editPatientPhone").value=p.phone||""; $("editPatientAddress").value=p.address||"";
  $("editPatientPara").value=p.para||""; $("editPatientBloodGroup").value=p.blood_group||""; $("editPatientHistory").value=p.medical_history||""; $("editPatientPreWeight").value=p.pre_pregnancy_weight_kg??""; $("editPatientHeight").value=p.height_cm??""; $("editPatientUltrasoundAbnormalities").value=p.ultrasound_abnormalities||""; $("editPatientDueDate").value=isoToDateVi(p.due_date||"");
  $("editPatientButton").hidden=false; $("deletePatientButton").hidden=false;
  const { data, error } = await db.from("fetal_weight_records").select("id,scan_date,follow_up_date,ga_weeks,ga_days,efw_grams,note").eq("patient_user_id", selectedPatient).order("scan_date", { ascending:false });
  if (error) { toast("Không tải được lịch sử bệnh nhân."); return; }
  (data || []).forEach(r => {
    const line=document.createElement("div"); line.className="editableFetalHistory";
    const details=document.createElement("span");
    details.textContent=dateVi(r.scan_date)+(r.follow_up_date?" · Hẹn tái khám: "+dateVi(r.follow_up_date):"")+" · "+ga(r)+" · "+(r.efw_grams==null?"Chưa nhập EFW":fmt(r.efw_grams)+" g")+(r.note?" · "+r.note:"");
    const del=document.createElement("button"); del.type="button"; del.className="secondary deleteFetalRecordButton"; del.textContent="Xóa";
    del.addEventListener("click",()=>deleteFetalRecord(r));
    line.append(details,del); $("adminPatientHistory").append(line);
  }); drawChart(data || [], "adminWeightChart", "adminWeightChartEmpty");
  if (!(data || []).length) addHistoryLine($("adminPatientHistory"),"Chưa có số đo được cập nhật.");
  const { data: tests, error: testError } = await db.from("patient_test_records").select("id,test_date,test_name").eq("patient_user_id", selectedPatient).order("test_date", {ascending:false});
  if (testError) { toast("Không tải được lịch sử xét nghiệm."); return; }
  let files = [];
  try { files = await attachmentsFor((tests || []).map(t=>t.id)); } catch { toast("Không tải được danh sách tệp xét nghiệm."); }
  (tests || []).forEach(t => {
    const line = document.createElement("div"); line.className = "adminTestFileLine editableTestHistory";
    const details=document.createElement("div"); details.className="adminTestDetails";
    const heading=document.createElement("strong"); heading.textContent=dateVi(t.test_date)+" · "+(t.test_name||"Phiếu xét nghiệm"); details.append(heading);
    const related = files.filter(f=>f.test_record_id===t.id);
    related.forEach(f=>{
      if (f.mime_type.startsWith("image/")) { const img=document.createElement("img"); img.src=f.signedUrl; img.alt="Ảnh phiếu xét nghiệm"; img.loading="lazy"; img.className="adminTestThumb"; details.append(img); }
      if (f.mime_type === "application/pdf") { const frame=document.createElement("iframe"); frame.src=f.signedUrl; frame.title="Phiếu xét nghiệm PDF"; frame.className="adminTestPdfPreview"; details.append(frame); }
      details.append(makeLink(f.signedUrl,f.file_name,f.mime_type));
    });
    const actions=document.createElement("div");actions.className="adminTestActions";
    const del=document.createElement("button");del.type="button";del.className="dangerButton";del.textContent="Xóa";
    del.addEventListener("click",async()=>{
      if(!window.confirm("Bạn có chắc muốn xóa xét nghiệm ngày "+dateVi(t.test_date)+" và toàn bộ tệp đính kèm của lần này? Thao tác không thể hoàn tác."))return;
      del.disabled=true;del.textContent="Đang xóa…";
      try{
        const {data:att,error:attErr}=await db.from("patient_test_attachments").select("id,storage_path").eq("test_record_id",t.id).eq("patient_user_id",selectedPatient);
        if(attErr)throw attErr;
        const paths=(att||[]).map(a=>a.storage_path);
        if(paths.length){const {error:storageErr}=await db.storage.from("patient-lab-files").remove(paths);if(storageErr)throw storageErr;}
        if((att||[]).length){const {error:metaErr}=await db.from("patient_test_attachments").delete().eq("test_record_id",t.id).eq("patient_user_id",selectedPatient);if(metaErr)throw metaErr;}
        const {error:recordErr}=await db.from("patient_test_records").delete().eq("id",t.id).eq("patient_user_id",selectedPatient);
        if(recordErr)throw recordErr;
        await loadSelectedPatient();toast("Đã xóa xét nghiệm và các tệp đính kèm.");
      }catch(err){console.error("Delete test record failed",err);toast("Chưa xóa hoàn toàn được xét nghiệm: "+(err?.message||"Lỗi không xác định")+". Vui lòng kiểm tra lại.");del.disabled=false;del.textContent="Xóa";}
    });
    actions.append(del);line.append(details,actions);$("adminTestHistory").append(line);
  });
  if (!(tests || []).length) addHistoryLine($("adminTestHistory"),"Chưa có phiếu xét nghiệm được cập nhật.");
}
$("editPatientButton").addEventListener("click",()=>{if(!selectedPatient)return;$("editPatientForm").hidden=false;$("editPatientMessage").textContent="";});
$("deletePatientButton").addEventListener("click",async()=>{
 if(user?.app_metadata?.role!=="admin"||!selectedPatient){toast("Vui lòng chọn hồ sơ bệnh nhân.");return;}
 const patient=patientDirectory.find(p=>p.user_id===selectedPatient);
 const label=patient?.display_name||"bệnh nhân này";
 const confirmed=window.confirm("XÓA VĨNH VIỄN hồ sơ "+label+"?\\n\\nThao tác này sẽ xóa tài khoản và dữ liệu liên quan như lịch khám, biểu đồ, xét nghiệm, dữ liệu sau sinh. Không thể khôi phục.");
 if(!confirmed)return;
 const button=$("deletePatientButton");button.disabled=true;button.textContent="Đang xóa…";
 try{
  const {data:{session}}=await db.auth.getSession();
  if(!session?.access_token)throw new Error("Phiên đăng nhập đã hết hạn.");
  const {data,error}=await db.functions.invoke("admin-delete-patient",{body:{patient_user_id:selectedPatient}});
  if(error)throw error;
  if(!data?.ok)throw new Error(data?.error||"Không xóa được hồ sơ.");
  selectedPatient=null;
  await loadPatients();
  $("patientSelect").value="";
  await loadSelectedPatient();
  toast("Đã xóa hồ sơ bệnh nhân.");
 }catch(err){console.error(err);alert(err?.message||"Không xóa được hồ sơ. Vui lòng thử lại.");}
 finally{button.disabled=false;button.textContent="Xóa hồ sơ";}
});
$("cancelEditPatient").addEventListener("click",()=>{$("editPatientForm").hidden=true;$("editPatientMessage").textContent="";});
$("editPatientPara").addEventListener("input",()=>{const v=$("editPatientPara").value;if(v&&!/^\d{0,4}$/.test(v)){$("editPatientPara").value=v.replace(/\D/g,"").slice(0,4);}});
$("editPatientDueDate").addEventListener("input",()=>{const iso=dueDateIso($("editPatientDueDate").value);const g=gestationAt(iso,todayLocal());$("editPatientGestation").textContent=iso?"Tuổi thai hôm nay: "+gestationText(g):"Nhập ngày dự sinh theo dd/mm/yyyy.";});
$("editPatientForm").addEventListener("submit",async e=>{
 e.preventDefault();fail("editPatientMessage","");
 if(user?.app_metadata?.role!=="admin"||!selectedPatient){fail("editPatientMessage","Vui lòng chọn hồ sơ bệnh nhân.");return;}
 const display_name=$("editPatientName").value.trim().toLocaleUpperCase("vi-VN"),dobRaw=$("editPatientDob").value.trim(),date_of_birth=dobRaw?dueDateIso(dobRaw):null,phone=$("editPatientPhone").value.trim(),address=$("editPatientAddress").value.trim().toLocaleUpperCase("vi-VN"),para=$("editPatientPara").value.trim(),blood_group=$("editPatientBloodGroup").value||null,medical_history=$("editPatientHistory").value.trim(),preWeightRaw=$("editPatientPreWeight").value.trim(),heightRaw=$("editPatientHeight").value.trim(),ultrasound_abnormalities=$("editPatientUltrasoundAbnormalities").value.trim(),pre_pregnancy_weight_kg=preWeightRaw===""?null:Number(preWeightRaw),height_cm=heightRaw===""?null:Number(heightRaw),due_date=dueDateIso($("editPatientDueDate").value);
 if(!display_name){fail("editPatientMessage","Vui lòng nhập họ tên.");return;} if(dobRaw&&!date_of_birth){fail("editPatientMessage","Ngày sinh không hợp lệ. Vui lòng nhập theo dd/mm/yyyy.");return;} if(date_of_birth&&date_of_birth>todayLocal()){fail("editPatientMessage","Ngày sinh không thể ở tương lai.");return;}
 if(para&&!/^\d{4}$/.test(para)){fail("editPatientMessage","PARA phải gồm đúng 4 chữ số hoặc để trống.");return;}
 if(preWeightRaw!==""&&(!Number.isFinite(pre_pregnancy_weight_kg)||pre_pregnancy_weight_kg<1||pre_pregnancy_weight_kg>300)){fail("editPatientMessage","Cân nặng trước mang thai phải từ 1 đến 300 kg.");return;}
 if(heightRaw!==""&&(!Number.isFinite(height_cm)||height_cm<50||height_cm>250)){fail("editPatientMessage","Chiều cao phải từ 50 đến 250 cm.");return;}
 if(ultrasound_abnormalities.length>2000){fail("editPatientMessage","Thông tin bất thường trên siêu âm quá dài.");return;}
 const g=due_date?gestationAt(due_date,todayLocal()):null;if(due_date&&(!g||g.invalid)){fail("editPatientMessage","Ngày dự sinh không hợp lệ hoặc tuổi thai ngoài khoảng 0–42 tuần.");return;}
 const {error}=await db.from("profiles").update({display_name,date_of_birth,phone:phone||null,address:address||null,para:para||null,blood_group,medical_history:medical_history||null,pre_pregnancy_weight_kg,height_cm,ultrasound_abnormalities:ultrasound_abnormalities||null,due_date}).eq("user_id",selectedPatient);
 if(error){fail("editPatientMessage","Không cập nhật được hồ sơ: "+error.message);return;}
 fail("editPatientMessage","Đã cập nhật hồ sơ thành công.");await loadPatients();$("patientSelect").value=selectedPatient;await loadSelectedPatient();await refreshRecordGestation();
});
$("patientSearch").addEventListener("input",renderPatientOptions); $("patientSelect").addEventListener("change", async()=>{await loadSelectedPatient();await refreshRecordGestation();});

function dueDateIso(value){
 const parts=(value||"").trim().split("/");
 if(parts.length!==3||parts[0].length!==2||parts[1].length!==2||parts[2].length!==4||parts.some(part=>part.split("").some(ch=>ch<"0"||ch>"9")))return null;
 const day=Number(parts[0]),month=Number(parts[1]),year=Number(parts[2]);
 const d=new Date(Date.UTC(year,month-1,day));
 if(d.getUTCFullYear()!==year||d.getUTCMonth()!==month-1||d.getUTCDate()!==day)return null;
 return year+"-"+String(month).padStart(2,"0")+"-"+String(day).padStart(2,"0");
}
function formatDateInput(el){
 const original=el.value;
 const caret=typeof el.selectionStart==="number"?el.selectionStart:original.length;
 const digitsBefore=(original.slice(0,caret).match(/[0-9]/g)||[]).length;
 const digits=(original.match(/[0-9]/g)||[]).join("").slice(0,8);
 const formatted=digits.length>4?digits.slice(0,2)+"/"+digits.slice(2,4)+"/"+digits.slice(4):digits.length>2?digits.slice(0,2)+"/"+digits.slice(2):digits;
 if(el.value!==formatted){
  el.value=formatted;
  let nextCaret=0,seen=0;
  while(nextCaret<formatted.length&&seen<digitsBefore){if(/[0-9]/.test(formatted[nextCaret]))seen++;nextCaret++;}
  if(digitsBefore>0&&digitsBefore<=digits.length&&formatted[nextCaret]==="/")nextCaret++;
  try{el.setSelectionRange(nextCaret,nextCaret);}catch(_){}
 }
}
function isoToDateVi(iso){return iso?iso.slice(8,10)+"/"+iso.slice(5,7)+"/"+iso.slice(0,4):"";}
function initDateCalendar(inputId){
 const input=$(inputId),popup=$("calendar-"+inputId);
 let shown=new Date();
 function render(){
  popup.replaceChildren();
  const head=document.createElement("div");head.className="dateCalendarHead";
  const prev=document.createElement("button");prev.type="button";prev.textContent="‹";prev.setAttribute("aria-label","Tháng trước");
  const label=document.createElement("strong");label.textContent=shown.toLocaleDateString("vi-VN",{month:"long",year:"numeric"});
  const next=document.createElement("button");next.type="button";next.textContent="›";next.setAttribute("aria-label","Tháng sau");
  prev.addEventListener("click",e=>{e.preventDefault();e.stopPropagation();shown=new Date(shown.getFullYear(),shown.getMonth()-1,1);render();});
  next.addEventListener("click",e=>{e.preventDefault();e.stopPropagation();shown=new Date(shown.getFullYear(),shown.getMonth()+1,1);render();});
  head.append(prev,label,next);popup.append(head); head.addEventListener("click",e=>{e.preventDefault();e.stopPropagation();});
  const grid=document.createElement("div");grid.className="dateCalendarGrid";
  ["CN","T2","T3","T4","T5","T6","T7"].forEach(day=>{const el=document.createElement("span");el.className="dateCalendarWeekday";el.textContent=day;grid.append(el);});
  const offset=new Date(shown.getFullYear(),shown.getMonth(),1).getDay(),count=new Date(shown.getFullYear(),shown.getMonth()+1,0).getDate();
  for(let i=0;i<offset;i++)grid.append(document.createElement("span"));
  for(let day=1;day<=count;day++){
   const b=document.createElement("button");b.type="button";b.textContent=String(day);
   const iso=shown.getFullYear()+"-"+String(shown.getMonth()+1).padStart(2,"0")+"-"+String(day).padStart(2,"0");
   if(iso===todayLocal())b.classList.add("today");
   if(dueDateIso(input.value)===iso)b.classList.add("selected");
   b.addEventListener("click",()=>{input.value=isoToDateVi(iso);popup.hidden=true;input.dispatchEvent(new Event("input",{bubbles:true}));input.dispatchEvent(new Event("change",{bubbles:true}));});
   grid.append(b);
  }
  popup.append(grid);
  const foot=document.createElement("div");foot.className="dateCalendarFoot";
  const clear=document.createElement("button");clear.type="button";clear.textContent="Xóa";
  clear.addEventListener("click",()=>{input.value="";popup.hidden=true;input.dispatchEvent(new Event("input",{bubbles:true}));input.dispatchEvent(new Event("change",{bubbles:true}));});
  const today=document.createElement("button");today.type="button";today.textContent="Hôm nay";
  today.addEventListener("click",()=>{const now=new Date(),iso=now.getFullYear()+"-"+String(now.getMonth()+1).padStart(2,"0")+"-"+String(now.getDate()).padStart(2,"0");input.value=isoToDateVi(iso);shown=new Date(now.getFullYear(),now.getMonth(),1);popup.hidden=true;input.dispatchEvent(new Event("input",{bubbles:true}));input.dispatchEvent(new Event("change",{bubbles:true}));});
  foot.append(clear,today);popup.append(foot);
 }
 const trigger=document.querySelector('[data-calendar="'+inputId+'"]');
 function placeCalendar(){
  const rect=trigger.getBoundingClientRect(),vw=document.documentElement.clientWidth,vh=document.documentElement.clientHeight;
  const width=Math.min(340,vw-16);
  popup.style.position="fixed";popup.style.width=width+"px";popup.style.maxWidth="calc(100vw - 16px)";
  popup.style.left=Math.max(8,Math.min(rect.left,vw-width-8))+"px";popup.style.zIndex="9999";
  const height=popup.getBoundingClientRect().height||300,below=vh-rect.bottom-8,above=rect.top-8;
  popup.style.top=(below>=Math.min(height,300)||below>=above?Math.min(vh-height-8,rect.bottom+6):Math.max(8,rect.top-height-6))+"px";
 }
 trigger.addEventListener("click",e=>{e.preventDefault();e.stopPropagation();popup.hidden=!popup.hidden;if(!popup.hidden){const iso=dueDateIso(input.value);if(iso)shown=new Date(Number(iso.slice(0,4)),Number(iso.slice(5,7))-1,1);else{const now=new Date();shown=new Date(now.getFullYear(),now.getMonth(),1);}render();placeCalendar();}});
 window.addEventListener("resize",()=>{if(!popup.hidden)placeCalendar();});
 window.addEventListener("scroll",()=>{if(!popup.hidden)placeCalendar();},true);
 input.addEventListener("input",()=>{
  // On iOS numeric keyboards, do not insert separators while the user is
  // entering an infertility DOB: Safari can reposition the caret and truncate
  // the year. Keep digits during typing; format only after blur.
  formatDateInput(input);
  if(inputId==="registrationDateOfBirth"||inputId==="registrationDueDate"||inputId==="infertilityVisitDate"){
   if(input.value.length===10&&!dueDateIso(input.value)){
    toast(inputId==="registrationDueDate"?"Ngày dự sinh không hợp lệ. Vui lòng nhập lại theo dd/mm/yyyy.":inputId==="infertilityVisitDate"?"Ngày khám không hợp lệ. Vui lòng nhập lại theo dd/mm/yyyy.":"Ngày sinh không hợp lệ. Vui lòng nhập lại theo dd/mm/yyyy.");
   }
  }else if(inputId==="newPatientDueDate"){
   if(input.value.length===10&&!dueDateIso(input.value)){input.value="";refreshNewPatientGestation();toast("Ngày dự sinh không hợp lệ. Vui lòng nhập lại theo dd/mm/yyyy.");return;}
   refreshNewPatientGestation();
  }else if(inputId==="newPatientBirthDate"){
   if(input.value.length===10&&!dueDateIso(input.value)){input.value="";toast("Ngày sinh em bé không hợp lệ. Vui lòng nhập lại theo dd/mm/yyyy.");return;}
  }else if(inputId==="scanDate"||inputId==="followUpDate"){
   refreshRecordGestation();
  }
 });
 input.addEventListener("blur",()=>{
  if(inputId==="infertilityDateOfBirth"&&input.value&&!dueDateIso(input.value))toast("Ngày sinh không hợp lệ. Vui lòng kiểm tra dd/mm/yyyy.");
  if((inputId==="registrationDateOfBirth"||inputId==="registrationDueDate")&&input.value&&!dueDateIso(input.value)){
   input.value="";
   toast(inputId==="registrationDateOfBirth"?"Ngày sinh không hợp lệ. Vui lòng nhập lại theo dd/mm/yyyy.":"Ngày dự sinh không hợp lệ. Vui lòng nhập lại theo dd/mm/yyyy.");
  }
  if(inputId==="newPatientDueDate"&&input.value&&!dueDateIso(input.value)){input.value="";refreshNewPatientGestation();toast("Ngày dự sinh không hợp lệ. Vui lòng nhập lại theo dd/mm/yyyy.");}
  if(inputId==="newPatientBirthDate"&&input.value&&!dueDateIso(input.value)){input.value="";toast("Ngày sinh em bé không hợp lệ. Vui lòng nhập lại theo dd/mm/yyyy.");}
 });
 input.addEventListener("change",()=>{if(inputId==="scanDate")refreshRecordGestation();});
 render();
}
window.initBsHungDateCalendar=initDateCalendar;
document.addEventListener("click",e=>{if(!e.target.closest(".dateControl")&&!e.target.closest(".dateCalendar"))document.querySelectorAll(".dateCalendar").forEach(el=>el.hidden=true);});
["newPatientDob","editPatientDob","registrationDateOfBirth","registrationDueDate","newPatientDueDate","newPatientBirthDate","infertilityDateOfBirth","infertilityVisitDate","infertilityFollowUpDate","infertilityTestDate","gynecologyDateOfBirth","gynecologyLastMenstrualPeriod","gynecologyVisitDate","gynecologyFollowUpDate"].forEach(initDateCalendar);
const registrationDueInput=$("registrationDueDate");
if(registrationDueInput){
 const formatRegistrationDue=()=>formatDateInput(registrationDueInput);
 registrationDueInput.addEventListener("input",formatRegistrationDue);
 registrationDueInput.addEventListener("keyup",formatRegistrationDue);
 registrationDueInput.addEventListener("paste",()=>requestAnimationFrame(formatRegistrationDue));
 registrationDueInput.addEventListener("blur",formatRegistrationDue);
}
function refreshNewPatientGestation(){
 const raw=$("newPatientDueDate").value.trim(),d=dueDateIso(raw),g=gestationAt(d,todayLocal());
 $("newPatientGestation").textContent=!raw?"Nhập ngày dự sinh theo dạng ngày/tháng/năm (dd/mm/yyyy) để tự tính tuổi thai.":!d?"Nhập ngày hợp lệ theo dạng dd/mm/yyyy, ví dụ 25/04/2027.":"Tuổi thai hôm nay: "+gestationText(g);
}
async function refreshRecordGestation(){
 const date=dueDateIso($("scanDate").value)||todayLocal();
 if(!selectedPatient){$("gaWeeks").value="";$("gaDays").value="";$("recordGestationHint").textContent="Chọn bệnh nhân có ngày dự sinh để tự tính tuổi thai theo ngày khám.";return;}
 const {data:p,error}=await db.from("profiles").select("due_date").eq("user_id",selectedPatient).single();
 if(error||!p?.due_date){$("gaWeeks").value="";$("gaDays").value="";$("recordGestationHint").textContent="Hồ sơ chưa có ngày dự sinh. Hãy bổ sung ngày dự sinh.";return;}
 const g=gestationAt(p.due_date,date);$("gaWeeks").value=g&&!g.invalid?g.weeks:"";$("gaDays").value=g&&!g.invalid?g.days:"";
 $("recordGestationHint").textContent="Tuổi thai ngày "+dateVi(date)+": "+gestationText(g)+". Ngày dự sinh: "+dateVi(p.due_date)+".";
}

$("newPatientName").addEventListener("input",()=>{const el=$("newPatientName");const pos=el.selectionStart;el.value=el.value.toLocaleUpperCase("vi-VN");if(pos!==null)el.setSelectionRange(pos,pos);}); $("newPatientAddress").addEventListener("input",()=>{const el=$("newPatientAddress");const pos=el.selectionStart;el.value=el.value.toLocaleUpperCase("vi-VN");if(pos!==null)el.setSelectionRange(pos,pos);}); $("newPatientPara").addEventListener("input",()=>{
 const value=$("newPatientPara").value;
 if(value && !/^[0-9]*$/.test(value)){ $("newPatientPara").value=""; toast("PARA chỉ được nhập 4 chữ số. Vui lòng nhập lại."); return; }
 if(value.length>4){ $("newPatientPara").value=""; toast("PARA chỉ được nhập đúng 4 chữ số. Vui lòng nhập lại."); }
});
const refreshScheduleButton=$("refreshWeeklySchedule");if(refreshScheduleButton)refreshScheduleButton.addEventListener("click",loadWeeklyClinicSchedule);
initDateCalendar("perpMotherDob"); initDateCalendar("perpFatherDob"); initDateCalendar("newPatientDueDate"); initDateCalendar("newPatientBirthDate"); initDateCalendar("scanDate"); initDateCalendar("followUpDate"); initDateCalendar("editPatientDueDate"); $("scanDate").value=isoToDateVi(todayLocal()); $("scanDate").addEventListener("change",refreshRecordGestation);

const newPasswordInput=$("newPassword"),toggleNewPassword=$("toggleNewPassword");
if(newPasswordInput&&toggleNewPassword)toggleNewPassword.addEventListener("click",()=>{const showing=newPasswordInput.type==="text";newPasswordInput.type=showing?"password":"text";toggleNewPassword.textContent=showing?"Hiện":"Ẩn";toggleNewPassword.setAttribute("aria-label",showing?"Hiện mật khẩu khởi tạo":"Ẩn mật khẩu khởi tạo");$("newPasswordHint").textContent=showing?"Mật khẩu đang được ẩn. Bấm Hiện để kiểm tra nội dung.":"Mật khẩu đang hiển thị để kiểm tra trước khi tạo tài khoản.";});
$("createPatientForm").addEventListener("submit", async e => {
  e.preventDefault(); fail("createMessage", "");
  if (user?.app_metadata?.role !== "admin") { fail("createMessage", "Tài khoản không có quyền quản trị."); return; }
  const display_name = $("newPatientName").value.trim().toLocaleUpperCase("vi-VN"), username = $("newUsername").value.trim().toLowerCase(), password = $("newPassword").value, dobRaw=$("newPatientDob").value.trim(), date_of_birth=dobRaw?dueDateIso(dobRaw):null;
  const phone = $("newPatientPhone").value.trim(), address = $("newPatientAddress").value.trim().toLocaleUpperCase("vi-VN");
  const para=$("newPatientPara").value.trim(), blood_group=$("newPatientBloodGroup").value||null, medical_history=$("newPatientHistory").value.trim(), preWeightRaw=$("newPatientPreWeight").value.trim(), heightRaw=$("newPatientHeight").value.trim(), pre_pregnancy_weight_kg=preWeightRaw===""?null:Number(preWeightRaw), height_cm=heightRaw===""?null:Number(heightRaw), ultrasound_abnormalities=$("newPatientUltrasoundAbnormalities").value.trim(), due_date=dueDateIso($("newPatientDueDate").value);
  const newGa=due_date?gestationAt(due_date,todayLocal()):null;
  const babyBirthRaw=$("newPatientBirthDate").value.trim(),babyBirthDate=babyBirthRaw?dueDateIso(babyBirthRaw):null,babySex=$("newPatientBabySex").value||null;
  const babyWeightRaw=$("newPatientBirthWeight").value.trim(),babyLengthRaw=$("newPatientBirthLength").value.trim(),babyWeight=babyWeightRaw===""?null:Number(babyWeightRaw),babyLength=babyLengthRaw===""?null:Number(babyLengthRaw);
  const hasBabyInfo=!!(babyBirthRaw||babySex||babyWeightRaw||babyLengthRaw);
  if(hasBabyInfo&&!babyBirthDate){fail("createMessage","Khi nhập thông tin em bé, vui lòng nhập Ngày sinh em bé hợp lệ theo dd/mm/yyyy.");return;}
  if(hasBabyInfo&&!babySex){fail("createMessage","Vui lòng chọn giới tính em bé để tạo hồ sơ theo dõi sau sinh.");return;}
  if(babyBirthDate&&babyBirthDate>todayLocal()){fail("createMessage","Ngày sinh em bé không thể ở tương lai.");return;}
  if(babyBirthDate&&date_of_birth&&babyBirthDate<date_of_birth){fail("createMessage","Ngày sinh em bé không thể trước ngày sinh của mẹ.");return;}
  if(babyWeightRaw!==""&&(!Number.isFinite(babyWeight)||babyWeight<300||babyWeight>8000)){fail("createMessage","Cân nặng lúc sinh phải từ 300 đến 8000 gram.");return;}
  if(babyLengthRaw!==""&&(!Number.isFinite(babyLength)||babyLength<20||babyLength>70)){fail("createMessage","Chiều cao lúc sinh phải từ 20 đến 70 cm.");return;}
  if($("newPatientDueDate").value.trim()&&!due_date){fail("createMessage","Ngày dự sinh không hợp lệ. Hãy nhập đúng dạng dd/mm/yyyy hoặc để trống nếu chưa có.");return;}
  if(due_date&&(!newGa||newGa.invalid)){fail("createMessage","Ngày dự sinh không hợp lệ. Kiểm tra ngày nhập và tuổi thai trong khoảng 0–42 tuần.");return;}
  if(dobRaw&&!date_of_birth){fail("createMessage","Ngày sinh không hợp lệ. Vui lòng nhập theo dd/mm/yyyy.");return;} if(date_of_birth&&date_of_birth>todayLocal()){fail("createMessage","Ngày sinh không thể ở tương lai.");return;}
  if(preWeightRaw!==""&&(!Number.isFinite(pre_pregnancy_weight_kg)||pre_pregnancy_weight_kg<1||pre_pregnancy_weight_kg>300)){fail("createMessage","Cân nặng trước mang thai phải từ 1 đến 300 kg.");return;}
  if(heightRaw!==""&&(!Number.isFinite(height_cm)||height_cm<50||height_cm>250)){fail("createMessage","Chiều cao phải từ 50 đến 250 cm.");return;}
  if(ultrasound_abnormalities.length>2000){fail("createMessage","Thông tin bất thường trên siêu âm quá dài.");return;}
  if (!/^[a-z0-9._-]{4,32}$/.test(username) || password.length < 8) { fail("createMessage", "Tên đăng nhập hoặc mật khẩu chưa đáp ứng yêu cầu."); return; }
  const existing = await db.from("profiles").select("user_id").eq("username", username).maybeSingle();
  if (existing.error) { fail("createMessage", "Chưa kiểm tra được tên đăng nhập. Vui lòng thử lại."); return; }
  if (existing.data) { fail("createMessage", "Tên đăng nhập \"" + username + "\" đã tồn tại. Vui lòng chọn tên khác."); $("newUsername").focus(); return; }
  const { data: { session } } = await db.auth.getSession();
  const { data, error } = await db.functions.invoke("admin-create-patient", { body: { display_name, username, password, phone, address, para, medical_history, pre_pregnancy_weight_kg, height_cm, ultrasound_abnormalities, due_date, date_of_birth }, headers: { Authorization: "Bearer " + session.access_token } });
  const serverMessage = data?.error || error?.message || "";
  if (error || data?.error) {
    if (/tên đăng nhập đã tồn tại|already registered|already been registered|user already exists|duplicate key/i.test(serverMessage)) {
      fail("createMessage", "Tên đăng nhập \"" + username + "\" đã tồn tại. Vui lòng chọn tên khác.");
      $("newUsername").focus();
    } else fail("createMessage", "Không tạo được tài khoản: " + serverMessage);
    return;
  }
  const { data: createdProfile, error: createdProfileLookupError } = await db.from("profiles").select("user_id").eq("username", username).single();
  if (createdProfileLookupError || !createdProfile) { fail("createMessage", "Tài khoản đã tạo, nhưng chưa xác minh được hồ sơ để lưu các thông tin bổ sung. Hãy chọn bệnh nhân và cập nhật lại hồ sơ."); return; }
  const { error: extraProfileError } = await db.from("profiles").update({ blood_group, pre_pregnancy_weight_kg, height_cm, ultrasound_abnormalities: ultrasound_abnormalities || null }).eq("user_id", createdProfile.user_id);
  if (extraProfileError) { fail("createMessage", "Tài khoản đã tạo, nhưng 3 thông tin bổ sung chưa lưu được. Hãy chọn bệnh nhân vừa tạo, nhập lại các trường này trong phần Sửa / cập nhật hồ sơ. Lỗi: " + extraProfileError.message); return; }
  if(hasBabyInfo){
    const nowIso=new Date().toISOString();
    const birthPayload={patient_user_id:createdProfile.user_id,birth_date:babyBirthDate,sex:babySex,birth_weight_g:babyWeight,birth_length_cm:babyLength,status:"confirmed",source:"doctor",confirmed_by:user.id,confirmed_at:nowIso,updated_at:nowIso};
    const {error:birthProfileError}=await db.from("patient_postpartum_profiles").upsert(birthPayload,{onConflict:"patient_user_id"});
    if(birthProfileError){fail("createMessage","Tài khoản mẹ đã tạo, nhưng chưa lưu được hồ sơ em bé: "+birthProfileError.message+". Vui lòng mở Theo dõi sau sinh để cập nhật lại.");return;}
    const {error:followupError}=await db.from("patient_due_date_followups").upsert({patient_user_id:createdProfile.user_id,birth_status:"delivered",actual_birth_date:babyBirthDate,updated_by:user.id,updated_at:nowIso},{onConflict:"patient_user_id"});
    if(followupError){fail("createMessage","Đã lưu hồ sơ em bé nhưng chưa chuyển trạng thái thai kỳ: "+followupError.message+". Vui lòng kiểm tra mục theo dõi sản khoa.");return;}
  }
  const registrationRequestId=$("registrationRequestId")?.value;
  if(registrationRequestId){
    const {error:reviewError}=await db.from("patient_registration_requests").delete().eq("id",registrationRequestId).eq("status","pending");
    if(reviewError){fail("createMessage","Tài khoản đã tạo thành công, nhưng chưa xóa được yêu cầu đăng ký. Vui lòng kiểm tra quyền DELETE của bảng patient_registration_requests.");console.error(reviewError);return;}
    $("registrationRequestId").value="";
    await loadRegistrationRequests();
  }
  fail("createMessage", "Đã tạo tài khoản " + username + ". "+(hasBabyInfo?"Hồ sơ em bé đã được chuyển sang Theo dõi sau sinh. ":"Tuổi thai hôm nay: " + gestationText(newGa) + ". ")+"Hãy trao mật khẩu riêng cho bệnh nhân.");
  $("createPatientForm").reset(); if(newPasswordInput){newPasswordInput.type="text";newPasswordInput.value="";} if($("newPasswordHint"))$("newPasswordHint").textContent="Mật khẩu được hiển thị rõ để bác sĩ kiểm tra trước khi tạo tài khoản."; $("newPatientGestation").textContent="Nhập ngày dự sinh để tự tính tuổi thai."; await loadPatients();
});
async function deleteFetalRecord(r) {
  if (user?.app_metadata?.role !== "admin" || !selectedPatient || !r?.id) {
    fail("recordMessage","Bạn cần đăng nhập bằng tài khoản bác sĩ và chọn đúng bệnh nhân."); return;
  }
  const ok=window.confirm("Xóa lần khám ngày "+dateVi(r.scan_date)+(r.efw_grams!=null?" · EFW "+fmt(r.efw_grams)+" g":"")+"? Dữ liệu này sẽ bị xóa khỏi lịch sử và biểu đồ của bệnh nhân. Không thể hoàn tác.");
  if(!ok)return;
  const {error}=await db.from("fetal_weight_records").delete().eq("id",r.id).eq("patient_user_id",selectedPatient);
  if(error){fail("recordMessage","Không xóa được lần khám: "+error.message);return;}
  fail("recordMessage","Đã xóa lần khám ngày "+dateVi(r.scan_date)+".");
  await loadSelectedPatient();
}
$("recordForm").addEventListener("submit", async e => {
  e.preventDefault(); fail("recordMessage", "");
  if (user?.app_metadata?.role !== "admin" || !selectedPatient) { fail("recordMessage", "Hãy đăng nhập bằng tài khoản bác sĩ và chọn bệnh nhân."); return; }
  const {data: sp,error: spe}=await db.from("profiles").select("due_date").eq("user_id",selectedPatient).single();
  if(spe||!sp?.due_date){fail("recordMessage","Hồ sơ bệnh nhân chưa có ngày dự sinh. Hãy cập nhật trước.");return;}
  const scanDate=dueDateIso($("scanDate").value); const g=gestationAt(sp.due_date,scanDate);
  if(!g||g.invalid||g.weeks<1||g.weeks>42){fail("recordMessage","Không tính được tuổi thai hợp lệ. Vui lòng kiểm tra ngày dự sinh và ngày khám.");return;}
  $("gaWeeks").value=g.weeks;$("gaDays").value=g.days;
  const followUpRaw=$("followUpDate").value.trim(); const followUpDate=followUpRaw ? dueDateIso(followUpRaw) : null;
  if(followUpRaw&&!followUpDate){fail("recordMessage","Ngày hẹn tái khám không hợp lệ. Vui lòng nhập theo dd/mm/yyyy.");$("followUpDate").value="";return;}
  const efwRaw=$("efw").value.trim(); const efwValue=efwRaw===""?null:Number(efwRaw);
  if(efwValue!==null&&(!Number.isFinite(efwValue)||efwValue<=0||efwValue>7000)){fail("recordMessage","Nếu nhập cân nặng, vui lòng nhập số lớn hơn 0 và không quá 7000 gam.");return;}
  const row = { patient_user_id:selectedPatient, created_by:user.id, scan_date:scanDate, follow_up_date:followUpDate, ga_weeks:g.weeks, ga_days:g.days, efw_grams:efwValue, note:$("recordNote").value.trim() || null };
  const {error}=await db.from("fetal_weight_records").insert(row);
  if(error){fail("recordMessage","Không lưu được: "+error.message);return;}
  $("recordForm").reset();$("gaWeeks").value="";$("gaDays").value="";
  await refreshAdminPatientCounts();
  if(staleObstetricFilterIds){
   staleObstetricFilterIds=new Set((staleObstetricPatients||[]).map(p=>p.user_id));
   selectedPatient=null;
   $("patientSelect").value="";
   renderPatientOptions();
   await loadSelectedPatient();
   toast("Đã lưu lần khám. Danh sách cảnh báo đã được cập nhật; bệnh nhân vừa nhập số liệu sẽ được đưa khỏi danh sách nếu không còn quá 7 ngày.");
  }else{
   fail("recordMessage","Đã lưu lần khám.");
   await loadSelectedPatient();
  }
});
$("testForm").addEventListener("submit", async e => {
  e.preventDefault(); fail("testMessage", "");
  if (user?.app_metadata?.role !== "admin" || !selectedPatient) { fail("testMessage", "Hãy chọn bệnh nhân trước khi tải phiếu xét nghiệm."); return; }
  const file = $("testFile").files?.[0];
  if (!file) { fail("testMessage", "Vui lòng chọn một tệp."); return; }
  const mimeType = effectiveTestMimeType(file);
  if (!mimeType) { fail("testMessage", "Không xác định được định dạng tệp. Vui lòng chọn JPG, PNG, WEBP, PDF, DOC hoặc DOCX."); return; }
  if (file.size < 1 || file.size > maxFileBytes) { fail("testMessage", "Tệp phải lớn hơn 0 và không vượt quá 10 MB."); return; }
  const submitButton = $("testForm").querySelector('button[type="submit"],button:not([type])');
  if (submitButton) { submitButton.disabled = true; submitButton.textContent = "Đang tải lên…"; }
  let testId = null, storagePath = null;
  try {
    const row = { patient_user_id:selectedPatient, created_by:user.id, test_date:new Date().toISOString().slice(0,10), test_name:"Phiếu xét nghiệm" };
    const { data: test, error } = await db.from("patient_test_records").insert(row).select("id").single();
    if (error || !test) throw new Error("Không tạo được phiếu xét nghiệm: " + (error?.message || "Lỗi không xác định"));
    testId = test.id;
    const safeName = file.name.normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-zA-Z0-9._-]/g,"_").slice(-100) || "phieu-xet-nghiem";
    storagePath = selectedPatient + "/" + test.id + "/" + crypto.randomUUID() + "_" + safeName;
    const { error: uploadError } = await db.storage.from("patient-lab-files").upload(storagePath, file, { contentType:mimeType, upsert:false });
    if (uploadError) throw new Error("Không tải được tệp lên: " + uploadError.message);
    const { error: metaError } = await db.from("patient_test_attachments").insert({
      test_record_id:test.id, patient_user_id:selectedPatient, created_by:user.id,
      storage_path:storagePath, file_name:file.name, mime_type:mimeType, size_bytes:file.size
    });
    if (metaError) throw new Error("Không lưu được thông tin tệp: " + metaError.message);
    $("testForm").reset(); await loadSelectedPatient();
    fail("testMessage", "Đã tải phiếu xét nghiệm lên thành công.");
  } catch (err) {
    console.error("Upload phiếu xét nghiệm thất bại:", err);
    if (storagePath) {
      const { error: removeError } = await db.storage.from("patient-lab-files").remove([storagePath]);
      if (removeError) console.error("Không dọn được tệp tải dở:", removeError);
    }
    if (testId !== null) {
      const { error: cleanupError } = await db.from("patient_test_records").delete().eq("id",testId).eq("patient_user_id",selectedPatient);
      if (cleanupError) console.error("Không dọn được bản ghi xét nghiệm trống:", cleanupError);
    }
    fail("testMessage", err?.message || "Tải tệp thất bại. Vui lòng thử lại.");
  } finally {
    if (submitButton) { submitButton.disabled = false; submitButton.textContent = "Tải phiếu xét nghiệm"; }
  }
});
function intergrowthEfwCentile(ga, percentile) {
  // INTERGROWTH-21st EFW standard, Stirnemann et al., UOG 2017; GA 22–40 weeks.
  const lambda = -4.257629 - 2162.234 * Math.pow(ga,-2) + 0.0002301829 * Math.pow(ga,3);
  const mu = 4.956737 + 0.0005019687 * Math.pow(ga,3) - 0.0001227065 * Math.pow(ga,3) * Math.log(ga);
  const sigma = 1e-4 * (-6.997171 + 0.057559 * Math.pow(ga,3) - 0.01493946 * Math.pow(ga,3) * Math.log(ga));
  const zValues = {3:-1.880794,10:-1.281552,50:0,90:1.281552,97:1.880794};
  const z=zValues[percentile];
  const logWeight = Math.abs(lambda)<1e-8 ? mu * Math.exp(sigma*z) : mu * Math.pow(1 + lambda*sigma*z, 1/lambda);
  return Math.exp(logWeight);
}
function drawChart(data, canvasId="weightChart", emptyId="chartEmpty") {
  const canvas=$(canvasId),ctx=canvas.getContext("2d"),empty=$(emptyId);
  const pts=[...data].filter(p=>p.efw_grams!==null&&p.efw_grams!==undefined&&Number.isFinite(Number(p.efw_grams))&&Number(p.efw_grams)>0&&Number(p.efw_grams)<=7000)
    .map(p=>({...p,gaExact:Number(p.ga_weeks)+Number(p.ga_days||0)/7,efw:Number(p.efw_grams)}))
    .sort((a,b)=>a.gaExact-b.gaExact);
  const W=1000,H=550,x0=78,x1=900,y0=42,y1=445,minGA=22,maxGA=40,minW=300,maxW=4500;
  canvas.width=W;canvas.height=H;ctx.clearRect(0,0,W,H);
  // The reference curves remain visible even when no EFW values have been entered.
  empty.hidden=true;
  const xp=ga=>x0+(ga-minGA)/(maxGA-minGA)*(x1-x0);
  const yp=weight=>y1-(weight-minW)/(maxW-minW)*(y1-y0);
  ctx.font="15px Arial";ctx.lineWidth=1;ctx.strokeStyle="#eadfe5";ctx.fillStyle="#756a75";
  for(let w=500;w<=4500;w+=500){
    const y=yp(w);ctx.beginPath();ctx.moveTo(x0,y);ctx.lineTo(x1,y);ctx.stroke();
    ctx.textAlign="right";ctx.fillText(w.toLocaleString("en-US"),x0-12,y+5);
  }
  for(let ga=22;ga<=40;ga+=2){
    const x=xp(ga);ctx.beginPath();ctx.moveTo(x,y0);ctx.lineTo(x,y1);ctx.stroke();
    ctx.textAlign="center";ctx.fillStyle="#756a75";ctx.fillText(String(ga),x,y1+24);
  }
  ctx.fillStyle="#302630";ctx.textAlign="left";ctx.font="bold 15px Arial";ctx.fillText("EFW (g)",x0,y0-16);
  ctx.textAlign="center";ctx.fillText("Tuổi thai (tuần)",(x0+x1)/2,H-22);
  const curves=[
    {p:3,color:"#64748b",dash:[5,5],width:2},
    {p:10,color:"#0f766e",dash:[7,4],width:2},
    {p:50,color:"#b84e79",dash:[],width:3},
    {p:90,color:"#c07826",dash:[7,4],width:2},
    {p:97,color:"#9f3d46",dash:[5,5],width:2}
  ];
  for(const curve of curves){
    ctx.beginPath();ctx.strokeStyle=curve.color;ctx.lineWidth=curve.width;ctx.setLineDash(curve.dash);
    for(let day=22*7;day<=40*7;day++){
      const ga=day/7,weight=intergrowthEfwCentile(ga,curve.p),x=xp(ga),y=yp(weight);
      if(day===22*7)ctx.moveTo(x,y);else ctx.lineTo(x,y);
    }
    ctx.stroke();ctx.setLineDash([]);
    const endY=yp(intergrowthEfwCentile(39.65,curve.p));
    ctx.fillStyle=curve.color;ctx.font="bold 13px Arial";ctx.textAlign="left";
    ctx.fillText("P"+curve.p,x1+7,endY+4);
  }
  // Patient measurements are separate points, so missing EFW does not remove the visit or its follow-up date.
  pts.filter(p=>p.gaExact>=minGA&&p.gaExact<=maxGA).forEach(p=>{
    const x=xp(p.gaExact),y=yp(p.efw);
    ctx.beginPath();ctx.fillStyle="#302630";ctx.strokeStyle="#fff";ctx.lineWidth=2;ctx.arc(x,y,6,0,Math.PI*2);ctx.fill();ctx.stroke();
    ctx.fillStyle="#302630";ctx.font="bold 13px Arial";ctx.textAlign="left";
    const label=p.efw.toLocaleString("vi-VN")+" g";
    ctx.fillText(label,Math.min(x+9,x1-70),Math.max(y-9,y0+12));
  });
  const outside=pts.filter(p=>p.gaExact<minGA||p.gaExact>maxGA);
  if(outside.length){
    ctx.textAlign="left";ctx.font="13px Arial";ctx.fillStyle="#843651";
    ctx.fillText(outside.length+" số đo ngoài khoảng chuẩn 22–40 tuần không hiển thị trên đồ thị.",x0,y1+49);
  }
}
$("downloadCsv")?.addEventListener("click", () => {
  const rows = [["Ngày khám","Tuổi thai","EFW (g)","Ghi chú"], ...records.map(r=>[r.scan_date,ga(r),r.efw_grams,r.note||""])];
  const csv = "\uFEFF" + rows.map(row=>row.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(",")).join("\r\n");
  const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8;"}));a.download="lich-su-can-nang-thai-nhi.csv";a.click();URL.revokeObjectURL(a.href);
});

let activePatientQaConversation=null,activeAdminQaConversation=null,adminQaBusy=false;
function qaDate(v){return v?new Date(v).toLocaleString("vi-VN",{day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit"}):"";}
function qaAppendMessage(box,m,patientName){
 const item=document.createElement("article");item.className="qaMessage qaMessage-"+m.sender_role;
 const meta=document.createElement("div");meta.className="qaMessageMeta";meta.textContent=(m.sender_role==="patient"?(patientName||"Bạn"):m.sender_role==="doctor"?"BS Hùng":"Trợ lý AI")+" · "+qaDate(m.created_at);
 const body=document.createElement("div");body.className="qaMessageBody";body.textContent=m.body||"";item.append(meta,body);
 if(Array.isArray(m.sources)&&m.sources.length){const list=document.createElement("div");list.className="qaSources";const label=document.createElement("strong");label.textContent="Bài viết tham khảo: ";list.append(label);m.sources.forEach((s,i)=>{if(!s||typeof s.url!=="string"||!s.url.startsWith("https://bslenamhung.github.io/"))return;if(i)list.append(document.createTextNode(" · "));const a=document.createElement("a");a.href=s.url;a.target="_blank";a.rel="noopener noreferrer";a.textContent=s.title||"Bài viết phòng khám";list.append(a);});item.append(list);}
 box.append(item);
}
async function loadPatientQaThreads(keep=true){
 const box=$("patientQaThreads");if(!box||!user)return;
 const {data:threads,error}=await db.from("patient_ai_conversations").select("id,subject,status,last_message_at").eq("patient_user_id",user.id).order("last_message_at",{ascending:false});
 if(error){box.textContent="Chưa tải được hội thoại. Vui lòng tải lại trang.";return;}
 box.replaceChildren();if(!threads?.length){const p=document.createElement("p");p.className="muted";p.textContent="Bạn chưa có câu hỏi nào. Bấm “Đặt câu hỏi mới” để bắt đầu." ;box.append(p);if(!activePatientQaConversation)$("patientQaChat").hidden=true;return;}
 threads.forEach(t=>{const b=document.createElement("button");b.type="button";b.className="qaThreadButton"+(t.id===activePatientQaConversation?" selected":"");const title=document.createElement("strong");title.textContent=t.subject;const small=document.createElement("small");small.textContent=(t.status==="answered"?"Đã có phản hồi":t.status==="closed"?"Đã đóng":"Đang chờ phản hồi")+" · "+qaDate(t.last_message_at);b.append(title,small);b.addEventListener("click",()=>openPatientQaConversation(t.id));box.append(b);});
 if(keep&&activePatientQaConversation&&threads.some(t=>t.id===activePatientQaConversation))await renderPatientQaMessages(activePatientQaConversation);
}
async function renderPatientQaMessages(id){
 const tr=await db.from("patient_ai_conversations").select("id,subject").eq("id",id).single();if(tr.error||!tr.data)return;
 const res=await db.from("patient_ai_messages").select("id,sender_role,body,sources,created_at,is_read_by_patient").eq("conversation_id",id).order("created_at");if(res.error){toast("Chưa tải được nội dung hội thoại.");return;}
 $("patientQaSubject").textContent=tr.data.subject;$("patientQaMessages").replaceChildren();(res.data||[]).forEach(m=>qaAppendMessage($("patientQaMessages"),m,"Bạn"));

 $("patientQaChat").hidden=false;$("patientQaMessages").scrollTop=$("patientQaMessages").scrollHeight;
}
async function openPatientQaConversation(id){activePatientQaConversation=id;await loadPatientQaThreads(false);await renderPatientQaMessages(id);}
// Chat is opened by the button's real href in index.html. Do not intercept navigation here;
// this keeps the chat link working even while the portal's authentication script is initializing.
$("newQaConversation")?.addEventListener("click",()=>{activePatientQaConversation=null;$("patientQaSubject").textContent="Câu hỏi mới";$("patientQaMessages").replaceChildren();$("patientQaChat").hidden=false;$("patientQaInput").value="";$("patientQaStatus").textContent="";$("patientQaInput").focus();});
$("patientQaForm")?.addEventListener("submit",async e=>{
 e.preventDefault();const input=$("patientQaInput"),body=input.value.trim();if(!body||body.length>6000)return;const btn=$("patientQaSend");btn.disabled=true;btn.textContent="Đang gửi…";$("patientQaStatus").textContent="";
 try{
  let id=activePatientQaConversation;
  if(!id){const c=await db.from("patient_ai_conversations").insert({patient_user_id:user.id,subject:body.replace(/\s+/g," ").slice(0,76)||"Câu hỏi tư vấn"}).select("id").single();if(c.error||!c.data)throw c.error||new Error("Không tạo được hội thoại");id=c.data.id;activePatientQaConversation=id;}
  const m=await db.from("patient_ai_messages").insert({conversation_id:id,patient_user_id:user.id,sender_role:"patient",body}).select("id").single();if(m.error||!m.data)throw m.error||new Error("Không lưu được câu hỏi");
  input.value="";$("patientQaStatus").textContent="Đã lưu câu hỏi. Đang tìm thông tin trong bài viết phòng khám…";await renderPatientQaMessages(id);await loadPatientQaThreads(false);
  const sess=await db.auth.getSession();const result=await db.functions.invoke("patient-ai-answer",{body:{conversation_id:id,message_id:m.data.id},headers:{Authorization:"Bearer "+sess.data.session.access_token}});
  $("patientQaStatus").textContent=(result.error||result.data?.error)?"Câu hỏi đã được lưu để bác sĩ xem. Trợ lý AI chưa trả lời được lúc này.":"Đã có phản hồi tự động. Bác sĩ cũng có thể xem và trả lời câu hỏi này.";
  await renderPatientQaMessages(id);await loadPatientQaThreads(false);
 }catch(err){console.error("Patient Q&A send failed",err);$("patientQaStatus").textContent="Chưa gửi được câu hỏi. Vui lòng thử lại.";}
 finally{btn.disabled=false;btn.textContent="Gửi câu hỏi";}
});
async function loadAdminQaThreads(keep=true){
 if(adminQaBusy||user?.app_metadata?.role!=="admin")return;adminQaBusy=true;const box=$("adminQaThreads");if(!box){adminQaBusy=false;return;}
 try{
  const r=await db.from("patient_ai_conversations").select("id,patient_user_id,subject,status,last_message_at").order("last_message_at",{ascending:false}).limit(100);if(r.error)throw r.error;
  const ids=[...new Set((r.data||[]).map(t=>t.patient_user_id))];let prof=[];if(ids.length){const p=await db.from("profiles").select("user_id,display_name,username,phone").in("user_id",ids);if(p.error)throw p.error;prof=p.data||[];}const pm=new Map(prof.map(p=>[p.user_id,p]));
  const tids=(r.data||[]).map(t=>t.id);let unread=new Map();if(tids.length){const u=await db.from("patient_ai_messages").select("conversation_id,id").in("conversation_id",tids).eq("sender_role","patient").eq("is_read_by_admin",false);if(!u.error)(u.data||[]).forEach(m=>unread.set(m.conversation_id,(unread.get(m.conversation_id)||0)+1));}
  box.replaceChildren();if(!r.data?.length){const p=document.createElement("p");p.className="muted";p.textContent="Chưa có câu hỏi nào từ bệnh nhân.";box.append(p);}
  (r.data||[]).forEach(t=>{const p=pm.get(t.patient_user_id)||{};const b=document.createElement("button");b.type="button";b.className="qaThreadButton"+(t.id===activeAdminQaConversation?" selected":"")+(unread.get(t.id)?" unread":"");const title=document.createElement("strong");title.textContent=(p.display_name||p.username||"Bệnh nhân")+" · "+t.subject;const small=document.createElement("small");small.textContent=(unread.get(t.id)?"MỚI: "+unread.get(t.id)+" câu hỏi chưa đọc · ":"")+(t.status==="answered"?"Đã trả lời":t.status==="closed"?"Đã đóng":"Đang chờ")+" · "+qaDate(t.last_message_at)+" · "+(p.username||"");b.append(title,small);b.addEventListener("click",()=>openAdminQaConversation(t.id));box.append(b);});
  const n=[...unread.values()].reduce((a,b)=>a+b,0);$("adminQaStatus").textContent=n?"Có "+n+" câu hỏi chưa đọc.":"Danh sách đã cập nhật.";
  if(keep&&activeAdminQaConversation&&r.data.some(t=>t.id===activeAdminQaConversation))await renderAdminQaMessages(activeAdminQaConversation);
 }catch(err){console.error("Admin Q&A load failed",err);box.textContent="Chưa tải được hộp thư. Bấm Làm mới để thử lại.";}finally{adminQaBusy=false;}
}
async function renderAdminQaMessages(id){
 const tr=await db.from("patient_ai_conversations").select("id,patient_user_id,subject,status").eq("id",id).single();if(tr.error||!tr.data)return;const t=tr.data;
 const pair=await Promise.all([db.from("patient_ai_messages").select("id,sender_role,body,sources,created_at,is_read_by_admin").eq("conversation_id",id).order("created_at"),db.from("profiles").select("display_name,username,phone").eq("user_id",t.patient_user_id).single()]);
 if(pair[0].error)return;const p=pair[1].data||{};$("adminQaSubject").textContent=t.subject;$("adminQaPatientMeta").textContent="Bệnh nhân: "+(p.display_name||"Chưa có họ tên")+" · Tên đăng nhập: "+(p.username||"—")+(p.phone?" · SĐT: "+p.phone:"")+" · "+(t.status==="answered"?"Đã trả lời":t.status==="closed"?"Đã đóng":"Đang chờ");
 $("adminQaMessages").replaceChildren();(pair[0].data||[]).forEach(m=>qaAppendMessage($("adminQaMessages"),m,p.display_name||p.username||"Bệnh nhân"));const ids=(pair[0].data||[]).filter(m=>m.sender_role==="patient"&&!m.is_read_by_admin).map(m=>m.id);if(ids.length)await db.from("patient_ai_messages").update({is_read_by_admin:true}).in("id",ids);$("adminQaChat").hidden=false;$("adminQaMessages").scrollTop=$("adminQaMessages").scrollHeight;
}
async function openAdminQaConversation(id){activeAdminQaConversation=id;await renderAdminQaMessages(id);await loadAdminQaThreads(false);}
$("refreshAdminQa")?.addEventListener("click",()=>loadAdminQaThreads(true));
$("adminQaForm")?.addEventListener("submit",async e=>{e.preventDefault();if(user?.app_metadata?.role!=="admin"||!activeAdminQaConversation){$("adminQaReplyStatus").textContent="Chọn một cuộc trò chuyện trước.";return;}const body=$("adminQaInput").value.trim();if(!body||body.length>6000)return;const c=await db.from("patient_ai_conversations").select("patient_user_id").eq("id",activeAdminQaConversation).single();if(c.error||!c.data){$("adminQaReplyStatus").textContent="Không tìm thấy hội thoại.";return;}const btn=$("adminQaSend");btn.disabled=true;btn.textContent="Đang gửi…";const r=await db.from("patient_ai_messages").insert({conversation_id:activeAdminQaConversation,patient_user_id:c.data.patient_user_id,sender_role:"doctor",body});btn.disabled=false;btn.textContent="Gửi trả lời";if(r.error){$("adminQaReplyStatus").textContent="Chưa gửi được câu trả lời. Vui lòng thử lại.";return;}$("adminQaInput").value="";$("adminQaReplyStatus").textContent="Đã gửi câu trả lời cho bệnh nhân.";await renderAdminQaMessages(activeAdminQaConversation);await loadAdminQaThreads(false);});


document.querySelectorAll(".logout").forEach(button=>button.addEventListener("click",async()=>{
 if(button.dataset.loggingOut==="true")return;
 button.dataset.loggingOut="true";
 button.disabled=true;
 button.textContent="Đang đăng xuất…";
 try {
  const {error}=await db.auth.signOut({scope:"local"});
  if(error)console.error("Logout signOut error; clearing local session",error);
 } catch(error) {
  // Supabase may throw before clearing local storage if its logout request fails.
  console.error("Logout request failed; clearing local session locally",error);
 } finally {
  // Force-clear this project's persisted session even if the Auth request fails.
  try {
   const authStorageKey="sb-ckwhjyzomppsdplnkdeq-auth-token";
   localStorage.removeItem(authStorageKey);
   localStorage.removeItem(authStorageKey+"-code-verifier");
  } catch(storageError) {
   console.error("Could not clear Supabase local storage",storageError);
  }
  user=null;profile=null;records=[];selectedPatient=null;patientDirectory=[];
  window.location.replace("index.html?refresh=logoutfix20261011b");
 }
}));

(async()=>{const {data}=await db.auth.getSession();if(data.session){user=data.session.user;await routeUser();}})();
setInterval(()=>{const panel=$("adminQaPanel");if(user?.app_metadata?.role==="admin"&&!$("adminView").hidden&&panel&&!panel.hidden)loadAdminQaThreads(true);},30000);
let activeDueReminderGroup=null;
async function loadDueDateReminders(){
 const panel=$("adminDueDatePanel"),list=$("adminDueDateReminderList"),status=$("adminDueDateReminderStatus");
 if(!panel||!list||!status||user?.app_metadata?.role!=="admin")return;
 list.replaceChildren();status.textContent="Đang kiểm tra ngày dự sinh…";
 const {data:followups,error}=await db.from("patient_due_date_followups").select("patient_user_id,birth_status,actual_birth_date,updated_at");
 if(error){status.textContent="Chưa tải được trạng thái theo dõi ngày dự sinh. Vui lòng tải lại trang hoặc thử nút Làm mới.";return;}
 const saved=new Map((followups||[]).map(r=>[r.patient_user_id,r]));
 // Lấy ngày khám gần nhất của từng bệnh nhân để ưu tiên người vừa được cập nhật số liệu.
 const {data:visitRows,error:visitError}=await db.from("fetal_weight_records")
  .select("patient_user_id,scan_date")
  .order("scan_date",{ascending:false})
  .range(0,9999);
 if(visitError){status.textContent="Không tải được ngày khám gần nhất để sắp xếp danh sách. Vui lòng bấm Làm mới.";console.error("Không tải được ngày khám gần nhất:",visitError);return;}
 const latestVisitByPatient=new Map();
 (visitRows||[]).forEach(r=>{if(r.patient_user_id&&r.scan_date&&!latestVisitByPatient.has(r.patient_user_id))latestVisitByPatient.set(r.patient_user_id,r.scan_date);});
 const today=todayLocal();
 const pending=(patientDirectory||[])
  .filter(p=>p.due_date&&(saved.get(p.user_id)?.birth_status!=="delivered"))
  .map(p=>{
   const diff=Math.round((Date.parse(p.due_date+"T00:00:00Z")-Date.parse(today+"T00:00:00Z"))/86400000);
   return {...p,dueDiff:diff,latestVisitDate:latestVisitByPatient.get(p.user_id)||null,followup:saved.get(p.user_id)||{birth_status:"pending"}};
  })
  .filter(p=>p.dueDiff<0||(p.dueDiff>=0&&p.dueDiff<=35))
  .sort((a,b)=>{
   if(a.latestVisitDate&&b.latestVisitDate)return b.latestVisitDate.localeCompare(a.latestVisitDate)||a.due_date.localeCompare(b.due_date);
   if(a.latestVisitDate)return -1;
   if(b.latestVisitDate)return 1;
   return a.due_date.localeCompare(b.due_date);
  });
 const groups=[
  {key:"week3",title:"Còn 3 tuần đến ngày sinh",subtitle:"Thai 35 tuần đến 36 tuần 6 ngày",countId:"adminDueWeek3Count",items:pending.filter(p=>p.dueDiff>=22&&p.dueDiff<=35)},
  {key:"week2",title:"Còn 2 tuần đến ngày sinh",subtitle:"Thai 37 tuần đến 37 tuần 6 ngày",countId:"adminDueWeek2Count",items:pending.filter(p=>p.dueDiff>=15&&p.dueDiff<=21)},
  {key:"birthweek",title:"Tuần sinh",subtitle:"Thai 38 đến 40 tuần",countId:"adminDueBirthWeekCount",items:pending.filter(p=>p.dueDiff>=0&&p.dueDiff<=14)},
  {key:"overdue",title:"Quá ngày, chưa xác nhận sinh",subtitle:"Ngày dự sinh đã qua",countId:"adminOverdueCount",items:pending.filter(p=>p.dueDiff<0)}
 ];
 groups.forEach(g=>$(g.countId).textContent=String(g.items.length));
 const summaryCards=[["week3","adminDueWeek3Count"],["week2","adminDueWeek2Count"],["birthweek","adminDueBirthWeekCount"],["overdue","adminOverdueCount"]];
 summaryCards.forEach(([key,countId])=>{
  const card=$(countId)?.closest(".dueSummaryCard");
  if(!card)return;
  card.setAttribute("role","button");card.tabIndex=0;
  card.setAttribute("aria-pressed",String(activeDueReminderGroup===key));
  card.classList.toggle("activeDueSummary",activeDueReminderGroup===key);
  const toggle=()=>{activeDueReminderGroup=activeDueReminderGroup===key?null:key;loadDueDateReminders();};
  if(card.dataset.dueFilterBound!=="1"){card.addEventListener("click",toggle);card.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();toggle();}});card.dataset.dueFilterBound="1";}
 });
 if(!activeDueReminderGroup){status.textContent="Đã cập nhật lúc "+new Date().toLocaleTimeString("vi-VN",{hour:"2-digit",minute:"2-digit"})+". Bấm một ô thống kê để xem bệnh nhân thuộc nhóm đó.";return;}
 const visibleGroups=groups.filter(g=>g.key===activeDueReminderGroup);
 if(!pending.length){
  const empty=document.createElement("p");empty.className="muted";empty.textContent="Hiện chưa có bệnh nhân trong các giai đoạn từ thai 35 tuần trở lên cần theo dõi ngày dự sinh.";
  list.append(empty);status.textContent="Đã cập nhật lúc "+new Date().toLocaleTimeString("vi-VN",{hour:"2-digit",minute:"2-digit"});return;
 }
 visibleGroups.forEach(g=>{
  const section=document.createElement("section");section.className="dueReminderGroup "+g.key;
  const heading=document.createElement("div");heading.className="dueReminderGroupHead";
  const title=document.createElement("h3");title.textContent=g.title;
  const subtitle=document.createElement("p");subtitle.className="muted";subtitle.textContent=g.subtitle;
  const count=document.createElement("span");count.className="dueReminderGroupCount";count.textContent=String(g.items.length);
  heading.append(document.createElement("div"));heading.firstChild.append(title,subtitle);heading.append(count);section.append(heading);
  if(!g.items.length){
   const empty=document.createElement("p");empty.className="muted dueGroupEmpty";empty.textContent="Chưa có bệnh nhân trong nhóm này.";section.append(empty);
  }
  g.items.forEach(p=>{
   const diff=p.dueDiff;
   const card=document.createElement("article");card.className="dueReminderItem";
   const details=document.createElement("div");details.className="dueReminderDetails";
   const name=document.createElement("button");name.type="button";name.className="dueReminderPatientName";name.textContent=p.display_name||p.username||"Bệnh nhân";name.setAttribute("aria-expanded","false");
   const patientDetail=document.createElement("div");patientDetail.className="dueReminderPatientProfile";patientDetail.hidden=true;
   let detailLoaded=false;
   name.addEventListener("click",async()=>{
    const opening=patientDetail.hidden;
    patientDetail.hidden=!opening;name.setAttribute("aria-expanded",String(opening));
    if(!opening||detailLoaded)return;
    patientDetail.textContent="Đang tải thông tin hồ sơ…";
    const {data:profileData,error:profileError}=await db.from("profiles").select("username,display_name,date_of_birth,phone,address,para,medical_history,pre_pregnancy_weight_kg,height_cm,ultrasound_abnormalities,due_date").eq("user_id",p.user_id).maybeSingle();
    if(profileError||!profileData){patientDetail.textContent="Không tải được thông tin hồ sơ. Vui lòng thử lại.";return;}
    patientDetail.replaceChildren();
    const fields=[
     ["Họ tên",profileData.display_name],
     ["Ngày sinh",profileData.date_of_birth?dateVi(profileData.date_of_birth):null],
     ["Tên đăng nhập",profileData.username],
     ["Số điện thoại",profileData.phone],
     ["Địa chỉ",profileData.address],
     ["PARA",profileData.para],
     ["Tiền sử bệnh",profileData.medical_history],
     ["Cân nặng trước mang thai",profileData.pre_pregnancy_weight_kg!=null?String(profileData.pre_pregnancy_weight_kg).replace(".",",")+" kg":null],
     ["Chiều cao",profileData.height_cm!=null?String(profileData.height_cm).replace(".",",")+" cm":null],
     ["BMI trước mang thai",(()=>{const w=Number(profileData.pre_pregnancy_weight_kg),h=Number(profileData.height_cm);if(profileData.pre_pregnancy_weight_kg==null||profileData.height_cm==null||!Number.isFinite(w)||!Number.isFinite(h)||w<=0||h<=0)return "Chưa đủ dữ liệu cân nặng và chiều cao trước mang thai";const bmi=w/Math.pow(h/100,2),category=bmi<18.5?"thiếu cân":bmi<23?"bình thường":bmi<25?"thừa cân":"béo phì";return bmi.toLocaleString("vi-VN",{minimumFractionDigits:1,maximumFractionDigits:1})+" kg/m² ("+category+" theo ngưỡng tham khảo châu Á)"})()],
     ["Chú ý thai kỳ lần này",profileData.ultrasound_abnormalities],
     ["Ngày dự sinh",profileData.due_date?dateVi(profileData.due_date):null],
     ["Tuổi thai theo ngày khám",profileData.due_date?gestationText(gestationAt(profileData.due_date,todayLocal())):null]
    ];
    fields.forEach(([label,value])=>{const line=document.createElement("div");const strong=document.createElement("strong");strong.textContent=label+": ";line.append(strong,document.createTextNode(value||"Chưa cập nhật"));patientDetail.append(line);});
    detailLoaded=true;
   });
   const meta=document.createElement("p");meta.className="muted";
   meta.textContent="Ngày dự sinh: "+dateVi(p.due_date)+(p.phone?" · SĐT: "+p.phone:"");
   const urgency=document.createElement("span");urgency.className="dueReminderBadge "+(diff<0?"overdue":diff<=7?"today":"soon");
   urgency.textContent=diff<0?"Quá ngày dự sinh "+Math.abs(diff)+" ngày":diff===0?"Đến ngày dự sinh hôm nay":"Còn "+diff+" ngày đến dự sinh";
   details.append(name,meta,urgency,patientDetail);
   const controls=document.createElement("div");controls.className="dueReminderControls";
   const label=document.createElement("label");label.textContent="Kết quả liên hệ";
   const select=document.createElement("select");select.className="dueReminderStatusSelect";
   [["pending","Chưa xác nhận"],["not_yet","Đã liên hệ – chưa sinh"],["delivered","Đã xác nhận sinh"]].forEach(([value,text])=>{const opt=document.createElement("option");opt.value=value;opt.textContent=text;select.append(opt);});
   select.value=p.followup.birth_status||"pending";label.append(select);
   const save=document.createElement("button");save.type="button";save.className="primary dueReminderSave";save.textContent="Lưu trạng thái";
   save.addEventListener("click",async()=>{
    if(user?.app_metadata?.role!=="admin"){status.textContent="Bạn cần quyền quản trị để cập nhật trạng thái.";return;}
    const nextStatus=select.value;
    let birthDetails=null,previousPostpartum=null;
    if(nextStatus==="delivered"){
     const {data:existing,error:existingError}=await db.from("patient_postpartum_profiles").select("*").eq("patient_user_id",p.user_id).maybeSingle();
     if(existingError){status.textContent="Không đọc được hồ sơ sau sinh của "+(p.display_name||p.username)+". Chưa thay đổi trạng thái.";return;}
     previousPostpartum=existing||null;
     const enteredDate=prompt("Nhập ngày sinh thực tế của bé (dd/mm/yyyy):",isoToDateVi(existing?.birth_date||todayLocal()));
     if(enteredDate===null)return;
     const birth_date=dueDateIso(enteredDate.trim());
     if(!birth_date||birth_date>todayLocal()){alert("Ngày sinh không hợp lệ. Nhập theo dd/mm/yyyy và không chọn ngày tương lai.");return;}
     const sexDefault=existing?.sex==="male"?"1":existing?.sex==="female"?"2":"";
     const enteredSex=prompt("Chọn giới tính của bé:\nNhập 1 = Bé trai; 2 = Bé gái.",sexDefault);
     if(enteredSex===null)return;
     const sexChoice=enteredSex.trim();
     if(!["1","2"].includes(sexChoice)){alert("Vui lòng nhập 1 (bé trai) hoặc 2 (bé gái).");return;}
     const weightRaw=prompt("Cân nặng lúc sinh (gram, có thể để trống):",existing?.birth_weight_g!=null?String(existing.birth_weight_g):"");
     if(weightRaw===null)return;
     const lengthRaw=prompt("Chiều dài lúc sinh (cm, có thể để trống):",existing?.birth_length_cm!=null?String(existing.birth_length_cm):"");
     if(lengthRaw===null)return;
     const weightText=weightRaw.trim(),lengthText=lengthRaw.trim();
     const weight=weightText===""?(existing?.birth_weight_g??null):Number(weightText);
     const length=lengthText===""?(existing?.birth_length_cm??null):Number(lengthText);
     if(weight!==null&&(!Number.isFinite(weight)||weight<300||weight>8000)){alert("Cân nặng lúc sinh phải từ 300 đến 8000 gram.");return;}
     if(length!==null&&(!Number.isFinite(length)||length<20||length>70)){alert("Chiều dài lúc sinh phải từ 20 đến 70 cm.");return;}
     birthDetails={patient_user_id:p.user_id,birth_date,sex:sexChoice==="1"?"male":"female",birth_weight_g:weight,birth_length_cm:length,status:"confirmed",source:"doctor",confirmed_by:user.id,confirmed_at:new Date().toISOString(),updated_at:new Date().toISOString()};
    }
    save.disabled=true;select.disabled=true;save.textContent="Đang lưu…";
    status.textContent=nextStatus==="delivered"?"Đang lưu thông tin sinh và chuyển hồ sơ…":"Đang lưu trạng thái…";
    if(birthDetails){
     const {error:birthError}=await db.from("patient_postpartum_profiles").upsert(birthDetails,{onConflict:"patient_user_id"});
     if(birthError){save.disabled=false;select.disabled=false;save.textContent="Lưu trạng thái";status.textContent="Không lưu được thông tin sinh: "+birthError.message;return;}
    }
    const followupPayload={patient_user_id:p.user_id,birth_status:nextStatus,actual_birth_date:birthDetails?.birth_date??null,updated_by:user.id,updated_at:new Date().toISOString()};
    const {error:saveError}=await db.from("patient_due_date_followups").upsert(followupPayload,{onConflict:"patient_user_id"});
    if(saveError){
     if(birthDetails){
      if(previousPostpartum){const rollback=await db.from("patient_postpartum_profiles").upsert(previousPostpartum,{onConflict:"patient_user_id"});if(rollback.error)console.error("Postpartum rollback failed",rollback.error);}
      else{const rollback=await db.from("patient_postpartum_profiles").delete().eq("patient_user_id",p.user_id);if(rollback.error)console.error("Postpartum rollback failed",rollback.error);}
     }
     save.disabled=false;select.disabled=false;save.textContent="Lưu trạng thái";
     status.textContent="Không lưu được trạng thái theo dõi sản khoa: "+saveError.message+". Hệ thống đã thử khôi phục hồ sơ sau sinh; vui lòng kiểm tra lại.";
     return;
    }
    save.disabled=false;select.disabled=false;save.textContent="Lưu trạng thái";
    status.textContent=nextStatus==="delivered"?"Đã xác nhận sinh. Hồ sơ đã được chuyển sang Quản trị sau sinh.":"Đã lưu trạng thái của "+(p.display_name||p.username)+".";
    await loadPatients();
   });
   controls.append(label,save);card.append(details,controls);section.append(card);
  });
  list.append(section);
 });
 status.textContent="Đã cập nhật lúc "+new Date().toLocaleTimeString("vi-VN",{hour:"2-digit",minute:"2-digit"})+". Danh sách gồm thai từ 35 tuần trở lên; bệnh nhân đã xác nhận sinh sẽ không còn trong danh sách nhắc.";
}

$("refreshDueDateReminders")?.addEventListener("click",async()=>{await loadPatients();});
function showAdminView(view){
 const panels={
  pregnancy:$("pregnancyAdmin"),
  obstetric:$("adminDueDatePanel"),
  postpartum:$("postpartumAdminPanel"),
  registration:$("registrationApprovalPanel"),
  infertility:$("infertilityAdminPanel"),
  gynecology:$("gynecologyAdminPanel"),
  stats:$("patientAccessStatsPanel"),
  birthday:$("birthdayReminderPanel")
 };
 // Also close secondary admin work areas so only the chosen dashboard section remains.
 ["recordEntryPanel","adminQaPanel","testUploadPanel"].forEach(id=>{const el=$(id);if(el)el.hidden=true;});
 Object.entries(panels).forEach(([key,panel])=>{
  if(panel)panel.hidden=(key!==view);
 });
 ["togglePregnancyAdmin","toggleObstetricTracking","togglePostpartumAdmin","toggleRegistrationApproval","toggleInfertilityAdmin","toggleGynecologyAdmin","togglePatientAccessStats","toggleBirthdayReminder"].forEach((id,index)=>{
  const button=$(id);if(!button)return;
  const selected=["pregnancy","obstetric","postpartum","registration","infertility","gynecology","stats","birthday"][index]===view;
  button.classList.toggle("active",selected);
  button.setAttribute("aria-expanded",String(selected));
 });
 if(view==="pregnancy"){setAdminPatientCount("pregnancy",adminPatientCounts);loadPatients();}
 if(view==="obstetric"){setAdminPatientCount("obstetric",adminPatientCounts);loadPatients();}
 if(view==="registration")loadRegistrationRequests();
 const active=panels[view];
 if(active)active.scrollIntoView({behavior:"smooth",block:"start"});
}
window.showAdminView = showAdminView;
$("togglePregnancyAdmin")?.addEventListener("click",()=>showAdminView("pregnancy"));
$("toggleObstetricTracking")?.addEventListener("click",()=>{staleObstetricFilterIds=null;renderPatientOptions();showAdminView("obstetric");});
$("togglePostpartumAdmin")?.addEventListener("click",()=>showAdminView("postpartum"));
$("toggleRegistrationApproval")?.addEventListener("click",()=>showAdminView("registration"));
$("togglePatientAccessStats")?.addEventListener("click",()=>{
 showAdminView("stats");
 loadPatientAccessStats();
});
// Pending patient registration review queue. Selecting a request prefills the existing
// secure admin-created-account form; the request is approved only after account creation succeeds.
function registrationDateInput(iso){if(!iso)return "";const parts=String(iso).split("-");return parts.length===3?parts[2]+"/"+parts[1]+"/"+parts[0]:"";}
async function loadRegistrationRequests(){
 const list=$("registrationRequestsList"),status=$("registrationRequestsStatus"),count=$("registrationRequestCount");
 if(!list||!status)return;
 if(user?.app_metadata?.role!=="admin"){status.textContent="Đăng nhập bằng tài khoản bác sĩ để xem yêu cầu đăng ký.";list.replaceChildren();if(count)count.textContent="—";return;}
 status.textContent="Đang tải yêu cầu đăng ký…";list.replaceChildren();
 const {data,error}=await db.from("patient_registration_requests").select("id,display_name,date_of_birth,phone,address,due_date,medical_history,status,created_at").eq("status","pending").order("created_at",{ascending:true});
 if(error){status.textContent="Không tải được yêu cầu. Vui lòng bấm Làm mới.";console.error(error);return;}
 count.textContent=String(data?.length||0);
 if(!data?.length){status.textContent="Không có hồ sơ đăng ký nào đang chờ duyệt.";list.innerHTML='<div class="registrationRequestEmpty">Danh sách đang trống.</div>';return;}
 status.textContent="Có "+data.length+" hồ sơ đang chờ bác sĩ xem xét.";
 data.forEach(request=>{
  const card=document.createElement("article");card.className="registrationRequestCard";
  const title=document.createElement("h3");title.textContent=request.display_name||"Chưa có họ tên";
  const meta=document.createElement("div");meta.className="registrationRequestMeta";
  const fields=[["Số điện thoại",request.phone],["Địa chỉ",request.address],["Ngày sinh",request.date_of_birth?dateVi(request.date_of_birth):"Chưa cung cấp"],["Ngày dự sinh",request.due_date?dateVi(request.due_date):"Chưa cung cấp"],["Tiền sử / thông tin",request.medical_history||"Chưa cung cấp"],["Ngày gửi",request.created_at?new Date(request.created_at).toLocaleString("vi-VN"):"—"]];
  fields.forEach(([label,value])=>{const row=document.createElement("div");row.textContent=label+": "+value;meta.append(row);});
  const actions=document.createElement("div");actions.className="registrationRequestActions";
  const accept=document.createElement("button");accept.type="button";accept.className="primary";accept.textContent="Tiếp nhận và tạo tài khoản";
  accept.addEventListener("click",()=>{
   if(user?.app_metadata?.role!=="admin"){alert("Bạn cần quyền quản trị.");return;}
   const form=$("createPatientForm"),toggle=$("toggleCreatePatient");
   if(!form||!toggle){alert("Không tìm thấy biểu mẫu tạo tài khoản.");return;}
   $("newPatientName").value=(request.display_name||"").toLocaleUpperCase("vi-VN");
   $("newPatientDob").value=registrationDateInput(request.date_of_birth);
   $("newPatientPhone").value=request.phone||"";
   $("newPatientAddress").value=(request.address||"").toLocaleUpperCase("vi-VN");
   $("newPatientHistory").value=request.medical_history||"";
   $("newPatientDueDate").value=registrationDateInput(request.due_date);
   let hidden=$("registrationRequestId");
   if(!hidden){hidden=document.createElement("input");hidden.type="hidden";hidden.id="registrationRequestId";hidden.name="registrationRequestId";form.append(hidden);}
   hidden.value=request.id;
   if(form.hidden){form.hidden=false;toggle.setAttribute("aria-expanded","true");toggle.textContent="Đóng biểu mẫu tạo tài khoản";}
   $("createMessage").textContent="Đã điền thông tin từ hồ sơ đăng ký. Bác sĩ hãy chọn tên đăng nhập và mật khẩu ban đầu, sau đó bấm Tạo tài khoản.";
   $("newUsername").focus();
   $("pregnancyAdmin").hidden=false;$("adminDueDatePanel").hidden=true;
   $("togglePregnancyAdmin").classList.add("active");$("toggleObstetricTracking").classList.remove("active");
   $("registrationApprovalPanel")?.scrollIntoView({behavior:"smooth",block:"start"});
   form.scrollIntoView({behavior:"smooth",block:"start"});
  });
  const reject=document.createElement("button");reject.type="button";reject.className="secondary";reject.textContent="Từ chối";
  reject.addEventListener("click",async()=>{
   if(user?.app_metadata?.role!=="admin"){alert("Bạn cần quyền quản trị.");return;}
   if(!confirm("Từ chối yêu cầu đăng ký của "+(request.display_name||"bệnh nhân")+"?"))return;
   const {data:reviewedRequest,error:updateError}=await db.from("patient_registration_requests").update({status:"rejected",reviewed_by:user.id,reviewed_at:new Date().toISOString()}).eq("id",request.id).eq("status","pending").select("id").maybeSingle();
   if(updateError){alert("Không từ chối được yêu cầu đăng ký. Vui lòng kiểm tra quyền UPDATE của bảng patient_registration_requests.");console.error(updateError);return;}
   if(!reviewedRequest){alert("Yêu cầu này đã được xử lý hoặc không còn ở trạng thái chờ. Bấm Làm mới để cập nhật danh sách.");await loadRegistrationRequests();return;}
   await loadRegistrationRequests();
  });
  actions.append(accept,reject);card.append(title,meta,actions);list.append(card);
 });
}
$("refreshRegistrationRequests")?.addEventListener("click",loadRegistrationRequests);



async function loadPatientAccessStats(){
 const status=document.getElementById("patientAccessStatsStatus");
 const cards=document.getElementById("patientAccessStatsCards");
 const recent=document.getElementById("patientAccessRecentList");
 const daily=document.getElementById("patientAccessDailyChart");
 if(!status||!cards||!recent)return;
 status.textContent="Đang tải thống kê…";
 cards.replaceChildren();recent.replaceChildren();
 try{
  const {data,error}=await db.rpc("get_patient_access_stats");
  if(error)throw error;
  const stats=data||{};
  const values=[
   ["Tổng lượt đăng nhập",stats.total_logins||0],
   ["Bệnh nhân đã từng đăng nhập",stats.unique_patients||0],
   ["Lượt đăng nhập 7 ngày",stats.logins_7d||0],
   ["Bệnh nhân 7 ngày",stats.unique_7d||0],
   ["Lượt đăng nhập 30 ngày",stats.logins_30d||0],
   ["Bệnh nhân 30 ngày",stats.unique_30d||0]
  ];
  values.forEach(([label,value])=>{
   const card=document.createElement("article");card.className="patientAccessStatCard";
   const number=document.createElement("strong");number.textContent=new Intl.NumberFormat("vi-VN").format(Number(value)||0);
   const caption=document.createElement("span");caption.textContent=label;
   card.append(number,caption);cards.append(card);
  });
  if(daily){
   daily.replaceChildren();
   const days=Array.isArray(stats.daily)?stats.daily:[];
   const peak=Math.max(1,...days.map(day=>Number(day.logins)||0));
   days.forEach(day=>{
    const bar=document.createElement("div");bar.className="patientAccessDay";
    const value=document.createElement("strong");value.textContent=String(Number(day.logins)||0);
    const track=document.createElement("div");track.className="patientAccessBarTrack";
    const fill=document.createElement("span");fill.className="patientAccessBarFill";fill.style.height=Math.max(3,((Number(day.logins)||0)/peak)*100)+"%";track.append(fill);
    const label=document.createElement("small");label.textContent=new Date(day.date+"T12:00:00+07:00").toLocaleDateString("vi-VN",{day:"2-digit",month:"2-digit"});
    bar.title=label.textContent+": "+(Number(day.logins)||0)+" lượt, "+(Number(day.unique_patients)||0)+" bệnh nhân";
    bar.append(value,track,label);daily.append(bar);
   });
  }
  const entries=Array.isArray(stats.recent)?stats.recent:[];
  if(!entries.length){const empty=document.createElement("p");empty.className="muted";empty.textContent="Chưa có lượt đăng nhập bệnh nhân được ghi nhận kể từ khi kích hoạt.";recent.append(empty);}
  entries.forEach(entry=>{
   const row=document.createElement("div");row.className="patientAccessRecentRow";
   const name=document.createElement("strong");name.textContent=entry.display_name||entry.username||"Bệnh nhân";
   const time=document.createElement("span");time.textContent=entry.created_at?new Date(entry.created_at).toLocaleString("vi-VN",{dateStyle:"short",timeStyle:"short"}):"—";
   row.append(name,time);recent.append(row);
  });
  status.textContent="Đã cập nhật thống kê. Dữ liệu được tính từ thời điểm bật chức năng.";
 }catch(error){
  console.error("Patient access stats failed:",error);
  status.textContent="Không tải được thống kê truy cập. Vui lòng thử lại hoặc kiểm tra quyền Supabase.";
 }
}
(function setupPatientAccessStats(){
 const refresh=document.getElementById("refreshPatientAccessStats");
 refresh?.addEventListener("click",loadPatientAccessStats);
})();
