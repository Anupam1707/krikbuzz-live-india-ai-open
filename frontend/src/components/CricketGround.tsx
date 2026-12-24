"use client";

import { Ball, MatchData } from "@/lib/types";

interface CricketGroundProps {
  match: MatchData;
  balls: Ball[];
}

// Deterministic field angle from ball seq & runs so shots fan out realistically around the ground
function getShotCoords(ball: Ball): { x2: number; y2: number; color: string; label: string } {
  const cx = 160;
  const cy = 92;
  const angle = ((ball.seq * 67 + ball.runs_off_bat * 41) % 360) * (Math.PI / 180);
  const radius =
    ball.runs_off_bat === 6
      ? 78
      : ball.runs_off_bat === 4
      ? 72
      : ball.total_runs >= 2
      ? 46
      : ball.total_runs === 1
      ? 32
      : 16;

  const x2 = cx + Math.cos(angle) * radius;
  const y2 = cy + Math.sin(angle) * radius * 0.72;

  if (ball.is_wicket) return { x2: cx + 10, y2: cy - 18, color: "#f43f5e", label: "WICKET!" };
  if (ball.runs_off_bat === 6) return { x2, y2, color: "#facc15", label: "MAXIMUM SIX!" };
  if (ball.runs_off_bat === 4) return { x2, y2, color: "#38bdf8", label: "CRACKING FOUR!" };
  return { x2, y2, color: "#34d399", label: "" };
}

export default function CricketGround({ match, balls }: CricketGroundProps) {
  const sb = match.scoreboard;
  const recentShots = balls.slice(-8);
  const lastBall = balls[balls.length - 1];
  const lastShot = lastBall ? getShotCoords(lastBall) : null;

  return (
    <section
      aria-label="Live Cricket Ground and Wagon Wheel"
      className="relative overflow-hidden rounded-2xl border border-emerald-800/60 bg-gradient-to-b from-[#082218] via-[#061811] to-[#04100b] p-3 shadow-xl"
    >
      <div className="mb-1 flex items-center justify-between text-[10px] uppercase tracking-wider text-emerald-300/75">
        <span className="font-semibold">Live Pitch & Wagon Wheel</span>
        <span className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-yellow-400" />6</span>
          <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-sky-400" />4</span>
          <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-emerald-400" />1-3</span>
          <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-rose-500" />W</span>
        </span>
      </div>

      <div className="relative mx-auto max-w-md">
        <svg viewBox="0 0 320 190" className="w-full h-auto" role="img" aria-label="Cricket stadium wagon wheel">
          <defs>
            <radialGradient id="turfGrad" cx="50%" cy="50%" r="55%">
              <stop offset="0%" stopColor="#14532d" stopOpacity="0.95" />
              <stop offset="70%" stopColor="#0b3820" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#062214" stopOpacity="1" />
            </radialGradient>
          </defs>

          {/* Outer Stadium & Boundary Rope */}
          <ellipse cx="160" cy="95" rx="145" ry="82" fill="url(#turfGrad)" stroke="#10b981" strokeOpacity="0.35" strokeWidth="1.5" />
          <ellipse cx="160" cy="95" rx="132" ry="74" fill="none" stroke="#34d399" strokeOpacity="0.45" strokeWidth="1.5" strokeDasharray="4 3" />

          {/* 30-yard Inner Circle */}
          <ellipse cx="160" cy="95" rx="68" ry="40" fill="none" stroke="#a7f3d0" strokeOpacity="0.22" strokeWidth="1" strokeDasharray="3 3" />

          {/* 22-yard Pitch */}
          <rect x="148" y="68" width="24" height="54" rx="2" fill="#d6b47c" fillOpacity="0.85" stroke="#fde68a" strokeOpacity="0.4" />
          {/* Crease Lines */}
          <line x1="146" y1="76" x2="174" y2="76" stroke="#ffffff" strokeOpacity="0.7" strokeWidth="1" />
          <line x1="146" y1="114" x2="174" y2="114" stroke="#ffffff" strokeOpacity="0.7" strokeWidth="1" />

          {/* Stumps */}
          <rect x="157" y="72" width="6" height="2" fill="#fef08a" />
          <rect x="157" y="116" width="6" height="2" fill="#fef08a" />

          {/* Recent Shot Trajectories */}
          {recentShots.map((b, idx) => {
            const { x2, y2, color } = getShotCoords(b);
            const isLatest = idx === recentShots.length - 1;
            if (b.total_runs === 0 && !b.is_wicket) return null;
            return (
              <g key={b.seq} opacity={isLatest ? 1 : 0.35}>
                <line
                  x1="160"
                  y1="78"
                  x2={x2}
                  y2={y2}
                  stroke={color}
                  strokeWidth={isLatest ? 2.6 : 1.4}
                  strokeLinecap="round"
                />
                <circle cx={x2} cy={y2} r={isLatest ? 3.8 : 2} fill={color} />
              </g>
            );
          })}

          {/* Players on Crease Labels */}
          <text x="160" y="62" textAnchor="middle" fill="#fef08a" fontSize="8.5" fontWeight="700">
            🏏 {sb.current_batter || "Striker"}*
          </text>
          <text x="160" y="131" textAnchor="middle" fill="#93c5fd" fontSize="8" fontWeight="600">
            ⚡ {sb.current_bowler || "Bowler"}
          </text>
        </svg>

        {/* Live Broadcast Event Flash */}
        {lastShot && lastShot.label && (
          <div
            key={lastBall?.seq}
            className={`absolute top-2 left-1/2 -translate-x-1/2 rounded-full px-3 py-0.5 text-[11px] font-black tracking-wider shadow-lg animate-pulse ${
              lastBall?.is_wicket
                ? "bg-rose-600 text-white"
                : lastBall?.runs_off_bat === 6
                ? "bg-yellow-400 text-black"
                : "bg-sky-400 text-black"
            }`}
          >
            {lastShot.label}
          </div>
        )}
      </div>
    </section>
  );
}
