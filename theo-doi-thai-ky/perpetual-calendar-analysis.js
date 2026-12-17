/* Bổ sung phân tích lịch pháp cổ truyền; không sửa dữ liệu, nhắc lịch hoặc Supabase. */
(() => {
  const init = () => {
    const cal = document.querySelector("#perpetualCalendar");
    if (!cal || cal.dataset.traditionalAnalysisReady) return;
    const days = cal.querySelector("#perpDays"), monthTitle = cal.querySelector("#perpMonthTitle");
    const summary = cal.querySelector(".perp-today-summary");
    if (!days || !monthTitle || !summary) return;
    cal.dataset.traditionalAnalysisReady = "1";

    const style = document.createElement("style");
    style.textContent = `
      #perpetualCalendar .pta-panel{margin:14px 0 4px;padding:14px;border:1px solid #eadde4;border-radius:14px;background:#fffafd;color:#40333b}
      #perpetualCalendar .pta-panel h3{margin:0 0 10px;color:#873b5d;font-size:16px}
      #perpetualCalendar .pta-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
      #perpetualCalendar .pta-item{padding:10px;border:1px solid #f0e5eb;border-radius:10px;background:#fff;min-width:0}
      #perpetualCalendar .pta-item b{display:block;margin-bottom:4px;color:#8c3e60;font-size:13px}
      #perpetualCalendar .pta-item span{font-size:13px;line-height:1.5}
      #perpetualCalendar .pta-panel label{display:block;margin:12px 0 6px;font-size:13px;font-weight:750}
      #perpetualCalendar .pta-panel select{width:100%;min-height:42px;padding:8px 10px;border:1px solid #dfcbd6;border-radius:9px;background:#fff;color:#392d35;font:inherit}
      #perpetualCalendar .pta-result{margin-top:8px;padding:10px;border-radius:10px;background:#f7eff3;font-size:13px;line-height:1.55}
      #perpetualCalendar .pta-note{margin:10px 0 0;color:#786d75;font-size:11px;line-height:1.5}
      @media(max-width:380px){#perpetualCalendar .pta-grid{grid-template-columns:1fr}}
    `;
    document.head.append(style);
    const panel = document.createElement("section");
    panel.className = "pta-panel";
    panel.setAttribute("aria-live","polite");
    panel.innerHTML = `
      <h3>PHÂN TÍCH NGÀY THEO LỊCH PHÁP TRUYỀN THỐNG</h3>
      <div class="pta-grid">
        <div class="pta-item"><b>12 thần Hoàng đạo</b><span data-pta="deity"></span></div>
        <div class="pta-item"><b>Thập nhị trực</b><span data-pta="truc"></span></div>
        <div class="pta-item"><b>Nhị thập bát tú</b><span data-pta="mansion"></span></div>
        <div class="pta-item"><b>Ngày kỵ dân gian</b><span data-pta="taboo"></span></div>
      </div>
      <label for="perpTraditionalActivity">Đánh giá theo công việc muốn xem</label>
      <select id="perpTraditionalActivity">
        <option value="wedding">Cưới hỏi</option><option value="opening">Khai trương, mở cửa hàng</option>
        <option value="travel">Xuất hành</option><option value="ground">Động thổ, xây dựng</option>
        <option value="sign">Ký kết, giao dịch</option><option value="general">Công việc chung</option>
      </select>
      <div class="pta-result" data-pta="activity"></div>
      <p class="pta-note">Căn cứ: phép an 12 thần theo tháng âm lịch; 12 trực theo tháng tiết khí; Nhị thập bát tú theo chu kỳ 28 ngày liên tục; ngày Tam Nương và Nguyệt Kỵ theo ngày âm. Các lịch thư có thể có dị bản. Đây là thông tin văn hóa – tín ngưỡng để tham khảo, không phải dự báo khoa học.</p>`;
    const disclaimer = summary.querySelector(".perp-disclaimer");
    if (disclaimer) summary.insertBefore(panel,disclaimer); else summary.append(panel);

    const branches=["Tý","Sửu","Dần","Mão","Thìn","Tỵ","Ngọ","Mùi","Thân","Dậu","Tuất","Hợi"];
    const gods=["Thanh Long","Minh Đường","Thiên Hình","Chu Tước","Kim Quỹ","Bảo Quang","Bạch Hổ","Ngọc Đường","Thiên Lao","Huyền Vũ","Tư Mệnh","Câu Trận"];
    const goodGod=new Set([0,1,4,5,7,10]);
    const officers=["Kiến","Trừ","Mãn","Bình","Định","Chấp","Phá","Nguy","Thành","Thu","Khai","Bế"];
    const goodOfficers=new Set(["Trừ","Mãn","Định","Thành","Khai"]);
    const neutralOfficers=new Set(["Kiến","Bình","Chấp","Thu"]);
    const mansions=["Giác","Cang","Đê","Phòng","Tâm","Vĩ","Cơ","Đẩu","Ngưu","Nữ","Hư","Nguy","Thất","Bích","Khuê","Lâu","Vị","Mão","Tất","Chủy","Sâm","Tỉnh","Quỷ","Liễu","Tinh","Trương","Dực","Chẩn"];
    const rules={
      wedding:{good:["Định","Thành"],bad:["Phá","Nguy","Bế"],name:"cưới hỏi"},
      opening:{good:["Mãn","Thành","Khai"],bad:["Phá","Nguy","Bế"],name:"khai trương"},
      travel:{good:["Kiến","Khai"],bad:["Phá","Nguy","Bế"],name:"xuất hành"},
      ground:{good:["Thành","Chấp"],bad:["Phá","Nguy","Bế"],name:"động thổ, xây dựng"},
      sign:{good:["Định","Thành","Khai"],bad:["Phá","Bế"],name:"ký kết, giao dịch"},
      general:{good:["Trừ","Mãn","Định","Thành","Khai"],bad:["Phá","Nguy","Bế"],name:"công việc chung"}
    };
    const jdn=(d,m,y)=>{const a=Math.floor((14-m)/12),Y=y+4800-a,M=m+12*a-3;return d+Math.floor((153*M+2)/5)+365*Y+Math.floor(Y/4)-Math.floor(Y/100)+Math.floor(Y/400)-32045;};
    const solarMonthBranch=jd=>{
      const T=(jd-2451545.5-7/24)/36525,T2=T*T,r=Math.PI/180;
      const M=357.5291+35999.0503*T-.0001559*T2,L=280.46645+36000.76983*T+.0003032*T2;
      const dl=(1.9146-.004817*T-.000014*T2)*Math.sin(r*M)+(.019993-.000101*T)*Math.sin(2*r*M)+.00029*Math.sin(3*r*M);
      const v=(L+dl)*r,lon=((v%(2*Math.PI))+2*Math.PI)%(2*Math.PI);
      const sector=Math.floor(lon/(Math.PI/12));
      return (2+Math.floor(((sector-21+24)%24)/2))%12;
    };
    const update=()=>{
      const selected=days.querySelector(".perp-day.selected[data-day]");
      const mt=(monthTitle.textContent||"").match(/Tháng\s+(\d{1,2})\s+năm\s+(\d{4})/i);
      if(!selected||!mt)return;
      const d=Number(selected.dataset.day),m=Number(mt[1]),y=Number(mt[2]);
      const lunar=(selected.getAttribute("aria-label")||"").match(/âm lịch\s+(\d{1,2})\/(\d{1,2})/i);
      if(!lunar)return;
      const lunarDay=Number(lunar[1]),lunarMonth=Number(lunar[2]),jd=jdn(d,m,y);
      const dayBranch=(jd+1)%12, deityStart=((lunarMonth-1)%6)*2;
      const deityIndex=(dayBranch-deityStart+12)%12,deity=gods[deityIndex],hoang=goodGod.has(deityIndex);
      const monthBranch=solarMonthBranch(jd),officer=officers[(dayBranch-monthBranch+12)%12];
      const mansionIndex=((jd+11)%28+28)%28;
      const taboos=[];
      if([3,7,13,18,22,27].includes(lunarDay))taboos.push("Tam Nương");
      if([5,14,23].includes(lunarDay))taboos.push("Nguyệt Kỵ");
      panel.querySelector('[data-pta="deity"]').textContent=deity+" · "+(hoang?"Hoàng đạo":"Hắc đạo")+". Tháng âm "+lunarMonth+" khởi Thanh Long tại "+branches[deityStart]+".";
      panel.querySelector('[data-pta="truc"]').textContent=officer+" · "+(goodOfficers.has(officer)?"Thường được xem là thuận cho một số việc.":neutralOfficers.has(officer)?"Tính chất trung bình, tùy việc.":"Thường được xem là cần tránh việc trọng đại.")+" Tháng tiết khởi tại "+branches[monthBranch]+".";
      panel.querySelector('[data-pta="mansion"]').textContent=mansions[mansionIndex]+" (sao thứ "+(mansionIndex+1)+"/28). Chu kỳ chạy liên tục từng ngày; cách luận cát/hung và việc nên/kỵ có dị bản nên không dùng riêng sao này để kết luận.";
      panel.querySelector('[data-pta="taboo"]').textContent=taboos.length?taboos.join(" và ")+" (ngày "+lunarDay+" âm), thường được dân gian xem là ngày kiêng.":"Không rơi vào Tam Nương hoặc Nguyệt Kỵ theo danh sách đang áp dụng.";
      const rule=rules[panel.querySelector("#perpTraditionalActivity").value],flags=[hoang?"Ngày Hoàng đạo":"Ngày Hắc đạo"];
      if(rule.good.includes(officer))flags.push("Trực "+officer+" thường hợp với "+rule.name);
      else if(rule.bad.includes(officer))flags.push("Trực "+officer+" thường kỵ "+rule.name);
      else flags.push("Trực "+officer+" không thuộc nhóm trực nổi bật cho "+rule.name);
      if(taboos.length)flags.push("Có ngày kỵ "+taboos.join(", "));
      const caution=rule.bad.includes(officer)||taboos.length>0;
      panel.querySelector('[data-pta="activity"]').textContent=flags.join("; ")+". Kết luận tham khảo: "+(caution?"Có yếu tố truyền thống cần cân nhắc.":"Chưa thấy yếu tố bất lợi nổi bật trong các tiêu chí đang hiển thị.")+" Không phải bảo đảm ngày tốt; cần đối chiếu thêm tuổi, giờ và mục đích cụ thể.";
      panel.dataset.date=y+"-"+String(m).padStart(2,"0")+"-"+String(d).padStart(2,"0");
    };
    panel.querySelector("#perpTraditionalActivity").addEventListener("change",update);
    new MutationObserver(update).observe(days,{subtree:true,childList:true,attributes:true,attributeFilter:["class"]});
    update();
  };
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();