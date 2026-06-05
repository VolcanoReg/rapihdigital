"use client";

import { useState, useMemo } from "react";
import { trackEvent } from "@/lib/analytics";

const TIME_SLOTS = ["09:00 WIB", "11:00 WIB", "14:00 WIB", "16:00 WIB"];

const PACKAGE_NAMES: Record<string, string> = {
  essential: "Essential Organize",
  copilot: "Co-Pilot Deep Clean (Guided)",
  zen: "Digital Zen (Founder System)",
};

interface CalendarSchedulerProps {
  selectedPackage: string;
  onConfirm: (date: string, time: string) => void;
}

export default function CalendarScheduler({
  selectedPackage,
  onConfirm,
}: CalendarSchedulerProps) {
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);

  // Generate next 7 valid weekdays (exclude Sundays)
  const days = useMemo(() => {
    const result: Date[] = [];
    const today = new Date();
    let offset = 1;

    while (result.length < 7) {
      const d = new Date(today);
      d.setDate(today.getDate() + offset);
      if (d.getDay() !== 0) result.push(d);
      offset++;
    }
    return result;
  }, []);

  const formatDate = (d: Date) =>
    d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });

  const handleDateClick = (date: Date) => {
    const formatted = formatDate(date);
    setSelectedDate(formatted);
    setSelectedTime(null);
    trackEvent("booking_start", { step: "select_date", date: formatted });
  };

  const handleTimeClick = (slot: string) => {
    setSelectedTime(slot);
    trackEvent("booking_start", { step: "select_time", time: slot });
  };

  const handleConfirm = () => {
    if (selectedDate && selectedTime) {
      onConfirm(selectedDate, selectedTime);
      trackEvent("cta_click", {
        type: "calendar_confirm",
        date: selectedDate,
        time: selectedTime,
      });
    }
  };

  return (
    <section id="booking" className="max-w-4xl mx-auto px-6 py-20">
      <div className="text-center max-w-2xl mx-auto mb-10 space-y-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-teal-500">
          Langkah 1 dari 2
        </span>
        <h2 className="text-3xl font-extrabold text-white tracking-tight">
          Tentukan Waktu Sesi Anda
        </h2>
        <p className="text-sm text-teal-400/90 font-medium">
          Menjadwalkan Sesi: {PACKAGE_NAMES[selectedPackage] || "Co-Pilot Deep Clean"}
        </p>
      </div>

      <div className="glass-panel border border-slate-800 rounded-3xl p-6 md:p-8 shadow-xl space-y-6">
        {/* Day Grid */}
        <div className="space-y-3">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
            Pilih Tanggal Sesi
          </p>
          <div className="grid grid-cols-3 sm:grid-cols-7 gap-3">
            {days.map((date) => {
              const formatted = formatDate(date);
              const isActive = selectedDate === formatted;
              return (
                <button
                  key={formatted}
                  type="button"
                  onClick={() => handleDateClick(date)}
                  aria-label={`Pilih tanggal ${formatted}`}
                  className={`flex flex-col items-center justify-center p-3 rounded-xl border transition-all text-center focus:outline-none cursor-pointer ${
                    isActive
                      ? "bg-teal-500 border-teal-400 text-slate-950 shadow-lg shadow-teal-500/30"
                      : "border-slate-800 bg-slate-900/60 hover:bg-slate-800/80 hover:border-slate-700 text-white"
                  }`}
                >
                  <span
                    className={`text-xs font-medium ${
                      isActive ? "text-slate-950/70" : "text-slate-400"
                    }`}
                  >
                    {date.toLocaleDateString("id-ID", { weekday: "short" })}
                  </span>
                  <span className="text-lg font-bold mt-1">
                    {date.getDate()}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Time Slots */}
        {selectedDate && (
          <div className="pt-4 border-t border-slate-800 animate-fade-in">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
              Pilih Waktu Sesi (WIB)
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {TIME_SLOTS.map((slot) => {
                const isActive = selectedTime === slot;
                return (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => handleTimeClick(slot)}
                    className={`py-2.5 px-4 rounded-xl border text-sm font-medium transition-all text-center cursor-pointer focus:outline-none focus:ring-2 focus:ring-teal-500/30 ${
                      isActive
                        ? "bg-teal-500 border-teal-400 text-slate-950 font-semibold"
                        : "border-slate-800 bg-slate-900/40 text-slate-300 hover:bg-slate-800 hover:border-slate-700"
                    }`}
                  >
                    {slot}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Confirm */}
        <div className="pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-slate-500">
            Sesi dilangsungkan online via Google Meet / Zoom sharing screen.
          </p>
          <button
            type="button"
            disabled={!selectedDate || !selectedTime}
            onClick={handleConfirm}
            className="w-full sm:w-auto px-6 py-3 bg-teal-500 text-slate-950 font-bold rounded-xl text-sm transition-all duration-200 hover:scale-[1.02] focus:outline-none focus:ring-2 focus:ring-teal-500 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
          >
            Konfirmasi Jadwal Sesi →
          </button>
        </div>
      </div>
    </section>
  );
}
