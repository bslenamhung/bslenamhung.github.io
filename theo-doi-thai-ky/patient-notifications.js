import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const db = window.__BSHUNG_SUPABASE_CLIENT__ || createClient("https://ckwhjyzomppsdplnkdeq.supabase.co","sb_publishable_FmJK_HkQxhoQ04dIzI1mCg_eupXeR48");
const $ = id => document.getElementById(id);
let userId=null, items=[], opened=false, poll=null, notificationChannel=null;
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const pad=n=>String(n).padStart(2,"0");
const today=()=>{const d=new Date();return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());};
const iso=d=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
const addDays=(d,n)=>{const x=new Date(d.getFullYear(),d.getMonth(),d.getDate(),12);x.setDate(x.getDate()+n);return x;};
const addMonths=(d,n)=>{const first=new Date(d.getFullYear(),d.getMonth()+n,1,12);const last=new Date(first.getFullYear(),first.getMonth()+1,0,12).getDate();return new Date(first.getFullYear(),first.getMonth(),Math.min(d.getDate(),last),12);};
const dateVi=v=>v?new Date(v+"T12:00:00").toLocaleDateString("vi-VN"):"";
function injectStyle(){
 if($("patient-notification-style"))return;
 const style=document.createElement("style");style.id="patient-notification-style";
 style.textContent=`
 .portalNavWrap{display:flex;align-items:center;gap:3px}
 .patientNotificationBell{position:relative;width:42px;height:42px;display:inline-flex;align-items:center;justify-content:center;border:0;border-radius:12px;background:transparent;color:#843651;cursor:pointer;touch-action:manipulation}
 .patientNotificationBell svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
 .patientNotificationBell:focus-visible{outline:3px solid #d58bab;outline-offset:2px}
 .patientNotificationCount{position:absolute;top:1px;right:0;min-width:17px;height:17px;padding:0 4px;border-radius:20px;background:#d92d55;color:#fff;font:700 10px/17px Arial,sans-serif;text-align:center}
 .patientNotificationCount[hidden]{display:none!important}
 .patientNotificationPanel{position:fixed;z-index:10050;top:calc(env(safe-area-inset-top,0px) + 72px);right:12px;width:min(390px,calc(100vw - 24px));max-height:min(72vh,620px);overflow:hidden;border:1px solid #eadfe5;border-radius:18px;background:#fff;box-shadow:0 14px 42px rgba(40,20,32,.2);color:#302630}
 .patientNotificationPanel[hidden]{display:none!important}
 .patientNotificationHead{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 16px;border-bottom:1px solid #f0e6eb;background:#fffafd}
 .patientNotificationHead strong{display:block;color:#843651;font-size:17px}
 .patientNotificationHead small{display:block;margin-top:3px;color:#786b75;font-size:12px}
 .patientNotificationActions{display:flex;align-items:center;gap:8px}
 .patientNotificationActions button{border:0;background:transparent;color:#843651;font-size:12px;font-weight:600;cursor:pointer}
 #patientNotificationClose{font-size:25px;line-height:1;width:28px;height:28px}
 .patientNotificationList{overflow:auto;max-height:calc(min(72vh,620px) - 62px);padding:8px}
 .patientNotificationItem{display:grid;gap:5px;width:100%;padding:12px;text-align:left;border:0;border-bottom:1px solid #f2e9ee;border-radius:10px;background:#fff;color:#302630;cursor:pointer}
 .patientNotificationItem.is-unread{background:#fff5f8}
 .patientNotificationItem strong{font-size:14px;line-height:1.35}
 .patientNotificationItem>span:not(.patientNotificationType){font-size:13px;line-height:1.45;color:#625762}
 .patientNotificationItem small{font-size:11px;color:#897d86}
 .patientNotificationType{font-size:10px;font-weight:800;letter-spacing:.04em;color:#a44870}
 .patientNotificationEmpty{padding:24px 12px;text-align:center;color:#817580;font-size:13px}
 .patientBirthdayCouponCode{display:block;padding:8px 10px;border:1px dashed #c46a91;border-radius:9px;background:#fff5f8;color:#843651;font-weight:700}
 .patientBirthdayCouponCopy{display:inline-flex;align-self:start;padding:8px 11px;border:1px solid #e6c5d4;border-radius:9px;background:#fff;color:#963d64;font:inherit;font-size:12px;font-weight:800;cursor:pointer}
 .patientBirthdayCouponCopy:focus-visible{outline:2px solid #b84e79;outline-offset:2px}

 @media(max-width:600px){.portalNavWrap{gap:0}.patientNotificationBell{width:38px;height:42px}.patientNotificationPanel{right:8px;width:calc(100vw - 16px)}}
 `;
 document.head.append(style);
}
function ensureUI(){
 const wrap=document.querySelector(".clinicHeader .portalNavWrap"),menu=$("portalMenuToggle");
 if(!wrap||!menu)return false;
 injectStyle();
 if(!$("patientNotificationBell")){
  const b=document.createElement("button");b.type="button";b.id="patientNotificationBell";b.className="patientNotificationBell";b.hidden=true;b.setAttribute("aria-label","Thông báo");b.setAttribute("aria-haspopup","dialog");b.setAttribute("aria-expanded","false");
  b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg><span class="patientNotificationCount" hidden></span>';
  wrap.insertBefore(b,menu);b.addEventListener("click",()=>opened?closePanel():openPanel());
 }
 if(!$("patientNotificationPanel")){
  const p=document.createElement("section");p.id="patientNotificationPanel";p.className="patientNotificationPanel";p.hidden=true;p.setAttribute("role","dialog");p.setAttribute("aria-label","Thông báo của bạn");
  p.innerHTML='<div class="patientNotificationHead"><div><strong>Thông báo</strong><small id="patientNotificationSummary">Đang tải thông báo…</small></div><div class="patientNotificationActions"><button id="patientNotificationReadAll" type="button">Đọc tất cả</button><button id="patientNotificationClose" type="button" aria-label="Đóng">×</button></div></div><div id="patientNotificationList" class="patientNotificationList" aria-live="polite"></div>';
  document.body.append(p);
  $("patientNotificationClose").addEventListener("click",closePanel);
  $("patientNotificationReadAll").addEventListener("click",markAllRead);
  p.addEventListener("click",async e=>{
   const copy=e.target.closest("[data-copy-code]");
   if(copy){
    e.stopPropagation();
    try{
     if(navigator.clipboard&&window.isSecureContext)await navigator.clipboard.writeText(copy.dataset.copyCode);
     else{
      const field=document.createElement("textarea");field.value=copy.dataset.copyCode;field.setAttribute("readonly","");field.style.position="fixed";field.style.opacity="0";document.body.append(field);field.select();
      const ok=document.execCommand("copy");field.remove();if(!ok)throw new Error("Không thể sao chép mã.");
     }
     copy.textContent="✓ Đã sao chép";
    }catch(error){copy.textContent="Không sao chép được";console.warn(error);}
    return;
   }
   const b=e.target.closest("[data-id]");if(b)openItem(b.dataset.id);
  });
  document.addEventListener("keydown",e=>{if(e.key==="Escape"&&opened)closePanel();});
  document.addEventListener("click",e=>{if(opened&&!e.target.closest("#patientNotificationPanel")&&!e.target.closest("#patientNotificationBell"))closePanel();});
 }
 return true;
}
function showBell(){
 const b=$("patientNotificationBell"),v=$("patientView");
 if(b)b.hidden=!userId||!v||v.hidden;
 if(b&&b.hidden)closePanel();
}
function base64UrlToUint8Array(value){
 const padding="=".repeat((4-value.length%4)%4);
 const raw=atob((value+padding).replace(/-/g,"+").replace(/_/g,"/"));
 return Uint8Array.from(raw,ch=>ch.charCodeAt(0));
}
let pushSetupPromise=null;
async function ensurePushSubscription(){
 if(pushSetupPromise)return pushSetupPromise;
 pushSetupPromise=(async()=>{
  if(!("serviceWorker" in navigator)||!("PushManager" in window)||!("Notification" in window))return;
  const isIOS=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
  const standalone=window.matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;
  if(isIOS&&!standalone)return;
  let permission=Notification.permission;
  if(permission==="default")permission=await Notification.requestPermission();
  if(permission!=="granted")return;
  const registration=await navigator.serviceWorker.ready;
  let subscription=await registration.pushManager.getSubscription();
  if(!subscription){
   const {data,error}=await db.functions.invoke("patient-push",{body:{action:"public_key"}});
   if(error||!data?.publicKey)throw error||new Error("Không lấy được khóa đăng ký thông báo.");
   subscription=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:base64UrlToUint8Array(data.publicKey)});
  }
  const {error}=await db.functions.invoke("patient-push",{body:{action:"subscribe",subscription:subscription.toJSON()}});
  if(error)throw error;
 })().catch(error=>console.warn("Chưa đăng ký được thông báo đẩy:",error)).finally(()=>{pushSetupPromise=null;});
 return pushSetupPromise;
}
function openPanel(){opened=true;$("patientNotificationPanel").hidden=false;$("patientNotificationBell").setAttribute("aria-expanded","true");ensurePushSubscription();refresh();}
function closePanel(){opened=false;const p=$("patientNotificationPanel"),b=$("patientNotificationBell");if(p)p.hidden=true;if(b)b.setAttribute("aria-expanded","false");}
function draw(){
 const list=$("patientNotificationList"),summary=$("patientNotificationSummary"),badge=$("patientNotificationBell")?.querySelector(".patientNotificationCount");
 if(!list||!summary||!badge)return;
 const unread=items.filter(x=>!x.read_at).length;summary.textContent=unread?unread+" thông báo chưa đọc":"Bạn đã xem hết thông báo";syncAppBadge(unread);
 badge.hidden=!unread;badge.textContent=unread>99?"99+":String(unread);list.replaceChildren();
 if(!items.length){const p=document.createElement("p");p.className="patientNotificationEmpty";p.textContent="Chưa có thông báo mới.";list.append(p);return;}
 items.forEach(row=>{
  const b=document.createElement("button");b.type="button";b.className="patientNotificationItem"+(row.read_at?"":" is-unread");b.dataset.id=row.id;
  const type=row.notification_type==="weekly_schedule"?"LỊCH KHÁM TUẦN NÀY":row.notification_type==="pregnancy_milestone"?"MỐC THAI KỲ":row.notification_type==="calendar_reminder"?"LỊCH VẠN NIÊN":row.notification_type==="appointment"?"LỊCH HẸN":row.notification_type==="doctor_message"?"BÁC SĨ NHẮN TIN":row.notification_type==="postpartum_followup"?"LỊCH KHÁM LẠI CỦA MẸ":row.notification_type==="vaccine_reminder"?"LỊCH TIÊM CHỦNG":row.notification_type==="postpartum_measurement_reminder"?"CẬP NHẬT CHỈ SỐ CỦA BÉ":row.notification_type==="birthday_gift"?"QUÀ SINH NHẬT":"PHÒNG KHÁM";
  const body=row.notification_type==="weekly_schedule"?"":row.body;
  const couponMatch=row.notification_type==="birthday_gift"?String(body||"").match(/Mã ưu đãi:\s*([A-Z0-9-]+)/i):null;
  b.innerHTML='<span class="patientNotificationType">'+esc(type)+'</span><strong>'+esc(row.title)+'</strong>'+(body?'<span>'+esc(body)+'</span>':"")+(couponMatch?'<span class="patientBirthdayCouponCode">Mã của bạn: <strong>'+esc(couponMatch[1])+'</strong></span><button type="button" class="patientBirthdayCouponCopy" data-copy-code="'+esc(couponMatch[1])+'">📋 Sao chép mã giảm giá 50.000đ</button>':"")+'<small>'+(row.event_date?dateVi(row.event_date):new Date(row.created_at).toLocaleDateString("vi-VN"))+'</small>';list.append(b);
 });
}
async function syncAppBadge(count){
 try{if(!("setAppBadge" in navigator))return;if(count>0)await navigator.setAppBadge(count);else if("clearAppBadge" in navigator)await navigator.clearAppBadge();}catch(error){console.debug("Không cập nhật được huy hiệu ứng dụng:",error);}
}
async function refresh(){
 if(!userId)return;
 const {data,error}=await db.from("patient_notifications").select("id,event_key,notification_type,title,body,event_date,target,read_at,created_at").eq("patient_user_id",userId).order("created_at",{ascending:false}).limit(60);
 if(error){console.warn("Không tải được thông báo bệnh nhân:",error);const l=$("patientNotificationList");if(l)l.textContent="Chưa tải được thông báo. Vui lòng thử lại.";return;}
 items=data||[];draw();
}
async function add(item){
 if(!userId||!item.event_key)return;
 const {error}=await db.from("patient_notifications").insert({patient_user_id:userId,event_key:item.event_key,notification_type:item.type,title:item.title,body:item.body||"",event_date:item.date||null,target:item.target||null});
 if(error&&error.code!=="23505")console.warn("Không lưu được thông báo:",error);
}
async function markAllRead(){
 const ids=items.filter(x=>!x.read_at).map(x=>x.id);if(!ids.length)return;
 const now=new Date().toISOString();const {error}=await db.from("patient_notifications").update({read_at:now}).eq("patient_user_id",userId).in("id",ids).is("read_at",null);
 if(error){console.warn("Không đánh dấu đã đọc được:",error);return;}items=items.map(x=>ids.includes(x.id)?{...x,read_at:now}:x);draw();
}
async function openItem(id){
 const row=items.find(x=>x.id===id);if(!row)return;
 if(!row.read_at){const now=new Date().toISOString();const {error}=await db.from("patient_notifications").update({read_at:now}).eq("id",id).eq("patient_user_id",userId).is("read_at",null);if(!error)row.read_at=now;draw();}
 closePanel();
 if(row.target==="weeklySchedule")document.querySelector('#patientBottomNav [data-target="weeklySchedule"]')?.click();
 else if(row.target==="postpartum")window.location.href="./postpartum.html";
 else if(row.target==="doctorMessage")window.location.href="./tro-ly-ai.html";
 else if(row.target==="calendar"){document.querySelector('#patientBottomNav [data-target="digital"]')?.click();setTimeout(()=>{const c=$("perpetualCalendar");if(c){c.hidden=false;c.scrollIntoView({behavior:"smooth",block:"start"});}},120);}
}
async function checkSchedule(){
 try{
  const response=await fetch("https://tufzlxfrtdhestbemcly.supabase.co/rest/v1/site_content_public?id=eq.1&select=content",{cache:"no-store",headers:{apikey:"sb_publishable_gsKYsz40vs6iyWqkb6zyqg_OwoM8k87",Authorization:"Bearer sb_publishable_gsKYsz40vs6iyWqkb6zyqg_OwoM8k87"}});
  if(!response.ok)return;
  const rows=await response.json(),src=String(rows?.[0]?.content?.clinic?.weeklyScheduleImage||"").trim();
  if(!src)return;
  await add({event_key:"weekly-schedule:"+src,type:"weekly_schedule",title:"Lịch khám tuần này đã được cập nhật",body:"Lịch khám tuần này",date:today(),target:"weeklySchedule"});
 }catch(e){console.warn("Không kiểm tra được lịch khám tuần này:",e);}
}
async function checkMilestones(){
 const due=window.bsHungPatientProfile?.dueDate;if(!due||!/^\\d{4}-\\d{2}-\\d{2}$/.test(due))return;
 const [y,m,d]=due.split("-").map(Number),dueDate=new Date(y,m-1,d,12),now=new Date(),ga=280-Math.round((dueDate-new Date(now.getFullYear(),now.getMonth(),now.getDate(),12))/86400000);
 const list=[["06-08",6,8,"6–8 tuần: xác định vị trí, số lượng và khả năng sống của thai"],["09-10",9,10,"9–10 tuần: kiểm tra tim thai và xét nghiệm đầu thai kỳ"],["11-13",11,13,"11 tuần đến 13 tuần 6 ngày: sàng lọc quý I"],["18-22",18,22,"18–22 tuần: siêu âm hình thái thai nhi"],["24-28",24,28,"24–28 tuần: sàng lọc đái tháo đường thai kỳ"],["29-33",29,33,"29–33 tuần: theo dõi thai máy và khám thai"],["35-38",35,38,"35–38 tuần: khám thai, CTG và sàng lọc GBS"]];
 for(const [key,start,end,label] of list){if(ga>=start*7-7&&ga<=end*7+6)await add({event_key:"pregnancy-milestone:"+due.replaceAll("-","")+":"+key,type:"pregnancy_milestone",title:"Sắp đến mốc khám thai quan trọng",body:label+". Mẹ vui lòng xem lịch và liên hệ phòng khám để được hướng dẫn.",date:iso(addDays(now,Math.max(0,start*7-ga))),target:"weeklySchedule"});}
}
const BIRTH_VACCINE_SCHEDULE=[
 {key:"bcg",ageMonths:0,offsetDays:0,name:"BCG — phòng bệnh lao",dose:"1 liều sơ sinh",aliases:["bcg","lao"]},
 {key:"hepb0",ageMonths:0,offsetDays:0,name:"Viêm gan B (VGB)",dose:"Mũi sơ sinh (mũi 0)",aliases:["viem gan b","vgb"]},
 {key:"pent1",ageMonths:2,offsetDays:0,name:"DPT-VGB-Hib",dose:"Mũi 1",aliases:["dpt-vgb-hib","5 trong 1","pentaxim","hexaxim","infanrix"]},
 {key:"opv1",ageMonths:2,offsetDays:0,name:"Bại liệt uống (OPV)",dose:"Lần 1",aliases:["opv","bai liet uong"]},
 {key:"rota1",ageMonths:2,offsetDays:0,name:"Rota",dose:"Lần 1",aliases:["rota","rotavin","rotarix","rotateq"]},
 {key:"pent2",ageMonths:3,offsetDays:0,name:"DPT-VGB-Hib",dose:"Mũi 2",aliases:["dpt-vgb-hib","5 trong 1","pentaxim","hexaxim","infanrix"]},
 {key:"opv2",ageMonths:3,offsetDays:0,name:"Bại liệt uống (OPV)",dose:"Lần 2",aliases:["opv","bai liet uong"]},
 {key:"rota2",ageMonths:3,offsetDays:0,name:"Rota",dose:"Lần 2",aliases:["rota","rotavin","rotarix","rotateq"]},
 {key:"pent3",ageMonths:4,offsetDays:0,name:"DPT-VGB-Hib",dose:"Mũi 3",aliases:["dpt-vgb-hib","5 trong 1","pentaxim","hexaxim","infanrix"]},
 {key:"opv3",ageMonths:4,offsetDays:0,name:"Bại liệt uống (OPV)",dose:"Lần 3",aliases:["opv","bai liet uong"]},
 {key:"ipv1",ageMonths:5,offsetDays:0,name:"Bại liệt tiêm (IPV)",dose:"Mũi 1",aliases:["ipv","bai liet tiem"]},
 {key:"measles1",ageMonths:9,offsetDays:0,name:"Sởi",dose:"Mũi 1",aliases:["soi"]},
 {key:"ipv2",ageMonths:9,offsetDays:0,name:"Bại liệt tiêm (IPV)",dose:"Mũi 2",aliases:["ipv","bai liet tiem"]},
 {key:"jev1",ageMonths:12,offsetDays:0,name:"Viêm não Nhật Bản",dose:"Mũi 1",aliases:["viem nao nhat ban","jev"]},
 {key:"jev2",ageMonths:12,offsetDays:7,name:"Viêm não Nhật Bản",dose:"Mũi 2",aliases:["viem nao nhat ban","jev"]},
 {key:"dpt4",ageMonths:18,offsetDays:0,name:"DPT",dose:"Mũi 4 / nhắc lại",aliases:["dpt","bach hau uon van ho ga"]},
 {key:"mr",ageMonths:18,offsetDays:0,name:"Sởi–Rubella (MR)",dose:"Mũi TCMR",aliases:["soi-rubella","mr"]},
 {key:"jev3",ageMonths:24,offsetDays:0,name:"Viêm não Nhật Bản",dose:"Mũi 3",aliases:["viem nao nhat ban","jev"]}
];
function vaccineDateFromBirth(birth,months,days=0){
 const [y,m,d]=birth.split("-").map(Number),target=m-1+months,year=y+Math.floor(target/12),month=((target%12)+12)%12,last=new Date(Date.UTC(year,month+1,0)).getUTCDate(),base=new Date(Date.UTC(year,month,Math.min(d,last)));
 base.setUTCDate(base.getUTCDate()+days);return base.toISOString().slice(0,10);
}
const normalizeVaccineText=value=>String(value||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/đ/g,"d").replace(/[^a-z0-9]+/g," ").trim();
function vaccineRecordCovers(item,records){
 const expectedDose=normalizeVaccineText(item.dose),expectedNumbers=expectedDose.match(/\d+/g)||[],singleDose=["bcg","hepb0"].includes(item.key);
 return records.some(row=>{
  const actualName=normalizeVaccineText(row.vaccine_name);
  if(!item.aliases.some(alias=>actualName.includes(normalizeVaccineText(alias))))return false;
  const actualDose=normalizeVaccineText(row.dose_label),actualNumbers=actualDose.match(/\d+/g)||[];
  const doseMatches=singleDose||(actualDose&&(actualDose.includes(expectedDose)||expectedDose.includes(actualDose)||(expectedNumbers.length&&actualNumbers.length&&expectedNumbers[0]===actualNumbers[0])));
  if(row.status==="administered")return Boolean(doseMatches);
  if(row.status==="planned")return Boolean(row.planned_date&&doseMatches);
  return false;
 });
}
async function checkAppointments(){
 const start=today();
 const [visits,vaccines,maternal,latestMeasurement]=await Promise.all([
  db.from("fetal_weight_records").select("follow_up_date").eq("patient_user_id",userId).not("follow_up_date","is",null).eq("follow_up_date",start),
  db.from("patient_vaccination_records").select("id,vaccine_name,dose_label,status,planned_date,administered_date").eq("patient_user_id",userId),
  db.from("patient_postpartum_profiles").select("birth_date").eq("patient_user_id",userId).maybeSingle(),
  db.from("patient_postpartum_measurements").select("measured_on,weight_kg,length_cm,created_at").eq("patient_user_id",userId).order("created_at",{ascending:false}).limit(1).maybeSingle()
 ]);
 for(const row of visits.data||[]){await add({event_key:"follow-up:"+row.follow_up_date,type:"appointment",title:"Hôm nay là lịch tái khám",body:"Hôm nay bạn có lịch tái khám. Vui lòng đến khám theo lịch hẹn.",date:row.follow_up_date,target:"weeklySchedule"});}
 for(const row of vaccines.data||[]){if(row.status!=="planned"||!row.planned_date||row.planned_date<start||row.planned_date>iso(addDays(new Date(),7)))continue;const diff=Math.round((Date.parse(row.planned_date+"T00:00:00Z")-Date.parse(start+"T00:00:00Z"))/86400000);await add({event_key:"vaccine:"+row.id,type:"vaccine_reminder",title:"Nhắc lịch tiêm chủng của bé",body:(row.vaccine_name||"Vắc xin")+(row.dose_label?" · "+row.dose_label:"")+(diff===0?" — đến lịch hôm nay.":" — còn "+diff+" ngày."),date:row.planned_date,target:"postpartum"});}
 const birthDate=maternal.data?.birth_date;
 if(birthDate){
  const postpartumDueDate=iso(addMonths(new Date(birthDate+"T12:00:00"),1));
  if(postpartumDueDate===start)await add({event_key:"postpartum-maternal-followup:"+birthDate,type:"postpartum_followup",title:"Đến lịch khám hậu sản 1 tháng",body:"Bé đã tròn 1 tháng kể từ ngày sinh. Mẹ vui lòng đến khám hậu sản theo lịch hoặc liên hệ phòng khám để được hướng dẫn.",date:postpartumDueDate,target:"postpartum"});
 }
 const latest=latestMeasurement.data;
 const currentMeasurementKey=latest?.created_at?"postpartum-measurement:"+latest.created_at:null;
 const {data:oldMeasurementReminders}=await db.from("patient_notifications").select("id,event_key").eq("patient_user_id",userId).eq("notification_type","postpartum_measurement_reminder").is("read_at",null);
 for(const old of oldMeasurementReminders||[]){if(old.event_key!==currentMeasurementKey)await db.from("patient_notifications").update({read_at:new Date().toISOString()}).eq("id",old.id).eq("patient_user_id",userId).is("read_at",null);}
 if(latest&&birthDate&&(latest.weight_kg!==null||latest.length_cm!==null)){
  const enteredAt=new Date(latest.created_at||latest.measured_on+"T12:00:00");
  const dueDate=iso(addMonths(enteredAt,1));
  const maxAgeDate=iso(addMonths(new Date(birthDate+"T12:00:00"),24));
  if(dueDate<=start&&dueDate<=maxAgeDate){
   const enteredDate=iso(enteredAt);
   await add({event_key:currentMeasurementKey,type:"postpartum_measurement_reminder",title:"Đến lịch cập nhật cân nặng và chiều cao của bé",body:"Đã đến hạn cập nhật sau 1 tháng kể từ lần nhập số liệu gần nhất ("+dateVi(enteredDate)+"). Mẹ vui lòng cập nhật cân nặng và chiều dài của bé.",date:dueDate,target:"postpartum"});
  }
 }
}
async function checkBirthdateVaccineSchedule(){
 const {data:profile}=await db.from("patient_postpartum_profiles").select("birth_date").eq("patient_user_id",userId).maybeSingle();
 const birth=profile?.birth_date;if(!birth||!/^\d{4}-\d{2}-\d{2}$/.test(birth))return;
 const {data:records}=await db.from("patient_vaccination_records").select("vaccine_name,dose_label,status,planned_date,administered_date").eq("patient_user_id",userId);
 const start=today(),end=iso(addDays(new Date(),7)),history=records||[];
 for(const item of BIRTH_VACCINE_SCHEDULE){
  const date=vaccineDateFromBirth(birth,item.ageMonths,item.offsetDays);
  if(date<start||date>end||vaccineRecordCovers(item,history))continue;
  const diff=Math.round((Date.parse(date+"T00:00:00Z")-Date.parse(start+"T00:00:00Z"))/86400000);
  await add({event_key:"vaccine-birthdate:"+birth+":"+item.key,type:"vaccine_reminder",title:"Sắp đến mốc tiêm chủng của bé",body:item.name+" · "+item.dose+". "+(diff===0?"Đến mốc hôm nay.":"Còn "+diff+" ngày đến mốc dự kiến.")+" Ngày được tính từ ngày sinh đã lưu; vui lòng xác nhận lịch thực tế với cơ sở tiêm chủng.",date,target:"postpartum"});
 }
}
// Thuật toán đổi âm-dương dùng cùng công thức của Lịch vạn niên trong cổng bệnh nhân.
const jd=(d,m,y)=>{const a=Math.floor((14-m)/12),yy=y+4800-a,mm=m+12*a-3,j=d+Math.floor((153*mm+2)/5)+365*yy+Math.floor(yy/4)-Math.floor(yy/100)+Math.floor(yy/400)-32045;return j<2299161?d+Math.floor((153*mm+2)/5)+365*yy+Math.floor(yy/4)-32083:j;};
const nm=k=>{const T=k/1236.85,T2=T*T,T3=T2*T,r=Math.PI/180,J=2415020.75933+29.53058868*k+.0001178*T2-.000000155*T3+.00033*Math.sin((166.56+132.87*T-.009173*T2)*r),M=359.2242+29.10535608*k-.0000333*T2-.00000347*T3,Mp=306.0253+385.81691806*k+.0107306*T2+.00001236*T3,F=21.2964+390.67050646*k-.0016528*T2-.00000239*T3,C=(.1734-.000393*T)*Math.sin(M*r)+.0021*Math.sin(2*M*r)-.4068*Math.sin(Mp*r)+.0161*Math.sin(2*Mp*r)-.0004*Math.sin(3*Mp*r)+.0104*Math.sin(2*F*r)-.0051*Math.sin((M+Mp)*r)-.0074*Math.sin((M-Mp)*r)+.0004*Math.sin((2*F+M)*r)-.0004*Math.sin((2*F-M)*r)-.0006*Math.sin((2*F+Mp)*r)+.001*Math.sin((2*F-Mp)*r)+.0005*Math.sin((2*Mp+M)*r),dt=T< -11?.001+.000839*T+.0002261*T*T-.00000845*T*T*T-.000000081*T*T*T*T:-.000278+.000265*T+.000262*T*T;return Math.floor(J+C-dt+.5+7/24);};
const sl=day=>{const T=(day-2451545.5-7/24)/36525,T2=T*T,r=Math.PI/180,M=357.5291+35999.0503*T-.0001559*T2,L=280.46645+36000.76983*T+.0003032*T2,dl=(1.9146-.004817*T-.000014*T2)*Math.sin(r*M)+(.019993-.000101*T)*Math.sin(2*r*M)+.00029*Math.sin(3*r*M),v=(L+dl)*r;return Math.floor((v-2*Math.PI*Math.floor(v/(2*Math.PI)))/(Math.PI/6));};
const m11=y=>{const k=Math.floor((jd(31,12,y)-2415021)/29.530588853),n=nm(k);return sl(n)>=9?nm(k-1):n;};
const leapOffset=a=>{const k=Math.floor((a-2415021.076998695)/29.530588853+.5);let last=0,i=1,arc=sl(nm(k+i));do{last=arc;i++;arc=sl(nm(k+i));}while(arc!==last&&i<14);return i-1;};
const lunar=(d,m,y)=>{const day=jd(d,m,y),k=Math.floor((day-2415021.076998695)/29.530588853);let n=nm(k+1);if(n>day)n=nm(k);let a=m11(y),b=a,ly;if(a>=n){ly=y;a=m11(y-1);}else{ly=y+1;b=m11(y+1);}const ld=day-n+1,diff=Math.floor((n-a)/29);let lm=diff+11,leap=0;if(b-a>365){const off=leapOffset(a);if(diff>=off){lm=diff+10;if(diff===off)leap=1;}}if(lm>12)lm-=12;if(lm>=11&&diff<4)ly--;return[ld,lm,ly,leap];};
async function checkCalendar(){
 const solarKey="bsHungCalendarReminders:"+userId;
 let solar=(()=>{try{return JSON.parse(localStorage.getItem(solarKey)||"[]");}catch{return[];}})();
 const lunarItems=(()=>{try{return JSON.parse(localStorage.getItem("bsHungLunarCalendarReminders:"+userId)||"[]");}catch{return[];}})();
 const dob=window.bsHungPatientProfile?.dateOfBirth||"";
 let childDob="";
 try{const {data}=await db.from("patient_postpartum_profiles").select("birth_date").eq("patient_user_id",userId).maybeSingle();childDob=data?.birth_date||"";}
 catch(error){console.warn("Chưa tải được ngày sinh của bé để thêm vào Lịch vạn niên:",error);}
 solar=solar.filter(x=>!["system-birthday-mother","system-birthday-child"].includes(String(x.id||"")));
 if(/^\\d{4}-\\d{2}-\\d{2}$/.test(dob))solar.push({id:"system-birthday-mother",monthDay:dob.slice(5),text:"🎂 Sinh nhật mẹ"});
 if(/^\\d{4}-\\d{2}-\\d{2}$/.test(childDob))solar.push({id:"system-birthday-child",monthDay:childDob.slice(5),text:"🎈 Sinh nhật bé"});
 try{localStorage.setItem(solarKey,JSON.stringify(solar));}catch(error){console.warn("Không lưu được ngày sinh vào Lịch vạn niên:",error);}
 try{
  const signature=JSON.stringify({solar,lunarItems}),signatureKey="bsHungCalendarSyncSignature:"+userId,syncedAtKey="bsHungCalendarSyncAt:"+userId,lastSync=Number(localStorage.getItem(syncedAtKey)||0);
  if(localStorage.getItem(signatureKey)!==signature||Date.now()-lastSync>43200000){
   let deviceKey=localStorage.getItem("bsHungCalendarDevice:"+userId);
   if(!deviceKey){deviceKey=crypto.randomUUID?crypto.randomUUID():"device-"+Date.now()+"-"+Math.random().toString(36).slice(2);localStorage.setItem("bsHungCalendarDevice:"+userId,deviceKey);}
   const rows=[],activeKeys=[];
   for(let i=0;i<=400;i++){
    const d=addDays(new Date(),i),date=iso(d),l=lunar(d.getDate(),d.getMonth()+1,d.getFullYear()),solarMd=date.slice(5),lunarMd=pad(l[1])+"-"+pad(l[0]);
    for(const x of solar.filter(x=>(x.monthDay||(x.date||"").slice(5))===solarMd)){const key="solar:"+String(x.id||solarMd);activeKeys.push(key);rows.push({patient_user_id:userId,device_key:deviceKey,reminder_key:key,calendar_type:"solar",title:String(x.text||"Ngày quan trọng"),event_date:date});}
    for(const x of lunarItems.filter(x=>(x.monthDay||(x.date||"").slice(5))===lunarMd)){const key="lunar:"+String(x.id||lunarMd);activeKeys.push(key);rows.push({patient_user_id:userId,device_key:deviceKey,reminder_key:key,calendar_type:"lunar",title:String(x.text||"Ngày âm lịch quan trọng"),event_date:date});}
   }
   let syncError=null;
   for(let i=0;i<rows.length;i+=400){const {error}=await db.from("patient_calendar_reminder_occurrences").upsert(rows.slice(i,i+400),{onConflict:"patient_user_id,device_key,reminder_key,event_date"});if(error){syncError=error;break;}}
   if(!syncError){let deletion=db.from("patient_calendar_reminder_occurrences").delete().eq("patient_user_id",userId).eq("device_key",deviceKey);const keys=[...new Set(activeKeys)];if(keys.length)deletion=deletion.not("reminder_key","in","("+keys.map(k=>'"'+k.replace(/"/g,'\\"')+'"').join(",")+")");const {error}=await deletion;if(error)syncError=error;}
   if(syncError)console.warn("Chưa đồng bộ được ngày tự thêm trong Lịch vạn niên:",syncError);
   else{localStorage.setItem(signatureKey,signature);localStorage.setItem(syncedAtKey,String(Date.now()));}
  }
 }catch(error){console.warn("Không đồng bộ được lịch vạn niên lên máy chủ:",error);}
 const fixed={"01-01":"Tết Dương lịch","02-03":"Ngày thành lập Đảng","03-08":"Ngày Quốc tế Phụ nữ","03-26":"Ngày thành lập Đoàn","04-30":"Ngày Giải phóng miền Nam","05-01":"Ngày Quốc tế Lao động","06-01":"Ngày Quốc tế Thiếu nhi","07-27":"Ngày Thương binh - Liệt sĩ","08-19":"Ngày Cách mạng tháng Tám","09-02":"Ngày Quốc khánh","10-20":"Ngày Phụ nữ Việt Nam","11-20":"Ngày Nhà giáo Việt Nam","12-22":"Ngày thành lập Quân đội Nhân dân Việt Nam","12-24":"Lễ Giáng sinh"};
 for(let i=0;i<=7;i++){
  const d=addDays(new Date(),i),date=iso(d),md=date.slice(5),l=lunar(d.getDate(),d.getMonth()+1,d.getFullYear());
  // Ngày tự thêm do máy chủ tạo thông báo; không tạo bản sao ở trình duyệt.
  if(fixed[md])await add({event_key:"calendar:fixed:"+md+":"+d.getFullYear(),type:"calendar_reminder",title:"Sắp đến ngày kỷ niệm",body:fixed[md],date,target:"calendar"});
  if(l[0]===1&&l[1]===1)await add({event_key:"calendar:lunar-new-year:"+d.getFullYear(),type:"calendar_reminder",title:"Sắp đến Tết Nguyên đán",body:"Ngày mùng 1 tháng Giêng âm lịch.",date,target:"calendar"});
  if(l[0]===10&&l[1]===3)await add({event_key:"calendar:hung-kings:"+d.getFullYear(),type:"calendar_reminder",title:"Sắp đến Giỗ Tổ Hùng Vương",body:"Ngày mùng 10 tháng 3 âm lịch.",date,target:"calendar"});
  if(dob&&/^\\d{4}-\\d{2}-\\d{2}$/.test(dob)&&dob.slice(5)===md)await add({event_key:"calendar:birthday:mother:"+md+":"+d.getFullYear(),type:"calendar_reminder",title:"Sắp đến sinh nhật mẹ",body:"Ngày sinh của mẹ đã lưu trong hồ sơ cá nhân.",date,target:"calendar"});
  if(childDob&&/^\\d{4}-\\d{2}-\\d{2}$/.test(childDob)&&childDob.slice(5)===md)await add({event_key:"calendar:birthday:child:"+md+":"+d.getFullYear(),type:"calendar_reminder",title:"Sắp đến sinh nhật bé",body:"Ngày sinh của bé đã lưu trong hồ sơ theo dõi sau sinh.",date,target:"calendar"});
 }
}
async function initialize(id){
 if(!id||userId===id||!ensureUI())return;
 if(notificationChannel){db.removeChannel(notificationChannel);notificationChannel=null;}
 userId=id;showBell();
 notificationChannel=db.channel("patient-notifications:"+id)
  .on("postgres_changes",{event:"INSERT",schema:"public",table:"patient_notifications",filter:"patient_user_id=eq."+id},()=>{if(userId===id)refresh();})
  .subscribe(status=>{if(status==="SUBSCRIBED"&&userId===id)refresh();});
 await Promise.allSettled([checkSchedule(),checkCalendar(),checkAppointments(),checkBirthdateVaccineSchedule()]);
 await refresh();
 if(poll)clearInterval(poll);poll=setInterval(async()=>{if(!document.hidden&&userId){await Promise.allSettled([checkSchedule(),checkCalendar(),checkAppointments(),checkBirthdateVaccineSchedule()]);await refresh();}},180000);
}
document.addEventListener("DOMContentLoaded",async()=>{
 ensureUI();
 const view=$("patientView");
 if(view)new MutationObserver(showBell).observe(view,{attributes:true,attributeFilter:["hidden","style","class"]});
 window.addEventListener("bs-hung-patient-authenticated",event=>initialize(event.detail?.userId));
 window.addEventListener("bs-hung-calendar-reminders-changed",()=>{if(userId){localStorage.removeItem("bsHungCalendarSyncSignature:"+userId);checkCalendar();}});
 try{
  const {data}=await db.auth.getSession();
  if(data?.session?.user?.app_metadata?.role==="patient")await initialize(data.session.user.id);
 }catch(error){console.warn("Không đọc được phiên thông báo:",error);}
 document.addEventListener("visibilitychange",()=>{
  if(!document.hidden&&userId){Promise.allSettled([checkSchedule(),checkCalendar(),checkAppointments(),checkBirthdateVaccineSchedule()]).then(refresh);}
 });
});
