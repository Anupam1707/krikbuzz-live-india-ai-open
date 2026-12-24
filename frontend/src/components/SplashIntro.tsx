"use client";

import { useEffect, useState } from "react";

export default function SplashIntro() {
  const [visible, setVisible] = useState(false);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (sessionStorage.getItem("krikbuzz_splash_seen")) return;
    setVisible(true);

    const fadeTimer = setTimeout(() => setFading(true), 1550);
    const hideTimer = setTimeout(() => {
      sessionStorage.setItem("krikbuzz_splash_seen", "1");
      setVisible(false);
    }, 1950);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(hideTimer);
    };
  }, []);

  if (!visible) return null;

  function dismiss() {
    sessionStorage.setItem("krikbuzz_splash_seen", "1");
    setFading(true);
    setTimeout(() => setVisible(false), 300);
  }

  return (
    <div
      role="dialog"
      aria-label="Krikbuzz Live Intro"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-[#03060c] transition-opacity duration-400 ${
        fading ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
    >
      {/* Tricolour Stadium Floodlight Beams */}
      <div className="pointer-events-none absolute -top-32 left-1/4 h-[140%] w-36 bg-gradient-to-b from-[#FF9933]/30 via-[#FF9933]/5 to-transparent blur-2xl animate-beam" />
      <div className="pointer-events-none absolute -top-32 left-1/2 -translate-x-1/2 h-[140%] w-40 bg-gradient-to-b from-white/15 via-sky-400/10 to-transparent blur-2xl" />
      <div className="pointer-events-none absolute -top-32 right-1/4 h-[140%] w-36 bg-gradient-to-b from-[#138808]/35 via-[#138808]/5 to-transparent blur-2xl animate-beam" />

      {/* Center Dhamaka Emblem */}
      <div className="animate-dhamaka relative z-10 flex flex-col items-center px-6 text-center">
        <div className="mb-4 flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-[0.25em] text-amber-300">
          <span>🇮🇳</span>
          <span>India&apos;s Live Match Arena</span>
        </div>

        <div className="relative mb-4 flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-[#FF9933] via-white to-[#138808] p-[2px] shadow-2xl shadow-amber-500/20">
          <div className="flex h-full w-full items-center justify-center rounded-[22px] bg-[#060b14]">
            <svg viewBox="0 0 24 24" className="h-10 w-10 text-sky-400 animate-spin" style={{ animationDuration: "4s" }} fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="9" />
              <path d="M8.5 5.5c2.5 4 2.5 9 0 13" strokeDasharray="2 2" />
              <path d="M15.5 5.5c-2.5 4-2.5 9 0 13" strokeDasharray="2 2" />
            </svg>
          </div>
        </div>

        <h1 className="text-4xl sm:text-6xl font-black tracking-tight text-white">
          Krikbuzz <span className="bg-gradient-to-r from-[#FF9933] via-white to-[#138808] bg-clip-text text-transparent">Live</span>
        </h1>
        <p className="mt-2 text-sm sm:text-base font-bold tracking-wide text-sky-300">
          Har Ball Pe Dhamaka · Live AI Commentary
        </p>

        <button
          type="button"
          onClick={dismiss}
          className="mt-6 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-bold text-white hover:bg-white/20 transition"
        >
          Enter Stadium →
        </button>
      </div>
    </div>
  );
}
