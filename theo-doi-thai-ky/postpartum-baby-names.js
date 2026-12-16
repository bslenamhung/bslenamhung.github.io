// Isolated baby-name fields for postpartum tracking.
// This module intentionally does not modify postpartum.js or the birth/measurement/chart workflows.
(() => {
  const root = document.getElementById("babyNamesOnly");
  if (!root) return;

  const first = document.getElementById("baby1FullName");
  const second = document.getElementById("baby2FullName");
  const status = document.getElementById("babyNamesStatus");
  if (!first || !second || !status) return;

  let client = null;
  let userId = null;
  let savedFirst = "";
  let savedSecond = "";
  let saving = false;

  const showStatus = (message, isError = false) => {
    status.textContent = message;
    status.hidden = !message;
    status.dataset.state = isError ? "error" : "ok";
  };

  async function waitForClient() {
    for (let i = 0; i < 150; i += 1) {
      if (window.__BSHUNG_SUPABASE_CLIENT__) {
        client = window.__BSHUNG_SUPABASE_CLIENT__;
        return true;
      }
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    showStatus("Chưa kết nối được tài khoản. Vui lòng tải lại trang.", true);
    return false;
  }

  async function loadNames(uid) {
    if (!uid || !client) return;
    userId = uid;
    const { data, error } = await client
      .from("patient_postpartum_baby_names")
      .select("baby1_full_name,baby2_full_name")
      .eq("patient_user_id", uid)
      .maybeSingle();

    if (error) {
      console.error("[Tên bé] Không tải được:", error);
      showStatus("Chưa tải được họ tên bé. Các chức năng theo dõi khác vẫn hoạt động.", true);
      return;
    }

    savedFirst = data?.baby1_full_name || "";
    savedSecond = data?.baby2_full_name || "";
    first.value = savedFirst;
    second.value = savedSecond;
    showStatus("");
  }

  async function saveNames() {
    if (!client || !userId || saving) return;
    const firstName = first.value.trim();
    const secondName = second.value.trim();

    if (firstName.length > 120 || secondName.length > 120) {
      showStatus("Mỗi họ tên không được vượt quá 120 ký tự.", true);
      return;
    }
    if (firstName === savedFirst && secondName === savedSecond) return;

    saving = true;
    showStatus("Đang lưu họ tên bé…");
    const { error } = await client
      .from("patient_postpartum_baby_names")
      .upsert({
        patient_user_id: userId,
        baby1_full_name: firstName || null,
        baby2_full_name: secondName || null,
        updated_at: new Date().toISOString()
      }, { onConflict: "patient_user_id" });
    saving = false;

    if (error) {
      console.error("[Tên bé] Không lưu được:", error);
      showStatus("Chưa lưu được họ tên. Vui lòng thử lại.", true);
      return;
    }

    savedFirst = firstName;
    savedSecond = secondName;
    showStatus("Đã lưu họ tên bé.");
  }

  first.addEventListener("blur", saveNames);
  second.addEventListener("blur", saveNames);
  first.addEventListener("keydown", event => {
    if (event.key === "Enter") {
      event.preventDefault();
      first.blur();
    }
  });
  second.addEventListener("keydown", event => {
    if (event.key === "Enter") {
      event.preventDefault();
      second.blur();
    }
  });

  (async () => {
    if (!(await waitForClient())) return;
    const { data, error } = await client.auth.getSession();
    if (error) {
      showStatus("Không xác định được tài khoản. Vui lòng đăng nhập lại.", true);
      return;
    }
    const uid = data?.session?.user?.id;
    if (uid) await loadNames(uid);

    client.auth.onAuthStateChange((_event, session) => {
      const nextId = session?.user?.id || null;
      if (nextId && nextId !== userId) loadNames(nextId);
      if (!nextId) {
        userId = null;
        first.value = "";
        second.value = "";
        savedFirst = "";
        savedSecond = "";
        showStatus("");
      }
    });
  })();
})();
