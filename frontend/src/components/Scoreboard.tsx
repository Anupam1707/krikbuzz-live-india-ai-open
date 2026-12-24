"use client";

import { useState } from "react";
import { Bell, BellOff, Check, Copy, Radio, WifiOff } from "lucide-react";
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
  const [copied, setCopied] = useState(false);
  const strikerStats = sb.batters.find((b) => b.name === sb.current_batter);
  const nonStrikerStats = sb.batters.find((b) => b.name === sb.current_non_striker);
  const bowlerStats = sb.bowlers.find((b) => b.name === sb.current_bowler);

  function copyBroadsheetScore() {
    const top = sb.batters[0];
    const text = `${sb.batting_team} ${sb.runs}/${sb.wickets} (${sb.overs} ov) · CRR ${sb.run_rate.toFixed(2)}${
      top ? ` · Top: ${top.name} ${top.runs}(${top.balls})` : ""
    } — Krikbuzz Live`;
    navigator.clipboard?.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  }

  const statusBadge = {
    live: { label: "LIVE", cls: "bg-[#008751] text-white" },
    connecting: { label: "SYNCING", cls: "bg-[#FFCC00] text-[#111111]" },
    reconnecting: { label: "REPLAY", cls: "bg-[#FFCC00] text-[#111111]" },
    offline: { label: "POLLING", cls: "bg-[#D3D3C9] text-[#111111]" },
  }[wsStatus];

  return (
    <section aria-label="Live Scoreboard" aria-live="polite" className="brutal-card p-4 sm:p-5">
      {/* Broadside Dateline */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#111111] pb-3 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex items-center gap-1.5 bg-[#FF3300] px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-widest text-white">
            <span className="h-1.5 w-1.5 rounded-full bg-white animate-ping" />
            On Air
          </span>
          <span className="truncate font-mono font-bold uppercase text-[#111111]">{match.title}</span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={copyBroadsheetScore}
            aria-label="Copy live score"
            className="brutal-btn inline-flex items-center gap-1 bg-[#F4F4F0] px-2.5 py-1 font-mono text-[10px] font-bold uppercase text-[#111111]"
          >
            {copied ? <Check className="h-3 w-3 text-[#008751]" /> : <Copy className="h-3 w-3" />}
            <span className="hidden sm:inline">{copied ? "Copied" : "Share"}</span>
          </button>
          <button
            type="button"
            onClick={onToggleWicketAlerts}
            aria-label={wicketAlerts ? "Disable wicket alerts" : "Enable wicket alerts"}
            className="brutal-btn inline-flex items-center gap-1 bg-[#F4F4F0] px-2.5 py-1 font-mono text-[10px] font-bold uppercase text-[#111111]"
          >
            {wicketAlerts ? <Bell className="h-3 w-3 text-[#FF3300]" /> : <BellOff className="h-3 w-3" />}
            <span className="hidden sm:inline">{wicketAlerts ? "Alerts On" : "Alerts"}</span>
          </button>
          <span className={`inline-flex items-center gap-1 border-2 border-[#111111] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase ${statusBadge.cls}`}>
            {wsStatus === "offline" ? <WifiOff className="h-3 w-3" /> : <Radio className="h-3 w-3" />}
            {statusBadge.label}
          </span>
        </div>
      </div>

      {/* Massive Editorial Scoreline */}
      <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center border-2 border-[#111111] bg-[#FFCC00] font-display text-base font-extrabold text-[#111111] shadow-[3px_3px_0px_#111111]">
            {sb.batting_team}
          </div>
          <div>
            <div className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#555555]">
              Innings {sb.current_innings} · vs {sb.bowling_team}
            </div>
            <div className="mt-0.5 flex items-baseline gap-3">
              <span className="font-display text-5xl sm:text-6xl font-extrabold tracking-tight text-[#111111] tabular-nums leading-none">
                {sb.runs}/{sb.wickets}
              </span>
              <span className="font-mono text-base sm:text-lg font-bold text-[#008751] tabular-nums">
                ({sb.overs} OV)
              </span>
            </div>
          </div>
        </div>

        {/* Raw Telemetry Stamp */}
        <div className="flex items-center gap-4 border-2 border-[#111111] bg-[#F4F4F0] px-4 py-2">
          <div>
            <div className="font-mono text-[10px] font-bold uppercase text-[#555555]">CRR</div>
            <div className="font-mono text-xl font-bold text-[#111111] tabular-nums">
              {sb.run_rate.toFixed(2)}
            </div>
          </div>
          {sb.target && (
            <div className="border-l-2 border-[#111111] pl-4">
              <div className="font-mono text-[10px] font-bold uppercase text-[#FF3300]">Target</div>
              <div className="font-mono text-xl font-bold text-[#FF3300] tabular-nums">{sb.target}</div>
            </div>
          )}
        </div>
      </div>

      {/* Crease Batters & Bowler Ledger */}
      {(sb.current_batter || sb.current_bowler) && (
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="border-2 border-[#111111] bg-[#F4F4F0] px-3.5 py-2.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-[#111111] truncate">
                <span className="mr-1.5 inline-block h-2 w-2 bg-[#FF3300]" />
                {sb.current_batter || "—"}*
              </span>
              {strikerStats && (
                <span className="font-mono font-bold text-[#111111] tabular-nums">
                  {strikerStats.runs} <span className="text-[#555555] font-normal">({strikerStats.balls})</span>
                </span>
              )}
            </div>
            {sb.current_non_striker && (
              <div className="mt-1 flex items-center justify-between text-[11px] text-[#555555]">
                <span className="truncate pl-3.5">{sb.current_non_striker}</span>
                {nonStrikerStats && (
                  <span className="font-mono tabular-nums">
                    {nonStrikerStats.runs} ({nonStrikerStats.balls})
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between border-2 border-[#111111] bg-[#F4F4F0] px-3.5 py-2.5 text-xs">
            <div>
              <div className="font-mono text-[10px] font-bold uppercase text-[#555555]">Bowling</div>
              <div className="font-bold text-[#111111] truncate">{sb.current_bowler || "—"}</div>
            </div>
            {bowlerStats && (
              <div className="text-right font-mono">
                <div className="font-bold text-[#FF3300] tabular-nums">
                  {bowlerStats.wickets}-{bowlerStats.runs}
                </div>
                <div className="text-[11px] text-[#555555] tabular-nums">({bowlerStats.overs} OV)</div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Recent Deliveries Strip */}
      <div className="mt-4 flex items-center gap-1.5 overflow-x-auto pb-0.5" aria-label="Recent deliveries">
        <span className="mr-1.5 font-mono text-[10px] font-bold uppercase tracking-widest text-[#555555] shrink-0">
          Spell:
        </span>
        {recentBalls.length === 0 ? (
          <span className="font-mono text-xs text-[#555555]">Waiting for first delivery...</span>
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
              ? "bg-[#FF3300] text-white"
              : b.runs_off_bat === 6
              ? "bg-[#FFCC00] text-[#111111]"
              : b.runs_off_bat === 4
              ? "bg-[#008751] text-white"
              : "bg-[#EAEAE2] text-[#111111]";
            return (
              <span
                key={b.seq}
                className={`inline-flex h-7 min-w-[2rem] items-center justify-center border-2 border-[#111111] px-2 font-mono text-xs font-bold tabular-nums shrink-0 ${pillCls}`}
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
