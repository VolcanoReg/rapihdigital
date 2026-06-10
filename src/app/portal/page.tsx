/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { Shield, LogOut, Mail, Key, Package, Calendar, RefreshCw, User, Phone, Save } from "lucide-react";

/* ─── Types ─────────────────────────────────────────────── */

interface Order {
  id: string;
  name: string;
  email: string;
  whatsapp: string;
  package_key: string;
  package_name: string;
  amount: number;
  scheduled_date: string | null;
  scheduled_time: string | null;
  status: "pending" | "paid" | "failed" | "canceled" | "expired";
  transaction_id: string;
  created_at: string;
}

interface UserProfile {
  id: string;
  email: string;
  name: string;
  whatsapp: string;
}

type LoginStep = "email" | "otp";
type PortalTab = "orders" | "profile";

/* ─── Helpers ───────────────────────────────────────────── */

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(amount);

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

const STATUS_CONFIG: Record<
  Order["status"],
  { label: string; bg: string; text: string }
> = {
  pending: { label: "Menunggu", bg: "bg-amber-500/15", text: "text-amber-400" },
  paid: { label: "Lunas", bg: "bg-emerald-500/15", text: "text-emerald-400" },
  failed: { label: "Gagal", bg: "bg-red-500/15", text: "text-red-400" },
  canceled: { label: "Dibatalkan", bg: "bg-slate-500/15", text: "text-slate-400" },
  expired: { label: "Kedaluwarsa", bg: "bg-orange-500/15", text: "text-orange-400" },
};

/* ═══════════════════════════════════════════════════════════
   PORTAL PAGE
   ═══════════════════════════════════════════════════════════ */

