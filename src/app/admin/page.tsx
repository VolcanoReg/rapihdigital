/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useState, useEffect, useCallback, type FormEvent } from "react";
import {
  Shield, LogOut, RefreshCw, Search, BarChart3, ShoppingCart, ScrollText, UserCog,
  DollarSign, ClipboardList, TrendingUp, CheckCircle, Plus, Lock, Users as UsersIcon,
} from "lucide-react";

/* ─── Types ─────────────────────────────────────────────── */
type OrderStatus = "pending" | "paid" | "failed" | "canceled" | "expired";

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
  status: OrderStatus;
  transaction_id: string;
  created_at: string;
  updated_at: string;
}

interface EventLog {
  id: string;
  type: string;
  message: string;
  order_id?: string;
  timestamp: string;
}

interface Stats {
  totalOrders: number;
  totalRevenue: number;
  paidRate: number;
  paidCount: number;
  packageBreakdown: Record<string, { count: number; revenue: number }>;
  statusFunnel: Record<string, number>;
  recentLogs: EventLog[];
}

/* ─── Helpers ───────────────────────────────────────────── */
const SESSION_KEY = "rapih_admin";

const fmtCurrency = (n: number) =>
  new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(n);

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

const STATUS_BADGE: Record<OrderStatus, string> = {
  pending: "bg-amber-500/15 text-amber-400 border-amber-500/30",
  paid: "bg-teal-500/15 text-teal-400 border-teal-500/30",
  failed: "bg-red-500/15 text-red-400 border-red-500/30",
  canceled: "bg-slate-500/15 text-slate-400 border-slate-500/30",
  expired: "bg-orange-500/15 text-orange-400 border-orange-500/30",
};

const STATUS_LABEL: Record<OrderStatus, string> = {
  pending: "Pending",
  paid: "Lunas",
  failed: "Gagal",
  canceled: "Dibatalkan",
  expired: "Kedaluwarsa",
};

/* ═══════════════════════════════════════════════════════════
   MAIN COMPONENT
   ═══════════════════════════════════════════════════════════ */

type Tab = "analytics" | "orders" | "logs" | "accounts";

