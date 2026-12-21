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
    <div className="space-y-5">
      <div className="rounded-xl border border-emerald-900/60 bg-pitch-900/50 p-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-white">
              Predict Over {targetOver} Runs (Innings {currentInnings})
            </h2>
            <p className="text-xs text-emerald-300/70">
              10 pts for exact bucket · 3 pts for adjacent · Locks when over starts
            </p>
          </div>
          {existingForTarget && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-1 text-xs font-semibold text-emerald-300">
              <Lock className="h-3 w-3" /> {existingForTarget.bucket}
            </span>
          )}
        </div>

        {!user ? (
          <div className="mt-3 rounded-lg bg-black/30 p-3 text-xs text-emerald-200">
            <Link href="/auth" className="font-semibold text-emerald-400 underline">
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
                  className={`rounded-xl border px-3 py-2.5 text-sm font-bold transition focus:outline-none focus:ring-2 focus:ring-emerald-400 disabled:opacity-60 ${
                    selected
                      ? "border-emerald-400 bg-emerald-500 text-black"
                      : "border-emerald-800 bg-pitch-950 text-emerald-100 hover:border-emerald-500"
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

      <div className="rounded-xl border border-emerald-900/60 bg-pitch-900/50 p-4">
        <div className="flex items-center gap-2 text-sm font-bold text-white">
          <Trophy className="h-4 w-4 text-amber-400" />
          <span>Live Leaderboard</span>
        </div>
        {leaderboard.length === 0 ? (
          <p className="mt-3 text-xs text-emerald-300/70">
            No predictions scored yet. Be the first to predict!
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-emerald-900/50 text-sm">
            {leaderboard.map((entry, idx) => (
              <li key={entry.user_id} className="flex items-center justify-between py-2">
                <div className="flex items-center gap-2.5">
                  <span className="w-5 text-xs font-bold text-emerald-400/80">#{idx + 1}</span>
                  <span className="font-medium text-emerald-50">{entry.name}</span>
                </div>
                <div className="text-right">
                  <span className="font-bold text-emerald-400 tabular-nums">{entry.points} pts</span>
                  <span className="ml-2 text-xs text-emerald-300/60">({entry.predictions_count})</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