export default function PortalPage() {
  /* ── Auth state ── */
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [email, setEmail] = useState("");
  const [loginStep, setLoginStep] = useState<LoginStep>("email");
  const [otpValue, setOtpValue] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);

  /* ── Dashboard state ── */
  const [activeTab, setActiveTab] = useState<PortalTab>("orders");
  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);

  /* ── Profile state ── */
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileName, setProfileName] = useState("");
  const [profileWhatsapp, setProfileWhatsapp] = useState("");
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);

  /* ── Mount check ── */
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    if (!mounted) setMounted(true);
    try {
      const stored = localStorage.getItem("rapih_customer");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed?.email) {
          setEmail(parsed.email);
          if (!isLoggedIn) setIsLoggedIn(true);
        }
      }
    } catch {
      // stay on login
    }
  }, [isLoggedIn, mounted]);

  /* ── Fetch orders ── */
  const fetchOrders = useCallback(async (customerEmail: string) => {
    setOrdersLoading(true);
    try {
      const res = await fetch(`/api/orders?email=${encodeURIComponent(customerEmail)}`);
      const data = await res.json();
      if (data.success) setOrders(data.orders);
    } catch {
      // silent
    } finally {
      setOrdersLoading(false);
    }
  }, [isLoggedIn, mounted]);

  /* ── Fetch profile ── */
  const fetchProfile = useCallback(async (customerEmail: string) => {
    setProfileLoading(true);
    try {
      const res = await fetch(`/api/user/profile?email=${encodeURIComponent(customerEmail)}`);
      const data = await res.json();
      if (data.success && data.user) {
        setProfile(data.user);
        setProfileName(data.user.name || "");
        setProfileWhatsapp(data.user.whatsapp || "");
      }
    } catch {
      // silent
    } finally {
      setProfileLoading(false);
    }
  }, [isLoggedIn, mounted]);

  useEffect(() => {
    if (isLoggedIn && email) {
      fetchOrders(email);
      fetchProfile(email);
    }
  }, [isLoggedIn, email, fetchOrders, fetchProfile]);

  /* ── Login handlers ── */
  const handleRequestOtp = useCallback(async () => {
    if (!email.trim()) { setLoginError("Email wajib diisi."); return; }
    setLoginLoading(true);
    setLoginError("");
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "customer", email: email.trim() }),
      });
      const data = await res.json();
      if (data.success && data.step === "otp_sent") {
        setLoginStep("otp");
      } else {
        setLoginError(data.error ?? "Gagal mengirim OTP.");
      }
    } catch {
      setLoginError("Gagal menghubungi server.");
    } finally {
      setLoginLoading(false);
    }
  }, [email]);

  const handleVerifyOtp = useCallback(async () => {
    if (!otpValue.trim()) { setLoginError("Kode OTP wajib diisi."); return; }
    setLoginLoading(true);
    setLoginError("");
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "customer", email: email.trim(), otp: otpValue.trim() }),
      });
      const data = await res.json();
      if (data.success) {
        localStorage.setItem("rapih_customer", JSON.stringify({ email: email.trim() }));
        if (!isLoggedIn) setIsLoggedIn(true);
      } else {
        setLoginError(data.error ?? "Kode OTP salah.");
      }
    } catch {
      setLoginError("Gagal menghubungi server.");
    } finally {
      setLoginLoading(false);
    }
  }, [email, otpValue]);

  const handleLogout = useCallback(() => {
    localStorage.removeItem("rapih_customer");
    setIsLoggedIn(false);
    setEmail("");
    setOtpValue("");
    setLoginStep("email");
    setOrders([]);
    setProfile(null);
    setActiveTab("orders");
  }, [isLoggedIn, mounted]);

  /* ── Profile save ── */
  const handleSaveProfile = useCallback(async () => {
    setProfileLoading(true);
    setProfileSaved(false);
    try {
      const res = await fetch("/api/user/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, name: profileName, whatsapp: profileWhatsapp }),
      });
      const data = await res.json();
      if (data.success) {
        setProfile(data.user);
        setProfileSaved(true);
        // Update localStorage with new data
        localStorage.setItem("rapih_customer", JSON.stringify({
          email,
          name: profileName,
          whatsapp: profileWhatsapp,
        }));
        setTimeout(() => setProfileSaved(false), 3000);
      }
    } catch {
      // silent
    } finally {
      setProfileLoading(false);
    }
  }, [email, profileName, profileWhatsapp]);

  /* ── Prevent SSR flash ── */
  if (!mounted) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <RefreshCw className="w-6 h-6 text-teal-400 animate-spin" />
      </div>
    );
  }

  /* ═══════════════════════════════════════════════════════════
     RENDER
     ═══════════════════════════════════════════════════════════ */
  return (
    <div className="min-h-screen bg-slate-950 relative overflow-hidden">
      {/* Background glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-[600px] pointer-events-none overflow-hidden z-0 opacity-30">
        <div className="absolute -top-[20%] left-[15%] w-[300px] h-[300px] rounded-full bg-teal-500/20 blur-[100px] animate-pulse-glow" />
        <div className="absolute top-[40%] right-[10%] w-[350px] h-[350px] rounded-full bg-blue-500/10 blur-[120px] animate-pulse-glow" style={{ animationDelay: "-3s" }} />
      </div>

      {/* Header */}
      <header className="relative z-20 border-b border-slate-900">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link href="/" className="text-lg font-bold text-white tracking-tight hover:text-teal-400 transition-colors">
            Rapih<span className="text-teal-400">Digital</span>
          </Link>
          <div className="flex items-center gap-4">
            <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 text-[10px] font-semibold rounded-full border border-teal-500/20 bg-teal-500/10 text-teal-400 uppercase tracking-wider">
              <Shield className="w-3 h-3" />
              Zero-Password Login
            </span>
            {isLoggedIn && (
              <button type="button" onClick={handleLogout} className="flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white bg-slate-900/60 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 rounded-lg transition-all cursor-pointer">
                <LogOut className="w-4 h-4" />
                Keluar
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="relative z-10 max-w-5xl mx-auto px-6 py-12">
        {!isLoggedIn ? (
          /* ── LOGIN SCREEN ── */
          <div className="flex items-center justify-center min-h-[70vh] animate-fade-in">
            <div className="glass-panel rounded-3xl p-8 sm:p-10 w-full max-w-md border border-slate-800 shadow-2xl">
              <div className="text-center mb-8">
                <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-teal-500/10 border border-teal-500/20 mb-4">
                  <Shield className="w-7 h-7 text-teal-400" />
                </div>
                <h1 className="text-2xl font-extrabold text-white tracking-tight">Portal Pelanggan</h1>
                <p className="text-sm text-slate-400 mt-2">Masuk tanpa password — cukup email &amp; kode OTP</p>
              </div>

              {loginStep === "email" && (
                <div className="space-y-4 animate-fade-in">
                  <div>
                    <label htmlFor="login-email" className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">Alamat Email</label>
                    <div className="relative">
                      <div className="absolute left-3 top-1/2 -translate-y-1/2"><Mail className="w-5 h-5 text-slate-500" /></div>
                      <input id="login-email" type="email" placeholder="email@contoh.com" value={email}
                        onChange={(e) => { setEmail(e.target.value); setLoginError(""); }}
                        onKeyDown={(e) => e.key === "Enter" && handleRequestOtp()}
                        className="input-field w-full pl-11 pr-4 py-3 rounded-xl text-sm placeholder:text-slate-600"
                      />
                    </div>
                  </div>
                  {loginError && <p className="text-xs text-red-400">{loginError}</p>}
                  <button type="button" onClick={handleRequestOtp} disabled={loginLoading}
                    className="w-full py-3 bg-teal-500 hover:bg-teal-400 disabled:opacity-50 text-slate-950 rounded-xl font-bold text-sm transition-all glow-brand flex items-center justify-center gap-2 cursor-pointer">
                    {loginLoading ? <><RefreshCw className="w-5 h-5 animate-spin" /> Mengirim...</> : "Minta Kode OTP"}
                  </button>
                </div>
              )}

              {loginStep === "otp" && (
                <div className="space-y-4 animate-fade-in">
                  <div>
                    <label htmlFor="login-otp" className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">Kode OTP</label>
                    <div className="relative">
                      <div className="absolute left-3 top-1/2 -translate-y-1/2"><Key className="w-5 h-5 text-slate-500" /></div>
                      <input id="login-otp" type="text" inputMode="numeric" maxLength={6} placeholder="Masukkan 6-digit kode" value={otpValue}
                        onChange={(e) => { setOtpValue(e.target.value.replace(/\D/g, "").slice(0, 6)); setLoginError(""); }}
                        onKeyDown={(e) => e.key === "Enter" && handleVerifyOtp()}
                        className="input-field w-full pl-11 pr-4 py-3 rounded-xl text-sm tracking-[0.3em] text-center font-mono placeholder:tracking-normal placeholder:text-slate-600"
                      />
                    </div>
                    <p className="text-[11px] text-slate-500 mt-2">Gunakan kode <span className="font-mono text-teal-400 font-bold">123456</span> untuk testing</p>
                  </div>
                  {loginError && <p className="text-xs text-red-400">{loginError}</p>}
                  <button type="button" onClick={handleVerifyOtp} disabled={loginLoading}
                    className="w-full py-3 bg-teal-500 hover:bg-teal-400 disabled:opacity-50 text-slate-950 rounded-xl font-bold text-sm transition-all glow-brand flex items-center justify-center gap-2 cursor-pointer">
                    {loginLoading ? <><RefreshCw className="w-5 h-5 animate-spin" /> Memverifikasi...</> : "Verifikasi"}
                  </button>
                  <button type="button" onClick={() => { setLoginStep("email"); setOtpValue(""); setLoginError(""); }}
                    className="w-full py-2.5 text-xs text-slate-400 hover:text-white transition-colors cursor-pointer">
                    ← Kembali ke email
                  </button>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* ── DASHBOARD ── */
          <div className="space-y-8 animate-fade-in">
            <div className="animate-slide-up">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                Selamat Datang, <span className="text-teal-400">{profile?.name || email}</span>
              </h1>
              <p className="text-sm text-slate-400 mt-1">Kelola pesanan dan profil akun Anda.</p>
            </div>

            {/* Tab Navigation */}
            <div className="flex gap-1 border-b border-slate-800/80">
              {([
                { key: "orders" as PortalTab, label: "Pesanan Saya", icon: Package },
                { key: "profile" as PortalTab, label: "Profil Saya", icon: User },
              ]).map((tab) => (
                <button key={tab.key} type="button" onClick={() => setActiveTab(tab.key)}
                  className={`flex items-center gap-2 px-5 py-3 text-sm font-medium transition-all relative cursor-pointer ${activeTab === tab.key ? "text-teal-400" : "text-slate-500 hover:text-slate-300"}`}>
                  <tab.icon className="w-4 h-4" />
                  {tab.label}
                  {activeTab === tab.key && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-teal-400 rounded-full" />}
                </button>
              ))}
            </div>

            {/* TAB: Orders */}
            {activeTab === "orders" && (
              <div className="space-y-4 animate-fade-in">
                <div className="flex items-center justify-between mb-2">
                  <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider">Pesanan Anda ({orders.length})</h2>
                  <button type="button" onClick={() => fetchOrders(email)} className="text-xs text-teal-400 hover:text-teal-300 transition-colors cursor-pointer flex items-center gap-1">
                    <RefreshCw className="w-3 h-3" /> Refresh
                  </button>
                </div>

                {ordersLoading ? (
                  <div className="flex items-center justify-center py-20">
                    <RefreshCw className="w-5 h-5 text-teal-400 animate-spin" />
                    <span className="text-sm text-slate-400 ml-3">Memuat pesanan...</span>
                  </div>
                ) : orders.length === 0 ? (
                  <div className="glass-panel rounded-3xl p-10 sm:p-14 border border-slate-800 text-center animate-slide-up">
                    <div className="flex justify-center mb-6">
                      <div className="w-20 h-20 rounded-2xl bg-slate-900/60 border border-slate-800 flex items-center justify-center">
                        <Package className="w-10 h-10 text-slate-700" />
                      </div>
                    </div>
                    <h2 className="text-xl font-bold text-white mb-2">Belum Ada Pesanan</h2>
                    <p className="text-sm text-slate-400 max-w-sm mx-auto mb-8">Belum ada pesanan aktif. Mulai pesan layanan kami!</p>
                    <Link href="/#pricing" className="inline-flex items-center gap-2 px-8 py-3 bg-teal-500 hover:bg-teal-400 text-slate-950 rounded-xl font-bold text-sm transition-all shadow-md glow-brand">
                      <Package className="w-4 h-4" /> Lihat Paket Layanan
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {orders.map((order, idx) => {
                      const statusCfg = STATUS_CONFIG[order.status];
                      return (
                        <div key={order.id} className="glass-panel rounded-2xl p-6 border border-slate-800 hover:border-slate-700 transition-all duration-300 animate-slide-up relative" style={{ animationDelay: `${idx * 0.08}s` }}>
                          {order.status === "pending" && (
                            <div className="absolute top-4 right-4">
                              <span className="relative flex h-2.5 w-2.5">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
                                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-amber-400" />
                              </span>
                            </div>
                          )}
                          <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center shrink-0">
                                <Package className="w-5 h-5 text-teal-400" />
                              </div>
                              <div>
                                <h3 className="text-base font-bold text-white">{order.package_name}</h3>
                                <p className="text-sm font-semibold text-teal-400">{formatCurrency(order.amount)}</p>
                              </div>
                            </div>
                            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider ${statusCfg.bg} ${statusCfg.text}`}>
                              {statusCfg.label}
                            </span>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs border-t border-slate-800/60 pt-4">
                            <div>
                              <span className="text-slate-500 block mb-0.5">ID Transaksi</span>
                              <span className="text-slate-300 font-mono text-[11px]">{order.transaction_id}</span>
                            </div>
                            <div>
                              <span className="text-slate-500 block mb-0.5">Jadwal Sesi</span>
                              <span className="text-slate-300 flex items-center gap-1.5">
                                <Calendar className="w-4 h-4 text-slate-500" />
                                {order.scheduled_date && order.scheduled_time
                                  ? `${formatDate(order.scheduled_date)}, ${order.scheduled_time}`
                                  : "Belum dijadwalkan"}
                              </span>
                            </div>
                            <div>
                              <span className="text-slate-500 block mb-0.5">Tanggal Pesan</span>
                              <span className="text-slate-300">{formatDate(order.created_at)}</span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* TAB: Profile */}
            {activeTab === "profile" && (
              <div className="animate-fade-in max-w-lg">
                <div className="glass-panel rounded-2xl p-6 md:p-8 border border-slate-800">
                  <h2 className="text-lg font-bold text-white mb-6 flex items-center gap-2">
                    <User className="w-5 h-5 text-teal-400" />
                    Profil Saya
                  </h2>

                  <div className="space-y-5">
                    {/* Email (disabled) */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                        <Mail className="w-3.5 h-3.5" /> Alamat Email
                      </label>
                      <input type="email" value={email} disabled
                        className="input-field w-full px-4 py-3 rounded-xl text-sm opacity-60 cursor-not-allowed" />
                      <p className="text-[10px] text-slate-600">Email tidak dapat diubah.</p>
                    </div>

                    {/* Name */}
                    <div className="space-y-1.5">
                      <label htmlFor="profile-name" className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5" /> Nama Lengkap
                      </label>
                      <input id="profile-name" type="text" value={profileName} onChange={(e) => setProfileName(e.target.value)}
                        placeholder="Masukkan nama lengkap"
                        className="input-field w-full px-4 py-3 rounded-xl text-sm" />
                    </div>

                    {/* WhatsApp */}
                    <div className="space-y-1.5">
                      <label htmlFor="profile-wa" className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5" /> Nomor WhatsApp
                      </label>
                      <input id="profile-wa" type="tel" value={profileWhatsapp} onChange={(e) => setProfileWhatsapp(e.target.value)}
                        placeholder="Contoh: 081234567890"
                        className="input-field w-full px-4 py-3 rounded-xl text-sm" />
                    </div>

                    {/* Save */}
                    <button type="button" onClick={handleSaveProfile} disabled={profileLoading}
                      className="w-full py-3 bg-teal-500 hover:bg-teal-400 disabled:opacity-50 text-slate-950 rounded-xl font-bold text-sm transition-all glow-brand flex items-center justify-center gap-2 cursor-pointer mt-2">
                      {profileLoading ? <><RefreshCw className="w-4 h-4 animate-spin" /> Menyimpan...</> : <><Save className="w-4 h-4" /> Simpan Profil</>}
                    </button>

                    {profileSaved && (
                      <div className="text-sm text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-4 py-3 text-center animate-fade-in">
                        ✓ Profil berhasil disimpan!
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      <footer className="relative z-10 border-t border-slate-900 mt-auto">
        <div className="max-w-5xl mx-auto px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <span className="text-xs text-slate-600">© {new Date().getFullYear()} RapihDigital. Semua hak dilindungi.</span>
          <Link href="/" className="text-xs text-slate-500 hover:text-teal-400 transition-colors">← Kembali ke Beranda</Link>
        </div>
      </footer>
    </div>
  );
}
