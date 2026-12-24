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

  if (ball.is_wicket) return { x2: cx + 10, y2: cy - 18, color: "#f43f5e", label: "GILLI UD GAYI! WICKET!" };
  if (ball.runs_off_bat === 6) return { x2, y2, color: "#facc15", label: "CHHAKKA! MAXIMUM 6!" };
  if (ball.runs_off_bat === 4) return { x2, y2, color: "#38bdf8", label: "CHAUKA! CRACKING 4!" };
  return { x2, y2, color: "#34d399", label: "" };
}

export default function CricketGround({ match, balls }: CricketGroundProps) {
  const sb = match.scoreboard;
  const recentShots = balls.slice(-10);
  const lastBall = balls[balls.length - 1];
  const lastShot = lastBall ? getShotCoords(lastBall) : null;

  return (
    <section
      aria-label="Live Cricket Ground and Wagon Wheel"
      className="glass-card relative overflow-hidden rounded-2xl p-3.5"
    >
      <div className="mb-1.5 flex items-center justify-between text-[10px] uppercase tracking-widest text-slate-400">
        <span className="font-bold text-slate-200">Stadium & Wagon Wheel</span>
        <span className="flex items-center gap-2.5 font-mono">
          <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-yellow-400" />6</span>
          <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-sky-400" />4</span>
          <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-emerald-400" />1–3</span>
          <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-rose-500" />W</span>
        </span>
      </div>

      <div className="relative mx-auto max-w-lg">
        <svg viewBox="0 0 360 198" className="w-full h-auto" role="img" aria-label="Cricket stadium wagon wheel">
          <defs>
            <radialGradient id="stadiumTurf" cx="50%" cy="50%" r="55%">
              <stop offset="0%" stopColor="#0f4c35" stopOpacity="0.95" />
              <stop offset="65%" stopColor="#082f22" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#041812" stopOpacity="1" />
            </radialGradient>
            <radialGradient id="floodlightLeft" cx="15%" cy="15%" r="50%">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="floodlightRight" cx="85%" cy="15%" r="50%">
              <stop offset="0%" stopColor="#facc15" stopOpacity="0.12" />
              <stop offset="100%" stopColor="#facc15" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Outer Stadium & Floodlights */}
          <ellipse cx="180" cy="99" rx="162" ry="86" fill="url(#stadiumTurf)" stroke="rgba(255,255,255,0.14)" strokeWidth="1.5" />
          <ellipse cx="180" cy="99" rx="162" ry="86" fill="url(#floodlightLeft)" />
          <ellipse cx="180" cy="99" rx="162" ry="86" fill="url(#floodlightRight)" />

          {/* Boundary Rope */}
          <ellipse cx="180" cy="99" rx="146" ry="76" fill="none" stroke="#38bdf8" strokeOpacity="0.4" strokeWidth="1.5" strokeDasharray="5 3" />
          {/* 30-yard Circle */}
          <ellipse cx="180" cy="99" rx="74" ry="42" fill="none" stroke="#ffffff" strokeOpacity="0.18" strokeWidth="1" strokeDasharray="3 3" />

          {/* Distance Markers */}
          <text x="180" y="19" textAnchor="middle" fill="rgba(255,255,255,0.35)" fontSize="7" fontFamily="monospace">72m</text>
          <text x="180" y="187" textAnchor="middle" fill="rgba(255,255,255,0.35)" fontSize="7" fontFamily="monospace">68m</text>

          {/* 22-yard Pitch */}
          <rect x="167" y="70" width="26" height="58" rx="3" fill="#c9a977" fillOpacity="0.88" stroke="#fde68a" strokeOpacity="0.35" />
          <line x1="164" y1="79" x2="196" y2="79" stroke="#ffffff" strokeOpacity="0.75" strokeWidth="1" />
          <line x1="164" y1="119" x2="196" y2="119" stroke="#ffffff" strokeOpacity="0.75" strokeWidth="1" />
          <rect x="177" y="74" width="6" height="2" fill="#fef08a" />
          <rect x="177" y="122" width="6" height="2" fill="#fef08a" />

          {/* Shot Trajectories */}
          {recentShots.map((b, idx) => {
            const { x2, y2, color } = getShotCoords(b);
            const isLatest = idx === recentShots.length - 1;
            if (b.total_runs === 0 && !b.is_wicket) return null;
            return (
              <g key={b.seq} opacity={isLatest ? 1 : 0.28}>
                <line
                  x1="180"
                  y1="80"
                  x2={x2}
                  y2={y2}
                  stroke={color}
                  strokeWidth={isLatest ? 2.8 : 1.3}
                  strokeLinecap="round"
                />
                {isLatest && <circle cx={x2} cy={y2} r="7" fill={color} fillOpacity="0.25" />}
                <circle cx={x2} cy={y2} r={isLatest ? 3.8 : 2} fill={color} />
              </g>
            );
          })}

          {/* Crease Players */}
          <text x="180" y="63" textAnchor="middle" fill="#fde047" fontSize="8.5" fontWeight="700">
            {sb.current_batter || "Striker"}*
          </text>
          <text x="180" y="137" textAnchor="middle" fill="#7dd3fc" fontSize="8" fontWeight="600">
            {sb.current_bowler || "Bowler"}
          </text>
        </svg>

        {lastShot && lastShot.label && (
          <div
            key={lastBall?.seq}
            className={`absolute top-2 left-1/2 -translate-x-1/2 rounded-full px-3.5 py-0.5 text-[10px] font-black tracking-widest shadow-lg ${
              lastBall?.is_wicket
                ? "bg-rose-600 text-white"
                : lastBall?.runs_off_bat === 6
                ? "bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950"
                : "bg-sky-400 text-slate-950"
            }`}
          >
            {lastShot.label}
          </div>
        )}
      </div>
    </section>
  );
}
