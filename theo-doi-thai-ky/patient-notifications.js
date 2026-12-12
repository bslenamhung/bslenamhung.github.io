const db=window.__BSHUNG_SUPABASE_CLIENT__;
const $=id=>document.getElementById(id);
let currentUserId=null,notificationsBusy=false;
const pad=n=>String(n).padStart(2,"0");
const localDate=d=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
const addDays=(iso,n)=>{const d=new Date(iso+"T12:00:00");d.setDate(d.getDate()+n);return localDate(d);};
const dateVi=iso=>iso?new Date(iso+"T12:00:00").toLocaleDateString("vi-VN"):"";
const daysBetween=(a,b)=>Math.round((Date.parse(a+"T00:00:00Z")-Date.parse(b+"T00:00:00Z"))/86400000);
const eventKey=(type,key,lead)=>[type,key,lead].join(":");
async function addNotification(item){
 const {error}=await db.from("patient_notifications").upsert({patient_user_id:currentUserId,event_key:item.event_key,notification_type:item.type,title:item.title,body:item.body,event_date:item.date||null,target:item.target||null},{onConflict:"patient_user_id,event_key",ignoreDuplicates:true});
 if(error&&error.code!=="23505")console.warn("Notification insert failed",error);
}
async function collectCalendarReminders(){
 const uid=currentUserId,now=new Date(),today=localDate(now);
 for(const key of ["bsHungCalendarReminders:"+uid,"bsHungLunarCalendarReminders:"+uid]){
  let items=[];try{items=JSON.parse(localStorage.getItem(key)||"[]");}catch(_){}
  for(const item of items){
   const md=item.monthDay||(item.date?item.date.slice(5):"");
   if(!/^\d{2}-\d{2}$/.test(md))continue;
   // Solar calendar reminders can be converted directly. Lunar reminders stay
   // in the calendar until its lunar-to-solar converter supplies the date.
   if(key.includes("LunarCalendar"))continue;
   let date=now.getFullYear()+"-"+md;if(date<today)date=(now.getFullYear()+1)+"-"+md;
   const diff=daysBetween(date,today);
   if(diff>=0&&diff<=1)await addNotification({event_key:eventKey("calendar-solar",item.id||md,diff),type:"calendar",title:"Ngày quan trọng trong Lịch vạn niên",body:(item.text||"Ngày quan trọng")+(diff===0?" — hôm nay.":" — ngày mai."),date,target:"#patientDigitalPanel"});
  }
 }
}
async function collectClinicalReminders(){
 const today=localDate(new Date()),through=addDays(today,3);
 const [profileResult,visitResult,vaccineResult]=await Promise.all([
  db.from("profiles").select("due_date").eq("user_id",currentUserId).maybeSingle(),
  db.from("fetal_weight_records").select("follow_up_date").eq("patient_user_id",currentUserId).not("follow_up_date","is",null).gte("follow_up_date",today).lte("follow_up_date",through),
  db.from("patient_vaccination_records").select("id,vaccine_name,dose_label,planned_date").eq("patient_user_id",currentUserId).eq("status","planned").not("planned_date","is",null).gte("planned_date",today).lte("planned_date",through)
 ]);
 if(profileResult.data?.due_date){const date=profileResult.data.due_date,diff=daysBetween(date,today);if(diff>=0&&diff<=3)await addNotification({event_key:eventKey("due-date",date,diff),type:"pregnancy",title:"Mốc ngày dự sinh",body:diff===0?"Hôm nay là ngày dự sinh theo hồ sơ. Vui lòng liên hệ phòng khám để được hướng dẫn.":"Còn "+diff+" ngày đến ngày dự sinh theo hồ sơ.",date,target:"#patientProfileDisclosure"});}
 for(const row of visitResult.data||[]){const diff=daysBetween(row.follow_up_date,today);if(diff>=0&&diff<=3)await addNotification({event_key:eventKey("follow-up",row.follow_up_date,diff),type:"appointment",title:"Nhắc lịch tái khám",body:diff===0?"Hôm nay là ngày tái khám.":"Bạn có lịch tái khám sau "+diff+" ngày.",date:row.follow_up_date,target:"#antenatalScheduleSection"});}
 for(const row of vaccineResult.data||[]){const diff=daysBetween(row.planned_date,today);if(diff>=0&&diff<=3)await addNotification({event_key:eventKey("vaccine",row.id,diff),type:"vaccine",title:"Nhắc lịch tiêm chủng",body:(row.vaccine_name||"Vắc xin")+(row.dose_label?" · "+row.dose_label:"")+(diff===0?" — đến lịch hôm nay.":" — còn "+diff+" ngày."),date:row.planned_date,target:"#maternalVaccineSection"});}
}
async function collectWeeklyScheduleUpdate(){
 try{const response=await fetch("../data.json",{cache:"no-store"});if(!response.ok)return;const data=await response.json(),src=String(data?.clinic?.weeklyScheduleImage||"").trim();if(src)await addNotification({event_key:"weekly-schedule:"+src,type:"clinic_schedule",title:"Lịch khám tuần này đã được cập nhật",body:"Phòng khám đã đăng tải lịch khám mới. Chạm để xem lịch.",target:"#weeklyPatientSchedulePanel"});}catch(error){console.warn("Could not check weekly schedule update",error);}
}
async function syncAppIconBadge(unread){
 try{
  if("setAppBadge" in navigator){if(unread>0)await navigator.setAppBadge(unread);else if("clearAppBadge" in navigator)await navigator.clearAppBadge();}
 }catch(error){console.warn("Could not update app icon badge",error);}
}
function renderNotifications(rows){
 const list=$("patientNotificationList"),badge=$("patientNotificationBadge");if(!list||!badge)return;
 const unread=rows.filter(x=>!x.read_at).length;badge.hidden=unread===0;badge.textContent=unread>99?"99+":String(unread);void syncAppIconBadge(unread);list.replaceChildren();
 if(!rows.length){const p=document.createElement("p");p.className="patientNotificationEmpty";p.textContent="Bạn đã xem tất cả thông báo.";list.append(p);return;}
 rows.forEach(row=>{const item=document.createElement("button");item.type="button";item.className="patientNotificationItem"+(!row.read_at?" unread":"");const title=document.createElement("strong");title.textContent=row.title;const body=document.createElement("p");body.textContent=row.body||"";const meta=document.createElement("small");meta.textContent=row.event_date?dateVi(row.event_date):new Date(row.created_at).toLocaleString("vi-VN");item.append(title,body,meta);item.addEventListener("click",async()=>{if(!row.read_at)await db.from("patient_notifications").update({read_at:new Date().toISOString()}).eq("id",row.id).eq("patient_user_id",currentUserId);$("patientNotificationPanel").hidden=true;if(row.target==="#patientDigitalPanel")document.getElementById("patientBottomNav")?.querySelector('[data-target="digital"]')?.click();else if(row.target==="#weeklyPatientSchedulePanel")document.getElementById("patientBottomNav")?.querySelector('[data-target="weeklySchedule"]')?.click();else if(row.target)document.querySelector(row.target)?.scrollIntoView({behavior:"smooth",block:"start"});await refreshNotifications();});list.append(item);});
}
async function refreshNotifications(){
 if(!currentUserId||notificationsBusy)return;notificationsBusy=true;
 try{const {data,error}=await db.from("patient_notifications").select("id,event_key,title,body,event_date,target,read_at,created_at").eq("patient_user_id",currentUserId).is("read_at",null).order("created_at",{ascending:false}).limit(60);if(error)throw error;renderNotifications(data||[]);}catch(error){console.error("Could not load patient notifications",error);const list=$("patientNotificationList");if(list)list.textContent="Chưa tải được thông báo. Vui lòng thử lại.";}finally{notificationsBusy=false;}
}
async function initialize(userId){if(!db||!userId||currentUserId===userId)return;const bellWrap=$("patientNotificationWrap");if(bellWrap)bellWrap.hidden=false;currentUserId=userId;await Promise.allSettled([collectCalendarReminders(),collectClinicalReminders(),collectWeeklyScheduleUpdate()]);await refreshNotifications();}
document.addEventListener("DOMContentLoaded",()=>{const bell=$("patientNotificationBell"),panel=$("patientNotificationPanel");bell?.addEventListener("click",async()=>{const open=panel.hidden;panel.hidden=!open;bell.setAttribute("aria-expanded",String(open));if(open)await refreshNotifications();});$("patientNotificationMarkAll")?.addEventListener("click",async()=>{if(!currentUserId)return;await db.from("patient_notifications").update({read_at:new Date().toISOString()}).eq("patient_user_id",currentUserId).is("read_at",null);await refreshNotifications();});});
window.addEventListener("bs-hung-patient-authenticated",event=>initialize(event.detail?.userId));
