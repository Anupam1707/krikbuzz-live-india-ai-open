"use client";

import { Ball } from "@/lib/types";

interface BallFeedProps {
  balls: Ball[];
  loading: boolean;
}

export default function BallFeed({ balls, loading }: BallFeedProps) {
  if (loading) {
    return (
      <div className="space-y-3" aria-busy="true" aria-label="Loading ball feed">
        {[1, 2, 3].map((i) => (
          <div key={i} className="glass-card h-20 animate-pulse rounded-xl" />
        ))}
      </div>
    );
  }

  if (balls.length === 0) {
    return (
      <div className="glass-card rounded-xl p-6 text-center text-sm text-slate-400">
        No deliveries bowled yet. The live simulator will bowl shortly.
      </div>
    );
  }

  const reversed = [...balls].reverse();

  return (
    <ul className="space-y-2.5" aria-label="Ball by ball commentary">
      {reversed.map((b) => {
        const badge = b.is_wicket
          ? "W"
          : b.extra_type === "wide"
          ? `${b.total_runs}wd`
          : b.extra_type === "noball"
          ? `${b.total_runs}nb`
          : `${b.total_runs}`;

        const badgeCls = b.is_wicket
          ? "bg-rose-600 text-white shadow-sm shadow-rose-500/40"
          : b.runs_off_bat === 6
          ? "bg-gradient-to-br from-amber-400 to-yellow-300 text-slate-950 font-black"
          : b.runs_off_bat === 4
          ? "bg-sky-400 text-slate-950 font-extrabold"
          : "bg-white/10 text-slate-200 border border-white/10";

        const accentCls = b.is_wicket
          ? "border-l-4 border-l-rose-500"
          : b.runs_off_bat === 6
          ? "border-l-4 border-l-amber-400"
          : b.runs_off_bat === 4
          ? "border-l-4 border-l-sky-400"
          : "";

        return (
          <li key={b.seq} className={`glass-card flex items-start gap-3.5 rounded-xl p-3.5 ${accentCls}`}>
            <div className="flex flex-col items-center gap-1 shrink-0">
              <span className="text-[11px] font-mono text-slate-400">
                {b.over_num - 1}.{b.ball_in_over}
              </span>
              <span
                className={`inline-flex h-8 w-8 items-center justify-center rounded-lg font-mono text-xs font-bold tabular-nums ${badgeCls}`}
              >
                {badge}
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-bold text-slate-100 truncate">
                  {b.bowler} <span className="font-normal text-slate-400">to</span> {b.batter}
                </span>
                <span className="text-[10px] font-mono text-slate-500">#{b.seq}</span>
              </div>
              <p className="mt-1 text-sm leading-relaxed text-slate-300">
                {b.commentary || "Delivery bowled."}
              </p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
