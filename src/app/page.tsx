"use client";

import { useState, useCallback } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ClutterCalculator from "@/components/ClutterCalculator";
import CalendarScheduler from "@/components/CalendarScheduler";
import LeadForm from "@/components/LeadForm";
import { trackEvent, getWhatsAppUrl } from "@/lib/analytics";

/* ── Reusable check SVG ─────────────────────────────────── */
const Check = () => (
  <svg
    className="w-4 h-4 text-teal-500 mt-0.5 shrink-0"
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={3}
      d="M5 13l4 4L19 7"
    />
  </svg>
);

/* ── Package Data ────────────────────────────────────────── */
const PACKAGES = [
  {
    key: "essential",
    name: "Essential Organize",
    tagline: "Sempurna untuk merapikan satu area masalah utama",
    price: "Rp 249K",
    highlighted: false,
    features: [
      "1 Sesi Live Guided (60 Menit)",
      "Pembersihan 1 Workspace Pilihan (misal: Desktop, Email, atau Notion)",
      "Rekomendasi Struktur Folder Dasar",
      "Privacy Terjamin (Guided Share Screen)",
    ],
  },
  {
    key: "copilot",
    name: "Co-Pilot Deep Clean",
    tagline: "Audit komprehensif & penataan terintegrasi",
    price: "Rp 499K",
    highlighted: true,
    features: [
      "1 Sesi Live Guided Deep Dive (150 Menit)",
      "Organisasi Full Aset Digital (Desktop, Browser Groups, Cloud Drive, & Notion)",
      "Custom File Path System & Standard Operating Procedure (SOP) Pribadi",
      "Setting Filter Inbox Email (Auto-Archive & Sorting)",
      "Bonus Checklist Pemeliharaan Mingguan (10-Menit Zen)",
    ],
  },
  {
    key: "zen",
    name: "Digital Zen System",
    tagline: "Terbaik untuk Founders, Eksekutif & Owner Bisnis",
    price: "Rp 999K",
    highlighted: false,
    features: [
      "Total 5 Jam Sesi Pendampingan Eksklusif (Bisa dibagi 2 hari)",
      "Audit Komprehensif Seluruh Aliran Informasi Masuk (Email, Slack, WhatsApp Business)",
      "Custom Dashboard Productivity Template (Notion/Trello/Obsidian)",
      "Sistem Manajemen Aset & Keamanan Sandi Tim",
      "1 Sesi Review Tambahan setelah 30 hari (30 Menit)",
    ],
  },
];

/* ── Testimonials ────────────────────────────────────────── */
const TESTIMONIALS = [
  {
    initials: "AP",
    name: "Adi Pratama",
    title: "Senior Software Engineer",
    quote:
      '"Sebagai developer, tab Chrome saya selalu di atas 60. RapihDigital mengajarkan trik workspace group dan merapikan folder project saya. Kerja jadi jauh lebih fokus tanpa distraksi lag."',
  },
  {
    initials: "RS",
    name: "Rina S.",
    title: "Lead Product Manager",
    quote:
      '"Sesi Co-Pilot 2.5 jam bernilai emas. Notion workspace saya yang tadinya berantakan dengan draft tak terstruktur kini memiliki arsitektur database yang rapi dan terdokumentasi dengan baik."',
  },
  {
    initials: "HN",
    name: "Hendrik N.",
    title: "Tech Startup Founder",
    quote:
      '"Khawatir soal data privasi awalnya, tapi prinsip zero-password mereka terbukti aman karena saya tidak memberikan login sama sekali. File startup kami kini tersimpan secara aman dan terstruktur."',
  },
];

/* ── USP Data ────────────────────────────────────────────── */
const USPS = [
  {
    icon: (
      <svg className="w-5 h-5 text-teal-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
      </svg>
    ),
    title: "Zero-Password Policy",
    desc: "Privasi Anda nomor satu. Kami tidak pernah meminta data sandi login atau kredensial akun Anda. Sesi dilakukan via share screen; Anda tetap memegang kontrol kursor.",
  },
  {
    icon: (
      <svg className="w-5 h-5 text-teal-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5M7.188 2.239l.777 2.897M5.136 7.965l-2.898-.777M13.95 4.05l-2.122 2.122m-5.657 5.656l-2.12 2.122" />
      </svg>
    ),
    title: "Guided Screen-Share",
    desc: "Kami tidak sekadar memberikan tutorial pasif. Co-pilot kami langsung mendampingi Anda melabeli folder, memilah dokumen, menghapus bookmark kadaluarsa dalam sesi langsung.",
  },
  {
    icon: (
      <svg className="w-5 h-5 text-teal-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
      </svg>
    ),
    title: "Didukung Spesialis Tech",
    desc: "Dipandu oleh praktisi yang paham alur kerja teknologi modern. Mengoptimalkan tab browser, struktur folder repositori kode, setup tag email, hingga dashboard Notion.",
  },
];

