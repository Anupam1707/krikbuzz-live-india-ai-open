"use client";

import { MatchData } from "@/lib/types";

export default function ScorecardTab({ match }: { match: MatchData }) {
  const { batters, bowlers } = match.scoreboard;

  return (
    <div className="space-y-4">
      {/* Batting Table */}
      <div className="overflow-hidden rounded-xl border border-emerald-900/60 bg-pitch-900/50">
        <div className="border-b border-emerald-900/60 bg-black/30 px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-emerald-300">
          Batting Scorecard
        </div>
        {batters.length === 0 ? (
          <p className="p-4 text-xs text-emerald-300/70">No batting records yet.</p>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="border-b border-emerald-900/40 text-[11px] text-emerald-400/70">
              <tr>
                <th className="px-3.5 py-2">Batter</th>
                <th className="px-2 py-2 text-right">R</th>
                <th className="px-2 py-2 text-right">B</th>
                <th className="px-2 py-2 text-right">4s</th>
                <th className="px-2 py-2 text-right">6s</th>
                <th className="px-3.5 py-2 text-right">SR</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-emerald-900/40">
              {batters.map((b) => {
                const sr = b.balls > 0 ? ((b.runs / b.balls) * 100).toFixed(1) : "0.0";
                return (
                  <tr key={b.name} className="hover:bg-black/20">
                    <td className="px-3.5 py-2 font-semibold text-white">
                      {b.name} {!b.out && <span className="ml-1 text-[10px] text-emerald-400">*</span>}
                    </td>
                    <td className="px-2 py-2 text-right font-bold text-emerald-300 tabular-nums">{b.runs}</td>
                    <td className="px-2 py-2 text-right text-emerald-200/80 tabular-nums">{b.balls}</td>
                    <td className="px-2 py-2 text-right text-sky-300 tabular-nums">{b.fours}</td>
                    <td className="px-2 py-2 text-right text-yellow-300 tabular-nums">{b.sixes}</td>
                    <td className="px-3.5 py-2 text-right font-mono text-emerald-200/80 tabular-nums">{sr}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Bowling Table */}
      <div className="overflow-hidden rounded-xl border border-emerald-900/60 bg-pitch-900/50">
        <div className="border-b border-emerald-900/60 bg-black/30 px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-emerald-300">
          Bowling Figures
        </div>
        {bowlers.length === 0 ? (
          <p className="p-4 text-xs text-emerald-300/70">No bowling records yet.</p>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="border-b border-emerald-900/40 text-[11px] text-emerald-400/70">
              <tr>
                <th className="px-3.5 py-2">Bowler</th>
                <th className="px-2 py-2 text-right">O</th>
                <th className="px-2 py-2 text-right">R</th>
                <th className="px-2 py-2 text-right">W</th>
                <th className="px-3.5 py-2 text-right">ECO</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-emerald-900/40">
              {bowlers.map((bw) => {
                const parts = bw.overs.split(".");
                const totalBalls = Number(parts[0]) * 6 + Number(parts[1] || 0);
                const eco = totalBalls > 0 ? ((bw.runs * 6) / totalBalls).toFixed(2) : "0.00";
                return (
                  <tr key={bw.name} className="hover:bg-black/20">
                    <td className="px-3.5 py-2 font-semibold text-white">{bw.name}</td>
                    <td className="px-2 py-2 text-right text-emerald-200/80 tabular-nums">{bw.overs}</td>
                    <td className="px-2 py-2 text-right text-emerald-200/80 tabular-nums">{bw.runs}</td>
                    <td className="px-2 py-2 text-right font-bold text-rose-400 tabular-nums">{bw.wickets}</td>
                    <td className="px-3.5 py-2 text-right font-mono text-emerald-200/80 tabular-nums">{eco}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
