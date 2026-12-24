"use client";

import { MatchData } from "@/lib/types";

export default function ScorecardTab({ match }: { match: MatchData }) {
  const { batters, bowlers } = match.scoreboard;

  return (
    <div className="space-y-4">
      <div className="glass-card overflow-hidden rounded-xl">
        <div className="border-b border-white/10 bg-white/[0.03] px-4 py-2.5 text-xs font-bold uppercase tracking-widest text-sky-400">
          Batting Scorecard
        </div>
        {batters.length === 0 ? (
          <p className="p-4 text-xs text-slate-400">No batting records yet.</p>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="border-b border-white/10 text-[11px] text-slate-400">
              <tr>
                <th className="px-4 py-2">Batter</th>
                <th className="px-2 py-2 text-right">R</th>
                <th className="px-2 py-2 text-right">B</th>
                <th className="px-2 py-2 text-right">4s</th>
                <th className="px-2 py-2 text-right">6s</th>
                <th className="px-4 py-2 text-right">SR</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {batters.map((b) => {
                const sr = b.balls > 0 ? ((b.runs / b.balls) * 100).toFixed(1) : "0.0";
                return (
                  <tr key={b.name} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-2.5 font-semibold text-white">
                      {b.name} {!b.out && <span className="ml-1 text-[10px] text-amber-400">*</span>}
                    </td>
                    <td className="px-2 py-2.5 text-right font-mono font-bold text-white tabular-nums">{b.runs}</td>
                    <td className="px-2 py-2.5 text-right font-mono text-slate-300 tabular-nums">{b.balls}</td>
                    <td className="px-2 py-2.5 text-right font-mono text-sky-400 tabular-nums">{b.fours}</td>
                    <td className="px-2 py-2.5 text-right font-mono text-amber-400 tabular-nums">{b.sixes}</td>
                    <td className="px-4 py-2.5 text-right font-mono text-slate-400 tabular-nums">{sr}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      <div className="glass-card overflow-hidden rounded-xl">
        <div className="border-b border-white/10 bg-white/[0.03] px-4 py-2.5 text-xs font-bold uppercase tracking-widest text-amber-400">
          Bowling Figures
        </div>
        {bowlers.length === 0 ? (
          <p className="p-4 text-xs text-slate-400">No bowling records yet.</p>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="border-b border-white/10 text-[11px] text-slate-400">
              <tr>
                <th className="px-4 py-2">Bowler</th>
                <th className="px-2 py-2 text-right">O</th>
                <th className="px-2 py-2 text-right">R</th>
                <th className="px-2 py-2 text-right">W</th>
                <th className="px-4 py-2 text-right">ECO</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {bowlers.map((bw) => {
                const parts = bw.overs.split(".");
                const totalBalls = Number(parts[0]) * 6 + Number(parts[1] || 0);
                const eco = totalBalls > 0 ? ((bw.runs * 6) / totalBalls).toFixed(2) : "0.00";
                return (
                  <tr key={bw.name} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-2.5 font-semibold text-white">{bw.name}</td>
                    <td className="px-2 py-2.5 text-right font-mono text-slate-300 tabular-nums">{bw.overs}</td>
                    <td className="px-2 py-2.5 text-right font-mono text-slate-300 tabular-nums">{bw.runs}</td>
                    <td className="px-2 py-2.5 text-right font-mono font-bold text-rose-400 tabular-nums">{bw.wickets}</td>
                    <td className="px-4 py-2.5 text-right font-mono text-slate-400 tabular-nums">{eco}</td>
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
