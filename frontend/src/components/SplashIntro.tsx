"use client";

import { useEffect, useState } from "react";

export default function SplashIntro() {
  const [visible, setVisible] = useState(false);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (sessionStorage.getItem("krikbuzz_splash_seen")) return;
    setVisible(true);

    const fadeTimer = setTimeout(() => setFading(true), 1500);
    const hideTimer = setTimeout(() => {
      sessionStorage.setItem("krikbuzz_splash_seen", "1");
      setVisible(false);
    }, 1850);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(hideTimer);
    };
  }, []);

  if (!visible) return null;

  function dismiss() {
    sessionStorage.setItem("krikbuzz_splash_seen", "1");
    setFading(true);
    setTimeout(() => setVisible(false), 250);
  }

  return (
    <div
      role="dialog"
      aria-label="Krikbuzz Live Intro"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#F4F4F0] px-6 transition-opacity duration-300 ${
        fading ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
      style={{ backgroundImage: "radial-gradient(#C8C8BC 1.2px, transparent 1.2px)", backgroundSize: "20px 20px" }}
    >
      <div className="brutal-card animate-dhamaka max-w-lg w-full p-8 text-center">
        <div className="mx-auto mb-4 inline-flex items-center gap-2 border-2 border-[#111111] bg-[#FFCC00] px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-widest text-[#111111]">
          <span>🇮🇳</span>
          <span>India&apos;s Live Match Broadsheet</span>
        </div>

        {/* Spinning Red Leather Test Ball */}
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center border-2 border-[#111111] bg-[#FF3300] shadow-[4px_4px_0px_#111111]">
          <svg
            viewBox="0 0 24 24"
            className="h-9 w-9 text-[#F4F4F0] animate-spin"
            style={{ animationDuration: "3.5s" }}
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
          >
            <circle cx="12" cy="12" r="9" />
            <path d="M8.5 5.5c2.5 4 2.5 9 0 13" strokeDasharray="2 2" />
            <path d="M15.5 5.5c-2.5 4-2.5 9 0 13" strokeDasharray="2 2" />
          </svg>
        </div>

        <h1 className="font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight text-[#111111]">
          Krikbuzz <span className="bg-[#111111] px-2 text-[#FFCC00]">Live</span>
        </h1>
        <p className="font-editorial mt-2 text-xl italic text-[#333333]">
          &ldquo;Har ball pe dhamaka — raw stats, live turf &amp; AI.&rdquo;
        </p>

        <div className="mt-6 flex items-center justify-center gap-3">
          <div className="h-2 w-12 bg-[#FF9933] border border-[#111111]" />
          <div className="h-2 w-12 bg-[#FFFFFF] border border-[#111111]" />
          <div className="h-2 w-12 bg-[#008751] border border-[#111111]" />
        </div>

        <button
          type="button"
          onClick={dismiss}
          className="brutal-btn mt-6 bg-[#111111] px-5 py-2 font-mono text-xs font-bold uppercase tracking-wider text-[#FFFFFF]"
        >
          Enter Pavilion →
        </button>
      </div>
    </div>
  );
}
