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
          <div key={i} className="h-20 animate-pulse rounded-xl bg-pitch-900/70" />
        ))}
      </div>
    );
  }

  if (balls.length === 0) {
    return (
      <div className="rounded-xl border border-emerald-900/60 bg-pitch-900/40 p-6 text-center text-sm text-emerald-300/70">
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
          ? "bg-rose-600 text-white"
          : b.runs_off_bat >= 4
          ? "bg-emerald-500 text-black"
          : "bg-pitch-800 text-emerald-200";

        return (
          <li
            key={b.seq}
            className="flex items-start gap-3 rounded-xl border border-emerald-900/60 bg-pitch-900/50 p-3"
          >
            <div className="flex flex-col items-center gap-1 shrink-0">
              <span className="text-[11px] font-mono text-emerald-400/80">
                {b.over_num - 1}.{b.ball_in_over}
              </span>
              <span
                className={`inline-flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold tabular-nums ${badgeCls}`}
              >
                {badge}
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2 text-xs text-emerald-300/80">
                <span className="font-semibold text-emerald-100 truncate">
                  {b.bowler} to {b.batter}
                </span>
                <span className="text-[10px] font-mono text-emerald-500/70">#{b.seq}</span>
              </div>
              <p className="mt-1 text-sm leading-relaxed text-emerald-50/90">
                {b.commentary || "Delivery bowled."}
              </p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
