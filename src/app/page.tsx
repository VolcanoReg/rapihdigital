"use client";

import { useState } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ClutterCalculator from "@/components/ClutterCalculator";
import CalendarScheduler from "@/components/CalendarScheduler";
import { getWhatsAppUrl } from "@/lib/analytics";

export default function Home() {
  const [selectedPackage, setSelectedPackage] = useState("copilot");

  const scrollToSection = (id: string) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: "smooth" });
    }
  };

  const handleSolveClutter = () => {
    scrollToSection("pricing");
  };

  const handleSelectPackage = (pkg: string) => {
    setSelectedPackage(pkg);
    scrollToSection("booking");
  };

  const handleConfirmBooking = (date: string, time: string) => {
    const url = getWhatsAppUrl("booking_confirmation", {
      packageKey: selectedPackage,
      date,
      time,
    });
    window.open(url, "_blank");
  };

  return (
    <div className="flex flex-col min-h-screen bg-slate-950 font-sans text-slate-200">
      <Header />

      <main className="flex-1">
        {/* Hero Section Placeholder */}
        <section className="relative py-20 overflow-hidden border-b border-slate-900">
          <div className="max-w-7xl mx-auto px-6 text-center">
            <h1 className="text-4xl md:text-6xl font-extrabold text-white tracking-tight mb-6">
              Kembalikan Fokus Anda dengan <br />
              <span className="text-teal-400">Digital Workspace yang Rapih</span>
            </h1>
            <p className="max-w-2xl mx-auto text-lg text-slate-400 mb-10">
              Co-Pilot digital organizing untuk profesional dan founder. Kami membangun sistem
              agar Anda tidak lagi tersesat dalam ribuan file dan tab browser.
            </p>
            <button
              onClick={() => scrollToSection("problem")}
              className="px-8 py-4 bg-teal-500 text-slate-950 font-bold rounded-xl hover:bg-teal-400 transition-all"
            >
              Mulai Rapihkan Sekarang
            </button>
          </div>
        </section>

        <ClutterCalculator onSolveClutter={handleSolveClutter} />

        {/* Pricing Section */}
        <section id="pricing" className="py-24 bg-slate-900/20">
          <div className="max-w-7xl mx-auto px-6">
            <div className="text-center mb-16">
              <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">Pilih Paket Layanan</h2>
              <p className="text-slate-400">Sistem yang tepat untuk kebutuhan produktivitas Anda.</p>
            </div>

            <div className="grid md:grid-cols-3 gap-8">
              {/* Essential */}
              <div className="glass-panel p-8 rounded-3xl border border-slate-800 flex flex-col">
                <h3 className="text-xl font-bold text-white mb-2">Essential Organize</h3>
                <p className="text-slate-400 text-sm mb-6 flex-1">Audit dasar dan pembersihan file desktop/downloads.</p>
                <div className="text-2xl font-bold text-white mb-6">IDR 499k</div>
                <button
                  onClick={() => handleSelectPackage("essential")}
                  className="w-full py-3 px-4 bg-slate-800 text-white font-bold rounded-xl hover:bg-slate-700 transition-all"
                >
                  Pilih Paket
                </button>
              </div>

              {/* Co-Pilot */}
              <div id="order" className="glass-panel p-8 rounded-3xl border-2 border-teal-500/50 relative flex flex-col scale-105 bg-slate-900/40">
                <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-teal-500 text-slate-950 text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-widest">
                  Paling Populer
                </div>
                <h3 className="text-xl font-bold text-white mb-2">Co-Pilot Deep Clean</h3>
                <p className="text-slate-400 text-sm mb-6 flex-1">Guided session untuk merapikan seluruh workspace, cloud drive, dan workflow harian.</p>
                <div className="text-2xl font-bold text-teal-400 mb-6">IDR 1.499k</div>
                <button
                  onClick={() => handleSelectPackage("copilot")}
                  className="w-full py-3 px-4 bg-teal-500 text-slate-950 font-bold rounded-xl hover:bg-teal-400 transition-all shadow-lg shadow-teal-500/20"
                >
                  Pilih Paket
                </button>
              </div>

              {/* Zen */}
              <div className="glass-panel p-8 rounded-3xl border border-slate-800 flex flex-col">
                <h3 className="text-xl font-bold text-white mb-2">Digital Zen</h3>
                <p className="text-slate-400 text-sm mb-6 flex-1">Sistem manajemen informasi lengkap (Founder System) dengan otomasi dan dokumentasi.</p>
                <div className="text-2xl font-bold text-white mb-6">IDR 4.999k</div>
                <button
                  onClick={() => handleSelectPackage("zen")}
                  className="w-full py-3 px-4 bg-slate-800 text-white font-bold rounded-xl hover:bg-slate-700 transition-all"
                >
                  Pilih Paket
                </button>
              </div>
            </div>
          </div>
        </section>

        <CalendarScheduler selectedPackage={selectedPackage} onConfirm={handleConfirmBooking} />

        {/* Testimonials Section */}
        <section id="testimonials" className="py-24 border-t border-slate-900">
          <div className="max-w-7xl mx-auto px-6">
            <h2 className="text-3xl font-bold text-white text-center mb-16">Apa Kata Mereka</h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
              {[1, 2, 3].map((i) => (
                <div key={i} className="glass-panel p-6 rounded-2xl border border-slate-800">
                  <p className="text-slate-300 italic mb-4">
                    &quot;Layanan ini benar-benar mengubah cara saya bekerja. Tidak ada lagi waktu terbuang mencari file.&quot;
                  </p>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-slate-800" />
                    <div>
                      <div className="text-sm font-bold text-white">Klien RapihDigital</div>
                      <div className="text-xs text-slate-500">Founder & CEO</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
