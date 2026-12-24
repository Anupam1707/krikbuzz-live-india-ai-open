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
          <div key={i} className="brutal-card h-20 animate-pulse" />
        ))}
      </div>
    );
  }

  if (balls.length === 0) {
    return (
      <div className="brutal-card p-6 text-center font-mono text-xs uppercase text-[#555555]">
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
          ? "bg-[#FF3300] text-white"
          : b.runs_off_bat === 6
          ? "bg-[#FFCC00] text-[#111111]"
          : b.runs_off_bat === 4
          ? "bg-[#008751] text-white"
          : "bg-[#EAEAE2] text-[#111111]";

        const rowAccent = b.is_wicket
          ? "border-l-[6px] border-l-[#FF3300]"
          : b.runs_off_bat === 6
          ? "border-l-[6px] border-l-[#FFCC00]"
          : b.runs_off_bat === 4
          ? "border-l-[6px] border-l-[#008751]"
          : "";

        return (
          <li key={b.seq} className={`brutal-card flex items-start gap-3.5 p-3.5 ${rowAccent}`}>
            <div className="flex flex-col items-center gap-1 shrink-0">
              <span className="font-mono text-[11px] font-bold text-[#555555]">
                {b.over_num - 1}.{b.ball_in_over}
              </span>
              <span
                className={`inline-flex h-8 w-8 items-center justify-center border-2 border-[#111111] font-mono text-xs font-bold tabular-nums ${badgeCls}`}
              >
                {badge}
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-mono font-bold uppercase text-[#111111] truncate">
                  {b.bowler} → {b.batter}
                </span>
                <span className="font-mono text-[10px] font-bold text-[#777777]">#{b.seq}</span>
              </div>
              <p className="font-editorial mt-1 text-base italic leading-snug text-[#222222]">
                &ldquo;{b.commentary || "Delivery bowled."}&rdquo;
              </p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
