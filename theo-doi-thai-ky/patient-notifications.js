import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const db = window.__BSHUNG_SUPABASE_CLIENT__ || createClient("https://ckwhjyzomppsdplnkdeq.supabase.co","sb_publishable_FmJK_HkQxhoQ04dIzI1mCg_eupXeR48");
const $ = id => document.getElementById(id);
let userId=null, items=[], opened=false, poll=null;
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const pad=n=>String(n).padStart(2,"0");
const today=()=>{const d=new Date();return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());};
const iso=d=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
const addDays=(d,n)=>{const x=new Date(d.getFullYear(),d.getMonth(),d.getDate(),12);x.setDate(x.getDate()+n);return x;};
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
  p.addEventListener("click",e=>{const b=e.target.closest("[data-id]");if(b)openItem(b.dataset.id);});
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
function openPanel(){opened=true;$("patientNotificationPanel").hidden=false;$("patientNotificationBell").setAttribute("aria-expanded","true");refresh();}
function closePanel(){opened=false;const p=$("patientNotificationPanel"),b=$("patientNotificationBell");if(p)p.hidden=true;if(b)b.setAttribute("aria-expanded","false");}
function draw(){
 const list=$("patientNotificationList"),summary=$("patientNotificationSummary"),badge=$("patientNotificationBell")?.querySelector(".patientNotificationCount");
 if(!list||!summary||!badge)return;
 const unread=items.filter(x=>!x.read_at).length;summary.textContent=unread?unread+" thông báo chưa đọc":"Bạn đã xem hết thông báo";
 badge.hidden=!unread;badge.textContent=unread>99?"99+":String(unread);list.replaceChildren();
 if(!items.length){const p=document.createElement("p");p.className="patientNotificationEmpty";p.textContent="Chưa có thông báo mới.";list.append(p);return;}
 items.forEach(row=>{
  const b=document.createElement("button");b.type="button";b.className="patientNotificationItem"+(row.read_at?"":" is-unread");b.dataset.id=row.id;
  const type=row.notification_type==="weekly_schedule"?"LỊCH KHÁM TUẦN NÀY":row.notification_type==="pregnancy_milestone"?"MỐC THAI KỲ":row.notification_type==="calendar_reminder"?"LỊCH VẠN NIÊN":"PHÒNG KHÁM";
  b.innerHTML='<span class="patientNotificationType">'+esc(type)+'</span><strong>'+esc(row.title)+'</strong><span>'+esc(row.body)+'</span><small>'+(row.event_date?dateVi(row.event_date):new Date(row.created_at).toLocaleDateString("vi-VN"))+'</small>';list.append(b);
 });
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
 else if(row.target==="calendar"){document.querySelector('#patientBottomNav [data-target="digital"]')?.click();setTimeout(()=>{const c=$("perpetualCalendar");if(c){c.hidden=false;c.scrollIntoView({behavior:"smooth",block:"start"});}},120);}
}
async function checkSchedule(){
 try{
  const response=await fetch("https://tufzlxfrtdhestbemcly.supabase.co/rest/v1/site_content_public?id=eq.1&select=content",{cache:"no-store",headers:{apikey:"sb_publishable_gsKYsz40vs6iyWqkb6zyqg_OwoM8k87",Authorization:"Bearer sb_publishable_gsKYsz40vs6iyWqkb6zyqg_OwoM8k87"}});
  if(!response.ok)return;
  const rows=await response.json(),clinic=rows?.[0]?.content?.clinic||{},src=String(clinic.weeklyScheduleImage||"").trim();
  if(!src)return;
  const label=String(clinic.hours||"").split("\\n").find(x=>/lịch khám/i.test(x))||"Phòng khám đã đăng tải lịch khám tuần mới.";
  await add({event_key:"weekly-schedule:"+src,type:"weekly_schedule",title:"Lịch khám tuần này đã được cập nhật",body:label,date:today(),target:"weeklySchedule"});
 }catch(e){console.warn("Không kiểm tra được lịch khám tuần này:",e);}
}
async function checkMilestones(){
 const due=window.bsHungPatientProfile?.dueDate;if(!due||!/^\\d{4}-\\d{2}-\\d{2}$/.test(due))return;
 const [y,m,d]=due.split("-").map(Number),dueDate=new Date(y,m-1,d,12),now=new Date(),ga=280-Math.round((dueDate-new Date(now.getFullYear(),now.getMonth(),now.getDate(),12))/86400000);
 const list=[["06-08",6,8,"6–8 tuần: xác định vị trí, số lượng và khả năng sống của thai"],["09-10",9,10,"9–10 tuần: kiểm tra tim thai và xét nghiệm đầu thai kỳ"],["11-13",11,13,"11 tuần đến 13 tuần 6 ngày: sàng lọc quý I"],["18-22",18,22,"18–22 tuần: siêu âm hình thái thai nhi"],["24-28",24,28,"24–28 tuần: sàng lọc đái tháo đường thai kỳ"],["29-33",29,33,"29–33 tuần: theo dõi thai máy và khám thai"],["35-38",35,38,"35–38 tuần: khám thai, CTG và sàng lọc GBS"]];
 for(const [key,start,end,label] of list){if(ga>=start*7-7&&ga<=end*7+6)await add({event_key:"pregnancy-milestone:"+due.replaceAll("-","")+":"+key,type:"pregnancy_milestone",title:"Sắp đến mốc khám thai quan trọng",body:label+". Mẹ vui lòng xem lịch và liên hệ phòng khám để được hướng dẫn.",date:iso(addDays(now,Math.max(0,start*7-ga))),target:"weeklySchedule"});}
}
async function checkAppointments(){
 const start=today(),end=iso(addDays(new Date(),3));
 const [visits,vaccines]=await Promise.all([
  db.from("fetal_weight_records").select("follow_up_date").eq("patient_user_id",userId).not("follow_up_date","is",null).gte("follow_up_date",start).lte("follow_up_date",end),
  db.from("patient_vaccination_records").select("id,vaccine_name,dose_label,planned_date").eq("patient_user_id",userId).eq("status","planned").not("planned_date","is",null).gte("planned_date",start).lte("planned_date",end)
 ]);
 for(const row of visits.data||[]){const diff=Math.round((Date.parse(row.follow_up_date+"T00:00:00Z")-Date.parse(start+"T00:00:00Z"))/86400000);await add({event_key:"follow-up:"+row.follow_up_date,type:"appointment",title:"Nhắc lịch tái khám",body:diff===0?"Hôm nay là ngày tái khám.":"Bạn có lịch tái khám sau "+diff+" ngày.",date:row.follow_up_date,target:"weeklySchedule"});}
 for(const row of vaccines.data||[]){const diff=Math.round((Date.parse(row.planned_date+"T00:00:00Z")-Date.parse(start+"T00:00:00Z"))/86400000);await add({event_key:"vaccine:"+row.id,type:"appointment",title:"Nhắc lịch tiêm chủng",body:(row.vaccine_name||"Vắc xin")+(row.dose_label?" · "+row.dose_label:"")+(diff===0?" — đến lịch hôm nay.":" — còn "+diff+" ngày."),date:row.planned_date,target:"weeklySchedule"});}
}
// Thuật toán đổi âm-dương dùng cùng công thức của Lịch vạn niên trong cổng bệnh nhân.
const jd=(d,m,y)=>{const a=Math.floor((14-m)/12),yy=y+4800-a,mm=m+12*a-3,j=d+Math.floor((153*mm+2)/5)+365*yy+Math.floor(yy/4)-Math.floor(yy/100)+Math.floor(yy/400)-32045;return j<2299161?d+Math.floor((153*mm+2)/5)+365*yy+Math.floor(yy/4)-32083:j;};
const nm=k=>{const T=k/1236.85,T2=T*T,T3=T2*T,r=Math.PI/180,J=2415020.75933+29.53058868*k+.0001178*T2-.000000155*T3+.00033*Math.sin((166.56+132.87*T-.009173*T2)*r),M=359.2242+29.10535608*k-.0000333*T2-.00000347*T3,Mp=306.0253+385.81691806*k+.0107306*T2+.00001236*T3,F=21.2964+390.67050646*k-.0016528*T2-.00000239*T3,C=(.1734-.000393*T)*Math.sin(M*r)+.0021*Math.sin(2*M*r)-.4068*Math.sin(Mp*r)+.0161*Math.sin(2*Mp*r)-.0004*Math.sin(3*Mp*r)+.0104*Math.sin(2*F*r)-.0051*Math.sin((M+Mp)*r)-.0074*Math.sin((M-Mp)*r)+.0004*Math.sin((2*F+M)*r)-.0004*Math.sin((2*F-M)*r)-.0006*Math.sin((2*F+Mp)*r)+.001*Math.sin((2*F-Mp)*r)+.0005*Math.sin((2*Mp+M)*r),dt=T< -11?.001+.000839*T+.0002261*T*T-.00000845*T*T*T-.000000081*T*T*T*T:-.000278+.000265*T+.000262*T*T;return Math.floor(J+C-dt+.5+7/24);};
const sl=day=>{const T=(day-2451545.5-7/24)/36525,T2=T*T,r=Math.PI/180,M=357.5291+35999.0503*T-.0001559*T2,L=280.46645+36000.76983*T+.0003032*T2,dl=(1.9146-.004817*T-.000014*T2)*Math.sin(r*M)+(.019993-.000101*T)*Math.sin(2*r*M)+.00029*Math.sin(3*r*M),v=(L+dl)*r;return Math.floor((v-2*Math.PI*Math.floor(v/(2*Math.PI)))/(Math.PI/6));};
const m11=y=>{const k=Math.floor((jd(31,12,y)-2415021)/29.530588853),n=nm(k);return sl(n)>=9?nm(k-1):n;};
const leapOffset=a=>{const k=Math.floor((a-2415021.076998695)/29.530588853+.5);let last=0,i=1,arc=sl(nm(k+i));do{last=arc;i++;arc=sl(nm(k+i));}while(arc!==last&&i<14);return i-1;};
const lunar=(d,m,y)=>{const day=jd(d,m,y),k=Math.floor((day-2415021.076998695)/29.530588853);let n=nm(k+1);if(n>day)n=nm(k);let a=m11(y),b=a,ly;if(a>=n){ly=y;a=m11(y-1);}else{ly=y+1;b=m11(y+1);}const ld=day-n+1,diff=Math.floor((n-a)/29);let lm=diff+11,leap=0;if(b-a>365){const off=leapOffset(a);if(diff>=off){lm=diff+10;if(diff===off)leap=1;}}if(lm>12)lm-=12;if(lm>=11&&diff<4)ly--;return[ld,lm,ly,leap];};
async function checkCalendar(){
 const solar=(()=>{try{return JSON.parse(localStorage.getItem("bsHungCalendarReminders:"+userId)||"[]");}catch{return[];}})();
 const lunarItems=(()=>{try{return JSON.parse(localStorage.getItem("bsHungLunarCalendarReminders:"+userId)||"[]");}catch{return[];}})();
 const dob=window.bsHungPatientProfile?.dateOfBirth||"";
 const fixed={"01-01":"Tết Dương lịch","02-03":"Ngày thành lập Đảng","03-08":"Ngày Quốc tế Phụ nữ","03-26":"Ngày thành lập Đoàn","04-30":"Ngày Giải phóng miền Nam","05-01":"Ngày Quốc tế Lao động","06-01":"Ngày Quốc tế Thiếu nhi","07-27":"Ngày Thương binh - Liệt sĩ","08-19":"Ngày Cách mạng tháng Tám","09-02":"Ngày Quốc khánh","10-20":"Ngày Phụ nữ Việt Nam","11-20":"Ngày Nhà giáo Việt Nam","12-22":"Ngày thành lập Quân đội Nhân dân Việt Nam","12-24":"Lễ Giáng sinh"};
 for(let i=0;i<=7;i++){
  const d=addDays(new Date(),i),date=iso(d),md=date.slice(5),l=lunar(d.getDate(),d.getMonth()+1,d.getFullYear());
  for(const x of solar.filter(x=>(x.monthDay||(x.date||"").slice(5))===md))await add({event_key:"calendar:solar:"+x.id+":"+date,type:"calendar_reminder",title:"Ngày nhắc quan trọng trong Lịch vạn niên",body:x.text+(i===0?" — hôm nay.":" — ngày "+dateVi(date)+"."),date,target:"calendar"});
  const lmd=pad(l[1])+"-"+pad(l[0]);
  for(const x of lunarItems.filter(x=>(x.monthDay||(x.date||"").slice(5))===lmd))await add({event_key:"calendar:lunar:"+x.id+":"+date,type:"calendar_reminder",title:"Ngày âm lịch quan trọng",body:x.text+" ("+l[0]+"/"+l[1]+" âm lịch).",date,target:"calendar"});
  if(fixed[md])await add({event_key:"calendar:fixed:"+md+":"+d.getFullYear(),type:"calendar_reminder",title:"Sắp đến ngày kỷ niệm",body:fixed[md],date,target:"calendar"});
  if(l[0]===1&&l[1]===1)await add({event_key:"calendar:lunar-new-year:"+d.getFullYear(),type:"calendar_reminder",title:"Sắp đến Tết Nguyên đán",body:"Ngày mùng 1 tháng Giêng âm lịch.",date,target:"calendar"});
  if(l[0]===10&&l[1]===3)await add({event_key:"calendar:hung-kings:"+d.getFullYear(),type:"calendar_reminder",title:"Sắp đến Giỗ Tổ Hùng Vương",body:"Ngày mùng 10 tháng 3 âm lịch.",date,target:"calendar"});
  if(dob&&/^\\d{4}-\\d{2}-\\d{2}$/.test(dob)&&dob.slice(5)===md)await add({event_key:"calendar:birthday:"+md+":"+d.getFullYear(),type:"calendar_reminder",title:"Sắp đến sinh nhật của bạn",body:"Ngày sinh đã lưu trong hồ sơ cá nhân.",date,target:"calendar"});
 }
}
async function initialize(id){
 if(!id||userId===id||!ensureUI())return;userId=id;showBell();
 await Promise.allSettled([checkSchedule(),checkMilestones(),checkAppointments(),checkCalendar()]);
 await refresh();
 if(poll)clearInterval(poll);poll=setInterval(async()=>{if(!document.hidden&&userId){await checkSchedule();await refresh();}},180000);
}
function ensureUI(){
 const wrap=document.querySelector(".clinicHeader .portalNavWrap"),menu=$("portalMenuToggle");if(!wrap||!menu)return false;
 injectStyle();
 if(!$("patientNotificationBell")){const b=document.createElement("button");b.type="button";b.id="patientNotificationBell";b.className="patientNotificationBell";b.hidden=true;b.setAttribute("aria-label","Thông báo");b.setAttribute("aria-haspopup","dialog");b.setAttribute("aria-expanded","false");b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg><span class="patientNotificationCount" hidden></span>';wrap.insertBefore(b,menu);b.addEventListener("click",()=>opened?closePanel():openPanel());}
 if(!$("patientNotificationPanel")){const p=document.createElement("section");p.id="patientNotificationPanel";p.className="patientNotificationPanel";p.hidden=true;p.setAttribute("role","dialog");p.setAttribute("aria-label","Thông báo của bạn");p.innerHTML='<div class="patientNotificationHead"><div><strong>Thông báo</strong><small id="patientNotificationSummary">Đang tải thông báo…</small></div><div class="patientNotificationActions"><button id="patientNotificationReadAll" type="button">Đọc tất cả</button><button id="patientNotificationClose" type="button" aria-label="Đóng">×</button></div></div><div id="patientNotificationList" class="patientNotificationList" aria-live="polite"></div>';document.body.append(p);$("patientNotificationClose").addEventListener("click",closePanel);$("patientNotificationReadAll").addEventListener("click",markAllRead);p.addEventListener("click",e=>{const b=e.target.closest("[data-id]");if(b)openItem(b.dataset.id);});document.addEventListener("keydown",e=>{if(e.key==="Escape"&&opened)closePanel();});document.addEventListener("click",e=>{if(opened&&!e.target.closest("#patientNotificationPanel")&&!e.target.closest("#patientNotificationBell"))closePanel();});}
 return true;
}
function showBell(){const b=$("patientNotificationBell"),v=$("patientView");if(b)b.hidden=!userId||!v||v.hidden;if(b&&b.hidden)closePanel();}
function openPanel(){opened=true;$("patientNotificationPanel").hidden=false;$("patientNotificationBell").setAttribute("aria-expanded","true");refresh();}
function closePanel(){opened=false;const p=$("patientNotificationPanel"),b=$("patientNotificationBell");if(p)p.hidden=true;if(b)b.setAttribute("aria-expanded","false");}
function draw(){const list=$("patientNotificationList"),summary=$("patientNotificationSummary"),badge=$("patientNotificationBell")?.querySelector(".patientNotificationCount");if(!list||!summary||!badge)return;const unread=items.filter(x=>!x.read_at).length;summary.textContent=unread?unread+" thông báo chưa đọc":"Bạn đã xem hết thông báo";badge.hidden=!unread;badge.textContent=unread>99?"99+":String(unread);list.replaceChildren();if(!items.length){const p=document.createElement("p");p.className="patientNotificationEmpty";p.textContent="Chưa có thông báo mới.";list.append(p);return;}items.forEach(row=>{const b=document.createElement("button");b.type="button";b.className="patientNotificationItem"+(row.read_at?"":" is-unread");b.dataset.id=row.id;const type=row.notification_type==="weekly_schedule"?"LỊCH KHÁM TUẦN NÀY":row.notification_type==="pregnancy_milestone"?"MỐC THAI KỲ":row.notification_type==="calendar_reminder"?"LỊCH VẠN NIÊN":"PHÒNG KHÁM";b.innerHTML='<span class="patientNotificationType">'+esc(type)+'</span><strong>'+esc(row.title)+'</strong><span>'+esc(row.body)+'</span><small>'+(row.event_date?dateVi(row.event_date):new Date(row.created_at).toLocaleDateString("vi-VN"))+'</small>';list.append(b);});}
async function refresh(){if(!userId)return;const {data,error}=await db.from("patient_notifications").select("id,event_key,notification_type,title,body,event_date,target,read_at,created_at").eq("patient_user_id",userId).order("created_at",{ascending:false}).limit(60);if(error){console.warn("Không tải được thông báo:",error);const l=$("patientNotificationList");if(l)l.textContent="Chưa tải được thông báo. Vui lòng thử lại.";return;}items=data||[];draw();}
async function markAllRead(){const ids=items.filter(x=>!x.read_at).map(x=>x.id);if(!ids.length)return;const now=new Date().toISOString();const {error}=await db.from("patient_notifications").update({read_at:now}).eq("patient_user_id",userId).in("id",ids).is("read_at",null);if(error){console.warn("Không đánh dấu đã đọc được:",error);return;}items=items.map(x=>ids.includes(x.id)?{...x,read_at:now}:x);draw();}
async function openItem(id){const row=items.find(x=>x.id===id);if(!row)return;if(!row.read_at){const now=new Date().toISOString();const {error}=await db.from("patient_notifications").update({read_at:now}).eq("id",id).eq("patient_user_id",userId).is("read_at",null);if(!error)row.read_at=now;draw();}closePanel();if(row.target==="weeklySchedule")document.querySelector('#patientBottomNav [data-target="weeklySchedule"]')?.click();else if(row.target==="calendar"){document.querySelector('#patientBottomNav [data-target="digital"]')?.click();setTimeout(()=>{const c=$("perpetualCalendar");if(c){c.hidden=false;c.scrollIntoView({behavior:"smooth",block:"start"});}},120);}}
document.addEventListener("DOMContentLoaded",async()=>{ensureUI();const v=$("patientView");if(v)new MutationObserver(showBell).observe(v,{attributes:true,attributeFilter:["hidden","style","class"]});window.addEventListener("bs-hung-patient-authenticated",e=>initialize(e.detail?.userId));try{const {data}=await db.auth.getSession();if(data?.session?.user?.app_metadata?.role==="patient")initialize(data.session.user.id);}catch(e){console.warn("Không đọc được phiên thông báo:",e);}document.addEventListener("visibilitychange",()=>{if(!document.hidden&&userId){checkSchedule();refresh();}});});
