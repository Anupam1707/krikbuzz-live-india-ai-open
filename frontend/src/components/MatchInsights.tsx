"use client";

import { Activity, Flame } from "lucide-react";
import { MatchData } from "@/lib/types";

export default function MatchInsights({ match }: { match: MatchData }) {
  const sb = match.scoreboard;
  const winProb = sb.win_probability || {};
  const probA = winProb[match.team_a] ?? 50;
  const probB = winProb[match.team_b] ?? 50;
  const overs = sb.over_breakdown || [];
  const maxRuns = Math.max(12, ...overs.map((o) => o.runs));
  const pressure = sb.pressure_index ?? 0;

  return (
    <section aria-label="Live Match Insights" className="brutal-card p-4 space-y-4">
      {/* Brutalist Win Probability */}
      <div>
        <div className="flex items-center justify-between font-mono text-xs font-bold uppercase">
          <span className="text-[#008751]">
            {match.team_a} {probA.toFixed(0)}%
          </span>
          <span className="text-[10px] tracking-widest text-[#555555]">Win Probability</span>
          <span className="text-[#FF3300]">
            {probB.toFixed(0)}% {match.team_b}
          </span>
        </div>
        <div
          className="mt-1.5 flex h-3 w-full border-2 border-[#111111] bg-[#FF3300]"
          role="progressbar"
          aria-valuenow={Math.round(probA)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full border-r-2 border-[#111111] bg-[#008751] transition-all duration-500"
            style={{ width: `${probA}%` }}
          />
        </div>
      </div>

      {/* Telemetry Ledger */}
      <div className="grid grid-cols-3 gap-2.5 text-center text-xs">
        <div className="border-2 border-[#111111] bg-[#F4F4F0] px-2 py-2">
          <div className="font-mono text-[10px] font-bold uppercase text-[#555555]">Partnership</div>
          <div className="mt-0.5 font-mono font-bold text-[#111111] tabular-nums">
            {sb.partnership ? `${sb.partnership.runs} (${sb.partnership.balls})` : "0 (0)"}
          </div>
        </div>
        <div className="border-2 border-[#111111] bg-[#F4F4F0] px-2 py-2">
          <div className="font-mono text-[10px] font-bold uppercase text-[#555555]">
            {sb.target ? `Target ${sb.target}` : "Pace"}
          </div>
          <div className="mt-0.5 font-mono font-bold text-[#008751] tabular-nums">
            {sb.target ? `RRR ${sb.required_run_rate?.toFixed(2)}` : `${sb.run_rate.toFixed(2)} RPO`}
          </div>
        </div>
        <div className="border-2 border-[#111111] bg-[#F4F4F0] px-2 py-2">
          <div className="flex items-center justify-center gap-1 font-mono text-[10px] font-bold uppercase text-[#555555]">
            <Flame className="h-3 w-3 text-[#FF3300]" /> Pressure
          </div>
          <div
            className={`mt-0.5 font-mono font-bold tabular-nums ${
              pressure >= 65 ? "text-[#FF3300]" : "text-[#111111]"
            }`}
          >
            {pressure}/100
          </div>
        </div>
      </div>

      {/* Brutalist Manhattan Wave */}
      {overs.length > 0 && (
        <div>
          <div className="mb-2 flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-widest text-[#111111]">
            <Activity className="h-3.5 w-3.5 text-[#FF3300]" />
            <span>Manhattan Ledger · Runs / Over</span>
          </div>
          <div className="flex items-end gap-2 h-16 border-b-2 border-[#111111] pt-2 px-1">
            {overs.map((o) => {
              const heightPct = Math.max(15, Math.round((o.runs / maxRuns) * 100));
              return (
                <div key={o.over} className="flex flex-1 flex-col items-center gap-1 h-full justify-end">
                  <span className="text-[10px] font-mono font-bold text-[#111111] leading-none">
                    {o.runs}
                    {o.wickets > 0 ? <span className="text-[#FF3300]">·{o.wickets}W</span> : ""}
                  </span>
                  <div
                    className={`w-full max-w-[2.25rem] border-x-2 border-t-2 border-[#111111] transition-all duration-500 ${
                      o.wickets > 0 ? "bg-[#FF3300]" : o.runs >= 11 ? "bg-[#FFCC00]" : "bg-[#008751]"
                    }`}
                    style={{ height: `${heightPct}%` }}
                    title={`Over ${o.over}: ${o.runs} runs, ${o.wickets} wicket(s)`}
                  />
                </div>
              );
            })}
          </div>
          <div className="mt-1 flex gap-2 px-1">
            {overs.map((o) => (
              <div key={o.over} className="flex-1 text-center font-mono text-[10px] font-bold text-[#555555]">
                OV{o.over}
              </div>
            ))}
          </div>

          {/* Cumulative Run Worm SVG */}
          {overs.length >= 2 && (
            <div className="mt-3 border-t-2 border-[#111111] pt-3">
              <div className="mb-1.5 font-mono text-[10px] font-bold uppercase tracking-widest text-[#111111]">
                Cumulative Run Worm
              </div>
              <svg viewBox="0 0 300 64" className="w-full h-14 bg-[#F4F4F0] border-2 border-[#111111]">
                {(() => {
                  let cum = 0;
                  const pts = overs.map((o, idx) => {
                    cum += o.runs;
                    return { x: 15 + (idx / Math.max(1, overs.length - 1)) * 270, cum, w: o.wickets };
                  });
                  const maxCum = Math.max(10, pts[pts.length - 1].cum);
                  const poly = pts.map((p) => `${p.x},${56 - (p.cum / maxCum) * 44}`).join(" ");
                  return (
                    <>
                      <polyline fill="none" stroke="#111111" strokeWidth="2.5" points={poly} />
                      {pts.map((p, i) => {
                        const y = 56 - (p.cum / maxCum) * 44;
                        return (
                          <circle
                            key={i}
                            cx={p.x}
                            cy={y}
                            r={p.w > 0 ? 4.5 : 3}
                            fill={p.w > 0 ? "#FF3300" : "#008751"}
                            stroke="#111111"
                            strokeWidth="1.2"
                          />
                        );
                      })}
                    </>
                  );
                })()}
              </svg>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
