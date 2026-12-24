"use client";

import { MatchData } from "@/lib/types";

export default function ScorecardTab({ match }: { match: MatchData }) {
  const { batters, bowlers } = match.scoreboard;

  return (
    <div className="space-y-4">
      <div className="brutal-card overflow-hidden">
        <div className="border-b-2 border-[#111111] bg-[#FFCC00] px-4 py-2 font-mono text-xs font-bold uppercase tracking-widest text-[#111111]">
          Batting Ledger
        </div>
        {batters.length === 0 ? (
          <p className="p-4 font-mono text-xs text-[#555555]">No batting records yet.</p>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="border-b-2 border-[#111111] bg-[#EAEAE2] font-mono text-[11px] uppercase text-[#111111]">
              <tr>
                <th className="px-4 py-2">Batter</th>
                <th className="px-2 py-2 text-right">R</th>
                <th className="px-2 py-2 text-right">B</th>
                <th className="px-2 py-2 text-right">4s</th>
                <th className="px-2 py-2 text-right">6s</th>
                <th className="px-4 py-2 text-right">SR</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D3D3C9]">
              {batters.map((b) => {
                const sr = b.balls > 0 ? ((b.runs / b.balls) * 100).toFixed(1) : "0.0";
                return (
                  <tr key={b.name} className="hover:bg-[#F4F4F0]">
                    <td className="px-4 py-2.5 font-bold text-[#111111]">
                      {b.name} {!b.out && <span className="ml-1 text-[#FF3300]">*</span>}
                    </td>
                    <td className="px-2 py-2.5 text-right font-mono font-bold text-[#111111] tabular-nums">{b.runs}</td>
                    <td className="px-2 py-2.5 text-right font-mono text-[#555555] tabular-nums">{b.balls}</td>
                    <td className="px-2 py-2.5 text-right font-mono font-bold text-[#008751] tabular-nums">{b.fours}</td>
                    <td className="px-2 py-2.5 text-right font-mono font-bold text-[#FF3300] tabular-nums">{b.sixes}</td>
                    <td className="px-4 py-2.5 text-right font-mono text-[#555555] tabular-nums">{sr}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      <div className="brutal-card overflow-hidden">
        <div className="border-b-2 border-[#111111] bg-[#111111] px-4 py-2 font-mono text-xs font-bold uppercase tracking-widest text-white">
          Bowling Figures
        </div>
        {bowlers.length === 0 ? (
          <p className="p-4 font-mono text-xs text-[#555555]">No bowling records yet.</p>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="border-b-2 border-[#111111] bg-[#EAEAE2] font-mono text-[11px] uppercase text-[#111111]">
              <tr>
                <th className="px-4 py-2">Bowler</th>
                <th className="px-2 py-2 text-right">O</th>
                <th className="px-2 py-2 text-right">R</th>
                <th className="px-2 py-2 text-right">W</th>
                <th className="px-4 py-2 text-right">ECO</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D3D3C9]">
              {bowlers.map((bw) => {
                const parts = bw.overs.split(".");
                const totalBalls = Number(parts[0]) * 6 + Number(parts[1] || 0);
                const eco = totalBalls > 0 ? ((bw.runs * 6) / totalBalls).toFixed(2) : "0.00";
                return (
                  <tr key={bw.name} className="hover:bg-[#F4F4F0]">
                    <td className="px-4 py-2.5 font-bold text-[#111111]">{bw.name}</td>
                    <td className="px-2 py-2.5 text-right font-mono text-[#555555] tabular-nums">{bw.overs}</td>
                    <td className="px-2 py-2.5 text-right font-mono text-[#555555] tabular-nums">{bw.runs}</td>
                    <td className="px-2 py-2.5 text-right font-mono font-bold text-[#FF3300] tabular-nums">{bw.wickets}</td>
                    <td className="px-4 py-2.5 text-right font-mono text-[#555555] tabular-nums">{eco}</td>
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
