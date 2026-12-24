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
    <section
      aria-label="Live Match Insights"
      className="rounded-2xl border border-emerald-900/60 bg-pitch-900/40 p-3.5 space-y-3"
    >
      {/* Win Probability Bar */}
      <div>
        <div className="flex items-center justify-between text-[11px] font-bold">
          <span className="text-emerald-300">
            {match.team_a} {probA.toFixed(0)}%
          </span>
          <span className="text-[10px] uppercase tracking-wider text-emerald-400/70">
            Win Probability
          </span>
          <span className="text-amber-300">
            {probB.toFixed(0)}% {match.team_b}
          </span>
        </div>
        <div
          className="mt-1.5 flex h-2 w-full overflow-hidden rounded-full bg-amber-500/30"
          role="progressbar"
          aria-valuenow={Math.round(probA)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full bg-emerald-500 transition-all duration-500"
            style={{ width: `${probA}%` }}
          />
        </div>
      </div>

      {/* Partnership, Target & Pressure Strip */}
      <div className="grid grid-cols-3 gap-2 text-center text-xs">
        <div className="rounded-xl bg-black/30 px-2 py-1.5">
          <div className="text-[10px] text-emerald-400/70">Partnership</div>
          <div className="font-bold text-white tabular-nums">
            {sb.partnership ? `${sb.partnership.runs} (${sb.partnership.balls})` : "0 (0)"}
          </div>
        </div>
        <div className="rounded-xl bg-black/30 px-2 py-1.5">
          <div className="text-[10px] text-emerald-400/70">
            {sb.target ? `Target ${sb.target}` : "Pace"}
          </div>
          <div className="font-bold text-emerald-300 tabular-nums">
            {sb.target ? `RRR ${sb.required_run_rate?.toFixed(2)}` : `${sb.run_rate.toFixed(2)} RPO`}
          </div>
        </div>
        <div className="rounded-xl bg-black/30 px-2 py-1.5">
          <div className="flex items-center justify-center gap-1 text-[10px] text-emerald-400/70">
            <Flame className="h-3 w-3 text-amber-400" /> Pressure
          </div>
          <div
            className={`font-bold tabular-nums ${
              pressure >= 65 ? "text-rose-400" : pressure >= 40 ? "text-amber-300" : "text-emerald-300"
            }`}
          >
            {pressure}/100
          </div>
        </div>
      </div>

      {/* Over-by-Over Manhattan Chart */}
      {overs.length > 0 && (
        <div>
          <div className="mb-1.5 flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-emerald-400/70">
            <Activity className="h-3 w-3" />
            <span>Manhattan (Runs / Over)</span>
          </div>
          <div className="flex items-end gap-2 h-16 pt-2">
            {overs.map((o) => {
              const heightPct = Math.max(12, Math.round((o.runs / maxRuns) * 100));
              return (
                <div key={o.over} className="flex flex-1 flex-col items-center gap-1 h-full justify-end">
                  <span className="text-[10px] font-mono text-emerald-200 leading-none">
                    {o.runs}
                    {o.wickets > 0 ? <span className="text-rose-400">·{o.wickets}W</span> : ""}
                  </span>
                  <div
                    className={`w-full max-w-[2.25rem] rounded-t-md transition-all duration-500 ${
                      o.wickets > 0 ? "bg-rose-500/80" : o.runs >= 11 ? "bg-emerald-400" : "bg-emerald-600/80"
                    }`}
                    style={{ height: `${heightPct}%` }}
                    title={`Over ${o.over}: ${o.runs} runs, ${o.wickets} wicket(s)`}
                  />
                  <span className="text-[10px] text-emerald-400/70 leading-none">Ov {o.over}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
