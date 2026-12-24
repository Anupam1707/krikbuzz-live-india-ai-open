"use client";

import { useEffect, useState } from "react";

const CRICKET_TRIVIA = [
  "MCG 2022: Virat Kohli smashed 82* off 53 balls — including two unforgettable sixes off Haris Rauf in the 19th over.",
  "Wankhede 2011: MS Dhoni's 91* sealed India's second ODI World Cup with a trademark lofted six over long-on.",
  "T20I Precision: Jasprit Bumrah holds one of the lowest career economy rates (< 6.3 RPO) in men's T20I cricket.",
  "Fastest T20I 100 by an Indian: Rohit Sharma blazed 100 off just 35 deliveries against Sri Lanka in Indore (2017).",
  "Gabba 2021: Rishabh Pant's 89* breached Australia's 32-year unbeaten fortress in Brisbane.",
];

const QUIZ = {
  question: "Quick Trivia: Who hit 6 sixes in an over in the 2007 T20 World Cup?",
  options: ["Virender Sehwag", "Yuvraj Singh", "MS Dhoni"],
  answer: "Yuvraj Singh",
};

export default function PreMatchBriefing() {
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);

  useEffect(() => {
    const t = setInterval(() => setIdx((i) => (i + 1) % CRICKET_TRIVIA.length), 3200);
    return () => clearInterval(t);
  }, []);

  return (
    <section aria-label="Matchday Briefing" className="space-y-4">
      {/* Editorial Pitch & Conditions Broadside */}
      <div className="brutal-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#111111] pb-2.5">
          <span className="bg-[#FFCC00] border-2 border-[#111111] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-widest text-[#111111]">
            Matchday Briefing · IND vs AUS
          </span>
          <span className="font-mono text-[11px] font-bold uppercase text-[#008751]">
            ● Tuning into Stadium Feed
          </span>
        </div>

        <h2 className="font-display mt-3 text-2xl sm:text-3xl font-extrabold uppercase tracking-tight text-[#111111]">
          Pitch Report &amp; Pavilion Notes
        </h2>

        <div className="mt-3 grid grid-cols-3 gap-2 text-center font-mono text-xs">
          <div className="border-2 border-[#111111] bg-[#F4F4F0] p-2">
            <div className="text-[10px] font-bold uppercase text-[#555555]">Surface</div>
            <div className="mt-0.5 font-bold text-[#111111]">Hard &amp; True</div>
          </div>
          <div className="border-2 border-[#111111] bg-[#F4F4F0] p-2">
            <div className="text-[10px] font-bold uppercase text-[#555555]">Boundary</div>
            <div className="mt-0.5 font-bold text-[#008751]">68m – 72m</div>
          </div>
          <div className="border-2 border-[#111111] bg-[#F4F4F0] p-2">
            <div className="text-[10px] font-bold uppercase text-[#555555]">Par Score</div>
            <div className="mt-0.5 font-bold text-[#FF3300]">10+ RPO</div>
          </div>
        </div>

        {/* Rotating Cricket Trivia */}
        <div className="mt-4 border-2 border-[#111111] bg-[#EAEAE2] p-3.5">
          <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#FF3300]">
            Did You Know?
          </div>
          <p className="font-editorial mt-1 text-lg italic leading-snug text-[#111111]">
            &ldquo;{CRICKET_TRIVIA[idx]}&rdquo;
          </p>
        </div>
      </div>

      {/* Interactive 1-Tap Quiz While Feed Connects */}
      <div className="brutal-card p-4">
        <div className="font-mono text-xs font-bold uppercase text-[#111111]">
          {QUIZ.question}
        </div>
        <div className="mt-2.5 grid grid-cols-3 gap-2">
          {QUIZ.options.map((opt) => {
            const isCorrect = opt === QUIZ.answer;
            const isPicked = picked === opt;
            const cls =
              picked === null
                ? "bg-[#F4F4F0] text-[#111111] hover:bg-[#FFCC00]"
                : isCorrect
                ? "bg-[#008751] text-white"
                : isPicked
                ? "bg-[#FF3300] text-white"
                : "bg-[#EAEAE2] text-[#555555]";
            return (
              <button
                key={opt}
                type="button"
                onClick={() => setPicked(opt)}
                className={`brutal-btn px-2 py-2 font-mono text-[11px] font-bold ${cls}`}
              >
                {opt}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
