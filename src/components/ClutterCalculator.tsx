"use client";

import { useState, useMemo, useCallback } from "react";
import { trackEvent } from "@/lib/analytics";

interface SliderConfig {
  id: string;
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  initial: number;
  capDisplay?: number;
}

const SLIDERS: SliderConfig[] = [
  { id: "tabs", label: "Tab Browser Terbuka Saat Ini", unit: "Tab", min: 5, max: 100, step: 1, initial: 20, capDisplay: 100 },
  { id: "files", label: "File Menumpuk di Desktop / Downloads", unit: "File", min: 10, max: 300, step: 1, initial: 50, capDisplay: 300 },
  { id: "emails", label: "Email / Notifikasi Belum Dibaca", unit: "Notif", min: 0, max: 1000, step: 50, initial: 300, capDisplay: 1000 },
  { id: "folders", label: "Folder Penyimpanan Acak (Cloud/Drive)", unit: "Folder", min: 0, max: 50, step: 1, initial: 10 },
];

interface ClutterCalculatorProps {
  onSolveClutter: () => void;
}

export default function ClutterCalculator({ onSolveClutter }: ClutterCalculatorProps) {
  const [values, setValues] = useState<Record<string, number>>({
    tabs: 20,
    files: 50,
    emails: 300,
    folders: 10,
  });

  const handleChange = useCallback((id: string, value: number) => {
    setValues((prev) => ({ ...prev, [id]: value }));
  }, []);

  const { hoursWasted, costWasted, severity, badgeClasses } = useMemo(() => {
    const totalMinutes =
      values.tabs * 15 +
      values.files * 12 +
      values.emails * 3 +
      values.folders * 45;
    const hours = Math.round((totalMinutes / 60) * 10) / 10;
    const cost = Math.round(hours * 75000);

    let sev = "Rendah";
    let classes = "bg-emerald-500/10 text-emerald-400 border-emerald-500/20";
    if (hours > 40) {
      sev = "Kritis (Parah)";
      classes = "bg-rose-500/10 text-rose-400 border-rose-500/20";
    } else if (hours > 15) {
      sev = "Sedang (Mengganggu)";
      classes = "bg-amber-500/10 text-amber-400 border-amber-500/20";
    }

    return { hoursWasted: hours, costWasted: cost, severity: sev, badgeClasses: classes };
  }, [values]);

  const formattedCost = new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(costWasted);

  return (
    <section id="problem" className="border-y border-slate-900 bg-slate-950/40 py-20 relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-6 grid md:grid-cols-12 gap-12 items-center">
        {/* Text Area */}
        <div className="md:col-span-5 space-y-6">
          <span className="text-xs font-semibold uppercase tracking-wider text-teal-500">
            Clutter is Costly
          </span>
          <h2 className="text-3xl md:text-4xl font-extrabold text-white tracking-tight">
            Mengapa Desktop &amp; Workspace Berantakan Membunuh Produktivitas Anda?
          </h2>
          <p className="text-slate-400 text-base leading-relaxed">
            Mencari file di antara ratusan screenshot acak di desktop, memilah link
            penting dalam puluhan tab browser aktif, atau tersesat di Cloud Drive
            membuang waktu produktif berharga setiap hari.
          </p>
          <p className="text-slate-400 text-base leading-relaxed">
            Kami merapikan workspace Anda secara logis, membangun sistem manajemen
            informasi (inbox, folder, shortcut) sehingga Anda dapat fokus berkarya,
            bukan mencakar data.
          </p>
        </div>

        {/* Interactive Calculator */}
        <div className="md:col-span-7">
          <div className="glass-panel border border-slate-800 rounded-3xl p-6 md:p-8 shadow-xl">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6 pb-4 border-b border-slate-800">
              <div>
                <h3 className="text-xl font-bold text-white">
                  Kalkulator Clutter Digital
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Ukur seberapa banyak waktu Anda terbuang karena kekacauan
                </p>
              </div>
              <div
                className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-full border transition-all ${badgeClasses}`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-current" />
                Tingkat: {severity}
              </div>
            </div>

            {/* Sliders */}
            <div className="space-y-6">
              {SLIDERS.map((slider) => {
                const val = values[slider.id];
                const displayVal =
                  slider.capDisplay && val >= slider.capDisplay
                    ? `${slider.capDisplay}+`
                    : String(val);

                return (
                  <div key={slider.id} className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <label
                        htmlFor={`calc-${slider.id}`}
                        className="text-slate-300 font-medium"
                      >
                        {slider.label}
                      </label>
                      <span className="text-teal-400 font-bold">
                        {displayVal} {slider.unit}
                      </span>
                    </div>
                    <input
                      type="range"
                      id={`calc-${slider.id}`}
                      min={slider.min}
                      max={slider.max}
                      step={slider.step}
                      value={val}
                      onChange={(e) =>
                        handleChange(slider.id, parseInt(e.target.value, 10))
                      }
                      className="clutter-slider"
                      aria-valuemin={slider.min}
                      aria-valuemax={slider.max}
                      aria-valuenow={val}
                    />
                  </div>
                );
              })}
            </div>

            {/* Output Display */}
            <div className="grid grid-cols-2 gap-4 mt-8 pt-6 border-t border-slate-800 text-center">
              <div className="p-3 bg-slate-900/60 rounded-2xl border border-slate-800/80">
                <p className="text-xs text-slate-500 font-semibold uppercase tracking-wider">
                  Waktu Terbuang / Bulan
                </p>
                <p className="text-2xl md:text-3xl font-extrabold text-white mt-1 counter-glow">
                  {hoursWasted} Jam
                </p>
              </div>
              <div className="p-3 bg-slate-900/60 rounded-2xl border border-slate-800/80">
                <p className="text-xs text-slate-500 font-semibold uppercase tracking-wider">
                  Kerugian Finansial / Bulan
                </p>
                <p className="text-2xl md:text-3xl font-extrabold text-teal-400 mt-1">
                  {formattedCost}
                </p>
              </div>
            </div>

            <div className="mt-6">
              <button
                type="button"
                onClick={() => {
                  trackEvent("cta_click", { type: "calculator_solver_cta" });
                  onSolveClutter();
                }}
                className="w-full py-3 bg-teal-500/10 hover:bg-teal-500 text-teal-400 hover:text-slate-950 font-bold rounded-xl border border-teal-500/30 text-center transition-all duration-300 cursor-pointer focus:outline-none focus:ring-2 focus:ring-teal-500"
              >
                Bereskan Clutter Ini Sekarang →
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
