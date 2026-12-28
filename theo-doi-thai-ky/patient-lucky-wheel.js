/* Vòng quay may mắn: kết quả được quyết định và lưu ở Supabase. */
(() => {
 const db=window.__BSHUNG_SUPABASE_CLIENT__, $=id=>document.getElementById(id);
 const fmt=n=>Number(n||0).toLocaleString("vi-VN");
 const money=n=>fmt(n)+"đ";
 const when=s=>s?new Date(s).toLocaleString("vi-VN"):"—";
 const prizePct={grand:"0,02%",first:"0,1%",second:"0,2%",third:"0,4%",encouragement:"1%",luck:"98,28%"};
 const outcomeIndex={grand:0,first:1,second:2,third:3,encouragement:4,luck:5};
 const admin=async()=>{if(!db)return false;const r=await db.auth.getSession();return !r.error&&r.data?.session?.user?.app_metadata?.role==="admin";};
 const patient=async()=>{if(!db)return false;const r=await db.auth.getSession();return !r.error&&r.data?.session?.user?.app_metadata?.role==="patient"&&!!r.data?.session?.user?.id;};
 const css=document.createElement("style");
 css.textContent="#patientGamePanel .patientLuckyWheelPanel{grid-column:1/-1;width:100%;box-sizing:border-box;margin:18px 0;padding:22px 16px 18px;border:1px solid #f0d5e2;border-radius:24px;background:radial-gradient(circle at 50% 25%,#fff 0,#fff8fb 55%,#fceaf2 100%);box-shadow:0 12px 32px #a84d7618;text-align:center;color:#563548}"+
 "#patientGamePanel .patientLuckyWheelPanel[hidden]{display:none!important}.plw-head>span{font-size:10px;font-weight:900;letter-spacing:1.5px;color:#b14c7c}.plw-head h2{margin:5px 0;color:#963e68;font-size:23px}.plw-head p{margin:0;color:#806c77;font-size:13px}"+
 ".plw-stage{position:relative;width:min(86vw,370px);aspect-ratio:1;margin:24px auto 18px;padding:10px;border-radius:50%;background:linear-gradient(135deg,#fff2bd,#d69a35 48%,#fff0bd 72%,#b77827);box-shadow:0 14px 30px #7c4b3b38,inset 0 0 0 3px #fff7d9}"+
 ".plw-wheel{position:relative;width:100%;height:100%;border:8px solid #fff9e9;border-radius:50%;box-shadow:inset 0 0 0 3px #fff9e9,inset 0 0 26px #7d476033;transition:transform 5s cubic-bezier(.12,.72,.08,1);overflow:hidden;background:conic-gradient(#f4a6c5 0 60deg,#f6d88b 60deg 120deg,#a8d8cf 120deg 180deg,#c8b2e8 180deg 240deg,#f6b5a6 240deg 300deg,#f6e5a4 300deg 360deg)}"+
 ".plw-wheel:after{content:'';position:absolute;inset:0;border-radius:50%;background:repeating-conic-gradient(#fff0 0deg 59deg,#fff9e9 59deg 60deg);pointer-events:none}.plw-pointer{position:absolute;z-index:8;top:-14px;left:50%;transform:translateX(-50%);width:0;height:0;border-left:19px solid transparent;border-right:19px solid transparent;border-top:39px solid #a83268;filter:drop-shadow(0 4px 3px #71384b66)}"+
 ".plw-sector-label{position:absolute;z-index:2;left:50%;top:50%;width:96px;min-height:34px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;text-align:center;color:#59364a;line-height:1.08;text-shadow:0 1px 2px #fff,0 0 4px #fff;font-size:clamp(9px,2.7vw,12px);pointer-events:none;transform:translate(-50%,-50%) rotate(calc(var(--sector)*60deg + 30deg)) translateY(-105px) rotate(calc(var(--sector)*-60deg - 30deg))}.plw-sector-label b{font-size:clamp(8px,2.2vw,10px);font-weight:900;letter-spacing:-.2px}.plw-sector-label strong{font-size:clamp(11px,3vw,14px);font-weight:950;white-space:nowrap;color:#7e2f58}.plw-hub{position:absolute;z-index:6;left:50%;top:50%;transform:translate(-50%,-50%);width:18%;aspect-ratio:1;border:6px solid #fff6dc;border-radius:50%;display:grid;place-items:center;background:radial-gradient(circle at 35% 30%,#fff,#f7dbe8);font-size:clamp(22px,7vw,34px);box-shadow:0 4px 14px #71384b45}"+
 ".plw-actions{display:grid;justify-items:center;gap:10px}.plw-spin{min-width:190px;padding:13px 26px;border:0;border-radius:999px;background:linear-gradient(100deg,#bd4b7c,#e17b9e);color:#fff;font-size:15px;font-weight:900;letter-spacing:.6px;box-shadow:0 5px 14px #b34a782f}.plw-spin:disabled{opacity:.65}.plw-result{min-height:42px;margin:0;color:#6e5362;font-size:13px;line-height:1.5}.plw-balance{display:inline-block;margin:12px 0 0;padding:8px 13px;border-radius:999px;background:#fff;color:#8e3c65;border:1px solid #efd5e1;font-weight:850;font-size:13px}.plw-prize-list{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;margin:10px auto 0;max-width:420px}.plw-prize-list span{padding:6px 8px;border:1px solid #efd5e1;border-radius:999px;background:#fff9fc;color:#70475c;font-size:10px}.plw-history{margin-top:16px;text-align:left}.plw-history h3{font-size:14px;color:#75435c}.plw-history ul{padding-left:18px;margin:6px 0;color:#705766;font-size:12px;line-height:1.8}.plw-foot{margin:12px 0 0;color:#9a8790;font-size:10px;line-height:1.5}@media(min-width:600px){.plw-stage{width:300px}}#luckyWheelAdminPanel .lw-grant-input{width:76px;min-width:76px}#luckyWheelAdminPanel .lw-grant-button{white-space:nowrap;padding:7px 10px}";
 document.head.append(css);
 async function initPatient(){
  const card=document.querySelector("#patientGamePanel .patientGameLucky");if(!card||card.dataset.wheelReady)return;card.dataset.wheelReady="1";
  const open=card.querySelector("button");if(!open)return;open.disabled=false;open.removeAttribute("aria-disabled");open.textContent="Mở vòng quay";
  const panel=document.createElement("section");panel.className="patientLuckyWheelPanel";panel.hidden=true;
  panel.innerHTML='<div class="plw-head"><span>🎀 QUÀ TẶNG DÀNH CHO MẸ</span><h2>Vòng quay may mắn</h2><p>Mỗi lượt quay được phòng khám cấp thủ công.</p></div><div class="plw-balance" id="plwBalance">Đang tải số lượt…</div><div class="plw-stage"><div class="plw-pointer" aria-hidden="true"></div><div class="plw-wheel" role="img" aria-label="Sáu ô: Đặc biệt 500.000 đồng; Nhất 200.000 đồng; Nhì 100.000 đồng; Ba 50.000 đồng; Khuyến khích 20.000 đồng; May mắn lần sau"><span class="plw-sector-label" style="--sector:0"><b>ĐẶC BIỆT</b><strong>500.000đ</strong></span><span class="plw-sector-label" style="--sector:1"><b>GIẢI NHẤT</b><strong>200.000đ</strong></span><span class="plw-sector-label" style="--sector:2"><b>GIẢI NHÌ</b><strong>100.000đ</strong></span><span class="plw-sector-label" style="--sector:3"><b>GIẢI BA</b><strong>50.000đ</strong></span><span class="plw-sector-label" style="--sector:4"><b>KHUYẾN KHÍCH</b><strong>20.000đ</strong></span><span class="plw-sector-label" style="--sector:5"><b>MAY MẮN</b><strong>LẦN SAU</strong></span><div class="plw-hub">🎡</div></div></div><div class="plw-prize-list"><span>🏆 500.000đ</span><span>🥇 200.000đ</span><span>🥈 100.000đ</span><span>🥉 50.000đ</span><span>🎁 20.000đ</span><span>🍀 May mắn lần sau</span></div><div class="plw-actions"><button type="button" class="plw-spin" disabled>QUAY NGAY</button><p class="plw-result" aria-live="polite">Đang kết nối quỹ phần thưởng…</p></div><div class="plw-history"><h3>🎁 Kết quả gần đây</h3><ul id="plwHistory"><li>Chưa có lượt quay.</li></ul></div><p class="plw-foot">Kết quả được xác định và lưu trên hệ thống. Voucher trúng thưởng được phòng khám xác nhận khi sử dụng.</p>';
  const grid=card.closest(".patientGameGrid");if(grid)grid.insertAdjacentElement("afterend",panel);else card.insertAdjacentElement("afterend",panel);
  const wheel=panel.querySelector(".plw-wheel"),spin=panel.querySelector(".plw-spin"),result=panel.querySelector(".plw-result"),balance=$("plwBalance");let rotation=0,busy=false,lastMessage="";
  open.addEventListener("click",()=>{panel.hidden=!panel.hidden;if(!panel.hidden){panel.scrollIntoView({behavior:"smooth",block:"center"});refresh();}});
  async function refresh(){
   if(!await patient()){balance.textContent="Vui lòng đăng nhập tài khoản bệnh nhân.";spin.disabled=true;return;}
   const s=await db.auth.getSession(),uid=s.data?.session?.user?.id;
   const [br,hr]=await Promise.all([db.from("lucky_wheel_patient_balances").select("granted_spins,used_spins").eq("patient_user_id",uid).maybeSingle(),db.from("lucky_wheel_spin_history").select("outcome_label,voucher_amount_vnd,created_at").eq("patient_user_id",uid).order("created_at",{ascending:false}).limit(5)]);
   if(br.error||hr.error){result.textContent="Chưa tải được dữ liệu vòng quay. Vui lòng thử lại.";console.error(br.error||hr.error);return;}
   const left=Math.max(0,Number(br.data?.granted_spins||0)-Number(br.data?.used_spins||0));balance.textContent="🎟️ Bạn còn "+fmt(left)+" lượt quay";spin.disabled=left<1||busy;
   if(left<1&&!lastMessage)result.textContent="Bạn chưa có lượt quay. Vui lòng liên hệ phòng khám để được cấp lượt.";
   const list=$("plwHistory");list.replaceChildren();if(!hr.data?.length){const li=document.createElement("li");li.textContent="Chưa có lượt quay.";list.append(li);}else hr.data.forEach(row=>{const li=document.createElement("li");li.textContent=when(row.created_at)+" · "+row.outcome_label+(Number(row.voucher_amount_vnd)>0?" ("+money(row.voucher_amount_vnd)+")":"");list.append(li);});
  }
  spin.addEventListener("click",async()=>{
   if(busy)return;busy=true;lastMessage="";spin.disabled=true;result.textContent="Đang xác nhận lượt và quay…";
   try{const r=await db.rpc("lucky_wheel_spin");if(r.error)throw r.error;if(!r.data?.success)throw new Error("Chưa ghi nhận được kết quả.");const idx=outcomeIndex[r.data.outcome_code]??5,current=((rotation%360)+360)%360,target=(360-((idx*60)+30)+360)%360,delta=(target-current+360)%360;rotation+=2880+delta;wheel.style.transform="rotate("+rotation+"deg)";await new Promise(resolve=>window.setTimeout(resolve,5100));lastMessage="🎉 "+r.data.outcome_label+(Number(r.data.voucher_amount_vnd)>0?" · Voucher trị giá "+money(r.data.voucher_amount_vnd):"");result.textContent=lastMessage;}
   catch(e){lastMessage=e?.message||"Không quay được lúc này. Vui lòng thử lại.";result.textContent=lastMessage;console.error("[Quay may mắn]",e);}
   finally{busy=false;await refresh();if(lastMessage)result.textContent=lastMessage;}
  });
  refresh();
 }
 async function initAdmin(){
  const panel=$("luckyWheelAdminPanel");if(!panel||panel.dataset.wheelAdminReady)return;panel.dataset.wheelAdminReady="1";
  const status=$("luckyWheelAdminStatus"),patientRows=$("luckyWheelPatientRows"),grantRows=$("luckyWheelGrantRows"),prizeRows=$("luckyWheelPrizeRows");let patients=[],balances=new Map(),grants=[],inventory=[];
  const setStatus=(s,err)=>{status.textContent=s;status.dataset.state=err?"error":"success";};
  function renderPatients(){
   const q=($("luckyWheelPatientSearch")?.value||"").trim().toLocaleLowerCase("vi"),rows=patients.filter(p=>[p.display_name,p.phone,p.username].some(v=>String(v||"").toLocaleLowerCase("vi").includes(q)));patientRows.replaceChildren();
   if(!rows.length){const tr=document.createElement("tr");tr.innerHTML='<td colspan="4" class="muted">Không tìm thấy bệnh nhân.</td>';patientRows.append(tr);return;}
   rows.forEach(p=>{
    const b=balances.get(p.user_id)||{granted_spins:0,used_spins:0},left=Number(b.granted_spins||0)-Number(b.used_spins||0),tr=document.createElement("tr");
    const td1=document.createElement("td");td1.textContent=p.display_name||p.username||"Bệnh nhân";const td2=document.createElement("td");td2.textContent=p.phone||"—";const td3=document.createElement("td");td3.textContent=fmt(left);const td4=document.createElement("td");
    const qty=document.createElement("input");qty.type="number";qty.min="1";qty.max="5000";qty.step="1";qty.value="5";qty.className="lw-grant-input";qty.setAttribute("aria-label","Số lượt cấp");
    const note=document.createElement("input");note.type="text";note.maxLength=200;note.placeholder="Ghi chú / hóa đơn";note.style.width="130px";note.style.margin="4px";
    const btn=document.createElement("button");btn.type="button";btn.className="secondary lw-grant-button";btn.textContent="Cấp lượt";
    btn.addEventListener("click",async()=>{const n=Number(qty.value);if(!Number.isInteger(n)||n<1||n>5000){alert("Số lượt cấp phải từ 1 đến 5.000.");return;}if(!confirm("Cấp "+n+" lượt quay cho "+(p.display_name||p.username||"bệnh nhân")+"?"))return;btn.disabled=true;btn.textContent="Đang cấp…";try{const r=await db.rpc("lucky_wheel_admin_grant_spins",{p_patient_user_id:p.user_id,p_quantity:n,p_note:note.value.trim()});if(r.error)throw r.error;setStatus("Đã cấp "+n+" lượt. Quỹ còn có thể cấp: "+fmt(r.data.remaining_to_grant)+".");await loadAdmin();}catch(e){setStatus(e.message||"Không cấp được lượt.",true);btn.disabled=false;btn.textContent="Cấp lượt";}});
    td4.append(qty,note,btn);tr.append(td1,td2,td3,td4);patientRows.append(tr);
   });
  }
  function render(campaign){
   $("lwBudget").textContent=fmt(campaign.total_spin_budget);$("lwGranted").textContent=fmt(campaign.total_granted);
   const used=inventory.reduce((s,x)=>s+Number(x.total_quantity)-Number(x.remaining_quantity),0);$("lwUsed").textContent=fmt(used);$("lwGrantable").textContent=fmt(Number(campaign.total_spin_budget)-Number(campaign.total_granted));
   prizeRows.replaceChildren();inventory.forEach(x=>{const tr=document.createElement("tr");[x.outcome_label,fmt(x.total_quantity),fmt(x.remaining_quantity),prizePct[x.outcome_code]||"—"].forEach(v=>{const td=document.createElement("td");td.textContent=v;tr.append(td);});prizeRows.append(tr);});
   grantRows.replaceChildren();if(!grants.length){const tr=document.createElement("tr");tr.innerHTML='<td colspan="4" class="muted">Chưa có lượt nào được cấp.</td>';grantRows.append(tr);}
   grants.forEach(g=>{const tr=document.createElement("tr");[when(g.created_at),g.patient_name||g.patient_user_id,fmt(g.quantity),g.note||"—"].forEach(v=>{const td=document.createElement("td");td.textContent=v;tr.append(td);});grantRows.append(tr);});renderPatients();
  }
  async function loadAdmin(){
   setStatus("Đang tải dữ liệu vòng quay…");if(!await admin())throw new Error("Chỉ tài khoản quản trị mới được truy cập chức năng này.");
   const rs=await Promise.all([db.from("lucky_wheel_campaign").select("total_spin_budget,total_granted").eq("id",true).single(),db.from("lucky_wheel_inventory").select("outcome_code,outcome_label,total_quantity,remaining_quantity").order("outcome_order"),db.rpc("lucky_wheel_admin_list_patients"),db.from("lucky_wheel_patient_balances").select("patient_user_id,granted_spins,used_spins"),db.from("lucky_wheel_admin_grants").select("id,patient_user_id,quantity,note,created_at").order("created_at",{ascending:false}).limit(30)]);
   for(const r of rs)if(r.error)throw r.error;patients=rs[2].data||[];balances=new Map((rs[3].data||[]).map(x=>[x.patient_user_id,x]));inventory=rs[1].data||[];
   const names=new Map(patients.map(p=>[p.user_id,p.display_name||p.username||p.user_id]));grants=(rs[4].data||[]).map(g=>({...g,patient_name:names.get(g.patient_user_id)||g.patient_user_id}));render(rs[0].data);setStatus("Đã tải dữ liệu. Chỉ phần Game được kết nối.");
  }
  $("luckyWheelPatientSearch")?.addEventListener("input",renderPatients);
  $("refreshLuckyWheelAdmin")?.addEventListener("click",()=>loadAdmin().catch(e=>setStatus(e.message,true)));
  $("toggleLuckyWheelAdmin")?.addEventListener("click",()=>{if(!$("luckyWheelAdminPanel").hidden)loadAdmin().catch(e=>setStatus(e.message,true));});
  loadAdmin().catch(e=>setStatus(e?.message||"Không tải được dữ liệu.",true));
 }
 function boot(){initPatient().catch(e=>console.error("[Vòng quay]",e));initAdmin().catch(e=>console.error("[Quản trị vòng quay]",e));}
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot,{once:true});else boot();
})();