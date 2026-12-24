"use client";

import { Ball, MatchData } from "@/lib/types";

interface CricketGroundProps {
  match: MatchData;
  balls: Ball[];
}

function getShotCoords(ball: Ball): { x2: number; y2: number; color: string; label: string } {
  const cx = 180;
  const cy = 96;
  const angle = ((ball.seq * 67 + ball.runs_off_bat * 41) % 360) * (Math.PI / 180);
  const radius =
    ball.runs_off_bat === 6
      ? 84
      : ball.runs_off_bat === 4
      ? 76
      : ball.total_runs >= 2
      ? 48
      : ball.total_runs === 1
      ? 33
      : 16;

  const x2 = cx + Math.cos(angle) * radius;
  const y2 = cy + Math.sin(angle) * radius * 0.72;

  if (ball.is_wicket) return { x2: cx + 10, y2: cy - 18, color: "#FF3300", label: "GILLI UD GAYI! WICKET!" };
  if (ball.runs_off_bat === 6) return { x2, y2, color: "#FFCC00", label: "CHHAKKA! MAXIMUM 6!" };
  if (ball.runs_off_bat === 4) return { x2, y2, color: "#FFFFFF", label: "CHAUKA! CRACKING 4!" };
  return { x2, y2, color: "#111111", label: "" };
}

export default function CricketGround({ match, balls }: CricketGroundProps) {
  const sb = match.scoreboard;
  const recentShots = balls.slice(-10);
  const lastBall = balls[balls.length - 1];
  const lastShot = lastBall ? getShotCoords(lastBall) : null;

  return (
    <section aria-label="Live Cricket Ground and Wagon Wheel" className="brutal-card relative p-3.5">
      <div className="mb-2 flex items-center justify-between border-b-2 border-[#111111] pb-1.5 font-mono text-[10px] font-bold uppercase tracking-widest text-[#111111]">
        <span>Sunlit Turf · Wagon Wheel</span>
        <span className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 border border-[#111111] bg-[#FFCC00]" />6</span>
          <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 border border-[#111111] bg-white" />4</span>
          <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 bg-[#111111]" />1–3</span>
          <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 bg-[#FF3300]" />W</span>
        </span>
      </div>

      <div className="relative mx-auto max-w-lg bg-[#EAEAE2] border-2 border-[#111111] p-2">
        <svg viewBox="0 0 360 198" className="w-full h-auto" role="img" aria-label="Cricket stadium wagon wheel">
          {/* Sun-bleached Turf */}
          <ellipse cx="180" cy="99" rx="162" ry="86" fill="#008751" stroke="#111111" strokeWidth="2.5" />
          {/* Boundary Chalk Rope */}
          <ellipse cx="180" cy="99" rx="146" ry="76" fill="none" stroke="#F4F4F0" strokeWidth="2" strokeDasharray="6 4" />
          {/* 30-yard Inner Circle */}
          <ellipse cx="180" cy="99" rx="74" ry="42" fill="none" stroke="#F4F4F0" strokeOpacity="0.6" strokeWidth="1.2" strokeDasharray="3 3" />

          {/* Distance Stamps */}
          <text x="180" y="20" textAnchor="middle" fill="#F4F4F0" fontSize="7.5" fontWeight="700" fontFamily="monospace">72M</text>
          <text x="180" y="186" textAnchor="middle" fill="#F4F4F0" fontSize="7.5" fontWeight="700" fontFamily="monospace">68M</text>

          {/* 22-yard Clay Pitch */}
          <rect x="167" y="70" width="26" height="58" fill="#E6D5B8" stroke="#111111" strokeWidth="1.5" />
          <line x1="164" y1="79" x2="196" y2="79" stroke="#111111" strokeWidth="1.2" />
          <line x1="164" y1="119" x2="196" y2="119" stroke="#111111" strokeWidth="1.2" />
          <rect x="177" y="74" width="6" height="2.5" fill="#FF3300" />
          <rect x="177" y="121.5" width="6" height="2.5" fill="#FF3300" />

          {/* Shot Trajectories */}
          {recentShots.map((b, idx) => {
            const { x2, y2, color } = getShotCoords(b);
            const isLatest = idx === recentShots.length - 1;
            if (b.total_runs === 0 && !b.is_wicket) return null;
            return (
              <g key={b.seq} opacity={isLatest ? 1 : 0.45}>
                <line
                  x1="180"
                  y1="80"
                  x2={x2}
                  y2={y2}
                  stroke={color}
                  strokeWidth={isLatest ? 3 : 1.5}
                />
                <circle cx={x2} cy={y2} r={isLatest ? 4.5 : 2.2} fill={color} stroke="#111111" strokeWidth="1" />
              </g>
            );
          })}

          {/* Players */}
          <rect x="130" y="54" width="100" height="13" fill="#111111" />
          <text x="180" y="63" textAnchor="middle" fill="#FFCC00" fontSize="8" fontWeight="700" fontFamily="monospace">
            {sb.current_batter || "STRIKER"}*
          </text>
          <rect x="135" y="128" width="90" height="13" fill="#F4F4F0" stroke="#111111" strokeWidth="1" />
          <text x="180" y="137" textAnchor="middle" fill="#111111" fontSize="7.5" fontWeight="700" fontFamily="monospace">
            {sb.current_bowler || "BOWLER"}
          </text>
        </svg>

        {lastShot && lastShot.label && (
          <div
            key={lastBall?.seq}
            className={`absolute top-3 left-1/2 -translate-x-1/2 border-2 border-[#111111] px-3 py-0.5 font-mono text-[10px] font-bold uppercase tracking-widest shadow-[3px_3px_0px_#111111] ${
              lastBall?.is_wicket
                ? "bg-[#FF3300] text-white"
                : lastBall?.runs_off_bat === 6
                ? "bg-[#FFCC00] text-[#111111]"
                : "bg-white text-[#111111]"
            }`}
          >
            {lastShot.label}
          </div>
        )}
      </div>
    </section>
  );
}
