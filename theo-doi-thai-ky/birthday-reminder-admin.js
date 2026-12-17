const db = window.__BSHUNG_SUPABASE_CLIENT__;
const $ = id => document.getElementById(id);
const admin = async () => {
  if (!db) return false;
  const { data, error } = await db.auth.getSession();
  return !error && data?.session?.user?.app_metadata?.role === "admin";
};
const isoParts = value => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value || ""));
  return m ? { year:+m[1], month:+m[2], day:+m[3] } : null;
};
const viDate = value => {
  const p = isoParts(value);
  return p ? String(p.day).padStart(2,"0")+"/"+String(p.month).padStart(2,"0")+"/"+p.year : "Chưa cập nhật";
};
const today = () => { const n=new Date(); return {year:n.getFullYear(),month:n.getMonth()+1,day:n.getDate()}; };
let birthdayRows = [];
function gestationalText(dueDate) {
  const p=isoParts(dueDate); if(!p)return "";
  const due=new Date(p.year,p.month-1,p.day,12), now=new Date(); now.setHours(12,0,0,0);
  const ageDays=280-Math.floor((due-now)/86400000);
  if(ageDays<0||ageDays>294)return "";
  return Math.floor(ageDays/7)+" tuần "+(ageDays%7)+" ngày";
}
function addOrMerge(map,row,source) {
  const dob=isoParts(row.date_of_birth); if(!dob||dob.month<1||dob.month>12||dob.day<1||dob.day>31)return;
  const key=row.patient_user_id?"user:"+row.patient_user_id:row.user_id?"user:"+row.user_id:source+":"+row.id;
  const current=map.get(key)||{patient_key:key,name:"Chưa cập nhật",address:"",phone:"",date_of_birth:row.date_of_birth,due_date:null,birthday_month:dob.month,birthday_day:dob.day};
  current.name=row.display_name||row.patient_name||current.name;
  current.address=row.address||current.address; current.phone=row.phone||current.phone;
  if(row.date_of_birth){
    const mergedDob=isoParts(row.date_of_birth);
    if(mergedDob&&mergedDob.month>=1&&mergedDob.month<=12&&mergedDob.day>=1&&mergedDob.day<=31){
      current.date_of_birth=row.date_of_birth;
      current.birthday_month=mergedDob.month;
      current.birthday_day=mergedDob.day;
    }
  }
  current.due_date=row.due_date||current.due_date;
  map.set(key,current);
}
async function loadBirthdayPatients() {
  $("birthdayReminderStatus").textContent="Đang tải hồ sơ sinh nhật…";
  if(!await admin())throw new Error("Chỉ tài khoản quản trị mới được xem danh sách này.");
  const map=new Map();
  const results=await Promise.all([
    db.from("profiles").select("user_id,display_name,phone,address,date_of_birth,due_date"),
    db.from("infertility_patient_records").select("id,patient_user_id,patient_name,phone,address,date_of_birth"),
    db.from("gynecology_patient_records").select("id,patient_user_id,patient_name,phone,address,date_of_birth"),
    db.from("patient_postpartum_profiles").select("patient_user_id,birth_date,status")
  ]);
  const names=["hồ sơ bệnh nhân","hồ sơ vô sinh","hồ sơ phụ khoa","hồ sơ sau sinh của bé"];
  results.forEach((result,i)=>{
    if(result.error)throw new Error("Không tải được "+names[i]+": "+result.error.message);
    if(i<3)(result.data||[]).forEach(row=>addOrMerge(map,row,["profile","infertility","gynecology"][i]));
  });
  (results[3].data||[]).forEach(row=>{
    const dob=isoParts(row.birth_date);
    if(!row.patient_user_id||!dob||dob.month<1||dob.month>12||dob.day<1||dob.day>31)return;
    const parent=map.get("user:"+row.patient_user_id),key="child:"+row.patient_user_id;
    map.set(key,{patient_key:key,person_type:"child",name:parent?.name&&parent.name!=="Chưa cập nhật"?"Con của "+parent.name:"Con của bệnh nhân",address:parent?.address||"",phone:parent?.phone||"",date_of_birth:row.birth_date,birthday_month:dob.month,birthday_day:dob.day,due_date:null,child_status:row.status});
  });
  birthdayRows=[...map.values()].map(row=>({...row,gestational_age:gestationalText(row.due_date)}));
  const n=today(), isChild=r=>r.person_type==="child", isToday=r=>r.birthday_month===n.month&&r.birthday_day===n.day, isMonth=r=>r.birthday_month===n.month;
  const groups={
    motherToday:birthdayRows.filter(r=>!isChild(r)&&isToday(r)),
    childToday:birthdayRows.filter(r=>isChild(r)&&isToday(r)),
    motherMonth:birthdayRows.filter(r=>!isChild(r)&&isMonth(r)),
    childMonth:birthdayRows.filter(r=>isChild(r)&&isMonth(r))
  };
  Object.entries(groups).forEach(([key,rows])=>{const el=$("birthdayCount_"+key);if(el)el.textContent=String(rows.length);});
  const mothers=birthdayRows.filter(r=>!isChild(r)).length,children=birthdayRows.filter(isChild).length;
  $("birthdayReminderStatus").textContent="Đã tải "+birthdayRows.length+" ngày sinh: "+mothers+" mẹ và "+children+" bé. Mã ưu đãi được ẩn sau khi áp dụng trong năm "+n.year+".";
}
async function ensureCoupon(key,year) {
  const {data,error}=await db.rpc("issue_birthday_discount_coupon",{p_patient_key:key,p_birthday_year:year});
  if(error)throw new Error(error.message);
  return data;
}
function showBirthdayList(mode) {
  const n=today(), childMode=mode.startsWith("child"), period=mode.endsWith("Today")?"today":"month";
  const rows=birthdayRows.filter(r=>(r.person_type==="child")===childMode&&r.birthday_month===n.month&&(period==="month"||r.birthday_day===n.day)).sort((a,b)=>a.birthday_day-b.birthday_day||a.name.localeCompare(b.name,"vi"));
  const groupLabel=childMode?"bé":"mẹ";
  $("birthdayListTitle").textContent=period==="today"?"🎉 Sinh nhật "+groupLabel+" hôm nay":"🎂 Sinh nhật "+groupLabel+" tháng này";
  const target=$("birthdayPatientList"); target.replaceChildren(); $("birthdayListPanel").hidden=false;
  if(!rows.length){const empty=document.createElement("div");empty.className="birthdayEmpty";empty.textContent=period==="today"?"Hôm nay chưa có "+groupLabel+" nào sinh nhật.":"Tháng này chưa có "+groupLabel+" nào sinh nhật.";target.append(empty);return;}
  rows.forEach(row=>{
    const card=document.createElement("article");card.className="birthdayPatientCard";
    const details=document.createElement("div"),name=document.createElement("h4"),meta=document.createElement("div");
    name.textContent=row.name;meta.className="birthdayPatientMeta";
    ["Đối tượng: "+(row.person_type==="child"?"Sinh nhật bé":"Sinh nhật mẹ"),"Ngày sinh: "+viDate(row.date_of_birth),"Địa chỉ: "+(row.address||"Chưa cập nhật"),"Số điện thoại: "+(row.phone||"Chưa cập nhật"),...(row.gestational_age?["Tuổi thai: "+row.gestational_age]:[])].forEach(value=>{const line=document.createElement("span");line.textContent=value;meta.append(line);});
    details.append(name,meta);
    const couponWrap=document.createElement("div");couponWrap.className="birthdayCouponWrap";
    const coupon=document.createElement("span");coupon.className="birthdayCoupon";coupon.textContent="Đang tạo mã…";
    const copy=document.createElement("button");copy.type="button";copy.className="birthdayCouponCopy";copy.textContent="📋 Sao chép";copy.disabled=true;
    copy.addEventListener("click",async()=>{
      const code=coupon.dataset.code;
      if(!code)return;
      try{
        if(navigator.clipboard&&window.isSecureContext) await navigator.clipboard.writeText(code);
        else{
          const field=document.createElement("textarea");field.value=code;field.setAttribute("readonly","");field.style.position="fixed";field.style.opacity="0";document.body.append(field);field.select();
          const copied=document.execCommand("copy");field.remove();if(!copied)throw new Error("Trình duyệt không cho phép sao chép.");
        }
        copy.textContent="✓ Đã copy";
        setTimeout(()=>{copy.textContent="📋 Sao chép";},1800);
      }catch(error){copy.textContent="Không copy được";console.error(error);}
    });
    couponWrap.append(coupon,copy);card.append(details,couponWrap);target.append(card);
    ensureCoupon(row.patient_key,n.year).then(code=>{
      if(!code){
        coupon.textContent="✓ Đã áp dụng – mã đã được ẩn";
        coupon.title="Ưu đãi sinh nhật năm nay đã được áp dụng";
        copy.disabled=true;
        return;
      }
      coupon.dataset.code=code;coupon.textContent=code+" · Giảm 50.000đ";coupon.title="Mã riêng, không trùng lặp";copy.disabled=false;
    }).catch(err=>{coupon.textContent="Chưa cấp được mã";coupon.title=err.message;console.error(err);});
  });
}
async function refreshBirthdayData(){ $("birthdayListPanel").hidden=true;try{await loadBirthdayPatients();}catch(err){$("birthdayReminderStatus").textContent="Không tải được danh sách: "+err.message;console.error(err);} }
async function openBirthdayPanel(){
  if(!await admin()){alert("Khu vực này chỉ dành cho tài khoản quản trị.");return;}
  if(typeof window.showAdminView==="function") window.showAdminView("birthday");
  await refreshBirthdayData();
}
$("toggleBirthdayReminder")?.addEventListener("click",openBirthdayPanel);
$("refreshBirthdayReminder")?.addEventListener("click",refreshBirthdayData);
["motherToday","childToday","motherMonth","childMonth"].forEach(key=>$("birthdayCard_"+key)?.addEventListener("click",()=>showBirthdayList(key)));
$("birthdayListBack")?.addEventListener("click",()=>$("birthdayListPanel").hidden=true);

