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
  const recentBalls = balls.slice(-8);
  const strikerStats = sb.batters.find((b) => b.name === sb.current_batter);
  const nonStrikerStats = sb.batters.find((b) => b.name === sb.current_non_striker);
  const bowlerStats = sb.bowlers.find((b) => b.name === sb.current_bowler);

  const statusBadge = {
    live: { label: "LIVE", cls: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40" },
    connecting: { label: "SYNCING", cls: "bg-amber-500/20 text-amber-300 border-amber-500/40" },
    reconnecting: { label: "REPLAYING", cls: "bg-amber-500/20 text-amber-300 border-amber-500/40" },
    offline: { label: "POLLING", cls: "bg-sky-500/20 text-sky-300 border-sky-500/40" },
  }[wsStatus];

  return (
    <section
      aria-label="Live Scoreboard"
      aria-live="polite"
      className="relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-[#0c1a24] via-[#09151d] to-[#061014] p-4 sm:p-5 shadow-2xl backdrop-blur-md"
    >
      {/* Top Broadcast Strip */}
      <div className="flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex items-center gap-1.5 rounded-md bg-rose-600/90 px-2 py-0.5 text-[10px] font-black tracking-widest text-white uppercase">
            <span className="h-1.5 w-1.5 rounded-full bg-white animate-ping" />
            Match Centre
          </span>
          <span className="truncate font-semibold text-slate-200">{match.title}</span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleWicketAlerts}
            aria-label={wicketAlerts ? "Disable wicket alerts" : "Enable wicket alerts"}
            className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:border-emerald-400/60 focus:outline-none focus:ring-2 focus:ring-emerald-400"
          >
            {wicketAlerts ? <Bell className="h-3.5 w-3.5 text-emerald-400" /> : <BellOff className="h-3.5 w-3.5 text-slate-400" />}
            <span className="hidden sm:inline">{wicketAlerts ? "Alerts On" : "Alerts"}</span>
          </button>
          <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold tracking-wider ${statusBadge.cls}`}>
            {wsStatus === "offline" ? <WifiOff className="h-3 w-3" /> : <Wifi className="h-3 w-3" />}
            {statusBadge.label}
          </span>
        </div>
      </div>

      {/* Main Team & Score Banner */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 text-sm font-black tracking-wider text-white shadow-lg ring-1 ring-white/20">
            {sb.batting_team}
          </div>
          <div>
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <span>Innings {sb.current_innings}</span>
              <span>·</span>
              <span>vs {sb.bowling_team}</span>
            </div>
            <div className="mt-0.5 flex items-baseline gap-2.5">
              <span className="text-4xl sm:text-5xl font-black tracking-tight text-white tabular-nums">
                {sb.runs}/{sb.wickets}
              </span>
              <span className="text-base sm:text-lg font-semibold text-emerald-400 tabular-nums">
                ({sb.overs} ov)
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-xl border border-white/10 bg-black/30 px-4 py-2.5">
          <div className="text-right">
            <div className="text-[10px] uppercase tracking-wider text-slate-400">CRR</div>
            <div className="text-xl font-extrabold text-emerald-400 tabular-nums">
              {sb.run_rate.toFixed(2)}
            </div>
          </div>
          {sb.target && (
            <div className="border-l border-white/10 pl-4 text-right">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">Target</div>
              <div className="text-xl font-extrabold text-amber-300 tabular-nums">{sb.target}</div>
            </div>
          )}
        </div>
      </div>

      {/* Crease Batters & Bowler HUD */}
      {(sb.current_batter || sb.current_bowler) && (
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div className="rounded-xl border border-white/10 bg-black/35 px-3.5 py-2.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-yellow-300 truncate">🏏 {sb.current_batter || "—"}*</span>
              {strikerStats && (
                <span className="font-mono font-bold text-white tabular-nums">
                  {strikerStats.runs} <span className="text-slate-400 font-normal">({strikerStats.balls})</span>
                </span>
              )}
            </div>
            {sb.current_non_striker && (
              <div className="mt-1 flex items-center justify-between text-[11px] text-slate-300/80">
                <span className="truncate">{sb.current_non_striker}</span>
                {nonStrikerStats && (
                  <span className="font-mono tabular-nums">
                    {nonStrikerStats.runs} ({nonStrikerStats.balls})
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between rounded-xl border border-white/10 bg-black/35 px-3.5 py-2.5 text-xs">
            <div>
              <div className="text-[10px] uppercase tracking-wider text-slate-400">Bowling</div>
              <div className="font-bold text-sky-300 truncate">⚡ {sb.current_bowler || "—"}</div>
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
        <span className="mr-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 shrink-0">
          This Spell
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
              ? "bg-rose-600 text-white ring-1 ring-rose-400/50"
              : b.runs_off_bat === 6
              ? "bg-yellow-400 text-black font-black"
              : b.runs_off_bat === 4
              ? "bg-sky-400 text-black font-extrabold"
              : "bg-white/10 text-slate-100";
            return (
              <span
                key={b.seq}
                className={`inline-flex h-7 min-w-[1.85rem] items-center justify-center rounded-full px-2 text-xs font-bold tabular-nums shrink-0 transition-transform ${pillCls}`}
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