export default function AdminDashboardPage() {
  /* ── Auth ── */
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [loginEmail, setLoginEmail] = useState("admin@rapihdigital.com");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);
  const [sessionEmail, setSessionEmail] = useState("");
  const [sessionPassword, setSessionPassword] = useState("");

  /* ── Dashboard ── */
  const [activeTab, setActiveTab] = useState<Tab>("analytics");
  const [stats, setStats] = useState<Stats | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [statsLoading, setStatsLoading] = useState(false);
  const [ordersLoading, setOrdersLoading] = useState(false);

  /* ── Orders filters ── */
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | OrderStatus>("all");

  /* ── Account management ── */
  const [adminList, setAdminList] = useState<{ email: string; created_at?: string }[]>([]);
  const [adminsLoading, setAdminsLoading] = useState(false);
  const [newAdminEmail, setNewAdminEmail] = useState("");
  const [newAdminPassword, setNewAdminPassword] = useState("");
  const [addAdminMsg, setAddAdminMsg] = useState("");
  const [changeOldPw, setChangeOldPw] = useState("");
  const [changeNewPw, setChangeNewPw] = useState("");
  const [changePwMsg, setChangePwMsg] = useState("");

  /* ── Mount: check session ── */
  useEffect(() => {
    try {
      const session = localStorage.getItem(SESSION_KEY);
      if (session) {
        const parsed = JSON.parse(session);
        if (parsed?.role === "admin") {
          if (!isLoggedIn) setIsLoggedIn(true);
          setSessionEmail(parsed.email || "");
          setSessionPassword(parsed.password || "");
        }
      }
    } catch {
      // ignore
    }
  }, [isLoggedIn]);

  /* ── Login ── */
  const handleLogin = useCallback(async (e: FormEvent) => {
    e.preventDefault();
    setLoginError("");
    setLoginLoading(true);
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "admin", email: loginEmail, password: loginPassword }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setLoginError(data.error || "Login gagal.");
        return;
      }
      localStorage.setItem(SESSION_KEY, JSON.stringify({ role: "admin", email: data.email, password: loginPassword }));
      setSessionEmail(data.email);
      setSessionPassword(loginPassword);
      if (!isLoggedIn) setIsLoggedIn(true);
    } catch {
      setLoginError("Gagal menghubungi server.");
    } finally {
      setLoginLoading(false);
    }
  }, [loginEmail, loginPassword]);

  /* ── Logout ── */
  const handleLogout = useCallback(() => {
    localStorage.removeItem(SESSION_KEY);
    setIsLoggedIn(false);
    setStats(null);
    setOrders([]);
    setLoginPassword("");
    setSessionEmail("");
    setSessionPassword("");
  }, [isLoggedIn]);

  /* ── Fetch Stats ── */
  const fetchStats = useCallback(async () => {
    setStatsLoading(true);
    try {
      const res = await fetch("/api/stats");
      const data = await res.json();
      if (data.success) setStats(data as Stats);
    } catch { /* silent */ } finally { setStatsLoading(false); }
  }, [isLoggedIn]);

  /* ── Fetch Orders ── */
  const fetchOrders = useCallback(async () => {
    setOrdersLoading(true);
    try {
      const res = await fetch("/api/orders?role=admin");
      const data = await res.json();
      if (data.success) setOrders(data.orders ?? []);
    } catch { /* silent */ } finally { setOrdersLoading(false); }
  }, [isLoggedIn]);

  /* ── Fetch Admins ── */
  const fetchAdmins = useCallback(async () => {
    setAdminsLoading(true);
    try {
      const res = await fetch("/api/admin/accounts");
      const data = await res.json();
      if (data.success) setAdminList(data.admins ?? []);
    } catch { /* silent */ } finally { setAdminsLoading(false); }
  }, [isLoggedIn]);

  /* ── Auto-fetch on tab ── */
  useEffect(() => {
    if (!isLoggedIn) return;
    if (activeTab === "analytics" || activeTab === "logs") fetchStats();
    if (activeTab === "orders") fetchOrders();
    if (activeTab === "accounts") fetchAdmins();
  }, [isLoggedIn, activeTab, fetchStats, fetchOrders, fetchAdmins]);

  /* ── Change order status ── */
  const handleStatusChange = useCallback(async (orderId: string, newStatus: OrderStatus) => {
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();
      if (data.success) {
        setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: newStatus, updated_at: new Date().toISOString() } : o));
      }
    } catch { /* silent */ }
  }, [isLoggedIn]);

  /* ── Add Admin ── */
  const handleAddAdmin = useCallback(async () => {
    setAddAdminMsg("");
    if (!newAdminEmail || !newAdminPassword) { setAddAdminMsg("Email dan password wajib diisi."); return; }
    try {
      const res = await fetch("/api/admin/accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: newAdminEmail,
          password: newAdminPassword,
          requesterEmail: sessionEmail,
          requesterPassword: sessionPassword,
        }),
      });
      const data = await res.json();
      setAddAdminMsg(data.success ? `✓ ${data.message}` : `✗ ${data.error}`);
      if (data.success) {
        setNewAdminEmail("");
        setNewAdminPassword("");
        fetchAdmins();
      }
    } catch { setAddAdminMsg("Gagal menghubungi server."); }
  }, [newAdminEmail, newAdminPassword, sessionEmail, sessionPassword, fetchAdmins]);

  /* ── Change Password ── */
  const handleChangePassword = useCallback(async () => {
    setChangePwMsg("");
    if (!changeOldPw || !changeNewPw) { setChangePwMsg("Semua field wajib diisi."); return; }
    try {
      const res = await fetch("/api/admin/accounts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: sessionEmail, currentPassword: changeOldPw, newPassword: changeNewPw }),
      });
      const data = await res.json();
      setChangePwMsg(data.success ? "✓ Password berhasil diubah." : `✗ ${data.error}`);
      if (data.success) {
        setChangeOldPw("");
        setChangeNewPw("");
        setSessionPassword(changeNewPw);
        localStorage.setItem(SESSION_KEY, JSON.stringify({ role: "admin", email: sessionEmail, password: changeNewPw }));
      }
    } catch { setChangePwMsg("Gagal menghubungi server."); }
  }, [changeOldPw, changeNewPw, sessionEmail]);

  /* ── WhatsApp link ── */
  const waLink = (phone: string) => {
    const clean = phone.replace(/\D/g, "");
    const intl = clean.startsWith("0") ? "62" + clean.slice(1) : clean;
    return `https://wa.me/${intl}`;
  };

  /* ── Filtered orders ── */
  const filteredOrders = orders.filter(o => {
    const q = searchQuery.toLowerCase();
    const matchQuery = !q || o.name.toLowerCase().includes(q) || o.email.toLowerCase().includes(q) || o.whatsapp.includes(q);
    const matchStatus = statusFilter === "all" || o.status === statusFilter;
    return matchQuery && matchStatus;
  });

  /* ═══════════════════════════════════════════════════════
     LOGIN SCREEN
     ═══════════════════════════════════════════════════════ */
  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center px-4 relative overflow-hidden">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full bg-teal-500/10 blur-[120px] pointer-events-none" />
        <div className="glass-panel rounded-3xl p-8 md:p-10 w-full max-w-md border border-slate-800 animate-slide-up relative z-10">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-teal-500/10 border border-teal-500/20 mb-4">
              <Shield className="w-7 h-7 text-teal-400" />
            </div>
            <h1 className="text-2xl font-extrabold text-white tracking-tight">Admin Dashboard</h1>
            <p className="text-sm text-slate-500 mt-1">RapihDigital — Panel Kontrol</p>
          </div>
          <form onSubmit={handleLogin} className="space-y-5">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-400 uppercase tracking-wider">Email</label>
              <input type="email" value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)}
                className="input-field w-full px-4 py-3 rounded-xl text-sm" required />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-400 uppercase tracking-wider">Password</label>
              <input type="password" value={loginPassword} onChange={(e) => setLoginPassword(e.target.value)}
                className="input-field w-full px-4 py-3 rounded-xl text-sm" placeholder="Masukkan password admin" required />
            </div>
            {loginError && (
              <div className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 animate-fade-in">{loginError}</div>
            )}
            <button type="submit" disabled={loginLoading}
              className="w-full py-3.5 bg-teal-500 hover:bg-teal-400 disabled:opacity-50 text-slate-950 rounded-xl font-bold text-sm transition-all glow-brand cursor-pointer">
              {loginLoading ? "Memverifikasi..." : "Masuk ke Dashboard"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  /* ═══════════════════════════════════════════════════════
     DASHBOARD
     ═══════════════════════════════════════════════════════ */
  const TABS: { key: Tab; label: string; icon: typeof BarChart3 }[] = [
    { key: "analytics", label: "Analitik", icon: BarChart3 },
    { key: "orders", label: "Pesanan", icon: ShoppingCart },
    { key: "logs", label: "Event Logs", icon: ScrollText },
    { key: "accounts", label: "Akun", icon: UserCog },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      {/* Top Bar */}
      <header className="sticky top-0 z-50 glass-panel border-b border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center">
              <Shield className="w-5 h-5 text-teal-400" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight">Admin Dashboard</h1>
              <p className="text-xs text-slate-500">{sessionEmail}</p>
            </div>
          </div>
          <button type="button" onClick={handleLogout}
            className="flex items-center gap-2 px-4 py-2 text-sm text-slate-400 hover:text-white bg-slate-900/60 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 rounded-xl transition-all cursor-pointer">
            <LogOut className="w-4 h-4" />
            <span className="hidden sm:inline">Keluar</span>
          </button>
        </div>
      </header>

      {/* Tab Navigation */}
      <nav className="max-w-7xl mx-auto px-4 sm:px-6 pt-6">
        <div className="flex gap-1 border-b border-slate-800/80 overflow-x-auto">
          {TABS.map(tab => (
            <button key={tab.key} type="button" onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-2 px-5 py-3 text-sm font-medium transition-all relative cursor-pointer whitespace-nowrap ${activeTab === tab.key ? "text-teal-400" : "text-slate-500 hover:text-slate-300"}`}>
              <tab.icon className="w-4 h-4" />
              {tab.label}
              {activeTab === tab.key && <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-teal-400 rounded-full" />}
            </button>
          ))}
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {/* TAB: ANALYTICS */}
        {activeTab === "analytics" && (
          <div className="space-y-8 animate-fade-in">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold">Analitik Bisnis</h2>
              <button type="button" onClick={fetchStats} disabled={statsLoading}
                className="flex items-center gap-2 px-3 py-2 text-xs text-slate-400 hover:text-teal-400 bg-slate-900/60 border border-slate-800 hover:border-teal-500/30 rounded-lg transition-all cursor-pointer disabled:opacity-50">
                <RefreshCw className={`w-4 h-4 ${statsLoading ? "animate-spin" : ""}`} /> Refresh
              </button>
            </div>
            {!stats ? (
              <div className="glass-panel rounded-2xl p-12 text-center"><p className="text-slate-500 text-sm">{statsLoading ? "Memuat data..." : "Tidak ada data."}</p></div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {[
                    { label: "Total Pendapatan", value: fmtCurrency(stats.totalRevenue), icon: DollarSign, accent: "text-teal-400" },
                    { label: "Total Pesanan", value: stats.totalOrders.toString(), icon: ClipboardList, accent: "text-blue-400" },
                    { label: "Tingkat Pembayaran", value: `${stats.paidRate}%`, icon: TrendingUp, accent: "text-purple-400" },
                    { label: "Pesanan Lunas", value: stats.paidCount.toString(), icon: CheckCircle, accent: "text-green-400" },
                  ].map(kpi => (
                    <div key={kpi.label} className="glass-panel rounded-2xl p-5 border border-slate-800 hover:border-slate-700 transition-all">
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-xs text-slate-500 font-medium uppercase tracking-wider">{kpi.label}</span>
                        <kpi.icon className={`w-5 h-5 ${kpi.accent} opacity-60`} />
                      </div>
                      <p className={`text-2xl font-extrabold ${kpi.accent}`}>{kpi.value}</p>
                    </div>
                  ))}
                </div>
                {/* Status Funnel */}
                <div className="glass-panel rounded-2xl p-6 border border-slate-800">
                  <h3 className="text-sm font-semibold text-slate-300 mb-6 uppercase tracking-wider">Status Funnel</h3>
                  <div className="space-y-4">
                    {([
                      { key: "pending", label: "Pending", color: "bg-amber-400", bg: "bg-amber-400/15" },
                      { key: "paid", label: "Lunas", color: "bg-teal-400", bg: "bg-teal-400/15" },
                      { key: "failed", label: "Gagal", color: "bg-red-400", bg: "bg-red-400/15" },
                      { key: "canceled", label: "Dibatalkan", color: "bg-slate-400", bg: "bg-slate-400/15" },
                      { key: "expired", label: "Kedaluwarsa", color: "bg-orange-400", bg: "bg-orange-400/15" },
                    ]).map(row => {
                      const count = stats.statusFunnel[row.key] ?? 0;
                      const maxVal = Math.max(1, ...Object.values(stats.statusFunnel));
                      const pct = (count / maxVal) * 100;
                      return (
                        <div key={row.key} className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-slate-400 font-medium">{row.label}</span>
                            <span className="text-slate-500 font-mono">{count}</span>
                          </div>
                          <div className={`h-2.5 rounded-full ${row.bg} overflow-hidden`}>
                            <div className={`h-full rounded-full ${row.color} transition-all duration-700`} style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* TAB: ORDERS */}
        {activeTab === "orders" && (
          <div className="space-y-6 animate-fade-in">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold">Manajemen Pesanan</h2>
              <button type="button" onClick={fetchOrders} disabled={ordersLoading}
                className="flex items-center gap-2 px-3 py-2 text-xs text-slate-400 hover:text-teal-400 bg-slate-900/60 border border-slate-800 hover:border-teal-500/30 rounded-lg transition-all cursor-pointer disabled:opacity-50">
                <RefreshCw className={`w-4 h-4 ${ordersLoading ? "animate-spin" : ""}`} /> Refresh
              </button>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none"><Search className="w-4 h-4 text-slate-500" /></div>
                <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari nama, email, atau WhatsApp..."
                  className="input-field w-full pl-10 pr-4 py-2.5 rounded-xl text-sm" />
              </div>
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as "all" | OrderStatus)}
                className="input-field px-4 py-2.5 rounded-xl text-sm cursor-pointer min-w-[160px]">
                <option value="all">Semua Status</option>
                <option value="pending">Pending</option>
                <option value="paid">Lunas</option>
                <option value="failed">Gagal</option>
                <option value="canceled">Dibatalkan</option>
                <option value="expired">Kedaluwarsa</option>
              </select>
            </div>
            {ordersLoading ? (
              <div className="glass-panel rounded-2xl p-12 text-center"><p className="text-slate-500 text-sm">Memuat pesanan...</p></div>
            ) : filteredOrders.length === 0 ? (
              <div className="glass-panel rounded-2xl p-12 text-center border border-slate-800">
                <ShoppingCart className="w-12 h-12 text-slate-700 mx-auto mb-4" />
                <p className="text-slate-500 text-sm font-medium">Belum ada pesanan</p>
              </div>
            ) : (
              <div className="glass-panel rounded-2xl border border-slate-800 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-slate-800/80">
                        {["Nama", "Paket", "Nominal", "Status", "Tanggal", "Aksi"].map(h => (
                          <th key={h} className="text-left px-5 py-3.5 text-xs font-semibold text-slate-500 uppercase tracking-wider">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {filteredOrders.map(order => (
                        <tr key={order.id} className="hover:bg-slate-900/40 transition-colors">
                          <td className="px-5 py-4">
                            <p className="font-medium text-white">{order.name}</p>
                            <p className="text-xs text-slate-500 mt-0.5">{order.email}</p>
                          </td>
                          <td className="px-5 py-4 text-slate-300">{order.package_name}</td>
                          <td className="px-5 py-4 text-slate-300 font-mono text-xs">{fmtCurrency(order.amount)}</td>
                          <td className="px-5 py-4">
                            <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold border ${STATUS_BADGE[order.status]}`}>
                              {STATUS_LABEL[order.status]}
                            </span>
                          </td>
                          <td className="px-5 py-4 text-slate-500 text-xs">{fmtDate(order.created_at)}</td>
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-2">
                              <select value={order.status}
                                onChange={(e) => handleStatusChange(order.id, e.target.value as OrderStatus)}
                                className="input-field px-2 py-1.5 rounded-lg text-xs cursor-pointer">
                                <option value="pending">Pending</option>
                                <option value="paid">Lunas</option>
                                <option value="failed">Gagal</option>
                                <option value="canceled">Dibatalkan</option>
                                <option value="expired">Kedaluwarsa</option>
                              </select>
                              <a href={waLink(order.whatsapp)} target="_blank" rel="noopener noreferrer"
                                className="flex items-center justify-center w-8 h-8 rounded-lg bg-green-500/10 border border-green-500/20 text-green-400 hover:bg-green-500/20 transition-all"
                                title={`Chat ${order.name}`}>
                                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" /></svg>
                              </a>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="border-t border-slate-800/80 px-5 py-3 text-xs text-slate-500">
                  Menampilkan {filteredOrders.length} dari {orders.length} pesanan
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB: LOGS */}
        {activeTab === "logs" && (
          <div className="space-y-6 animate-fade-in">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold">Event Logs</h2>
              <button type="button" onClick={fetchStats} disabled={statsLoading}
                className="flex items-center gap-2 px-3 py-2 text-xs text-slate-400 hover:text-teal-400 bg-slate-900/60 border border-slate-800 hover:border-teal-500/30 rounded-lg transition-all cursor-pointer disabled:opacity-50">
                <RefreshCw className={`w-4 h-4 ${statsLoading ? "animate-spin" : ""}`} /> Refresh
              </button>
            </div>
            {!stats?.recentLogs?.length ? (
              <div className="glass-panel rounded-2xl p-12 text-center border border-slate-800">
                <p className="text-slate-500 text-sm">{statsLoading ? "Memuat log..." : "Belum ada event log."}</p>
              </div>
            ) : (
              <div className="glass-panel rounded-2xl border border-slate-800 overflow-hidden">
                <div className="max-h-[600px] overflow-y-auto divide-y divide-slate-800/60">
                  {stats.recentLogs.map(log => (
                    <div key={log.id} className="px-5 py-4 hover:bg-slate-900/40 transition-colors flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
                      <span className="text-xs text-slate-600 font-mono shrink-0 min-w-[140px]">{fmtDate(log.timestamp)}</span>
                      <span className="inline-flex self-start px-2.5 py-1 rounded-full text-[10px] font-semibold border uppercase tracking-wider shrink-0 bg-slate-500/15 text-slate-400 border-slate-500/30">
                        {log.type.replace(/_/g, " ")}
                      </span>
                      <p className="text-sm text-slate-300 flex-1">{log.message}</p>
                    </div>
                  ))}
                </div>
                <div className="border-t border-slate-800/80 px-5 py-3 text-xs text-slate-500">{stats.recentLogs.length} log terbaru</div>
              </div>
            )}
          </div>
        )}

        {/* TAB: ACCOUNT MANAGEMENT */}
        {activeTab === "accounts" && (
          <div className="space-y-8 animate-fade-in max-w-2xl">
            <h2 className="text-xl font-bold">Manajemen Akun</h2>

            {/* Change Password */}
            <div className="glass-panel rounded-2xl p-6 border border-slate-800">
              <h3 className="text-sm font-semibold text-slate-300 mb-4 uppercase tracking-wider flex items-center gap-2">
                <Lock className="w-4 h-4 text-teal-400" /> Ubah Password
              </h3>
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-400 uppercase tracking-wider">Password Saat Ini</label>
                  <input type="password" value={changeOldPw} onChange={(e) => setChangeOldPw(e.target.value)}
                    className="input-field w-full px-4 py-3 rounded-xl text-sm" placeholder="Masukkan password saat ini" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-400 uppercase tracking-wider">Password Baru</label>
                  <input type="password" value={changeNewPw} onChange={(e) => setChangeNewPw(e.target.value)}
                    className="input-field w-full px-4 py-3 rounded-xl text-sm" placeholder="Masukkan password baru" />
                </div>
                <button type="button" onClick={handleChangePassword}
                  className="px-6 py-2.5 bg-teal-500 hover:bg-teal-400 text-slate-950 rounded-xl font-bold text-sm transition-all glow-brand cursor-pointer">
                  Ubah Password
                </button>
                {changePwMsg && <p className={`text-sm ${changePwMsg.startsWith("✓") ? "text-emerald-400" : "text-red-400"}`}>{changePwMsg}</p>}
              </div>
            </div>

            {/* Add New Admin */}
            <div className="glass-panel rounded-2xl p-6 border border-slate-800">
              <h3 className="text-sm font-semibold text-slate-300 mb-4 uppercase tracking-wider flex items-center gap-2">
                <Plus className="w-4 h-4 text-teal-400" /> Tambah Admin Baru
              </h3>
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-400 uppercase tracking-wider">Email Admin Baru</label>
                  <input type="email" value={newAdminEmail} onChange={(e) => setNewAdminEmail(e.target.value)}
                    className="input-field w-full px-4 py-3 rounded-xl text-sm" placeholder="email@rapihdigital.com" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-400 uppercase tracking-wider">Password</label>
                  <input type="password" value={newAdminPassword} onChange={(e) => setNewAdminPassword(e.target.value)}
                    className="input-field w-full px-4 py-3 rounded-xl text-sm" placeholder="Password untuk admin baru" />
                </div>
                <button type="button" onClick={handleAddAdmin}
                  className="px-6 py-2.5 bg-teal-500 hover:bg-teal-400 text-slate-950 rounded-xl font-bold text-sm transition-all glow-brand cursor-pointer">
                  Tambahkan Admin
                </button>
                {addAdminMsg && <p className={`text-sm ${addAdminMsg.startsWith("✓") ? "text-emerald-400" : "text-red-400"}`}>{addAdminMsg}</p>}
              </div>
            </div>

            {/* Admin List */}
            <div className="glass-panel rounded-2xl p-6 border border-slate-800">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                  <UsersIcon className="w-4 h-4 text-teal-400" /> Daftar Admin
                </h3>
                <button type="button" onClick={fetchAdmins} disabled={adminsLoading}
                  className="text-xs text-teal-400 hover:text-teal-300 transition-colors cursor-pointer flex items-center gap-1">
                  <RefreshCw className={`w-3 h-3 ${adminsLoading ? "animate-spin" : ""}`} /> Refresh
                </button>
              </div>
              {adminList.length === 0 ? (
                <p className="text-sm text-slate-500">Tidak ada data admin.</p>
              ) : (
                <div className="divide-y divide-slate-800/60">
                  {adminList.map((admin, i) => (
                    <div key={admin.email} className="flex items-center justify-between py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-teal-400 text-xs font-bold">
                          {i + 1}
                        </div>
                        <span className="text-sm text-white">{admin.email}</span>
                      </div>
                      {admin.email === sessionEmail && (
                        <span className="text-[10px] text-teal-400 bg-teal-500/10 border border-teal-500/20 px-2 py-0.5 rounded-full uppercase tracking-wider font-semibold">Anda</span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