/* ═══════════════════════════════════════════════════════════
   MAIN PAGE COMPONENT
   ═══════════════════════════════════════════════════════════ */
export default function HomePage() {
  const [selectedPackage, setSelectedPackage] = useState("copilot");
  const [scheduledDate, setScheduledDate] = useState<string | null>(null);
  const [scheduledTime, setScheduledTime] = useState<string | null>(null);

  const handleSelectPackage = useCallback((pkg: string) => {
    setSelectedPackage(pkg);
    trackEvent("cta_click", { type: "select_package_grid", package: pkg });
    document.getElementById("booking")?.scrollIntoView({ behavior: "smooth" });
  }, []);

  const handleSolveClutter = useCallback(() => {
    setSelectedPackage("copilot");
    document.getElementById("booking")?.scrollIntoView({ behavior: "smooth" });
  }, []);

  const handleCalendarConfirm = useCallback((date: string, time: string) => {
    setScheduledDate(date);
    setScheduledTime(time);
    document.getElementById("order")?.scrollIntoView({ behavior: "smooth" });
  }, []);

  const waDirectUrl = getWhatsAppUrl("direct_cta", {
    packageKey: "copilot",
  });

  return (
    <>
      <Header />

      <main className="relative z-10">
        {/* ── Background Accents ── */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-[600px] pointer-events-none overflow-hidden z-0 opacity-40">
          <div className="absolute -top-[20%] left-[10%] w-[350px] h-[350px] rounded-full bg-teal-500/20 blur-[100px] animate-pulse-glow" />
          <div
            className="absolute top-[30%] right-[10%] w-[400px] h-[400px] rounded-full bg-blue-500/10 blur-[120px] animate-pulse-glow"
            style={{ animationDelay: "-3s" }}
          />
        </div>


        {/* ════════════════════════════════════════════════════
           HERO
           ════════════════════════════════════════════════════ */}
        <section className="max-w-7xl mx-auto px-6 pt-16 pb-24 md:pt-28 md:pb-32 grid md:grid-cols-12 gap-12 items-center relative z-10">
          {/* Left copy */}
          <div className="md:col-span-7 text-center md:text-left space-y-6">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-full border border-teal-500/20 bg-teal-500/10 text-teal-400 animate-slide-up">
              <span className="w-1.5 h-1.5 rounded-full bg-teal-400 animate-ping" />
              Digital Co-Pilot Organizing V1 MVP
            </span>

            <h1
              className="text-4xl md:text-5xl lg:text-6xl font-extrabold text-white tracking-tight leading-[1.15] animate-slide-up"
              style={{ animationDelay: "0.1s" }}
            >
              Bersihkan Kekacauan Workspace Digital Anda.
            </h1>

            <p
              className="text-lg md:text-xl text-slate-400 max-w-2xl leading-relaxed animate-slide-up"
              style={{ animationDelay: "0.2s" }}
            >
              Terlalu banyak tab browser? Desktop berantakan? Cloud storage
              penuh? Kami bantu bersihkan langsung secara terpandu via{" "}
              <span className="text-white font-semibold underline decoration-teal-400">
                Guided Screen-Share
              </span>
              .{" "}
              <span className="text-teal-400 font-medium">
                Aman, cepat, dan tanpa menyerahkan password
              </span>
              .
            </p>

            {/* Hero CTA */}
            <div
              className="flex flex-col sm:flex-row gap-4 justify-center md:justify-start pt-4 animate-slide-up"
              style={{ animationDelay: "0.3s" }}
            >
              <a
                href="#booking"
                onClick={() =>
                  trackEvent("cta_click", { type: "hero_primary_book" })
                }
                className="px-8 py-4 bg-teal-500 hover:bg-teal-400 text-slate-950 rounded-xl font-bold text-md transition-all duration-300 shadow-lg glow-brand flex items-center justify-center gap-2"
              >
                Pesan Sesi Co-Pilot
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2.5}
                    d="M9 5l7 7-7 7"
                  />
                </svg>
              </a>
              <a
                href={waDirectUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  trackEvent("cta_click", {
                    type: "hero_secondary_whatsapp",
                  })
                }
                className="px-8 py-4 bg-slate-900/60 border border-slate-800 hover:bg-slate-800/80 hover:border-slate-700 text-white rounded-xl font-bold text-md transition-all flex items-center justify-center gap-2"
              >
                Tanya Lewat WhatsApp
              </a>
            </div>

            {/* Trust */}
            <div
              className="flex items-center justify-center md:justify-start gap-6 pt-8 text-xs text-slate-500 border-t border-slate-900 animate-slide-up"
              style={{ animationDelay: "0.4s" }}
            >
              <div className="flex items-center gap-2">
                <svg className="w-4 h-4 text-teal-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
                <span>Zero-Password Policy</span>
              </div>
              <div className="flex items-center gap-2">
                <svg className="w-4 h-4 text-teal-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span>Sesi Live Terpandu</span>
              </div>
            </div>
          </div>

          {/* Right – Code mockup graphic */}
          <div className="md:col-span-5 relative flex items-center justify-center">
            <div className="absolute inset-0 bg-teal-500/10 blur-3xl rounded-full scale-75 pointer-events-none" />

            <div className="glass-panel rounded-3xl p-6 w-full max-w-[380px] shadow-2xl relative border border-slate-800 animate-float z-10">
              <div className="flex justify-between items-center border-b border-slate-800/80 pb-4 mb-4">
                <div className="flex items-center space-x-2">
                  <span className="w-3 h-3 rounded-full bg-red-500" />
                  <span className="w-3 h-3 rounded-full bg-yellow-500" />
                  <span className="w-3 h-3 rounded-full bg-green-500" />
                </div>
                <span className="text-xs text-slate-500 font-mono">
                  rapihdigital_co_pilot.json
                </span>
              </div>

              <div className="space-y-4 font-mono text-xs text-slate-400">
                <div>
                  <span className="text-teal-400">&quot;target_audience&quot;:</span>{" "}
                  <span className="text-white">[&quot;Developers&quot;, &quot;Product Managers&quot;, &quot;Founders&quot;],</span>
                </div>
                <div>
                  <span className="text-teal-400">&quot;common_issues&quot;:</span>{" "}
                  {"{"}
                  <div className="pl-4">
                    <span className="text-purple-400">&quot;browser_tabs&quot;:</span>{" "}
                    <span className="text-amber-400">&quot;80+ open (Lagging)&quot;</span>,
                  </div>
                  <div className="pl-4">
                    <span className="text-purple-400">&quot;desktop_clutter&quot;:</span>{" "}
                    <span className="text-amber-400">&quot;Unorganized Screenshots&quot;</span>,
                  </div>
                  <div className="pl-4">
                    <span className="text-purple-400">&quot;cloud_drive&quot;:</span>{" "}
                    <span className="text-amber-400">&quot;No file folder hierarchy&quot;</span>
                  </div>
                  {"}"}
                </div>
                <div className="pt-2 border-t border-slate-800/80">
                  <span className="text-teal-400">&quot;rapihdigital_solution&quot;:</span>{" "}
                  {"{"}
                  <div className="pl-4">
                    <span className="text-purple-400">&quot;guided_session&quot;:</span>{" "}
                    <span className="text-green-400">true</span>,
                  </div>
                  <div className="pl-4">
                    <span className="text-purple-400">&quot;remote_cleanup&quot;:</span>{" "}
                    <span className="text-green-400">true</span>,
                  </div>
                  <div className="pl-4">
                    <span className="text-purple-400">&quot;privacy_secured&quot;:</span>{" "}
                    <span className="text-green-400">true</span>
                  </div>
                  {"}"}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ════════════════════════════════════════════════════
           PROBLEM STATEMENT & CLUTTER CALCULATOR
           ════════════════════════════════════════════════════ */}
        <ClutterCalculator onSolveClutter={handleSolveClutter} />

        {/* ════════════════════════════════════════════════════
           PRICING PACKAGES
           ════════════════════════════════════════════════════ */}
        <section id="pricing" className="max-w-7xl mx-auto px-6 py-24">
          <div className="text-center max-w-2xl mx-auto mb-16 space-y-4">
            <span className="text-xs font-semibold uppercase tracking-wider text-teal-500">
              Investasi Sistem Kerja
            </span>
            <h2 className="text-3xl md:text-4xl font-extrabold text-white tracking-tight">
              Pilih Paket RapihDigital Anda
            </h2>
            <p className="text-slate-400">
              Investasi satu kali untuk ketenangan bekerja selamanya. Dapatkan
              sistem penataan digital personal untuk melipatgandakan
              produktivitas harian Anda.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 items-stretch">
            {PACKAGES.map((pkg) => (
              <div
                key={pkg.key}
                className={`glass-panel rounded-3xl p-8 flex flex-col justify-between transition-all duration-300 relative ${pkg.highlighted
                  ? "border-2 border-teal-500 bg-slate-900/60 shadow-xl scale-[1.02] z-10 hover:border-teal-400"
                  : "border border-slate-800 hover:border-slate-700"
                  }`}
              >
                {pkg.highlighted && (
                  <span className="absolute top-0 right-6 -translate-y-1/2 bg-teal-500 text-slate-950 px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-widest shadow-md">
                    Terpopuler
                  </span>
                )}

                <div className="space-y-6">
                  <div>
                    <h3 className="text-xl font-bold text-white">{pkg.name}</h3>
                    <p
                      className={`text-xs mt-1 ${pkg.highlighted
                        ? "text-teal-400/80"
                        : "text-slate-500"
                        }`}
                    >
                      {pkg.tagline}
                    </p>
                  </div>

                  <div className="flex items-baseline gap-1">
                    <span
                      className={`font-extrabold text-white ${pkg.highlighted ? "text-4xl" : "text-3xl"
                        }`}
                    >
                      {pkg.price}
                    </span>
                    <span className="text-xs text-slate-500">/ satu kali</span>
                  </div>

                  <ul
                    className={`space-y-3 text-sm border-t border-slate-800 pt-6 ${pkg.highlighted ? "text-slate-300" : "text-slate-400"
                      }`}
                  >
                    {pkg.features.map((f, i) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <Check />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-8">
                  <button
                    type="button"
                    onClick={() => handleSelectPackage(pkg.key)}
                    className={`w-full py-3 font-bold rounded-xl text-center transition-all cursor-pointer focus:outline-none focus:ring-2 ${pkg.highlighted
                      ? "bg-teal-500 hover:bg-teal-400 text-slate-950 shadow-md glow-brand focus:ring-teal-500"
                      : "bg-slate-900 border border-slate-800 hover:bg-slate-800 hover:border-slate-700 text-white focus:ring-slate-700"
                      }`}
                  >
                    {pkg.highlighted
                      ? "Pesan Sesi Co-Pilot"
                      : `Pilih Paket ${pkg.name.split(" ")[0]}`}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ════════════════════════════════════════════════════
           USP & TESTIMONIALS
           ════════════════════════════════════════════════════ */}
        <section
          id="testimonials"
          className="border-t border-slate-900 bg-slate-950/20 py-24 relative overflow-hidden"
        >
          <div className="absolute -bottom-[20%] right-[10%] w-[350px] h-[350px] rounded-full bg-teal-500/10 blur-[100px] pointer-events-none z-0" />

          <div className="max-w-7xl mx-auto px-6 relative z-10">
            <div className="text-center max-w-2xl mx-auto mb-16 space-y-4">
              <span className="text-xs font-semibold uppercase tracking-wider text-teal-500">
                Kenapa Kami Berbeda
              </span>
              <h2 className="text-3xl md:text-4xl font-extrabold text-white tracking-tight">
                Mengapa Memilih RapihDigital?
              </h2>
            </div>

            {/* USP Grid */}
            <div className="grid md:grid-cols-3 gap-8 mb-20">
              {USPS.map((usp, i) => (
                <div
                  key={i}
                  className="p-6 bg-slate-900/40 border border-slate-800 rounded-2xl"
                >
                  <div className="w-10 h-10 bg-teal-500/10 border border-teal-500/20 rounded-lg flex items-center justify-center mb-4">
                    {usp.icon}
                  </div>
                  <h3 className="text-lg font-bold text-white mb-2">
                    {usp.title}
                  </h3>
                  <p className="text-slate-400 text-sm">{usp.desc}</p>
                </div>
              ))}
            </div>

            {/* Testimonials */}
            <div className="space-y-6">
              <h3 className="text-center text-sm font-semibold uppercase tracking-wider text-slate-500 mb-8">
                Apa Kata Klien Kami
              </h3>

              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {TESTIMONIALS.map((t, i) => (
                  <div
                    key={i}
                    className={`p-6 bg-slate-900/30 border border-slate-800 rounded-2xl relative ${i === 2 ? "md:col-span-2 lg:col-span-1" : ""
                      }`}
                  >
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center font-bold text-teal-400 border border-slate-700">
                        {t.initials}
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-white">
                          {t.name}
                        </h4>
                        <p className="text-xs text-slate-500">{t.title}</p>
                      </div>
                    </div>
                    <p className="text-slate-400 text-sm italic leading-relaxed">
                      {t.quote}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ════════════════════════════════════════════════════
           CALENDAR SCHEDULER
           ════════════════════════════════════════════════════ */}
        <CalendarScheduler
          selectedPackage={selectedPackage}
          onConfirm={handleCalendarConfirm}
        />

        {/* ════════════════════════════════════════════════════
           LEAD CAPTURE FORM
           ════════════════════════════════════════════════════ */}
        <LeadForm
          selectedPackage={selectedPackage}
          scheduledDate={scheduledDate}
          scheduledTime={scheduledTime}
        />
      </main>

      <Footer />
    </>
  );
}
