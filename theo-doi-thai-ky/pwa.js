(function () {
  "use strict";
  const standalone = () =>
    window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true;

  if ("serviceWorker" in navigator && location.protocol === "https:") {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("./service-worker.js", { scope: "./" })
        .then(registration => registration.update().catch(() => {}))
        .catch(error => console.warn("[BS HÙNG PWA] Không đăng ký được service worker:", error));
    });
  }

  function addInstallControl() {
    if (standalone() || document.getElementById("bshungPwaInstall")) return;
    if (new URLSearchParams(location.search).get("embed") === "patient") return;

    const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    let deferredPrompt = null;

    const button = document.createElement("button");
    button.type = "button";
    button.id = "bshungPwaInstall";
    button.className = "bshung-pwa-install";
    button.setAttribute("aria-label", "Cài ứng dụng BS Hùng");
    button.innerHTML = '<span aria-hidden="true">＋</span><span>Cài ứng dụng</span>';
    document.body.appendChild(button);

    window.addEventListener("beforeinstallprompt", event => {
      event.preventDefault();
      deferredPrompt = event;
      button.hidden = false;
    });

    window.addEventListener("appinstalled", () => {
      deferredPrompt = null;
      button.hidden = true;
    });

    button.addEventListener("click", async () => {
      if (standalone()) {
        button.hidden = true;
        return;
      }
      if (deferredPrompt) {
        deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice.catch(() => null);
        deferredPrompt = null;
        if (choice && choice.outcome === "accepted") button.hidden = true;
        return;
      }
      if (isIOS) {
        window.alert("CÀI ỨNG DỤNG BS HÙNG\n\n1. Vào dấu 3 chấm (…) ở góc phải phía trên cùng, chọn “Mở trang này bằng Safari”.\n2. Chạm vào biểu tượng 3 gạch ngang phía dưới, chọn nút Chia sẻ (hình vuông có mũi tên hướng lên).\n3. Chọn “Thêm vào Màn hình chính”.\n4. Chạm “Thêm” để hoàn tất.\n\nSau đó, biểu tượng BS HÙNG sẽ xuất hiện trên màn hình iPhone.");
      } else {
        window.alert("Để cài ứng dụng BS HÙNG, hãy mở menu của trình duyệt (⋮ hoặc Chia sẻ), sau đó chọn “Cài đặt ứng dụng” hoặc “Thêm vào màn hình chính”.");
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", addInstallControl, { once: true });
  } else {
    addInstallControl();
  }
})();
