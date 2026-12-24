"use client";

import { useState } from "react";
import Link from "next/link";
import { Lock, Trophy } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { LeaderboardEntry, Prediction, User } from "@/lib/types";

interface PredictionsProps {
  matchId: string;
  currentInnings: number;
  currentOver: number;
  user: User | null;
  myPredictions: Prediction[];
  leaderboard: LeaderboardEntry[];
  onPredicted: () => void;
}

const BUCKETS: ("0-5" | "6-10" | "11+")[] = ["0-5", "6-10", "11+"];

export default function Predictions({
  matchId,
  currentInnings,
  currentOver,
  user,
  myPredictions,
  leaderboard,
  onPredicted,
}: PredictionsProps) {
  const targetOver = currentOver + 1;
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const existingForTarget = myPredictions.find(
    (p) => p.innings === currentInnings && p.over_num === targetOver
  );

  async function submitBucket(bucket: "0-5" | "6-10" | "11+") {
    setError(null);
    setSuccess(null);
    setSubmitting(true);
    try {
      await apiFetch(`/api/matches/${matchId}/predictions`, {
        method: "POST",
        body: JSON.stringify({
          innings: currentInnings,
          over: targetOver,
          bucket,
        }),
      });
      setSuccess(`Locked "${bucket}" for Innings ${currentInnings}, Over ${targetOver}`);
      onPredicted();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to submit prediction");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="glass-card rounded-xl p-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-extrabold text-white">
              Predict Over {targetOver} <span className="text-sky-400">· Inn {currentInnings}</span>
            </h2>
            <p className="mt-0.5 text-[11px] text-slate-400">
              10 pts exact · 3 pts adjacent · Locks when over starts
            </p>
          </div>
          {existingForTarget && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-2.5 py-1 font-mono text-xs font-bold text-amber-300">
              <Lock className="h-3 w-3" /> {existingForTarget.bucket}
            </span>
          )}
        </div>

        {!user ? (
          <div className="mt-3 rounded-xl border border-white/10 bg-black/30 p-3 text-xs text-slate-300">
            <Link href="/auth" className="font-bold text-sky-400 underline">
              Sign in or sign up
            </Link>{" "}
            to submit over predictions and climb the leaderboard.
          </div>
        ) : (
          <div className="mt-3 grid grid-cols-3 gap-2">
            {BUCKETS.map((b) => {
              const selected = existingForTarget?.bucket === b;
              return (
                <button
                  key={b}
                  type="button"
                  disabled={submitting || Boolean(existingForTarget)}
                  onClick={() => submitBucket(b)}
                  className={`rounded-xl border px-3 py-2.5 font-mono text-xs font-bold transition focus:outline-none focus:ring-2 focus:ring-sky-400 disabled:opacity-60 ${
                    selected
                      ? "border-amber-400 bg-amber-400 text-slate-950 shadow-lg shadow-amber-400/20"
                      : "border-white/10 bg-white/[0.04] text-slate-100 hover:border-sky-400/60 hover:bg-sky-400/10"
                  }`}
                >
                  {b} runs
                </button>
              );
            })}
          </div>
        )}

        {error && <p role="alert" className="mt-2 text-xs text-rose-400">{error}</p>}
        {success && <p className="mt-2 text-xs text-emerald-400">{success}</p>}
      </div>

      <div className="glass-card rounded-xl p-4">
        <div className="flex items-center gap-2 text-sm font-extrabold text-white">
          <Trophy className="h-4 w-4 text-amber-400" />
          <span>Live Leaderboard</span>
        </div>
        {leaderboard.length === 0 ? (
          <p className="mt-3 text-xs text-slate-400">
            No predictions scored yet. Be the first to predict!
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-white/[0.06] text-sm">
            {leaderboard.map((entry, idx) => (
              <li key={entry.user_id} className="flex items-center justify-between py-2">
                <div className="flex items-center gap-2.5">
                  <span className="w-5 font-mono text-xs font-bold text-amber-400">#{idx + 1}</span>
                  <span className="font-semibold text-slate-100">{entry.name}</span>
                </div>
                <div className="text-right font-mono">
                  <span className="font-bold text-sky-400 tabular-nums">{entry.points} pts</span>
                  <span className="ml-2 text-xs text-slate-500">({entry.predictions_count})</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
