"use client";

export interface BurstEvent {
  id: number;
  kind: "six" | "four" | "wicket";
  subtitle: string;
}

const PARTICLES = Array.from({ length: 16 }, (_, i) => ({
  left: `${6 + ((i * 19) % 88)}%`,
  delay: `${(i % 5) * 60}ms`,
  size: i % 2 === 0 ? "h-3 w-3" : "h-2.5 w-4",
}));

export default function CelebrationBurst({ event }: { event: BurstEvent | null }) {
  if (!event) return null;

  const config = {
    six: {
      title: "CHHAKKA! 6 RUNS!",
      bg: "bg-[#FFCC00] text-[#111111]",
      particleColors: ["bg-[#FFCC00]", "bg-[#FF9933]", "bg-[#111111]"],
    },
    four: {
      title: "CHAUKA! 4 RUNS!",
      bg: "bg-[#008751] text-white",
      particleColors: ["bg-[#008751]", "bg-[#FFCC00]", "bg-white"],
    },
    wicket: {
      title: "GILLI UD GAYI! WICKET!",
      bg: "bg-[#FF3300] text-white",
      particleColors: ["bg-[#FF3300]", "bg-[#111111]", "bg-[#FFCC00]"],
    },
  }[event.kind];

  return (
    <div
      key={event.id}
      aria-live="assertive"
      className="pointer-events-none fixed inset-x-0 top-16 z-40 flex justify-center overflow-hidden px-4"
    >
      {/* Geometric Brutalist Confetti */}
      {PARTICLES.map((p, idx) => (
        <span
          key={idx}
          className={`animate-confetti absolute top-0 border border-[#111111] ${p.size} ${
            config.particleColors[idx % config.particleColors.length]
          }`}
          style={{ left: p.left, animationDelay: p.delay }}
        />
      ))}

      {/* Broadside Stamp Banner */}
      <div
        className={`animate-dhamaka border-2 border-[#111111] px-6 py-3 text-center shadow-[6px_6px_0px_#111111] ${config.bg}`}
      >
        <div className="font-display text-2xl sm:text-3xl font-extrabold uppercase tracking-tight">
          {config.title}
        </div>
        <div className="font-mono text-xs font-bold uppercase tracking-wider opacity-90">
          {event.subtitle}
        </div>
      </div>
    </div>
  );
}
