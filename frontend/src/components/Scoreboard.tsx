"use client";

import { Bell, BellOff, Radio, WifiOff } from "lucide-react";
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
  const recentBalls = balls.slice(-8);
  const strikerStats = sb.batters.find((b) => b.name === sb.current_batter);
  const nonStrikerStats = sb.batters.find((b) => b.name === sb.current_non_striker);
  const bowlerStats = sb.bowlers.find((b) => b.name === sb.current_bowler);

  const isTeamABatting = sb.batting_team === match.team_a;

  const statusBadge = {
    live: { label: "LIVE", cls: "bg-emerald-500/15 text-emerald-300 border-emerald-400/30" },
    connecting: { label: "SYNCING", cls: "bg-amber-500/15 text-amber-300 border-amber-400/30" },
    reconnecting: { label: "REPLAYING", cls: "bg-amber-500/15 text-amber-300 border-amber-400/30" },
    offline: { label: "POLLING", cls: "bg-sky-500/15 text-sky-300 border-sky-400/30" },
  }[wsStatus];

  return (
    <section
      aria-label="Live Scoreboard"
      aria-live="polite"
      className="glass-card relative overflow-hidden rounded-2xl p-4 sm:p-5"
    >
      {/* Top Broadcast Accent Line */}
      <div
        className={`pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r ${
          isTeamABatting ? "from-blue-500 via-sky-400 to-amber-400" : "from-amber-400 via-yellow-300 to-blue-500"
        }`}
      />

      {/* Header Strip */}
      <div className="flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex items-center gap-1.5 rounded-md bg-rose-600 px-2 py-0.5 text-[10px] font-extrabold tracking-widest text-white uppercase shadow-sm shadow-rose-600/40">
            <span className="h-1.5 w-1.5 rounded-full bg-white animate-ping" />
            LIVE
          </span>
          <span className="truncate font-semibold text-slate-200">{match.title}</span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleWicketAlerts}
            aria-label={wicketAlerts ? "Disable wicket alerts" : "Enable wicket alerts"}
            className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:border-sky-400/50 transition focus:outline-none focus:ring-2 focus:ring-sky-400"
          >
            {wicketAlerts ? <Bell className="h-3.5 w-3.5 text-amber-400" /> : <BellOff className="h-3.5 w-3.5 text-slate-400" />}
            <span className="hidden sm:inline">{wicketAlerts ? "Wicket Alerts" : "Alerts"}</span>
          </button>
          <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold tracking-wider ${statusBadge.cls}`}>
            {wsStatus === "offline" ? <WifiOff className="h-3 w-3" /> : <Radio className="h-3 w-3" />}
            {statusBadge.label}
          </span>
        </div>
      </div>

      {/* Hero Score & Team Badges */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div
            className={`flex h-14 w-14 items-center justify-center rounded-2xl text-sm font-black tracking-wider shadow-lg ring-1 ring-white/25 ${
              isTeamABatting
                ? "bg-gradient-to-br from-blue-600 to-cyan-500 text-white shadow-blue-500/25"
                : "bg-gradient-to-br from-amber-500 to-yellow-400 text-slate-950 shadow-amber-500/25"
            }`}
          >
            {sb.batting_team}
          </div>

          <div>
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-slate-400">
              <span className="text-sky-400">Innings {sb.current_innings}</span>
              <span>·</span>
              <span>vs {sb.bowling_team}</span>
            </div>
            <div className="mt-0.5 flex items-baseline gap-3">
              <span className="text-4xl sm:text-5xl font-black tracking-tight text-white tabular-nums">
                {sb.runs}/{sb.wickets}
              </span>
              <span className="font-mono text-base sm:text-lg font-bold text-emerald-400 tabular-nums">
                {sb.overs} <span className="text-xs font-sans font-medium text-slate-400">OV</span>
              </span>
            </div>
          </div>
        </div>

        {/* Telemetry Box */}
        <div className="flex items-center gap-4 rounded-xl border border-white/10 bg-black/40 px-4 py-2.5">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">CRR</div>
            <div className="font-mono text-xl font-bold text-sky-400 tabular-nums">
              {sb.run_rate.toFixed(2)}
            </div>
          </div>
          {sb.target && (
            <div className="border-l border-white/10 pl-4">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Target</div>
              <div className="font-mono text-xl font-bold text-amber-400 tabular-nums">{sb.target}</div>
            </div>
          )}
        </div>
      </div>

      {/* Crease Duel Cards */}
      {(sb.current_batter || sb.current_bowler) && (
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-amber-300 truncate">
                <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-amber-400 align-middle" />
                {sb.current_batter || "—"}*
              </span>
              {strikerStats && (
                <span className="font-mono font-bold text-white tabular-nums">
                  {strikerStats.runs} <span className="text-slate-400 font-normal">({strikerStats.balls})</span>
                </span>
              )}
            </div>
            {sb.current_non_striker && (
              <div className="mt-1 flex items-center justify-between text-[11px] text-slate-400">
                <span className="truncate pl-3">{sb.current_non_striker}</span>
                {nonStrikerStats && (
                  <span className="font-mono tabular-nums">
                    {nonStrikerStats.runs} ({nonStrikerStats.balls})
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-xs">
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Bowler</div>
              <div className="font-bold text-sky-300 truncate">{sb.current_bowler || "—"}</div>
            </div>
            {bowlerStats && (
              <div className="text-right font-mono">
                <div className="font-bold text-white tabular-nums">
                  {bowlerStats.wickets}-{bowlerStats.runs}
                </div>
                <div className="text-[11px] text-slate-400 tabular-nums">({bowlerStats.overs} ov)</div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Recent Deliveries Strip */}
      <div className="mt-3.5 flex items-center gap-1.5 overflow-x-auto pb-0.5" aria-label="Recent deliveries">
        <span className="mr-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-400 shrink-0">
          Spell
        </span>
        {recentBalls.length === 0 ? (
          <span className="text-xs text-slate-400">Waiting for first delivery...</span>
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
              ? "bg-rose-600 text-white shadow-sm shadow-rose-500/40"
              : b.runs_off_bat === 6
              ? "bg-gradient-to-br from-amber-400 to-yellow-300 text-slate-950 font-black shadow-sm shadow-amber-400/30"
              : b.runs_off_bat === 4
              ? "bg-sky-400 text-slate-950 font-extrabold"
              : "bg-white/10 text-slate-200 border border-white/10";
            return (
              <span
                key={b.seq}
                className={`inline-flex h-7 min-w-[1.9rem] items-center justify-center rounded-lg px-2 font-mono text-xs font-bold tabular-nums shrink-0 ${pillCls}`}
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
