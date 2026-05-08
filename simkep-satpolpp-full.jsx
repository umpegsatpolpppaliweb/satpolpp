import { useState, useEffect } from "react";

// ============================================================
// SIMKEP SATPOL PP — Full Cloud App
// Stack: React (frontend) + Supabase (database/auth/realtime)
//
// CARA DEPLOY (semua gratis, tanpa install di PC):
// 1. Buat akun Supabase di https://supabase.com
// 2. Buat project baru → catat URL & anon key
// 3. Jalankan SQL setup di bawah ini di Supabase SQL Editor
// 4. Ganti SUPABASE_URL & SUPABASE_ANON_KEY di bawah
// 5. Upload ke Vercel (drag & drop folder) → dapat link publik
// ============================================================

// ── KONFIGURASI SUPABASE (ganti dengan milik Anda) ──────────
const SUPABASE_URL = "https://https://yuhqlitcwxmpjtsrtnyk.supabase.co/rest/v1/
";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inl1aHFsaXRjd3htcGp0c3J0bnlrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzgxNjY2NzMsImV4cCI6MjA5Mzc0MjY3M30.K_wlrWfgSelGiOV1Wtwb-WpTMcHuLP_UcafwHXvuaDI";

// ── SQL SETUP (jalankan 1x di Supabase SQL Editor) ───────────
/*
-- Tabel pegawai
create table pegawai (
  id uuid default gen_random_uuid() primary key,
  nrk text unique not null,
  nama text not null,
  jabatan text,
  golongan text,
  unit text,
  email text unique not null,
  role text default 'pegawai', -- 'pegawai' | 'admin'
  status text default 'Aktif',
  created_at timestamptz default now()
);

-- Tabel cuti
create table cuti (
  id uuid default gen_random_uuid() primary key,
  pegawai_id uuid references pegawai(id),
  nrk text, nama text, jabatan text, unit text,
  jenis text, dari date, sampai date, hari int,
  alasan text, kontak text,
  status text default 'Menunggu',
  catatan_admin text,
  nomor_ref text,
  created_at timestamptz default now()
);

-- Tabel kgb (kenaikan gaji berkala)
create table kgb (
  id uuid default gen_random_uuid() primary key,
  pegawai_id uuid references pegawai(id),
  nrk text, nama text, jabatan text, unit text,
  golongan text, masa_kerja text, jenis text, tmt date,
  keterangan text,
  status text default 'Menunggu',
  catatan_admin text,
  nomor_ref text,
  created_at timestamptz default now()
);

-- Enable Row Level Security
alter table pegawai enable row level security;
alter table cuti enable row level security;
alter table kgb enable row level security;

-- Policy: semua bisa baca pegawai sendiri, admin baca semua
create policy "Pegawai baca data sendiri" on pegawai
  for select using (auth.uid()::text = id::text or 
    exists(select 1 from pegawai where id::text = auth.uid()::text and role='admin'));

create policy "Semua bisa insert cuti" on cuti for insert with check (true);
create policy "Baca cuti sendiri atau admin" on cuti
  for select using (nrk = (select nrk from pegawai where id::text = auth.uid()::text)
    or exists(select 1 from pegawai where id::text = auth.uid()::text and role='admin'));
create policy "Admin update cuti" on cuti
  for update using (exists(select 1 from pegawai where id::text = auth.uid()::text and role='admin'));

create policy "Semua bisa insert kgb" on kgb for insert with check (true);
create policy "Baca kgb sendiri atau admin" on kgb
  for select using (nrk = (select nrk from pegawai where id::text = auth.uid()::text)
    or exists(select 1 from pegawai where id::text = auth.uid()::text and role='admin'));
create policy "Admin update kgb" on kgb
  for update using (exists(select 1 from pegawai where id::text = auth.uid()::text and role='admin'));
*/

