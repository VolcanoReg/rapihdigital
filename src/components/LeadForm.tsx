"use client";

import { useState, useEffect, useCallback, type FormEvent } from "react";
import { createPaymentSession, verifyPayment, type PaymentSession } from "@/lib/payment";
import { trackEvent, getWhatsAppUrl } from "@/lib/analytics";
import Link from "next/link";
import { Shield, CheckCircle, AlertCircle, Calendar, ArrowRight, RefreshCw, Send, Loader2, ArrowLeft } from "lucide-react";

interface LeadFormProps {
  selectedPackage: string;
  scheduledDate: string | null;
  scheduledTime: string | null;
}

interface FormErrors {
  name?: string;
  email?: string;
  whatsapp?: string;
  consent?: string;
}

const PACKAGES: Record<string, { name: string; price: number; priceDisplay: string }> = {
  essential: { name: "Essential Organize", price: 499000, priceDisplay: "Rp 499.000" },
  copilot: { name: "Co-Pilot Deep Clean", price: 1499000, priceDisplay: "Rp 1.499.000" },
  zen: { name: "Digital Zen System", price: 4999000, priceDisplay: "Rp 4.999.000" },
};

export default function LeadForm({
  selectedPackage,
  scheduledDate,
  scheduledTime,
}: LeadFormProps) {
  const [step, setStep] = useState<"form" | "payment" | "success">("form");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [packageKey, setPackageKey] = useState(selectedPackage);
  const [consentGiven, setConsentGiven] = useState(false);
  
  const [errors, setErrors] = useState<FormErrors>({});
  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [paymentError, setPaymentError] = useState("");
  
  const [paymentSession, setPaymentSession] = useState<PaymentSession | null>(null);
  const [orderId, setOrderId] = useState("");
  
  const [timeLeft, setTimeLeft] = useState(0); // in seconds

  // Sync selected package from prop if user changes it on landing page
  useEffect(() => {
    if (step === "form") {
      setPackageKey(selectedPackage);
    }
  }, [selectedPackage, step]);

  // Autofill from localStorage session
  useEffect(() => {
    const stored = localStorage.getItem("rapih_customer");
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        if (parsed?.email) {
          setEmail(parsed.email);
          // Fetch additional profile data
          fetch(`/api/user/profile?email=${encodeURIComponent(parsed.email)}`)
            .then(res => res.json())
            .then(data => {
              if (data.success && data.user) {
                if (data.user.name) setName(data.user.name);
                if (data.user.whatsapp) setWhatsapp(data.user.whatsapp);
              }
            })
            .catch(() => {});
        }
      } catch (e) {
        // ignore
      }
    }
  }, []);

  // Timer logic for payment step
  useEffect(() => {
    if (step !== "payment" || !paymentSession) return;
    
    const calculateTimeLeft = () => {
      const difference = +new Date(paymentSession.expiresAt) - +new Date();
      return difference > 0 ? Math.floor(difference / 1000) : 0;
    };

    setTimeLeft(calculateTimeLeft());

    const timer = setInterval(() => {
      const remaining = calculateTimeLeft();
      setTimeLeft(remaining);
      
      if (remaining <= 0) {
        clearInterval(timer);
        handlePaymentExpire();
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [step, paymentSession]);

  const handlePaymentExpire = async () => {
    if (!orderId) return;
    try {
      await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "expired" }),
      });
      if (paymentSession) {
        setPaymentSession({ ...paymentSession, status: "expired" });
      }
    } catch (e) {
      console.error(e);
    }
  };

  const validateForm = (): boolean => {
    const tempErrors: FormErrors = {};
    if (name.trim().length < 2) {
      tempErrors.name = "Nama lengkap minimal 2 karakter.";
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      tempErrors.email = "Alamat email tidak valid.";
    }
    const cleanWa = whatsapp.replace(/\D/g, "");
    if (cleanWa.length < 9) {
      tempErrors.whatsapp = "Nomor WhatsApp minimal 9 digit.";
    }
    if (!consentGiven) {
      tempErrors.consent = "Anda harus menyetujui kebijakan privasi.";
    }
    setErrors(tempErrors);
    return Object.keys(tempErrors).length === 0;
  };

  const handleFormSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;
    
    setLoading(true);
    setPaymentError("");
    
    try {
      // 1. Create payment session
      const session = createPaymentSession({
        name,
        email: email.trim(),
        whatsapp: whatsapp.trim(),
        packageKey,
        scheduledDate,
        scheduledTime,
      });

      // 2. Save order to backend database
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email: email.trim(),
          whatsapp: whatsapp.trim(),
          packageKey,
          scheduledDate,
          scheduledTime,
          transactionId: session.transactionId,
          consentGiven,
        }),
      });
      
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Gagal membuat pesanan.");
      }

      setOrderId(data.order.id);
      setPaymentSession(session);
      trackEvent("checkout_initiated", {
        packageKey,
        amount: session.amount,
        transactionId: session.transactionId,
      });
      
      setStep("payment");
    } catch (err: any) {
      setPaymentError(err.message || "Gagal memproses pendaftaran.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (simulateSuccess: boolean) => {
    if (!paymentSession || !orderId) return;
    setVerifying(true);
    setPaymentError("");
    
    try {
      const result = await verifyPayment(paymentSession.transactionId, simulateSuccess);
      
      if (result.success) {
        // Update order status to paid
        const res = await fetch(`/api/orders/${orderId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: "paid" }),
        });
        const data = await res.json();
        
        if (data.success) {
          trackEvent("payment_success", {
            orderId,
            transactionId: paymentSession.transactionId,
            amount: paymentSession.amount,
          });
          setStep("success");
        } else {
          throw new Error("Gagal memperbarui status pembayaran.");
        }
      } else {
        // Update order status to failed
        await fetch(`/api/orders/${orderId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: "failed" }),
        });
        trackEvent("payment_failed", {
          orderId,
          transactionId: paymentSession.transactionId,
        });
        setPaymentError("Pembayaran gagal dideteksi. Silakan coba lagi.");
      }
    } catch (err: any) {
      setPaymentError(err.message || "Terjadi kesalahan saat verifikasi.");
    } finally {
      setVerifying(false);
    }
  };

  const handleReset = () => {
    setStep("form");
    setPaymentSession(null);
    setOrderId("");
    setPaymentError("");
    setConsentGiven(false);
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, "0");
    const s = (seconds % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  // Timer color indicator
  const getTimerColor = () => {
    if (timeLeft <= 60) return "text-red-500 font-bold animate-pulse";
    if (timeLeft <= 180) return "text-amber-500 font-bold";
    return "text-teal-400";
  };

  return (
    <section id="order" className="max-w-xl mx-auto px-6 py-12 animate-fade-in relative z-10">
      {step === "form" && (
        <div className="glass-panel border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
          <div className="flex items-center justify-between">
            <span className="inline-flex px-3 py-1 bg-teal-500/10 text-teal-400 border border-teal-500/20 text-[10px] font-bold rounded-full uppercase tracking-wider">
              Langkah 2 dari 2
            </span>
            {scheduledDate && scheduledTime && (
              <span className="flex items-center gap-1.5 px-3 py-1 bg-slate-900/60 border border-slate-800 text-[11px] font-medium text-slate-300 rounded-full">
                <Calendar className="w-3.5 h-3.5 text-teal-400" />
                {scheduledDate}, {scheduledTime}
                <a href="#booking" className="text-teal-400 hover:text-teal-300 underline ml-1">Ubah</a>
              </span>
            )}
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl font-extrabold text-white tracking-tight">Lengkapi Data Pemesanan</h2>
            <p className="text-sm text-slate-400">Silakan isi formulir di bawah ini untuk memulai digital organizing.</p>
          </div>

          <form onSubmit={handleFormSubmit} className="space-y-4">
            <div>
              <label htmlFor="fullname" className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Nama Lengkap</label>
              <input
                id="fullname"
                type="text"
                value={name}
                onChange={(e) => { setName(e.target.value); if (errors.name) setErrors({ ...errors, name: undefined }); }}
                placeholder="Contoh: John Doe"
                className="input-field w-full px-4 py-3 rounded-xl text-sm"
              />
              {errors.name && <p className="text-xs text-red-400 mt-1">{errors.name}</p>}
            </div>

            <div>
              <label htmlFor="email" className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Alamat Email</label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => { setEmail(e.target.value); if (errors.email) setErrors({ ...errors, email: undefined }); }}
                placeholder="email@contoh.com"
                className="input-field w-full px-4 py-3 rounded-xl text-sm"
              />
              {errors.email && <p className="text-xs text-red-400 mt-1">{errors.email}</p>}
            </div>

            <div>
              <label htmlFor="whatsapp" className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Nomor WhatsApp</label>
              <input
                id="whatsapp"
                type="tel"
                value={whatsapp}
                onChange={(e) => { setWhatsapp(e.target.value); if (errors.whatsapp) setErrors({ ...errors, whatsapp: undefined }); }}
                placeholder="Contoh: 081234567890"
                className="input-field w-full px-4 py-3 rounded-xl text-sm"
              />
              {errors.whatsapp && <p className="text-xs text-red-400 mt-1">{errors.whatsapp}</p>}
            </div>

            <div>
              <label htmlFor="package" className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Paket Layanan</label>
              <select
                id="package"
                value={packageKey}
                onChange={(e) => setPackageKey(e.target.value)}
                className="input-field w-full px-4 py-3 rounded-xl text-sm cursor-pointer"
              >
                <option value="essential">Essential Organize (Rp 499.000)</option>
                <option value="copilot">Co-Pilot Deep Clean (Rp 1.499.000)</option>
                <option value="zen">Digital Zen System (Rp 4.999.000)</option>
              </select>
            </div>

            <div className="space-y-1.5 pt-2">
              <label className="flex items-start gap-2.5 cursor-pointer text-xs text-slate-400">
                <input
                  type="checkbox"
                  checked={consentGiven}
                  onChange={(e) => { setConsentGiven(e.target.checked); if (errors.consent) setErrors({ ...errors, consent: undefined }); }}
                  className="mt-0.5 rounded border-slate-800 bg-slate-900/60 text-teal-500 focus:ring-teal-500/35 focus:ring-offset-slate-950"
                />
                <span>
                  Saya menyetujui Pemrosesan Data Pribadi (PDP) sesuai dengan{" "}
                  <Link href="/privacy" className="text-teal-400 hover:text-teal-300 underline font-medium">Kebijakan Privasi</Link>
                  {" "}RapihDigital.
                </span>
              </label>
              {errors.consent && <p className="text-xs text-red-400">{errors.consent}</p>}
            </div>

            {paymentError && (
              <div className="flex items-center gap-2 p-3 bg-red-500/10 border border-red-500/20 text-xs text-red-400 rounded-xl">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {paymentError}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 bg-teal-500 hover:bg-teal-400 disabled:opacity-50 text-slate-950 font-bold rounded-xl text-sm transition-all duration-200 hover:scale-[1.02] flex items-center justify-center gap-2 cursor-pointer mt-4"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Memproses Pendaftaran...
                </>
              ) : (
                <>
                  Lanjut ke Pembayaran
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <p className="text-center text-[10px] text-slate-500 border-t border-slate-900 pt-4">
            🔒 Zero-Password Policy: Kami tidak menyimpan atau meminta password Anda.
          </p>
        </div>
      )}

      {step === "payment" && paymentSession && (
        <div className="glass-panel border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
          <div className="flex items-center justify-between">
            <span className="inline-flex px-3 py-1 bg-teal-500/10 text-teal-400 border border-teal-500/20 text-[10px] font-bold rounded-full uppercase tracking-wider">
              Langkah 2 dari 2 — Pembayaran QRIS
            </span>
            <button
              type="button"
              onClick={handleReset}
              className="text-xs text-slate-500 hover:text-white flex items-center gap-1 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Kembali
            </button>
          </div>

          {/* Order Summary */}
          <div className="bg-slate-900/60 border border-slate-850 rounded-2xl p-4 text-sm space-y-2">
            <div className="flex justify-between">
              <span className="text-slate-400">Paket Layanan:</span>
              <span className="text-white font-bold">{paymentSession.packageName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Nama Pelanggan:</span>
              <span className="text-white font-medium">{paymentSession.customer.name}</span>
            </div>
            {paymentSession.schedule.date && paymentSession.schedule.time && (
              <div className="flex justify-between">
                <span className="text-slate-400">Jadwal Sesi:</span>
                <span className="text-white font-medium">{paymentSession.schedule.date}, {paymentSession.schedule.time}</span>
              </div>
            )}
          </div>

          {/* Mock QRIS Area */}
          <div className="flex flex-col items-center justify-center py-6 bg-white rounded-3xl relative overflow-hidden shadow-inner max-w-sm mx-auto">
            {/* Styled QRIS Header logo */}
            <div className="w-32 h-10 mb-4 bg-slate-900 rounded-lg flex items-center justify-center text-white font-black tracking-widest text-lg font-mono">
              QRIS
            </div>

            {/* SVG QR Code pattern */}
            <svg width="200" height="200" viewBox="0 0 200 200" className="text-slate-950">
              {/* Main QR body pattern */}
              <rect x="0" y="0" width="200" height="200" fill="transparent" />
              
              {/* Corner squares (Position indicators) */}
              {/* Top-Left */}
              <rect x="10" y="10" width="40" height="40" rx="4" fill="currentColor" />
              <rect x="20" y="20" width="20" height="20" rx="2" fill="white" />
              <rect x="25" y="25" width="10" height="10" rx="1" fill="currentColor" />

              {/* Top-Right */}
              <rect x="150" y="10" width="40" height="40" rx="4" fill="currentColor" />
              <rect x="160" y="20" width="20" height="20" rx="2" fill="white" />
              <rect x="165" y="25" width="10" height="10" rx="1" fill="currentColor" />

              {/* Bottom-Left */}
              <rect x="10" y="150" width="40" height="40" rx="4" fill="currentColor" />
              <rect x="20" y="160" width="20" height="20" rx="2" fill="white" />
              <rect x="25" y="165" width="10" height="10" rx="1" fill="currentColor" />

              {/* Pseudo-random grid dot patterns for QR appearance */}
              <g fill="currentColor" opacity="0.85">
                {/* Simulated QR modules */}
                <rect x="60" y="10" width="10" height="10" rx="1" />
                <rect x="80" y="10" width="20" height="10" rx="1" />
                <rect x="110" y="10" width="10" height="20" rx="1" />
                <rect x="130" y="20" width="10" height="10" rx="1" />
                
                <rect x="60" y="30" width="30" height="10" rx="1" />
                <rect x="100" y="30" width="10" height="10" rx="1" />
                <rect x="130" y="40" width="10" height="10" rx="1" />
                
                <rect x="10" y="60" width="20" height="10" rx="1" />
                <rect x="40" y="60" width="10" height="30" rx="1" />
                <rect x="60" y="50" width="10" height="10" rx="1" />
                <rect x="80" y="50" width="40" height="10" rx="1" />
                <rect x="130" y="60" width="30" height="10" rx="1" />
                <rect x="170" y="60" width="20" height="10" rx="1" />

                <rect x="10" y="80" width="10" height="10" rx="1" />
                <rect x="30" y="80" width="10" height="10" rx="1" />
                <rect x="60" y="70" width="20" height="20" rx="1" />
                <rect x="90" y="70" width="10" height="10" rx="1" />
                <rect x="110" y="70" width="10" height="30" rx="1" />
                <rect x="130" y="80" width="10" height="20" rx="1" />
                <rect x="150" y="70" width="20" height="10" rx="1" />
                <rect x="180" y="80" width="10" height="30" rx="1" />

                <rect x="20" y="100" width="30" height="10" rx="1" />
                <rect x="60" y="100" width="10" height="10" rx="1" />
                <rect x="80" y="90" width="20" height="10" rx="1" />
                <rect x="100" y="100" width="10" height="30" rx="1" />
                <rect x="120" y="100" width="30" height="10" rx="1" />
                <rect x="160" y="90" width="10" height="20" rx="1" />

                <rect x="10" y="120" width="10" height="20" rx="1" />
                <rect x="30" y="110" width="10" height="10" rx="1" />
                <rect x="50" y="120" width="20" height="10" rx="1" />
                <rect x="80" y="110" width="10" height="30" rx="1" />
                <rect x="140" y="120" width="20" height="10" rx="1" />
                <rect x="170" y="120" width="10" height="20" rx="1" />

                <rect x="60" y="150" width="20" height="10" rx="1" />
                <rect x="90" y="150" width="10" height="10" rx="1" />
                <rect x="110" y="140" width="30" height="10" rx="1" />
                <rect x="150" y="140" width="10" height="20" rx="1" />
                <rect x="170" y="150" width="20" height="10" rx="1" />

                <rect x="60" y="170" width="30" height="10" rx="1" />
                <rect x="100" y="170" width="20" height="10" rx="1" />
                <rect x="130" y="160" width="10" height="30" rx="1" />
                <rect x="150" y="170" width="30" height="10" rx="1" />
              </g>

              {/* Central RapihDigital watermark logo */}
              <rect x="82" y="82" width="36" height="36" rx="6" fill="white" stroke="currentColor" strokeWidth="2" />
              <text x="100" y="104" fontSize="8" fontWeight="bold" textAnchor="middle" fill="currentColor" fontFamily="sans-serif">RD</text>
            </svg>

            <span className="text-[10px] text-slate-500 font-bold mt-3 uppercase tracking-wider">
              QRIS - RapihDigital
            </span>
          </div>

          {/* Large Amount & Transaction ID */}
          <div className="text-center space-y-1">
            <span className="text-xs text-slate-450 block font-medium uppercase tracking-wider">Total Pembayaran</span>
            <p className="text-3xl font-black text-teal-400 tracking-tight">{paymentSession.formattedAmount}</p>
            <span className="text-[10px] font-mono text-slate-550 block">ID TRX: {paymentSession.transactionId}</span>
          </div>

          {/* Expiration Timer */}
          {paymentSession.status === "expired" ? (
            <div className="p-4 bg-red-500/10 border border-red-500/20 text-center rounded-2xl space-y-2">
              <p className="text-sm font-bold text-red-400">Pembayaran Kedaluwarsa</p>
              <p className="text-xs text-slate-400">Sesi pembayaran Anda telah habis. Silakan buat pendaftaran baru.</p>
              <button type="button" onClick={handleReset} className="px-4 py-2 bg-slate-900 border border-slate-800 text-xs text-white rounded-lg hover:bg-slate-800 cursor-pointer">
                Mulai Ulang
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center p-3 bg-slate-900/40 border border-slate-850 rounded-2xl">
              <span className="text-[11px] text-slate-500 uppercase tracking-wider font-medium">Batas Waktu Pembayaran</span>
              <span className={`text-lg font-mono ${getTimerColor()}`}>{formatTime(timeLeft)}</span>
            </div>
          )}

          {paymentError && (
            <div className="flex items-center gap-2 p-3 bg-red-500/10 border border-red-500/20 text-xs text-red-400 rounded-xl">
              <AlertCircle className="w-4 h-4 shrink-0" />
              {paymentError}
            </div>
          )}

          {/* Test Simulation Controls */}
          {paymentSession.status === "pending" && (
            <div className="border border-slate-800 bg-slate-900/30 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Mode Testing</span>
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-ping" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleVerify(true)}
                  disabled={verifying}
                  className="py-2.5 px-3 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/25 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
                >
                  {verifying ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <>✓ Bayar Sukses</>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => handleVerify(false)}
                  disabled={verifying}
                  className="py-2.5 px-3 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/25 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
                >
                  {verifying ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <>✗ Bayar Gagal</>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {step === "success" && paymentSession && (
        <div className="glass-panel border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6 text-center animate-fade-in">
          {/* Checkmark animation */}
          <div className="flex justify-center py-4">
            <div className="w-16 h-16 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 animate-pulse">
              <CheckCircle className="w-10 h-10" />
            </div>
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl font-black text-white tracking-tight">Pembayaran Berhasil!</h2>
            <p className="text-sm text-slate-400">Pembayaran Anda telah diverifikasi oleh sistem kami.</p>
          </div>

          {/* Receipt card */}
          <div className="bg-slate-900/60 border border-slate-850 rounded-2xl p-5 text-sm text-left space-y-3 max-w-sm mx-auto">
            <div className="flex justify-between border-b border-slate-850 pb-2">
              <span className="text-slate-400">ID Transaksi</span>
              <span className="text-white font-mono text-[11px]">{paymentSession.transactionId}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Paket</span>
              <span className="text-white font-bold">{paymentSession.packageName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Jumlah Bayar</span>
              <span className="text-teal-400 font-bold">{paymentSession.formattedAmount}</span>
            </div>
            {paymentSession.schedule.date && paymentSession.schedule.time && (
              <div className="flex justify-between">
                <span className="text-slate-400">Jadwal Sesi</span>
                <span className="text-white">{paymentSession.schedule.date}, {paymentSession.schedule.time}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-slate-850 pt-2 text-xs">
              <span className="text-slate-400">Status</span>
              <span className="text-emerald-450 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 rounded-full uppercase tracking-wider font-bold text-[10px]">Terbayar (Lunas)</span>
            </div>
          </div>

          {/* CTAs */}
          <div className="flex flex-col gap-2 max-w-sm mx-auto pt-2">
            <a
              href={getWhatsAppUrl("payment_confirmation", {
                packageKey: paymentSession.packageKey,
                name: paymentSession.customer.name,
                email: paymentSession.customer.email,
                date: paymentSession.schedule.date || undefined,
                time: paymentSession.schedule.time || undefined,
                transactionId: paymentSession.transactionId,
                amount: paymentSession.formattedAmount,
              })}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3 bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold rounded-xl text-sm transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer shadow-lg glow-brand"
            >
              <Send className="w-4 h-4" />
              Kirim Konfirmasi ke WhatsApp
            </a>
            
            <Link
              href="/portal"
              className="w-full py-3 bg-slate-900 hover:bg-slate-850 border border-slate-800 hover:border-slate-700 text-white font-semibold rounded-xl text-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              Lihat di Portal Klien
            </Link>

            <button
              type="button"
              onClick={handleReset}
              className="w-full py-2.5 text-xs text-slate-500 hover:text-slate-300 transition-colors cursor-pointer"
            >
              Mulai Ulang
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
