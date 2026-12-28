/*
  CẤU HÌNH SUPABASE
  Chỉ dùng URL dự án + Publishable/Anon key ở trình duyệt.
  KHÔNG BAO GIỜ đặt service_role/secret key vào file này.
*/
window.SUPABASE_URL = 'https://tufzlxfrtdhestbemcly.supabase.co';
window.SUPABASE_ANON_KEY = 'sb_publishable_gsKYsz40vs6iyWqkb6zyqg_OwoM8k87';
window.SUPABASE_PUBLISHABLE_KEY = window.SUPABASE_ANON_KEY;

// Reuse one browser client across public-site scripts to avoid redundant Auth/Realtime setup.
window.getBSHungSupabaseClient = function () {
  if (!window.supabase || !window.SUPABASE_URL) return null;
  if (!window.__BSHUNG_SUPABASE_CLIENT__) {
    const key = window.SUPABASE_PUBLISHABLE_KEY || window.SUPABASE_ANON_KEY;
    if (!key) return null;
    window.__BSHUNG_SUPABASE_CLIENT__ = window.supabase.createClient(window.SUPABASE_URL, key);
  }
  return window.__BSHUNG_SUPABASE_CLIENT__;
};
