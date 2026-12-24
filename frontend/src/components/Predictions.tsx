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
      <div className="brutal-card p-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-extrabold uppercase text-[#111111]">
              Predict Over {targetOver} <span className="text-[#FF3300]">· Inn {currentInnings}</span>
            </h2>
            <p className="mt-0.5 font-mono text-[11px] text-[#555555]">
              10 pts exact · 3 pts adjacent · Locks when over starts
            </p>
          </div>
          {existingForTarget && (
            <span className="inline-flex items-center gap-1 border-2 border-[#111111] bg-[#FFCC00] px-2.5 py-1 font-mono text-xs font-bold text-[#111111]">
              <Lock className="h-3 w-3" /> {existingForTarget.bucket}
            </span>
          )}
        </div>

        {!user ? (
          <div className="mt-3 border-2 border-[#111111] bg-[#EAEAE2] p-3 text-xs text-[#111111]">
            <Link href="/auth" className="font-bold text-[#FF3300] underline">
              Sign in or sign up
            </Link>{" "}
            to submit over predictions and climb the leaderboard.
          </div>
        ) : (
          <div className="mt-3 grid grid-cols-3 gap-2.5">
            {BUCKETS.map((b) => {
              const selected = existingForTarget?.bucket === b;
              return (
                <button
                  key={b}
                  type="button"
                  disabled={submitting || Boolean(existingForTarget)}
                  onClick={() => submitBucket(b)}
                  className={`brutal-btn px-3 py-2.5 font-mono text-xs font-bold uppercase disabled:opacity-60 ${
                    selected
                      ? "bg-[#FFCC00] text-[#111111]"
                      : "bg-[#F4F4F0] text-[#111111] hover:bg-[#FFCC00]"
                  }`}
                >
                  {b} runs
                </button>
              );
            })}
          </div>
        )}

        {error && <p role="alert" className="mt-2 font-mono text-xs font-bold text-[#FF3300]">{error}</p>}
        {success && <p className="mt-2 font-mono text-xs font-bold text-[#008751]">{success}</p>}
      </div>

      <div className="brutal-card p-4">
        <div className="flex items-center gap-2 border-b-2 border-[#111111] pb-2 font-display text-sm font-extrabold uppercase text-[#111111]">
          <Trophy className="h-4 w-4 text-[#FF3300]" />
          <span>Pavilion Leaderboard</span>
        </div>
        {leaderboard.length === 0 ? (
          <p className="mt-3 font-mono text-xs text-[#555555]">
            No predictions scored yet. Be the first to predict!
          </p>
        ) : (
          <ul className="mt-2 divide-y divide-[#D3D3C9] text-sm">
            {leaderboard.map((entry, idx) => (
              <li key={entry.user_id} className="flex items-center justify-between py-2">
                <div className="flex items-center gap-2.5">
                  <span className="w-6 font-mono text-xs font-bold text-[#FF3300]">#{idx + 1}</span>
                  <span className="font-bold text-[#111111]">{entry.name}</span>
                </div>
                <div className="text-right font-mono">
                  <span className="font-bold text-[#008751] tabular-nums">{entry.points} pts</span>
                  <span className="ml-2 text-xs text-[#555555]">({entry.predictions_count})</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