// ── SUPABASE CLIENT (tanpa library, pakai fetch biasa) ────────
const sb = {
  headers: {
    "Content-Type": "application/json",
    "apikey": SUPABASE_ANON_KEY,
    "Authorization": `Bearer ${SUPABASE_ANON_KEY}`,
  },
  authHeaders: (token) => ({
    "Content-Type": "application/json",
    "apikey": SUPABASE_ANON_KEY,
    "Authorization": `Bearer ${token}`,
  }),

  async signIn(email, password) {
    const r = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
      method: "POST", headers: sb.headers,
      body: JSON.stringify({ email, password }),
    });
    return r.json();
  },

  async signUp(email, password) {
    const r = await fetch(`${SUPABASE_URL}/auth/v1/signup`, {
      method: "POST", headers: sb.headers,
      body: JSON.stringify({ email, password }),
    });
    return r.json();
  },

  async signOut(token) {
    await fetch(`${SUPABASE_URL}/auth/v1/logout`, {
      method: "POST", headers: sb.authHeaders(token),
    });
  },

  async select(table, token, filter = "") {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/${table}?${filter}&order=created_at.desc`, {
      headers: sb.authHeaders(token),
    });
    return r.json();
  },

  async insert(table, token, data) {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/${table}`, {
      method: "POST",
      headers: { ...sb.authHeaders(token), "Prefer": "return=representation" },
      body: JSON.stringify(data),
    });
    return r.json();
  },

  async update(table, token, id, data) {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/${table}?id=eq.${id}`, {
      method: "PATCH",
      headers: { ...sb.authHeaders(token), "Prefer": "return=representation" },
      body: JSON.stringify(data),
    });
    return r.json();
  },
};

// ── WARNA & STYLE ─────────────────────────────────────────────
const C = {
  navy: "#09172b", navyM: "#0f2240", navyL: "#163261",
  gold: "#c8a84b", goldL: "#e6c96a", goldP: "#f4e4b0",
  red: "#c0392b", green: "#27ae60", blue: "#2980b9",
  white: "#eef3f9", gray: "#7a8fa6", grayL: "#c8d6e5",
};

const S = {
  app: { fontFamily: "'Georgia',serif", background: C.navy, minHeight: "100vh", color: C.white },
  header: { background: `linear-gradient(135deg,${C.navyM},${C.navyL})`, borderBottom: `3px solid ${C.gold}`, position: "sticky", top: 0, zIndex: 100, boxShadow: "0 4px 24px rgba(0,0,0,.5)" },
  hInner: { maxWidth: 960, margin: "0 auto", display: "flex", alignItems: "center", gap: 14, padding: "13px 22px" },
  logo: { width: 46, height: 46, background: `linear-gradient(135deg,${C.gold},${C.goldL})`, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, flexShrink: 0 },
  h1: { margin: 0, fontSize: 16, fontWeight: "bold", letterSpacing: 1.5, color: C.goldL, textTransform: "uppercase" },
  hsub: { margin: "2px 0 0", fontSize: 11, color: C.gray, letterSpacing: .5 },
  nav: { maxWidth: 960, margin: "0 auto", display: "flex", padding: "0 22px", borderTop: `1px solid ${C.navyL}`, overflowX: "auto" },
  nb: (a) => ({ background: "none", border: "none", cursor: "pointer", padding: "11px 16px", fontSize: 12, fontFamily: "Georgia,serif", letterSpacing: .5, color: a ? C.gold : C.gray, borderBottom: a ? `3px solid ${C.gold}` : "3px solid transparent", fontWeight: a ? "bold" : "normal", whiteSpace: "nowrap", transition: "all .2s" }),
  main: { maxWidth: 960, margin: "0 auto", padding: "28px 22px 60px" },
  card: { background: C.navyM, border: `1px solid ${C.navyL}`, borderRadius: 12, padding: "22px 26px", marginBottom: 18 },
  secTitle: { fontSize: 21, fontWeight: "bold", color: C.gold, letterSpacing: 1, marginBottom: 4, borderLeft: `4px solid ${C.gold}`, paddingLeft: 13 },
  secSub: { color: C.gray, fontSize: 13, marginBottom: 26, paddingLeft: 17 },
  cardTitle: { fontSize: 14, fontWeight: "bold", color: C.goldL, marginBottom: 16, display: "flex", alignItems: "center", gap: 8 },
  g2: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 },
  g3: { display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 14 },
  fg: { display: "flex", flexDirection: "column", gap: 5 },
  lbl: { fontSize: 11, color: C.gray, letterSpacing: .5, textTransform: "uppercase" },
  inp: { background: C.navy, border: `1px solid ${C.navyL}`, borderRadius: 6, padding: "9px 13px", color: C.white, fontSize: 13, fontFamily: "Georgia,serif", outline: "none", width: "100%", boxSizing: "border-box" },
  sel: { background: C.navy, border: `1px solid ${C.navyL}`, borderRadius: 6, padding: "9px 13px", color: C.white, fontSize: 13, fontFamily: "Georgia,serif", outline: "none", width: "100%", boxSizing: "border-box" },
  ta: { background: C.navy, border: `1px solid ${C.navyL}`, borderRadius: 6, padding: "9px 13px", color: C.white, fontSize: 13, fontFamily: "Georgia,serif", outline: "none", resize: "vertical", minHeight: 75, width: "100%", boxSizing: "border-box" },
  btnP: { background: `linear-gradient(135deg,${C.gold},${C.goldL})`, border: "none", borderRadius: 8, padding: "11px 28px", fontSize: 13, fontFamily: "Georgia,serif", fontWeight: "bold", color: C.navy, cursor: "pointer", letterSpacing: .5 },
  btnS: { background: "transparent", border: `1px solid ${C.navyL}`, borderRadius: 8, padding: "9px 22px", fontSize: 12, fontFamily: "Georgia,serif", color: C.gray, cursor: "pointer" },
  btnG: (c) => ({ background: "none", border: `1px solid ${c}`, borderRadius: 6, padding: "5px 14px", fontSize: 11, fontFamily: "Georgia,serif", color: c, cursor: "pointer" }),
  badge: (s) => ({ display: "inline-block", padding: "3px 11px", borderRadius: 20, fontSize: 11, fontWeight: "bold", letterSpacing: .5, background: s === "Disetujui" ? "rgba(39,174,96,.14)" : s === "Ditolak" ? "rgba(192,57,43,.14)" : "rgba(201,168,76,.14)", color: s === "Disetujui" ? C.green : s === "Ditolak" ? C.red : C.gold, border: `1px solid ${s === "Disetujui" ? C.green : s === "Ditolak" ? C.red : C.gold}` }),
  th: { textAlign: "left", padding: "9px 13px", borderBottom: `2px solid ${C.navyL}`, color: C.gold, fontSize: 11, letterSpacing: 1, textTransform: "uppercase" },
  td: { padding: "11px 13px", borderBottom: `1px solid ${C.navyL}`, color: C.white, verticalAlign: "middle", fontSize: 13 },
  divider: { border: "none", borderTop: `1px solid ${C.navyL}`, margin: "16px 0" },
  toast: (t) => ({ position: "fixed", bottom: 24, right: 24, zIndex: 999, background: t === "ok" ? C.green : t === "err" ? C.red : C.gold, color: "#fff", padding: "12px 22px", borderRadius: 10, fontSize: 13, fontFamily: "Georgia,serif", boxShadow: "0 4px 20px rgba(0,0,0,.4)", fontWeight: "bold" }),
  loginWrap: { minHeight: "100vh", background: `linear-gradient(160deg,${C.navy} 0%,${C.navyL} 100%)`, display: "flex", alignItems: "center", justifyContent: "center", padding: 24 },
  loginBox: { background: C.navyM, border: `1px solid ${C.navyL}`, borderRadius: 16, padding: "40px 36px", width: "100%", maxWidth: 400, boxShadow: "0 20px 60px rgba(0,0,0,.5)" },
};

// ── DEMO DATA (digunakan saat Supabase belum dikonfigurasi) ───
const DEMO_USERS = [
  { id: "u1", email: "admin@satpolpp.go.id", password: "admin123", role: "admin", nama: "Admin Kepegawaian", nrk: "ADM001", jabatan: "Kepala Sub Bagian Kepegawaian", golongan: "III/c", unit: "Sekretariat" },
  { id: "u2", email: "budi@satpolpp.go.id", password: "budi123", role: "pegawai", nama: "Budi Santoso, S.H.", nrk: "1234567890", jabatan: "Kepala Seksi Operasional", golongan: "III/b", unit: "Bidang Operasional" },
  { id: "u3", email: "siti@satpolpp.go.id", password: "siti123", role: "pegawai", nama: "Siti Rahayu", nrk: "0987654321", jabatan: "Anggota Satpol PP", golongan: "II/c", unit: "Bidang Linmas" },
];

let demoDb = {
  cuti: [
    { id: "c1", nrk: "1234567890", nama: "Budi Santoso, S.H.", unit: "Bidang Operasional", jenis: "Cuti Tahunan", dari: "2025-02-10", sampai: "2025-02-14", hari: 5, alasan: "Keperluan keluarga", status: "Disetujui", nomor_ref: "CUT-11001", catatan_admin: "Disetujui", created_at: "2025-02-01" },
    { id: "c2", nrk: "0987654321", nama: "Siti Rahayu", unit: "Bidang Linmas", jenis: "Cuti Sakit", dari: "2025-04-01", sampai: "2025-04-02", hari: 2, alasan: "Demam", status: "Disetujui", nomor_ref: "CUT-11002", catatan_admin: "", created_at: "2025-03-30" },
    { id: "c3", nrk: "1234567890", nama: "Budi Santoso, S.H.", unit: "Bidang Operasional", jenis: "Cuti Tahunan", dari: "2026-06-20", sampai: "2026-06-25", hari: 5, alasan: "Liburan keluarga", status: "Menunggu", nomor_ref: "CUT-11003", catatan_admin: "", created_at: "2026-05-01" },
  ],
  kgb: [
    { id: "k1", nrk: "1234567890", nama: "Budi Santoso, S.H.", unit: "Bidang Operasional", golongan: "III/b", jenis: "Kenaikan Gaji Berkala (KGB)", tmt: "2024-04-01", keterangan: "Masa kerja 2 tahun", status: "Disetujui", nomor_ref: "KGB-22001", catatan_admin: "", created_at: "2024-03-01" },
    { id: "k2", nrk: "0987654321", nama: "Siti Rahayu", unit: "Bidang Linmas", golongan: "II/c", jenis: "Kenaikan Gaji Berkala (KGB)", tmt: "2026-04-01", keterangan: "Masa kerja 4 tahun", status: "Menunggu", nomor_ref: "KGB-22002", catatan_admin: "", created_at: "2026-04-15" },
  ],
  pegawai: [
    { id: "u1", nrk: "ADM001", nama: "Admin Kepegawaian", jabatan: "Kepala Sub Bagian Kepegawaian", golongan: "III/c", unit: "Sekretariat", email: "admin@satpolpp.go.id", role: "admin", status: "Aktif" },
    { id: "u2", nrk: "1234567890", nama: "Budi Santoso, S.H.", jabatan: "Kepala Seksi Operasional", golongan: "III/b", unit: "Bidang Operasional", email: "budi@satpolpp.go.id", role: "pegawai", status: "Aktif" },
    { id: "u3", nrk: "0987654321", nama: "Siti Rahayu", jabatan: "Anggota Satpol PP", golongan: "II/c", unit: "Bidang Linmas", email: "siti@satpolpp.go.id", role: "pegawai", status: "Aktif" },
    { id: "u4", nrk: "1122334455", nama: "Agus Dermawan", jabatan: "Kasie. Penegakan Perda", golongan: "III/a", unit: "Bidang Penegakan", email: "agus@satpolpp.go.id", role: "pegawai", status: "Aktif" },
    { id: "u5", nrk: "5566778899", nama: "Dewi Lestari, S.E.", jabatan: "Bendahara", golongan: "III/a", unit: "Sekretariat", email: "dewi@satpolpp.go.id", role: "pegawai", status: "Aktif" },
  ],
};

const isDemo = SUPABASE_URL.includes("sb_publishable_53uO74CXq8wK8quJAXu3bA_8c0ohQg8");
const refId = (pfx) => pfx + "-" + (Math.floor(Math.random() * 90000) + 10000);

// ── TOAST ─────────────────────────────────────────────────────
function Toast({ msg, type, onClose }) {
  useEffect(() => { const t = setTimeout(onClose, 3200); return () => clearTimeout(t); }, []);
  return <div style={S.toast(type)}>{msg}</div>;
}

// ── LOGIN PAGE ────────────────────────────────────────────────
function LoginPage({ onLogin }) {
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);

  const handleLogin = async () => {
    setErr(""); setLoading(true);
    if (isDemo) {
      const u = DEMO_USERS.find(u => u.email === email && u.password === pass);
      if (u) { onLogin({ token: "demo-token", user: u }); }
      else setErr("Email atau password salah.");
      setLoading(false); return;
    }
    const res = await sb.signIn(email, pass);
    if (res.access_token) {
      const peg = await sb.select("pegawai", res.access_token, `email=eq.${email}`);
      onLogin({ token: res.access_token, user: peg[0] || {} });
    } else setErr("Email atau password salah.");
    setLoading(false);
  };

  return (
    <div style={S.loginWrap}>
      <div style={S.loginBox}>
        <div style={{ textAlign: "center", marginBottom: 30 }}>
          <div style={{ fontSize: 44, marginBottom: 10 }}>🛡️</div>
          <div style={{ fontWeight: "bold", fontSize: 18, color: C.goldL, letterSpacing: 1.5, textTransform: "uppercase" }}>SIMKEP SATPOL PP</div>
          <div style={{ color: C.gray, fontSize: 12, marginTop: 4 }}>Sistem Informasi Manajemen Kepegawaian</div>
        </div>

        {isDemo && (
          <div style={{ background: "rgba(201,168,76,.1)", border: `1px solid ${C.gold}`, borderRadius: 8, padding: "10px 14px", marginBottom: 18, fontSize: 12, color: C.gold }}>
            <strong>Mode Demo</strong> — Akun tersedia:<br />
            👨‍💼 <strong>admin@satpolpp.go.id</strong> / admin123<br />
            👤 <strong>budi@satpolpp.go.id</strong> / budi123
          </div>
        )}

        {err && <div style={{ background: "rgba(192,57,43,.15)", border: `1px solid ${C.red}`, borderRadius: 8, padding: "10px 14px", marginBottom: 14, fontSize: 13, color: C.red }}>{err}</div>}

        <div style={{ ...S.fg, marginBottom: 14 }}>
          <label style={S.lbl}>Email</label>
          <input style={S.inp} type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="nama@satpolpp.go.id" onKeyDown={e => e.key === "Enter" && handleLogin()} />
        </div>
        <div style={{ ...S.fg, marginBottom: 22 }}>
          <label style={S.lbl}>Password</label>
          <div style={{ position: "relative" }}>
            <input style={{ ...S.inp, paddingRight: 44 }} type={showPass ? "text" : "password"} value={pass} onChange={e => setPass(e.target.value)} placeholder="••••••••" onKeyDown={e => e.key === "Enter" && handleLogin()} />
            <button onClick={() => setShowPass(!showPass)} style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", color: C.gray, cursor: "pointer", fontSize: 15 }}>{showPass ? "🙈" : "👁️"}</button>
          </div>
        </div>
        <button style={{ ...S.btnP, width: "100%", opacity: loading ? .7 : 1 }} onClick={handleLogin} disabled={loading}>
          {loading ? "Memproses..." : "Masuk"}
        </button>
        <div style={{ textAlign: "center", marginTop: 18, fontSize: 12, color: C.gray }}>
          Lupa password? Hubungi admin kepegawaian.
        </div>
      </div>
    </div>
  );
}

// ── DASHBOARD ────────────────────────────────────────────────
function Dashboard({ session, cutiList, kgbList, setTab }) {
  const myCuti = cutiList.filter(c => c.nrk === session.user.nrk);
  const myKgb = kgbList.filter(k => k.nrk === session.user.nrk);
  const isAdmin = session.user.role === "admin";
  const pending = cutiList.filter(c => c.status === "Menunggu").length + kgbList.filter(k => k.status === "Menunggu").length;

  return (
    <div>
      <div style={{ ...S.card, background: `linear-gradient(135deg,${C.navyM},${C.navyL})`, borderColor: C.gold, marginBottom: 24 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div style={{ width: 52, height: 52, borderRadius: "50%", background: `linear-gradient(135deg,${C.gold},${C.goldL})`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, color: C.navy, fontWeight: "bold" }}>{session.user.nama?.charAt(0)}</div>
          <div>
            <div style={{ fontWeight: "bold", fontSize: 16, color: C.goldL }}>Selamat datang, {session.user.nama?.split(",")[0]}!</div>
            <div style={{ color: C.gray, fontSize: 12, marginTop: 3 }}>{session.user.jabatan} · {session.user.unit}</div>
            <div style={{ color: C.gray, fontSize: 12 }}>NRK: {session.user.nrk} · Golongan: {session.user.golongan}</div>
          </div>
          {isAdmin && <div style={{ marginLeft: "auto", ...S.badge("Disetujui") }}>ADMIN</div>}
        </div>
      </div>

      <div style={{ ...S.g3, marginBottom: 22 }}>
        <div style={S.card}>
          <div style={{ fontSize: 28, fontWeight: "bold", color: C.gold }}>{isAdmin ? demoDb.pegawai.length : myCuti.length}</div>
          <div style={{ fontSize: 12, color: C.gray }}>{isAdmin ? "Total Pegawai" : "Pengajuan Cuti Saya"}</div>
        </div>
        <div style={S.card}>
          <div style={{ fontSize: 28, fontWeight: "bold", color: C.goldL }}>{isAdmin ? pending : myCuti.filter(c => c.status === "Menunggu").length + myKgb.filter(k => k.status === "Menunggu").length}</div>
          <div style={{ fontSize: 12, color: C.gray }}>{isAdmin ? "Menunggu Persetujuan" : "Sedang Diproses"}</div>
        </div>
        <div style={S.card}>
          <div style={{ fontSize: 28, fontWeight: "bold", color: C.green }}>{isAdmin ? cutiList.filter(c => c.status === "Disetujui").length : myCuti.filter(c => c.status === "Disetujui").length}</div>
          <div style={{ fontSize: 12, color: C.gray }}>Cuti Disetujui</div>
        </div>
      </div>

      <div style={S.g2}>
        {[
          { key: "cuti", icon: "📋", title: "Pengajuan Cuti", desc: "Ajukan cuti tahunan, sakit, melahirkan, dan jenis cuti lainnya." },
          { key: "gaji", icon: "💰", title: "Kenaikan Gaji Berkala", desc: "Ajukan KGB sesuai masa kerja dan golongan kepangkatan." },
          { key: "data", icon: "👥", title: "Data Kepegawaian", desc: "Lihat direktori lengkap seluruh pegawai Satpol PP." },
          { key: "riwayat", icon: "📁", title: "Riwayat Pengajuan", desc: "Pantau status semua pengajuan yang sudah dibuat." },
          ...(isAdmin ? [{ key: "admin", icon: "⚙️", title: "Panel Admin", desc: "Kelola dan setujui/tolak pengajuan dari seluruh pegawai." }] : []),
        ].map(m => (
          <div key={m.key} style={{ ...S.card, cursor: "pointer", borderColor: m.key === "admin" ? C.gold : C.navyL, transition: "border-color .2s" }} onClick={() => setTab(m.key)}>
            <div style={{ fontSize: 26, marginBottom: 8 }}>{m.icon}</div>
            <div style={{ fontWeight: "bold", color: C.goldL, marginBottom: 5 }}>{m.title}</div>
            <div style={{ color: C.gray, fontSize: 12 }}>{m.desc}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── FORM CUTI ────────────────────────────────────────────────
function FormCuti({ session, onSubmit }) {
  const u = session.user;
  const [f, setF] = useState({ nama: u.nama || "", nrk: u.nrk || "", jabatan: u.jabatan || "", unit: u.unit || "", jenis: "", dari: "", sampai: "", alasan: "", kontak: "" });
  const [done, setDone] = useState(null);
  const [loading, setLoading] = useState(false);

  const hitungHari = () => {
    if (!f.dari || !f.sampai) return 0;
    const d = Math.round((new Date(f.sampai) - new Date(f.dari)) / 86400000) + 1;
    return d > 0 ? d : 0;
  };

  const submit = async () => {
    if (!f.jenis || !f.dari || !f.sampai || !f.alasan) { alert("Lengkapi semua field wajib (*)"); return; }
    setLoading(true);
    const ref = refId("CUT");
    const data = { ...f, hari: hitungHari(), status: "Menunggu", nomor_ref: ref, created_at: new Date().toISOString() };
    if (isDemo) { demoDb.cuti.unshift({ id: "c" + Date.now(), ...data }); }
    else { await sb.insert("cuti", session.token, data); }
    onSubmit("Pengajuan cuti berhasil dikirim!");
    setDone(ref); setLoading(false);
  };

  if (done) return (
    <div>
      <div style={S.secTitle}>Pengajuan Cuti</div>
      <div style={{ ...S.card, borderColor: C.green, background: "rgba(39,174,96,.07)" }}>
        <div style={{ fontSize: 36, marginBottom: 10 }}>✅</div>
        <div style={{ fontWeight: "bold", color: C.green, fontSize: 16, marginBottom: 6 }}>Pengajuan Berhasil Dikirim!</div>
        <div style={{ color: C.grayL, fontSize: 13 }}>Nomor Referensi: <strong style={{ color: C.gold }}>{done}</strong></div>
        <div style={{ color: C.gray, fontSize: 12, marginTop: 6 }}>Admin kepegawaian akan memproses dalam 1–3 hari kerja.</div>
        <button style={{ ...S.btnS, marginTop: 18 }} onClick={() => { setDone(null); setF({ ...f, jenis: "", dari: "", sampai: "", alasan: "", kontak: "" }); }}>Buat Pengajuan Baru</button>
      </div>
    </div>
  );

  return (
    <div>
      <div style={S.secTitle}>Pengajuan Cuti</div>
      <div style={S.secSub}>Isi formulir permohonan cuti dengan lengkap</div>
      <div style={S.card}>
        <div style={S.cardTitle}>👤 Data Pegawai</div>
        <div style={S.g2}>
          {[["NRK / NIP *", "nrk"], ["Nama Lengkap *", "nama"], ["Jabatan", "jabatan"]].map(([lbl, key]) => (
            <div key={key} style={S.fg}><label style={S.lbl}>{lbl}</label><input style={S.inp} value={f[key]} onChange={e => setF({ ...f, [key]: e.target.value })} /></div>
          ))}
          <div style={S.fg}><label style={S.lbl}>Unit / Bidang</label>
            <select style={S.sel} value={f.unit} onChange={e => setF({ ...f, unit: e.target.value })}>
              <option value="">-- Pilih Unit --</option>
              {["Sekretariat","Bidang Operasional","Bidang Penegakan Perda","Bidang Ketentraman & Ketertiban","Bidang Linmas"].map(u => <option key={u}>{u}</option>)}
            </select>
          </div>
        </div>
      </div>
      <div style={S.card}>
        <div style={S.cardTitle}>📋 Detail Cuti</div>
        <div style={{ ...S.fg, marginBottom: 14 }}>
          <label style={S.lbl}>Jenis Cuti *</label>
          <select style={S.sel} value={f.jenis} onChange={e => setF({ ...f, jenis: e.target.value })}>
            <option value="">-- Pilih --</option>
            {["Cuti Tahunan","Cuti Sakit","Cuti Besar","Cuti Melahirkan","Cuti Karena Alasan Penting","Cuti di Luar Tanggungan Negara"].map(j => <option key={j}>{j}</option>)}
          </select>
        </div>
        <div style={{ ...S.g2, marginBottom: 14 }}>
          <div style={S.fg}><label style={S.lbl}>Tanggal Mulai *</label><input type="date" style={S.inp} value={f.dari} onChange={e => setF({ ...f, dari: e.target.value })} /></div>
          <div style={S.fg}><label style={S.lbl}>Tanggal Selesai *</label><input type="date" style={S.inp} value={f.sampai} onChange={e => setF({ ...f, sampai: e.target.value })} /></div>
        </div>
        {f.dari && f.sampai && <div style={{ background: "rgba(201,168,76,.08)", border: `1px solid ${C.gold}`, borderRadius: 8, padding: "8px 14px", fontSize: 12, color: C.gold, marginBottom: 14 }}>📅 Durasi: <strong>{hitungHari()} hari kerja</strong></div>}
        <div style={{ ...S.fg, marginBottom: 14 }}><label style={S.lbl}>Alasan / Keterangan *</label><textarea style={S.ta} value={f.alasan} onChange={e => setF({ ...f, alasan: e.target.value })} placeholder="Jelaskan alasan pengajuan cuti..." /></div>
        <div style={S.fg}><label style={S.lbl}>No. Kontak Selama Cuti</label><input style={S.inp} value={f.kontak} onChange={e => setF({ ...f, kontak: e.target.value })} placeholder="08xx-xxxx-xxxx" /></div>
      </div>
      <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
        <button style={S.btnS} onClick={() => setF({ ...f, jenis: "", dari: "", sampai: "", alasan: "", kontak: "" })}>Reset</button>
        <button style={{ ...S.btnP, opacity: loading ? .7 : 1 }} onClick={submit} disabled={loading}>{loading ? "Mengirim..." : "Kirim Pengajuan"}</button>
      </div>
    </div>
  );
}

// ── FORM KGB ─────────────────────────────────────────────────
function FormKGB({ session, onSubmit }) {
  const u = session.user;
  const [f, setF] = useState({ nama: u.nama || "", nrk: u.nrk || "", jabatan: u.jabatan || "", unit: u.unit || "", golongan: u.golongan || "", masa_kerja: "", jenis: "", tmt: "", keterangan: "" });
  const [done, setDone] = useState(null);
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!f.golongan || !f.jenis || !f.tmt) { alert("Lengkapi field wajib (*)"); return; }
    setLoading(true);
    const ref = refId("KGB");
    const data = { ...f, status: "Menunggu", nomor_ref: ref, created_at: new Date().toISOString() };
    if (isDemo) { demoDb.kgb.unshift({ id: "k" + Date.now(), ...data }); }
    else { await sb.insert("kgb", session.token, data); }
    onSubmit("Pengajuan KGB berhasil dikirim!");
    setDone(ref); setLoading(false);
  };

  if (done) return (
    <div>
      <div style={S.secTitle}>Kenaikan Gaji Berkala</div>
      <div style={{ ...S.card, borderColor: C.green, background: "rgba(39,174,96,.07)" }}>
        <div style={{ fontSize: 36, marginBottom: 10 }}>✅</div>
        <div style={{ fontWeight: "bold", color: C.green, fontSize: 16, marginBottom: 6 }}>Pengajuan KGB Berhasil Dikirim!</div>
        <div style={{ color: C.grayL, fontSize: 13 }}>Nomor Referensi: <strong style={{ color: C.gold }}>{done}</strong></div>
        <div style={{ color: C.gray, fontSize: 12, marginTop: 6 }}>Akan diproses dalam 7–14 hari kerja.</div>
        <button style={{ ...S.btnS, marginTop: 18 }} onClick={() => setDone(null)}>Buat Pengajuan Baru</button>
      </div>
    </div>
  );

  return (
    <div>
      <div style={S.secTitle}>Kenaikan Gaji Berkala</div>
      <div style={S.secSub}>Pengajuan KGB sesuai peraturan kepegawaian yang berlaku</div>
      <div style={S.card}>
        <div style={S.cardTitle}>👤 Data Pegawai</div>
        <div style={S.g2}>
          {[["NRK / NIP", "nrk"], ["Nama Lengkap", "nama"], ["Jabatan", "jabatan"]].map(([lbl, key]) => (
            <div key={key} style={S.fg}><label style={S.lbl}>{lbl}</label><input style={S.inp} value={f[key]} onChange={e => setF({ ...f, [key]: e.target.value })} /></div>
          ))}
          <div style={S.fg}><label style={S.lbl}>Unit / Bidang</label>
            <select style={S.sel} value={f.unit} onChange={e => setF({ ...f, unit: e.target.value })}>
              <option value="">-- Pilih --</option>
              {["Sekretariat","Bidang Operasional","Bidang Penegakan Perda","Bidang Ketentraman & Ketertiban","Bidang Linmas"].map(u => <option key={u}>{u}</option>)}
            </select>
          </div>
        </div>
      </div>
      <div style={S.card}>
        <div style={S.cardTitle}>💰 Detail Kenaikan Gaji</div>
        <div style={S.g2}>
          <div style={S.fg}>
            <label style={S.lbl}>Golongan Saat Ini *</label>
            <select style={S.sel} value={f.golongan} onChange={e => setF({ ...f, golongan: e.target.value })}>
              <option value="">-- Pilih --</option>
              {["I/a","I/b","I/c","I/d","II/a","II/b","II/c","II/d","III/a","III/b","III/c","III/d","IV/a","IV/b","IV/c","IV/d","IV/e"].map(g => <option key={g}>{g}</option>)}
            </select>
          </div>
          <div style={S.fg}><label style={S.lbl}>Masa Kerja Gol. (Tahun)</label><input type="number" style={S.inp} value={f.masa_kerja} onChange={e => setF({ ...f, masa_kerja: e.target.value })} placeholder="Contoh: 2" /></div>
          <div style={S.fg}>
            <label style={S.lbl}>Jenis Kenaikan *</label>
            <select style={S.sel} value={f.jenis} onChange={e => setF({ ...f, jenis: e.target.value })}>
              <option value="">-- Pilih --</option>
              <option>Kenaikan Gaji Berkala (KGB)</option>
              <option>Kenaikan Pangkat Reguler</option>
              <option>Kenaikan Pangkat Pilihan</option>
            </select>
          </div>
          <div style={S.fg}><label style={S.lbl}>TMT *</label><input type="date" style={S.inp} value={f.tmt} onChange={e => setF({ ...f, tmt: e.target.value })} /></div>
        </div>
        <hr style={S.divider} />
        <div style={S.fg}><label style={S.lbl}>Keterangan Tambahan</label><textarea style={S.ta} value={f.keterangan} onChange={e => setF({ ...f, keterangan: e.target.value })} placeholder="Informasi tambahan..." /></div>
      </div>
      <div style={{ ...S.card, background: "rgba(201,168,76,.05)", borderColor: "rgba(201,168,76,.2)" }}>
        <div style={{ fontSize: 12, color: C.gold, fontWeight: "bold", marginBottom: 8 }}>📎 PERSYARATAN DOKUMEN</div>
        {["Fotokopi SK Pangkat Terakhir","Fotokopi SK KGB Terakhir","SKP 2 tahun terakhir (minimal Baik)","Fotokopi Kartu Pegawai (Karpeg)"].map((d, i) => (
          <div key={i} style={{ fontSize: 12, color: C.grayL, marginBottom: 5 }}>▸ {d}</div>
        ))}
      </div>
      <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
        <button style={S.btnS} onClick={() => setF({ ...f, jenis: "", masa_kerja: "", tmt: "", keterangan: "" })}>Reset</button>
        <button style={{ ...S.btnP, opacity: loading ? .7 : 1 }} onClick={submit} disabled={loading}>{loading ? "Mengirim..." : "Kirim Pengajuan"}</button>
      </div>
    </div>
  );
}

// ── DATA PEGAWAI ──────────────────────────────────────────────
function DataPegawai({ session }) {
  const [search, setSearch] = useState("");
  const [filterUnit, setFilterUnit] = useState("");
  const [selected, setSelected] = useState(null);
  const list = isDemo ? demoDb.pegawai : [];
  const filtered = list.filter(p => (p.nama.toLowerCase().includes(search.toLowerCase()) || p.nrk.includes(search)) && (!filterUnit || p.unit === filterUnit));

  if (selected) return (
    <div>
      <div style={{ display: "flex", gap: 12, alignItems: "center", marginBottom: 22 }}>
        <button style={S.btnS} onClick={() => setSelected(null)}>← Kembali</button>
        <div style={{ ...S.secTitle, margin: 0, border: "none", paddingLeft: 0 }}>Detail Pegawai</div>
      </div>
      <div style={S.card}>
        <div style={{ display: "flex", gap: 18, alignItems: "center", marginBottom: 22 }}>
          <div style={{ width: 60, height: 60, borderRadius: "50%", background: `linear-gradient(135deg,${C.gold},${C.goldL})`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24, color: C.navy, fontWeight: "bold" }}>{selected.nama.charAt(0)}</div>
          <div>
            <div style={{ fontWeight: "bold", fontSize: 17, color: C.goldL }}>{selected.nama}</div>
            <div style={{ color: C.gray, fontSize: 13 }}>{selected.jabatan}</div>
            <span style={{ ...S.badge("Disetujui"), marginTop: 6, display: "inline-block" }}>{selected.status}</span>
          </div>
        </div>
        <hr style={S.divider} />
        <div style={S.g2}>
          {[["NRK / NIP", selected.nrk], ["Email", selected.email], ["Golongan", selected.golongan], ["Unit / Bidang", selected.unit], ["Jabatan", selected.jabatan], ["Status", selected.status]].map(([k, v]) => (
            <div key={k} style={{ marginBottom: 10 }}><div style={S.lbl}>{k}</div><div style={{ color: C.white, fontSize: 13, marginTop: 3 }}>{v}</div></div>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div>
      <div style={S.secTitle}>Data Kepegawaian</div>
      <div style={S.secSub}>Direktori pegawai Satuan Polisi Pamong Praja</div>
      <div style={{ display: "flex", gap: 12, marginBottom: 18 }}>
        <input style={{ ...S.inp, flex: 1 }} placeholder="🔍  Cari nama atau NRK..." value={search} onChange={e => setSearch(e.target.value)} />
        <select style={{ ...S.sel, width: 200 }} value={filterUnit} onChange={e => setFilterUnit(e.target.value)}>
          <option value="">Semua Unit</option>
          {["Sekretariat","Bidang Operasional","Bidang Penegakan Perda","Bidang Ketentraman & Ketertiban","Bidang Linmas"].map(u => <option key={u}>{u}</option>)}
        </select>
      </div>
      <div style={S.card}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead><tr>{["Nama","NRK","Golongan","Unit","Status",""].map(h => <th key={h} style={S.th}>{h}</th>)}</tr></thead>
          <tbody>
            {filtered.length === 0 ? <tr><td colSpan={6} style={{ ...S.td, textAlign: "center", color: C.gray }}>Tidak ada data</td></tr> :
              filtered.map(p => (
                <tr key={p.id} style={{ cursor: "pointer" }} onClick={() => setSelected(p)}>
                  <td style={S.td}><div style={{ fontWeight: "bold", color: C.goldL }}>{p.nama}</div><div style={{ fontSize: 11, color: C.gray }}>{p.jabatan}</div></td>
                  <td style={{ ...S.td, fontFamily: "monospace", fontSize: 12, color: C.gray }}>{p.nrk}</td>
                  <td style={S.td}><span style={{ background: "rgba(201,168,76,.12)", color: C.gold, padding: "2px 9px", borderRadius: 10, fontSize: 11 }}>{p.golongan}</span></td>
                  <td style={{ ...S.td, fontSize: 12 }}>{p.unit}</td>
                  <td style={S.td}><span style={S.badge("Disetujui")}>{p.status}</span></td>
                  <td style={{ ...S.td, color: C.gold, fontSize: 12 }}>Detail →</td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
      <div style={{ fontSize: 11, color: C.gray, textAlign: "right" }}>{filtered.length} pegawai ditampilkan</div>
    </div>
  );
}

// ── RIWAYAT ───────────────────────────────────────────────────
function Riwayat({ session, cutiList, kgbList }) {
  const [tab, setTab] = useState("cuti");
  const isAdmin = session.user.role === "admin";
  const myCuti = isAdmin ? cutiList : cutiList.filter(c => c.nrk === session.user.nrk);
  const myKgb = isAdmin ? kgbList : kgbList.filter(k => k.nrk === session.user.nrk);

  return (
    <div>
      <div style={S.secTitle}>Riwayat Pengajuan</div>
      <div style={S.secSub}>{isAdmin ? "Semua pengajuan pegawai" : "Pengajuan Anda"}</div>
      <div style={{ display: "flex", borderBottom: `1px solid ${C.navyL}`, marginBottom: 20 }}>
        {[["cuti", "📋 Cuti"], ["kgb", "💰 Kenaikan Gaji"]].map(([k, l]) => <button key={k} style={S.nb(tab === k)} onClick={() => setTab(k)}>{l}</button>)}
      </div>
      <div style={S.card}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          {tab === "cuti" ? (
            <>
              <thead><tr>{["No. Ref","Nama","Jenis","Tanggal","Hari","Status"].map(h => <th key={h} style={S.th}>{h}</th>)}</tr></thead>
              <tbody>
                {myCuti.length === 0 ? <tr><td colSpan={6} style={{ ...S.td, textAlign: "center", color: C.gray }}>Belum ada pengajuan</td></tr> :
                  myCuti.map(r => (
                    <tr key={r.id}>
                      <td style={{ ...S.td, fontFamily: "monospace", fontSize: 11, color: C.gold }}>{r.nomor_ref}</td>
                      <td style={S.td}>{isAdmin ? r.nama : ""}{!isAdmin && null}{isAdmin ? <span style={{ fontSize: 11, color: C.gray, display: "block" }}>{r.unit}</span> : null}</td>
                      <td style={S.td}>{r.jenis}</td>
                      <td style={{ ...S.td, fontSize: 11 }}>{r.dari} s/d {r.sampai}</td>
                      <td style={{ ...S.td, textAlign: "center" }}>{r.hari}</td>
                      <td style={S.td}><span style={S.badge(r.status)}>{r.status}</span></td>
                    </tr>
                  ))}
              </tbody>
            </>
          ) : (
            <>
              <thead><tr>{["No. Ref","Nama","Jenis","Golongan","TMT","Status"].map(h => <th key={h} style={S.th}>{h}</th>)}</tr></thead>
              <tbody>
                {myKgb.length === 0 ? <tr><td colSpan={6} style={{ ...S.td, textAlign: "center", color: C.gray }}>Belum ada pengajuan</td></tr> :
                  myKgb.map(r => (
                    <tr key={r.id}>
                      <td style={{ ...S.td, fontFamily: "monospace", fontSize: 11, color: C.gold }}>{r.nomor_ref}</td>
                      <td style={S.td}>{isAdmin ? r.nama : ""}  {isAdmin ? <span style={{ fontSize: 11, color: C.gray, display: "block" }}>{r.unit}</span> : null}</td>
                      <td style={S.td}>{r.jenis}</td>
                      <td style={S.td}><span style={{ background: "rgba(201,168,76,.12)", color: C.gold, padding: "2px 9px", borderRadius: 10, fontSize: 11 }}>{r.golongan}</span></td>
                      <td style={{ ...S.td, fontSize: 11 }}>{r.tmt}</td>
                      <td style={S.td}><span style={S.badge(r.status)}>{r.status}</span></td>
                    </tr>
                  ))}
              </tbody>
            </>
          )}
        </table>
      </div>
    </div>
  );
}

// ── ADMIN PANEL ───────────────────────────────────────────────
function AdminPanel({ session, cutiList, kgbList, onAction }) {
  const [tab, setTab] = useState("cuti");
  const [catatan, setCatatan] = useState({});
  const [loading, setLoading] = useState({});

  const handleAction = async (type, id, status) => {
    setLoading(l => ({ ...l, [id]: true }));
    const cat = catatan[id] || "";
    if (isDemo) {
      if (type === "cuti") { const i = demoDb.cuti.findIndex(c => c.id === id); if (i >= 0) { demoDb.cuti[i].status = status; demoDb.cuti[i].catatan_admin = cat; } }
      else { const i = demoDb.kgb.findIndex(k => k.id === id); if (i >= 0) { demoDb.kgb[i].status = status; demoDb.kgb[i].catatan_admin = cat; } }
    } else {
      const tbl = type === "cuti" ? "cuti" : "kgb";
      await sb.update(tbl, session.token, id, { status, catatan_admin: cat });
    }
    onAction(status === "Disetujui" ? "✅ Pengajuan disetujui" : "❌ Pengajuan ditolak");
    setLoading(l => ({ ...l, [id]: false }));
  };

  const pendingCuti = cutiList.filter(c => c.status === "Menunggu");
  const pendingKgb = kgbList.filter(k => k.status === "Menunggu");

  return (
    <div>
      <div style={S.secTitle}>Panel Admin</div>
      <div style={S.secSub}>Kelola persetujuan pengajuan pegawai</div>

      <div style={{ display: "flex", gap: 14, marginBottom: 22 }}>
        <div style={{ ...S.card, flex: 1, padding: "14px 18px" }}>
          <div style={{ fontSize: 24, fontWeight: "bold", color: C.gold }}>{pendingCuti.length}</div>
          <div style={{ fontSize: 12, color: C.gray }}>Cuti Menunggu</div>
        </div>
        <div style={{ ...S.card, flex: 1, padding: "14px 18px" }}>
          <div style={{ fontSize: 24, fontWeight: "bold", color: C.goldL }}>{pendingKgb.length}</div>
          <div style={{ fontSize: 12, color: C.gray }}>KGB Menunggu</div>
        </div>
      </div>

      <div style={{ display: "flex", borderBottom: `1px solid ${C.navyL}`, marginBottom: 20 }}>
        {[["cuti", `📋 Cuti (${pendingCuti.length})`], ["kgb", `💰 KGB (${pendingKgb.length})`]].map(([k, l]) => <button key={k} style={S.nb(tab === k)} onClick={() => setTab(k)}>{l}</button>)}
      </div>

      {(tab === "cuti" ? pendingCuti : pendingKgb).length === 0 ? (
        <div style={{ ...S.card, textAlign: "center", color: C.gray, padding: "40px" }}>
          <div style={{ fontSize: 32, marginBottom: 10 }}>🎉</div>
          <div>Tidak ada pengajuan yang menunggu persetujuan</div>
        </div>
      ) : (tab === "cuti" ? pendingCuti : pendingKgb).map(item => (
        <div key={item.id} style={{ ...S.card, borderLeft: `4px solid ${C.gold}` }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 }}>
            <div>
              <div style={{ fontWeight: "bold", color: C.goldL, fontSize: 15 }}>{item.nama}</div>
              <div style={{ color: C.gray, fontSize: 12 }}>{item.unit} · NRK: {item.nrk}</div>
              <div style={{ fontSize: 11, fontFamily: "monospace", color: C.gold, marginTop: 4 }}>{item.nomor_ref}</div>
            </div>
            <span style={S.badge(item.status)}>{item.status}</span>
          </div>
          <hr style={S.divider} />
          {tab === "cuti" ? (
            <div style={S.g2}>
              {[["Jenis Cuti", item.jenis], ["Tanggal", `${item.dari} s/d ${item.sampai}`], ["Durasi", `${item.hari} hari`], ["Alasan", item.alasan]].map(([k, v]) => (
                <div key={k}><div style={S.lbl}>{k}</div><div style={{ color: C.grayL, fontSize: 13, marginTop: 2 }}>{v}</div></div>
              ))}
            </div>
          ) : (
            <div style={S.g2}>
              {[["Jenis KGB", item.jenis], ["Golongan", item.golongan], ["TMT", item.tmt], ["Keterangan", item.keterangan || "-"]].map(([k, v]) => (
                <div key={k}><div style={S.lbl}>{k}</div><div style={{ color: C.grayL, fontSize: 13, marginTop: 2 }}>{v}</div></div>
              ))}
            </div>
          )}
          <hr style={S.divider} />
          <div style={{ ...S.fg, marginBottom: 12 }}>
            <label style={S.lbl}>Catatan Admin (opsional)</label>
            <input style={S.inp} placeholder="Tulis catatan untuk pegawai..." value={catatan[item.id] || ""} onChange={e => setCatatan(c => ({ ...c, [item.id]: e.target.value }))} />
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            <button style={{ ...S.btnP, opacity: loading[item.id] ? .6 : 1 }} onClick={() => handleAction(tab, item.id, "Disetujui")} disabled={loading[item.id]}>✅ Setujui</button>
            <button style={{ ...S.btnG(C.red), padding: "9px 22px", fontSize: 13, opacity: loading[item.id] ? .6 : 1 }} onClick={() => handleAction(tab, item.id, "Ditolak")} disabled={loading[item.id]}>✗ Tolak</button>
          </div>
        </div>
      ))}
    </div>
  );
}

// ── MAIN APP ──────────────────────────────────────────────────
export default function App() {
  const [session, setSession] = useState(null);
  const [tab, setTab] = useState("dashboard");
  const [toast, setToast] = useState(null);
  const [cutiList, setCutiList] = useState([]);
  const [kgbList, setKgbList] = useState([]);

  const loadData = () => {
    if (isDemo) { setCutiList([...demoDb.cuti]); setKgbList([...demoDb.kgb]); }
  };

  useEffect(() => { if (session) loadData(); }, [session]);

  const showToast = (msg, type = "ok") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const handleAction = (msg) => { loadData(); showToast(msg); };

  const TABS = [
    { key: "dashboard", label: "🏠 Beranda" },
    { key: "cuti", label: "📋 Cuti" },
    { key: "gaji", label: "💰 Kenaikan Gaji" },
    { key: "data", label: "👥 Pegawai" },
    { key: "riwayat", label: "📁 Riwayat" },
    ...(session?.user?.role === "admin" ? [{ key: "admin", label: "⚙️ Admin" }] : []),
  ];

  if (!session) return <LoginPage onLogin={setSession} />;

  return (
    <div style={S.app}>
      {toast && <Toast msg={toast.msg} type={toast.type} onClose={() => setToast(null)} />}
      <div style={S.header}>
        <div style={S.hInner}>
          <div style={S.logo}>🛡️</div>
          <div style={{ flex: 1 }}>
            <h1 style={S.h1}>SIMKEP SATPOL PP</h1>
            <p style={S.hsub}>Sistem Informasi Manajemen Kepegawaian</p>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ textAlign: "right", fontSize: 11 }}>
              <div style={{ color: C.goldL }}>{session.user.nama?.split(",")[0]}</div>
              <div style={{ color: C.gray }}>{session.user.role === "admin" ? "Administrator" : session.user.jabatan}</div>
            </div>
            <button style={{ ...S.btnS, fontSize: 11, padding: "6px 14px" }} onClick={() => setSession(null)}>Keluar</button>
          </div>
        </div>
        <nav style={S.nav}>
          {TABS.map(t => <button key={t.key} style={S.nb(tab === t.key)} onClick={() => setTab(t.key)}>{t.label}</button>)}
        </nav>
      </div>

      <main style={S.main}>
        {tab === "dashboard" && <Dashboard session={session} cutiList={cutiList} kgbList={kgbList} setTab={setTab} />}
        {tab === "cuti" && <FormCuti session={session} onSubmit={(msg) => { loadData(); showToast(msg); setTab("riwayat"); }} />}
        {tab === "gaji" && <FormKGB session={session} onSubmit={(msg) => { loadData(); showToast(msg); setTab("riwayat"); }} />}
        {tab === "data" && <DataPegawai session={session} />}
        {tab === "riwayat" && <Riwayat session={session} cutiList={cutiList} kgbList={kgbList} />}
        {tab === "admin" && session.user.role === "admin" && <AdminPanel session={session} cutiList={cutiList} kgbList={kgbList} onAction={handleAction} />}
      </main>

      <div style={{ background: C.navyM, borderTop: `1px solid ${C.navyL}`, textAlign: "center", padding: 14, fontSize: 11, color: C.gray }}>
        SIMKEP Satpol PP · v2.0 · {isDemo ? "Mode Demo — " : ""}2026
      </div>
    </div>
  );
}
