// Shared Vietnamese date input formatting and calendar picker.
// The perpetual-calendar reminder date fields are deliberately excluded.
const EXCLUDED_PREFIXES=["perp"];
const CUSTOM_CALENDAR_IDS=new Set([
 "newPatientDob","editPatientDob","newPatientDueDate","editPatientDueDate","scanDate","followUpDate",
 "birthDate","measureDate","adminBirthDate","vaccinePlannedDate","vaccineAdministeredDate"
]);
const $=id=>document.getElementById(id);
function parseDMY(value){
 const m=/^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(value||"").trim());
 if(!m)return "";
 const d=Number(m[1]),mo=Number(m[2]),y=Number(m[3]),dt=new Date(Date.UTC(y,mo-1,d));
 if(y<1900||y>2100||dt.getUTCFullYear()!==y||dt.getUTCMonth()!==mo-1||dt.getUTCDate()!==d)return "";
 return y+"-"+String(mo).padStart(2,"0")+"-"+String(d).padStart(2,"0");
}
function isoToDMY(iso){const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso||""));return m?m[3]+"/"+m[2]+"/"+m[1]:"";}
function formatInput(input){
 const digits=String(input.value||"").replace(/\D/g,"").slice(0,8);
 input.value=digits.length>4?digits.slice(0,2)+"/"+digits.slice(2,4)+"/"+digits.slice(4):digits.length>2?digits.slice(0,2)+"/"+digits.slice(2):digits;
}
function initPicker(input,trigger,popup){
 if(!input||!trigger||!popup||trigger.dataset.datePickerReady==="1")return;
 trigger.dataset.datePickerReady="1";
 trigger.parentElement.append(popup);
 let shown=new Date();
 const todayISO=()=>{const n=new Date();return n.getFullYear()+"-"+String(n.getMonth()+1).padStart(2,"0")+"-"+String(n.getDate()).padStart(2,"0");};
 function render(){
  popup.replaceChildren();
  const head=document.createElement("div");head.className="dateCalendarHead";
  const prev=document.createElement("button");prev.type="button";prev.textContent="‹";prev.setAttribute("aria-label","Tháng trước");
  const title=document.createElement("strong");title.textContent=shown.toLocaleDateString("vi-VN",{month:"long",year:"numeric"});
  const next=document.createElement("button");next.type="button";next.textContent="›";next.setAttribute("aria-label","Tháng sau");
  prev.addEventListener("click",e=>{e.preventDefault();e.stopPropagation();shown=new Date(shown.getFullYear(),shown.getMonth()-1,1);render();});
  next.addEventListener("click",e=>{e.preventDefault();e.stopPropagation();shown=new Date(shown.getFullYear(),shown.getMonth()+1,1);render();});
  head.append(prev,title,next);popup.append(head);
  const grid=document.createElement("div");grid.className="dateCalendarGrid";
  ["CN","T2","T3","T4","T5","T6","T7"].forEach(x=>{const el=document.createElement("span");el.className="dateCalendarWeekday";el.textContent=x;grid.append(el);});
  const offset=new Date(shown.getFullYear(),shown.getMonth(),1).getDay(),count=new Date(shown.getFullYear(),shown.getMonth()+1,0).getDate();
  for(let i=0;i<offset;i++)grid.append(document.createElement("span"));
  for(let day=1;day<=count;day++){
   const b=document.createElement("button");b.type="button";b.textContent=String(day);
   const iso=shown.getFullYear()+"-"+String(shown.getMonth()+1).padStart(2,"0")+"-"+String(day).padStart(2,"0");
   if(iso===todayISO())b.classList.add("today");if(parseDMY(input.value)===iso)b.classList.add("selected");
   b.addEventListener("click",()=>{input.value=isoToDMY(iso);input.setCustomValidity("");popup.hidden=true;input.dispatchEvent(new Event("input",{bubbles:true}));input.dispatchEvent(new Event("change",{bubbles:true}));});
   grid.append(b);
  }
  popup.append(grid);
  const foot=document.createElement("div");foot.className="dateCalendarFoot";
  const clear=document.createElement("button");clear.type="button";clear.textContent="Xóa";
  clear.addEventListener("click",()=>{input.value="";input.setCustomValidity("");popup.hidden=true;input.dispatchEvent(new Event("input",{bubbles:true}));input.dispatchEvent(new Event("change",{bubbles:true}));});
  const now=document.createElement("button");now.type="button";now.textContent="Hôm nay";
  now.addEventListener("click",()=>{input.value=isoToDMY(todayISO());shown=new Date();popup.hidden=true;input.setCustomValidity("");input.dispatchEvent(new Event("input",{bubbles:true}));input.dispatchEvent(new Event("change",{bubbles:true}));});
  foot.append(clear,now);popup.append(foot);
 }
 trigger.addEventListener("click",e=>{
  e.preventDefault();e.stopPropagation();popup.hidden=!popup.hidden;
  if(!popup.hidden){const iso=parseDMY(input.value);shown=iso?new Date(Number(iso.slice(0,4)),Number(iso.slice(5,7))-1,1):new Date();render();}
 });
 input.addEventListener("input",()=>{input.setCustomValidity("");formatInput(input);});
 input.addEventListener("blur",()=>{if(input.value.trim()&&!parseDMY(input.value))input.setCustomValidity("Nhập ngày hợp lệ theo dd/mm/yyyy.");else input.setCustomValidity("");});
}
function initDateFields(){
 document.querySelectorAll("input").forEach(input=>{
  const id=input.id||"";
  if(!id||EXCLUDED_PREFIXES.some(prefix=>id.startsWith(prefix)))return;
  const trigger=document.querySelector('[data-calendar="'+id+'"]');
  if(!trigger)return;
  input.type="text";
  input.setAttribute("inputmode","numeric");
  input.setAttribute("maxlength","10");
  if(!input.placeholder)input.placeholder="dd/mm/yyyy";
  if(!CUSTOM_CALENDAR_IDS.has(id)){
   input.addEventListener("input",()=>formatInput(input));
   input.addEventListener("blur",()=>{if(input.value.trim()&&!parseDMY(input.value))input.setCustomValidity("Nhập ngày hợp lệ theo dd/mm/yyyy.");else input.setCustomValidity("");});
  }
  if(!CUSTOM_CALENDAR_IDS.has(id)){
   const popup=$("calendar-"+id);
   if(popup)initPicker(input,trigger,popup);
  }
 });
 document.addEventListener("click",e=>{
  if(e.target.closest(".dateControl")||e.target.closest(".dateCalendar"))return;
  document.querySelectorAll(".dateCalendar").forEach(el=>el.hidden=true);
 });
}
window.bsHungInitDatePicker=(inputId)=>{
 const input=$(inputId),trigger=document.querySelector('[data-calendar="'+inputId+'"]'),popup=$("calendar-"+inputId);
 if(input&&trigger&&popup)initPicker(input,trigger,popup);
};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",initDateFields,{once:true});else initDateFields();
