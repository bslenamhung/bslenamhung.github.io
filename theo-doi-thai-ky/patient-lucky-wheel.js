/* Vòng quay may mắn - giao diện thử nghiệm, chưa ghi nhận điểm thật. */
(() => {
 const init=()=>{
  const card=document.querySelector("#patientGamePanel .patientGameLucky");
  if(!card||card.dataset.wheelReady)return;
  card.dataset.wheelReady="1";
  const button=card.querySelector("button");
  if(!button)return;
  button.disabled=false;button.removeAttribute("aria-disabled");button.textContent="Mở vòng quay";
  const panel=document.createElement("section");
  panel.className="patientLuckyWheelPanel";
  panel.hidden=true;
  panel.innerHTML=`
   <div class="plw-head"><span>🎀 TRÒ CHƠI TÍCH ĐIỂM</span><h2>Vòng quay may mắn</h2><p>Chúc mẹ có những khoảnh khắc vui vẻ!</p></div>
   <div class="plw-stage">
    <div class="plw-pointer" aria-hidden="true">▼</div>
    <div class="plw-wheel" role="img" aria-label="Vòng quay gồm bốn phần thưởng: may mắn lần sau, 10 nghìn, 20 nghìn và 50 nghìn điểm">
     <div class="plw-label plw-l1">🍀<small>May mắn<br>lần sau</small></div>
     <div class="plw-label plw-l2">🎁<small>10.000<br>điểm</small></div>
     <div class="plw-label plw-l3">🎁<small>20.000<br>điểm</small></div>
     <div class="plw-label plw-l4">🏆<small>50.000<br>điểm</small></div>
     <div class="plw-hub">🎡</div>
    </div>
   </div>
   <div class="plw-actions"><button type="button" class="plw-spin">QUAY NGAY</button><p class="plw-result" aria-live="polite">Vòng quay gồm 4 phần thưởng. Lượt quay và điểm thưởng sẽ được kích hoạt sau khi kết nối hệ thống.</p></div>
   <p class="plw-foot">Bản xem trước giao diện: chưa trừ lượt quay, chưa trao điểm và chưa lưu kết quả.</p>`;
  const style=document.createElement("style");
  style.textContent=`
   #patientGamePanel .patientLuckyWheelPanel{margin:18px 0;padding:18px 14px 16px;border:1px solid #f0d5e2;border-radius:24px;background:radial-gradient(circle at 50% 25%,#fff 0,#fff8fb 55%,#fceaf2 100%);box-shadow:0 12px 32px #a84d7618;text-align:center;color:#563548}
   #patientGamePanel .patientLuckyWheelPanel[hidden]{display:none!important}
   .plw-head>span{font-size:10px;font-weight:900;letter-spacing:1.5px;color:#b14c7c}.plw-head h2{margin:5px 0;color:#963e68;font-size:23px}.plw-head p{margin:0;color:#806c77;font-size:13px}
   .plw-stage{position:relative;width:min(82vw,330px);aspect-ratio:1;margin:24px auto 18px;padding:9px;border-radius:50%;background:linear-gradient(135deg,#ffe8a9,#d79a39,#fff0bf,#b77827);box-shadow:0 8px 20px #7c4b3b30}
   .plw-wheel{position:relative;width:100%;height:100%;border:5px solid #fff7df;border-radius:50%;background:conic-gradient(from -45deg,#f6a9c5 0deg 90deg,#f7d98a 90deg 180deg,#a9d8cf 180deg 270deg,#c8b2e8 270deg 360deg);box-shadow:inset 0 0 0 2px #fff9e9;transition:transform 4.2s cubic-bezier(.12,.72,.08,1);overflow:hidden}
   .plw-wheel:after{content:"";position:absolute;inset:0;border-radius:50%;background:repeating-conic-gradient(from -45deg,#fff0 0deg 89.4deg,#fff 89.4deg 90deg);pointer-events:none}
   .plw-pointer{position:absolute;z-index:3;top:-9px;left:50%;transform:translateX(-50%);font-size:30px;line-height:1;color:#a93e6d;text-shadow:0 2px 2px #fff}
   .plw-label{position:absolute;z-index:1;width:42%;height:42%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;font-size:25px;font-weight:900;color:#633b4d;line-height:1.05;text-shadow:0 1px #fff8}
   .plw-label small{font-size:clamp(10px,2.8vw,13px);font-weight:900;line-height:1.25}
   .plw-l1{top:5%;left:8%;transform:rotate(-45deg)}.plw-l2{top:8%;right:5%;transform:rotate(45deg)}.plw-l3{bottom:5%;right:8%;transform:rotate(135deg)}.plw-l4{bottom:8%;left:5%;transform:rotate(-135deg)}
   .plw-hub{position:absolute;z-index:4;left:50%;top:50%;transform:translate(-50%,-50%);width:22%;aspect-ratio:1;border:4px solid #fff6dc;border-radius:50%;display:grid;place-items:center;background:linear-gradient(145deg,#fff,#f8dce8);font-size:clamp(22px,7vw,34px);box-shadow:0 3px 12px #71384b35}
   .plw-actions{display:grid;justify-items:center;gap:10px}.plw-spin{min-width:190px;padding:13px 26px;border:0;border-radius:999px;background:linear-gradient(100deg,#bd4b7c,#e17b9e);color:#fff;font-size:15px;font-weight:900;letter-spacing:.6px;box-shadow:0 5px 14px #b34a782f}.plw-spin:disabled{opacity:.65}
   .plw-result{min-height:38px;margin:0;color:#6e5362;font-size:13px;line-height:1.5}.plw-foot{margin:10px 0 0;color:#9a8790;font-size:10px;line-height:1.5}
   @media(min-width:600px){.plw-stage{width:300px}}
  `;
  document.head.append(style);
  card.insertAdjacentElement("afterend",panel);
  button.addEventListener("click",()=>{panel.hidden=!panel.hidden;if(!panel.hidden)panel.scrollIntoView({behavior:"smooth",block:"center"});});
  const wheel=panel.querySelector(".plw-wheel"),spin=panel.querySelector(".plw-spin"),result=panel.querySelector(".plw-result");
  let rotation=0,busy=false;
  spin.addEventListener("click",()=>{
   if(busy)return;busy=true;spin.disabled=true;result.textContent="Vòng quay đang chuyển động…";
   rotation+=360*6+Math.floor(Math.random()*360);
   wheel.style.transform="rotate("+rotation+"deg)";
   window.setTimeout(()=>{busy=false;spin.disabled=false;result.textContent="Đây là bản xem trước hiệu ứng. Kết quả chưa được tính thưởng hoặc cộng điểm.";},4300);
  });
 };
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>{const wait=setInterval(()=>{if(document.querySelector("#patientGamePanel")){clearInterval(wait);init();}},250);});else init();
})();