async function applyBirthdayCoupon(code,button,result) {
  if(!window.confirm("Xác nhận áp dụng ưu đãi 50.000đ cho mã "+code+"? Sau khi áp dụng, mã sẽ bị xóa và không thể dùng lại."))return;
  button.disabled=true;button.textContent="Đang áp dụng…";
  try{
    if(!await admin())throw new Error("Chỉ tài khoản quản trị mới được áp dụng mã.");
    const {data,error}=await db.rpc("apply_birthday_discount_coupon_for_admin",{p_coupon_code:code});
    if(error)throw error;
    if(!data?.success)throw new Error(data?.message||"Không thể áp dụng mã.");
    result.replaceChildren();result.dataset.state="valid";
    const heading=document.createElement("strong");heading.textContent="✓ Đã áp dụng ưu đãi thành công";
    const message=document.createElement("span");message.textContent="Mã "+code+" đã được xóa khỏi danh sách mã có thể sử dụng. Ưu đãi: "+Number(data.discount_vnd||50000).toLocaleString("vi-VN")+"đ.";
    result.append(heading,message);
    document.querySelectorAll(".birthdayCoupon").forEach(coupon=>{
      if((coupon.dataset.code||"").toUpperCase()!==code.toUpperCase())return;
      coupon.textContent="✓ Đã áp dụng – mã đã được ẩn";coupon.title="Ưu đãi sinh nhật này đã được áp dụng";
      delete coupon.dataset.code;
      const copy=coupon.parentElement?.querySelector(".birthdayCouponCopy");
      if(copy){copy.disabled=true;copy.textContent="Đã áp dụng";}
    });
  }catch(error){
    button.disabled=false;button.textContent="Áp dụng";
    const message=document.createElement("span");message.textContent="Chưa áp dụng được: "+(error?.message||"Lỗi hệ thống.");
    result.append(message);console.error("[Áp dụng mã sinh nhật]",error);
  }
}
async function checkBirthdayCoupon(event) {
  event?.preventDefault();
  const input=$("birthdayCouponCheckInput"),button=$("birthdayCouponCheckButton"),result=$("birthdayCouponCheckResult");
  if(!input||!button||!result)return;
  const code=input.value.trim();
  result.hidden=false;result.removeAttribute("data-state");result.textContent="";
  if(!code){result.textContent="Vui lòng nhập mã sinh nhật.";result.dataset.state="invalid";return;}
  button.disabled=true;button.textContent="Đang kiểm tra…";
  try{
    if(!await admin())throw new Error("Chỉ tài khoản quản trị mới được kiểm tra mã.");
    const {data,error}=await db.rpc("check_birthday_coupon_for_admin",{p_coupon_code:code});
    if(error)throw error;
    if(!data||typeof data!=="object")throw new Error("Phản hồi kiểm tra mã không hợp lệ.");
    result.dataset.state=data.valid?"valid":"invalid";
    const heading=document.createElement("strong");heading.textContent=data.message||"Kết quả kiểm tra mã";
    result.append(heading);
    if(data.found){
      const lines=[
        "Mã: "+(data.coupon_code||code.toUpperCase()),
        "Khách hàng: "+(data.patient_name||"Chưa cập nhật"),
        "Số điện thoại: "+(data.patient_phone||"Chưa cập nhật"),
        "Ưu đãi: "+(Number(data.discount_vnd||0).toLocaleString("vi-VN"))+"đ",
        "Hiệu lực: "+(data.valid_from?viDate(data.valid_from):"Chưa thiết lập")+" – "+(data.valid_until?viDate(data.valid_until):"Chưa thiết lập")
      ];
      lines.forEach(value=>{const line=document.createElement("span");line.textContent=value;result.append(line);});
      if(data.valid){
        const apply=document.createElement("button");apply.type="button";apply.className="secondary birthdayCouponApply";
        apply.textContent="Áp dụng";
        apply.addEventListener("click",()=>applyBirthdayCoupon(data.coupon_code||code,apply,result));
        result.append(apply);
      }
    }
  }catch(error){
    result.dataset.state="invalid";result.textContent="Không kiểm tra được mã: "+(error?.message||"Lỗi hệ thống.");
    console.error("[Kiểm tra mã sinh nhật]",error);
  }finally{button.disabled=false;button.textContent="Kiểm tra mã";}
}
$("birthdayCouponCheckForm")?.addEventListener("submit",checkBirthdayCoupon);
