import Link from "next/link";

export default function Footer() {
  return (
    <footer className="border-t border-slate-900 bg-slate-950 py-12 relative z-10 text-xs">
      <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-3 gap-8 items-center text-center md:text-left">
        {/* Left – Brand */}
        <div className="space-y-2">
          <Link href="/" className="inline-block text-lg font-bold text-white tracking-tight">
            <span className="text-teal-500 font-extrabold font-mono">&lt;/&gt;</span>{" "}
            Rapih<span className="text-teal-400">Digital</span>
          </Link>
          <p className="text-slate-500">
            Co-Pilot Digital Organizing &amp; Productivity Workspace Systems.
          </p>
        </div>

        {/* Center – Links */}
        <div className="flex justify-center space-x-6">
          <Link
            href="/privacy"
            className="text-slate-400 hover:text-white underline transition-colors"
          >
            Kebijakan Privasi (PDP 2022)
          </Link>
          <span className="text-slate-700">|</span>
          <a
            href="#booking"
            className="text-slate-400 hover:text-white transition-colors"
          >
            Jadwal Sesi
          </a>
        </div>

        {/* Right – Legal */}
        <div className="md:text-right text-slate-500 space-y-1">
          <p>&copy; 2026 RapihDigital. Hak Cipta Dilindungi.</p>
          <p className="text-[10px] text-slate-600">
            Sesuai UU Republik Indonesia No. 27 Tahun 2022 tentang Pelindungan Data Pribadi.
          </p>
        </div>
      </div>
    </footer>
  );
}
