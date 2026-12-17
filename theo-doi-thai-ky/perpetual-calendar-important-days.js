/* Hiển thị nội dung ngày quan trọng khi chọn ngày trên lịch vạn niên.
   Chỉ đọc nhãn ngày do lịch hiện tại tạo ra; không sửa dữ liệu nhắc lịch/Supabase. */
(() => {
  const init = () => {
    const cal = document.querySelector("#perpetualCalendar");
    if (!cal || cal.dataset.importantDayPanelReady) return;
    const days = cal.querySelector("#perpDays");
    const layout = cal.querySelector(".perp-layout");
    const summary = cal.querySelector(".perp-today-summary");
    const monthTitle = cal.querySelector("#perpMonthTitle");
    if (!days || !layout || !summary || !monthTitle) return;
    cal.dataset.importantDayPanelReady = "1";

    const style = document.createElement("style");
    style.textContent = `
      #perpetualCalendar .perp-important-day-detail{margin:12px 0 18px;padding:14px 15px;border:1px solid #ead5df;border-left:4px solid #b84d7c;border-radius:13px;background:#fff8fb;color:#42343b}
      #perpetualCalendar .perp-important-day-detail[hidden]{display:none!important}
      #perpetualCalendar .perp-important-day-detail h3{margin:0 0 5px;color:#8c3e60;font-size:15px;font-weight:800}
      #perpetualCalendar .perp-important-day-detail .pid-date{margin:0 0 10px;color:#756872;font-size:13px}
      #perpetualCalendar .perp-important-day-detail ul{margin:0;padding-left:19px}
      #perpetualCalendar .perp-important-day-detail li{margin:5px 0;font-size:14px;line-height:1.5}
      #perpetualCalendar .perp-important-day-detail .pid-empty{margin:0;color:#766b72;font-size:13px;line-height:1.5}
      #perpetualCalendar .perp-important-day-detail .pid-kind{display:inline-block;margin:0 5px 6px 0;padding:3px 8px;border-radius:20px;background:#f3e4eb;color:#8c3e60;font-size:11px;font-weight:700}
    `;
    document.head.append(style);

    const panel = document.createElement("section");
    panel.className = "perp-important-day-detail";
    panel.hidden = true;
    panel.setAttribute("aria-live","polite");
    panel.innerHTML = '<h3>✦ NỘI DUNG NGÀY QUAN TRỌNG</h3><p class="pid-date"></p><div class="pid-kinds"></div><ul class="pid-events"></ul><p class="pid-empty" hidden></p>';
    layout.insertAdjacentElement("afterend",panel);

    const addText = (parent, tag, value) => {
      const node = document.createElement(tag);
      node.textContent = value;
      parent.append(node);
      return node;
    };
    const update = () => {
      const selected = days.querySelector(".perp-day.selected[data-day]");
      if (!selected) { panel.hidden = true; return; }
      const monthMatch = (monthTitle.textContent || "").match(/Tháng\s+(\d{1,2})\s+năm\s+(\d{4})/i);
      if (!monthMatch) { panel.hidden = true; return; }
      const day = Number(selected.dataset.day), month = Number(monthMatch[1]), year = Number(monthMatch[2]);
      const weekday = new Date(year,month-1,day,12).toLocaleDateString("vi-VN",{weekday:"long"});
      const lunarMatch = (selected.getAttribute("aria-label") || "").match(/âm lịch\s+(\d{1,2}\/\d{1,2})/i);
      const label = selected.querySelector(".perp-important-label");
      const labelText = (label?.textContent || "").trim();
      const isImportant = selected.classList.contains("has-reminder") || selected.classList.contains("has-holiday") || selected.classList.contains("has-lunar-reminder") || !!labelText;
      if (!isImportant) { panel.hidden = true; return; }

      panel.hidden = false;
      panel.querySelector(".pid-date").textContent = weekday.charAt(0).toLocaleUpperCase("vi-VN")+weekday.slice(1)+", "+String(day).padStart(2,"0")+"/"+String(month).padStart(2,"0")+"/"+year+(lunarMatch?" · Âm lịch "+lunarMatch[1]:"");
      const kinds = panel.querySelector(".pid-kinds");
      const list = panel.querySelector(".pid-events");
      const empty = panel.querySelector(".pid-empty");
      kinds.replaceChildren();
      list.replaceChildren();
      empty.hidden = true;

      const names = labelText.split(/\s*·\s*/).map(x=>x.trim()).filter(Boolean);
      const uniqueNames = [...new Set(names)];
      if (selected.classList.contains("has-holiday")) addText(kinds,"span","Ngày lễ / sự kiện");
      if (selected.classList.contains("has-lunar-reminder")) addText(kinds,"span","Nhắc theo âm lịch");
      if (selected.classList.contains("has-reminder") && !selected.classList.contains("has-holiday")) addText(kinds,"span","Ngày đã đánh dấu");
      uniqueNames.forEach(name=>addText(list,"li",name));
      if (!uniqueNames.length) {
        empty.hidden = false;
        empty.textContent = "Ngày này có đánh dấu quan trọng trên lịch. Vui lòng mở phần sự kiện hoặc nhắc ngày để xem thông tin chi tiết.";
      }
    };

    new MutationObserver(update).observe(days,{subtree:true,childList:true,attributes:true,attributeFilter:["class","aria-label"]});
    update();
  };
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();