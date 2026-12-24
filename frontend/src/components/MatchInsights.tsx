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
    <section aria-label="Live Match Insights" className="glass-card rounded-2xl p-4 space-y-3.5">
      {/* Win Probability Meter */}
      <div>
        <div className="flex items-center justify-between text-xs font-extrabold">
          <span className="text-sky-400">
            {match.team_a} <span className="font-mono">{probA.toFixed(0)}%</span>
          </span>
          <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
            Win Probability
          </span>
          <span className="text-amber-400">
            <span className="font-mono">{probB.toFixed(0)}%</span> {match.team_b}
          </span>
        </div>
        <div
          className="mt-1.5 flex h-2 w-full overflow-hidden rounded-full bg-amber-400/30"
          role="progressbar"
          aria-valuenow={Math.round(probA)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full bg-gradient-to-r from-blue-500 to-sky-400 transition-all duration-500"
            style={{ width: `${probA}%` }}
          />
        </div>
      </div>

      {/* Telemetry Pills */}
      <div className="grid grid-cols-3 gap-2 text-center text-xs">
        <div className="rounded-xl border border-white/10 bg-white/[0.03] px-2 py-2">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Partnership</div>
          <div className="mt-0.5 font-mono font-bold text-white tabular-nums">
            {sb.partnership ? `${sb.partnership.runs} (${sb.partnership.balls})` : "0 (0)"}
          </div>
        </div>
        <div className="rounded-xl border border-white/10 bg-white/[0.03] px-2 py-2">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            {sb.target ? `Target ${sb.target}` : "Scoring Pace"}
          </div>
          <div className="mt-0.5 font-mono font-bold text-sky-300 tabular-nums">
            {sb.target ? `RRR ${sb.required_run_rate?.toFixed(2)}` : `${sb.run_rate.toFixed(2)} RPO`}
          </div>
        </div>
        <div className="rounded-xl border border-white/10 bg-white/[0.03] px-2 py-2">
          <div className="flex items-center justify-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            <Flame className="h-3 w-3 text-amber-400" /> Pressure
          </div>
          <div
            className={`mt-0.5 font-mono font-bold tabular-nums ${
              pressure >= 65 ? "text-rose-400" : pressure >= 40 ? "text-amber-300" : "text-emerald-400"
            }`}
          >
            {pressure}/100
          </div>
        </div>
      </div>

      {/* Manhattan Chart */}
      {overs.length > 0 && (
        <div>
          <div className="mb-1.5 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-400">
            <Activity className="h-3 w-3 text-sky-400" />
            <span>Manhattan · Runs Per Over</span>
          </div>
          <div className="flex items-end gap-2 h-16 pt-2">
            {overs.map((o) => {
              const heightPct = Math.max(14, Math.round((o.runs / maxRuns) * 100));
              return (
                <div key={o.over} className="flex flex-1 flex-col items-center gap-1 h-full justify-end">
                  <span className="text-[10px] font-mono text-slate-200 leading-none">
                    {o.runs}
                    {o.wickets > 0 ? <span className="text-rose-400">·{o.wickets}W</span> : ""}
                  </span>
                  <div
                    className={`w-full max-w-[2.25rem] rounded-t-md transition-all duration-500 ${
                      o.wickets > 0
                        ? "bg-gradient-to-t from-rose-600 to-rose-400"
                        : o.runs >= 11
                        ? "bg-gradient-to-t from-amber-500 to-yellow-300"
                        : "bg-gradient-to-t from-blue-600 to-sky-400"
                    }`}
                    style={{ height: `${heightPct}%` }}
                    title={`Over ${o.over}: ${o.runs} runs, ${o.wickets} wicket(s)`}
                  />
                  <span className="text-[10px] font-mono text-slate-400 leading-none">Ov {o.over}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
