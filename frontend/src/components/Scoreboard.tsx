"use client";

import { Bell, BellOff, Wifi, WifiOff } from "lucide-react";
import { Ball, MatchData } from "@/lib/types";
import { WsStatus } from "@/lib/ws";

interface ScoreboardProps {
  match: MatchData;
  balls: Ball[];
  wsStatus: WsStatus;
  wicketAlerts: boolean;
  onToggleWicketAlerts: () => void;
}

export default function Scoreboard({
  match,
  balls,
  wsStatus,
  wicketAlerts,
  onToggleWicketAlerts,
}: ScoreboardProps) {
  const sb = match.scoreboard;
  const recentBalls = balls.slice(-6);
  const strikerStats = sb.batters.find((b) => b.name === sb.current_batter);
  const nonStrikerStats = sb.batters.find((b) => b.name === sb.current_non_striker);
  const bowlerStats = sb.bowlers.find((b) => b.name === sb.current_bowler);

  const statusBadge = {
    live: { label: "LIVE", cls: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40" },
    connecting: { label: "CONNECTING", cls: "bg-amber-500/20 text-amber-300 border-amber-500/40" },
    reconnecting: { label: "CATCHING UP", cls: "bg-amber-500/20 text-amber-300 border-amber-500/40" },
    offline: { label: "OFFLINE", cls: "bg-rose-500/20 text-rose-300 border-rose-500/40" },
  }[wsStatus];

  return (
    <section
      aria-label="Live Scoreboard"
      aria-live="polite"
      className="rounded-2xl border border-emerald-800/60 bg-gradient-to-br from-pitch-900 to-pitch-950 p-4 shadow-xl"
    >
      <div className="flex items-center justify-between gap-2 text-xs text-emerald-300/80">
        <span className="truncate font-medium">{match.title}</span>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleWicketAlerts}
            aria-label={wicketAlerts ? "Disable wicket alerts" : "Enable wicket alerts"}
            className="inline-flex items-center gap-1 rounded-full border border-emerald-800 bg-pitch-950/70 px-2.5 py-1 text-[11px] font-medium text-emerald-200 hover:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-400"
          >
            {wicketAlerts ? <Bell className="h-3.5 w-3.5 text-emerald-400" /> : <BellOff className="h-3.5 w-3.5 text-emerald-400/60" />}
            <span className="hidden sm:inline">{wicketAlerts ? "Wicket Alerts On" : "Alerts"}</span>
          </button>
          <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusBadge.cls}`}>
            {wsStatus === "offline" ? <WifiOff className="h-3 w-3" /> : <Wifi className="h-3 w-3" />}
            {statusBadge.label}
          </span>
        </div>
      </div>

      <div className="mt-3 flex items-baseline justify-between gap-4">
        <div>
          <div className="text-xs uppercase tracking-wider text-emerald-400/80">
            Innings {sb.current_innings} · {sb.batting_team} vs {sb.bowling_team}
          </div>
          <div className="mt-1 flex items-baseline gap-2.5">
            <span className="text-4xl font-extrabold tracking-tight text-white tabular-nums">
              {sb.runs}/{sb.wickets}
            </span>
            <span className="text-base font-medium text-emerald-300 tabular-nums">
              ({sb.overs} ov)
            </span>
          </div>
        </div>

        <div className="text-right">
          <div className="text-xs text-emerald-300/70">CRR</div>
          <div className="text-xl font-bold text-emerald-400 tabular-nums">
            {sb.run_rate.toFixed(2)}
          </div>
        </div>
      </div>

      {(sb.current_batter || sb.current_bowler) && (
        <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-black/35 px-3 py-2 text-xs text-emerald-100/90">
          <div className="space-y-0.5 truncate">
            <div className="truncate">
              <span className="font-bold text-yellow-300">{sb.current_batter || "—"}*</span>
              {strikerStats && (
                <span className="ml-1.5 font-mono text-[11px] text-emerald-300">
                  {strikerStats.runs}({strikerStats.balls})
                </span>
              )}
            </div>
            {sb.current_non_striker && (
              <div className="truncate text-[11px] text-emerald-200/70">
                {sb.current_non_striker}
                {nonStrikerStats && (
                  <span className="ml-1.5 font-mono">
                    {nonStrikerStats.runs}({nonStrikerStats.balls})
                  </span>
                )}
              </div>
            )}
          </div>
          <div className="flex flex-col justify-center text-right truncate">
            <div className="truncate font-semibold text-sky-300">{sb.current_bowler || "—"}</div>
            {bowlerStats && (
              <div className="font-mono text-[11px] text-emerald-300/80">
                {bowlerStats.wickets}-{bowlerStats.runs} ({bowlerStats.overs} ov)
              </div>
            )}
          </div>
        </div>
      )}

      <div className="mt-3 flex items-center gap-1.5 overflow-x-auto pb-0.5" aria-label="Recent deliveries">
        <span className="mr-1 text-[11px] uppercase tracking-wider text-emerald-400/70 shrink-0">Last 6:</span>
        {recentBalls.length === 0 ? (
          <span className="text-xs text-emerald-300/60">Waiting for first ball...</span>
        ) : (
          recentBalls.map((b) => {
            const label = b.is_wicket
              ? "W"
              : b.extra_type === "wide"
              ? `${b.total_runs}wd`
              : b.extra_type === "noball"
              ? `${b.total_runs}nb`
              : `${b.total_runs}`;
            const pillCls = b.is_wicket
              ? "bg-rose-600 text-white"
              : b.runs_off_bat === 6
              ? "bg-emerald-500 text-black font-bold"
              : b.runs_off_bat === 4
              ? "bg-teal-500/30 text-teal-200 border border-teal-400/50"
              : "bg-pitch-800 text-emerald-100";
            return (
              <span
                key={b.seq}
                className={`inline-flex h-7 min-w-[1.75rem] items-center justify-center rounded-full px-1.5 text-xs font-semibold tabular-nums shrink-0 ${pillCls}`}
              >
                {label}
              </span>
            );
          })
        )}
      </div>
    </section>
  );
}
