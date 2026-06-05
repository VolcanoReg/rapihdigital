"use client";

import Link from "next/link";

export default function Header() {
  return (
    <header className="sticky top-0 z-50 bg-slate-950/80 backdrop-blur border-b border-slate-900">
      <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
        {/* Logo */}
        <Link
          href="/"
          className="flex items-center space-x-2 text-2xl font-bold tracking-tight text-white focus:outline-none focus:ring-2 focus:ring-teal-500 rounded-md"
        >
          <span className="text-teal-500 font-extrabold font-mono">
            &lt;/&gt;
          </span>
          <span className="font-[var(--font-display)]">
            Rapih<span className="text-teal-400">Digital</span>
          </span>
        </Link>

        {/* Navigation Links */}
        <nav className="hidden md:flex items-center space-x-8 text-sm font-medium">
          <a
            href="#problem"
            className="text-slate-400 hover:text-white transition-colors"
          >
            Masalah
          </a>
          <a
            href="#pricing"
            className="text-slate-400 hover:text-white transition-colors"
          >
            Paket Layanan
          </a>
          <a
            href="#testimonials"
            className="text-slate-400 hover:text-white transition-colors"
          >
            Review Klien
          </a>
        </nav>

        {/* Action Buttons */}
        <div className="flex items-center gap-4">
          <a
            href="#booking"
            className="hidden sm:inline-flex px-4 py-2 border border-teal-500/30 rounded-lg text-xs font-semibold text-teal-400 hover:bg-teal-500/10 transition-all focus:outline-none focus:ring-2 focus:ring-teal-500"
          >
            Jadwalkan Konsultasi
          </a>
          <a
            href="#order"
            className="px-4 py-2 bg-teal-500 text-slate-950 rounded-lg text-xs font-bold hover:bg-teal-400 transition-all focus:outline-none focus:ring-2 focus:ring-teal-500"
          >
            Pesan Co-Pilot
          </a>
        </div>
      </div>
    </header>
  );
}
