"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ClipboardList, LogOut, MessageSquare, Radio, Sparkles, Trophy, User as UserIcon } from "lucide-react";
import AskMatch from "@/components/AskMatch";
import BallFeed from "@/components/BallFeed";
import CricketGround from "@/components/CricketGround";
import FanChat from "@/components/FanChat";
import MatchInsights from "@/components/MatchInsights";
import Predictions from "@/components/Predictions";
import Scoreboard from "@/components/Scoreboard";
import ScorecardTab from "@/components/ScorecardTab";
import { apiFetch, clearAuth, getStoredUser } from "@/lib/api";
import { Ball, ChatMessage, LeaderboardEntry, MatchData, Prediction, User } from "@/lib/types";
import { MatchWsClient, WsStatus } from "@/lib/ws";

type MobileTab = "feed" | "scorecard" | "predict" | "chat" | "ask";
type DesktopLeftTab = "feed" | "scorecard";
type DesktopRightTab = "predict" | "chat" | "ask";

export default function MatchCentre({ matchId }: { matchId: string }) {
  const [match, setMatch] = useState<MatchData | null>(null);
  const [balls, setBalls] = useState<Ball[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [myPredictions, setMyPredictions] = useState<Prediction[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [mobileTab, setMobileTab] = useState<MobileTab>("feed");
  const [leftTab, setLeftTab] = useState<DesktopLeftTab>("feed");
  const [rightTab, setRightTab] = useState<DesktopRightTab>("predict");
  const [wsStatus, setWsStatus] = useState<WsStatus>("connecting");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [wicketAlerts, setWicketAlerts] = useState(false);
  const [floatingReactions, setFloatingReactions] = useState<{ id: string; emoji: string }[]>([]);

  const wsRef = useRef<MatchWsClient | null>(null);
  const wicketAlertsRef = useRef(false);
  wicketAlertsRef.current = wicketAlerts;

  const refreshMatchAndLeaderboard = useCallback(async () => {
    try {
      const [mData, lbData] = await Promise.all([
        apiFetch<MatchData>(`/api/matches/${matchId}`),
        apiFetch<{ leaderboard: LeaderboardEntry[] }>(`/api/matches/${matchId}/leaderboard`),
      ]);
      setMatch(mData);
      setLeaderboard(lbData.leaderboard);
      localStorage.setItem(`krikbuzz_cache_${matchId}`, JSON.stringify(mData));
    } catch {
      const cached = localStorage.getItem(`krikbuzz_cache_${matchId}`);
      if (cached) {
        setMatch(JSON.parse(cached));
      }
    }
  }, [matchId]);

  const refreshMyPredictions = useCallback(async () => {
    if (!getStoredUser()) return;
    try {
      const res = await apiFetch<{ predictions: Prediction[] }>(`/api/matches/${matchId}/predictions/me`);
      setMyPredictions(res.predictions);
    } catch {
      // ignore if unauthenticated
    }
  }, [matchId]);

  useEffect(() => {
    setUser(getStoredUser() as User | null);

    let cancelled = false;
    async function init() {
      setLoading(true);
      setError(null);
      try {
        const [mData, bData, cData, lbData] = await Promise.all([
          apiFetch<MatchData>(`/api/matches/${matchId}`),
          apiFetch<{ balls: Ball[] }>(`/api/matches/${matchId}/balls?since=0`),
          apiFetch<{ messages: ChatMessage[] }>(`/api/matches/${matchId}/chat`),
          apiFetch<{ leaderboard: LeaderboardEntry[] }>(`/api/matches/${matchId}/leaderboard`),
        ]);
        if (cancelled) return;
        setMatch(mData);
        setBalls(bData.balls);
        setMessages(cData.messages);
        setLeaderboard(lbData.leaderboard);
        localStorage.setItem(`krikbuzz_cache_${matchId}`, JSON.stringify(mData));

        const lastSeq = bData.balls.length > 0 ? bData.balls[bData.balls.length - 1].seq : 0;
        const client = new MatchWsClient(
          matchId,
          lastSeq,
          (msg) => {
            if (msg.type === "ball") {
              const ball = msg as unknown as Ball;
              setBalls((prev) => {
                if (prev.some((p) => p.seq === ball.seq)) return prev;
                const last = prev[prev.length - 1];
                if (last && ball.innings < last.innings) {
                  return [ball];
                }
                return [...prev, ball];
              });
              if (ball.is_wicket && wicketAlertsRef.current && "Notification" in window && Notification.permission === "granted") {
                new Notification("WICKET!", {
                  body: `${ball.bowler} gets ${ball.batter} (${ball.wicket_kind || "out"})!`,
                });
              }
              refreshMatchAndLeaderboard();
            } else if (msg.type === "commentary") {
              const seq = msg.seq as number;
              const commentary = msg.commentary as string;
              setBalls((prev) =>
                prev.map((b) => (b.seq === seq ? { ...b, commentary } : b))
              );
            } else if (msg.type === "chat") {
              const chatMsg = msg as unknown as ChatMessage;
              setMessages((prev) => {
                if (prev.some((m) => m.id === chatMsg.id)) return prev;
                return [...prev, chatMsg];
              });
            } else if (msg.type === "reaction") {
              const rx = { id: String(msg.id || Math.random()), emoji: String(msg.emoji || "🔥") };
              setFloatingReactions((prev) => [...prev.slice(-8), rx]);
              setTimeout(() => {
                setFloatingReactions((prev) => prev.filter((item) => item.id !== rx.id));
              }, 2200);
            }
          },
          setWsStatus
        );
        wsRef.current = client;
        client.connect();
      } catch (err: unknown) {
        if (!cancelled) {
          const cached = localStorage.getItem(`krikbuzz_cache_${matchId}`);
          if (cached) {
            setMatch(JSON.parse(cached));
            setWsStatus("offline");
          } else {
            setError(err instanceof Error ? err.message : "Failed to load match");
          }
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    init();
    refreshMyPredictions();

    return () => {
      cancelled = true;
      wsRef.current?.disconnect();
    };
  }, [matchId, refreshMatchAndLeaderboard, refreshMyPredictions]);

  // Fallback HTTP poll when WebSocket is not live
  useEffect(() => {
    if (wsStatus === "live") return;
    const timer = setInterval(async () => {
      try {
        const lastSeq = balls.length > 0 ? balls[balls.length - 1].seq : 0;
        const bData = await apiFetch<{ balls: Ball[] }>(`/api/matches/${matchId}/balls?since=${lastSeq}`);
        if (bData.balls.length > 0) {
          setBalls((prev) => {
            const existing = new Set(prev.map((p) => p.seq));
            const next = bData.balls.filter((b) => !existing.has(b.seq));
            return next.length > 0 ? [...prev, ...next] : prev;
          });
          refreshMatchAndLeaderboard();
        }
      } catch {
        // ignore transient poll errors
      }
    }, 3000);
    return () => clearInterval(timer);
  }, [wsStatus, matchId, balls, refreshMatchAndLeaderboard]);

  async function toggleWicketAlerts() {
    if (!("Notification" in window)) return;
    if (Notification.permission === "default") {
      const perm = await Notification.requestPermission();
      setWicketAlerts(perm === "granted");
    } else if (Notification.permission === "granted") {
      setWicketAlerts((v) => !v);
    }
  }

  function handleLogout() {
    clearAuth();
    setUser(null);
    setMyPredictions([]);
  }

  async function sendReaction(emoji: string) {
    try {
      await apiFetch(`/api/matches/${matchId}/react`, {
        method: "POST",
        body: JSON.stringify({ emoji }),
      });
    } catch {
      // ignore
    }
  }

  async function adminSimulate(body: Record<string, unknown>) {
    try {
      await apiFetch(`/api/matches/${matchId}/simulate`, {
        method: "POST",
        body: JSON.stringify(body),
      });
    } catch {
      // ignore
    }
  }

  return (
    <div className="min-h-screen">
      {/* Top Broadcast Navbar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#050b10]/85 backdrop-blur-lg">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5 text-lg font-black tracking-tight text-white">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-teal-500 text-sm font-black text-black shadow-lg shadow-emerald-500/20">
              K
            </span>
            <span>
              Krikbuzz <span className="text-emerald-400">Live</span>
            </span>
          </Link>

          <div className="flex items-center gap-2.5">
            {user ? (
              <div className="flex items-center gap-2">
                <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium text-emerald-200">
                  <UserIcon className="h-3.5 w-3.5 text-emerald-400" />
                  {user.name}
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  aria-label="Sign out"
                  className="inline-flex items-center gap-1 rounded-full border border-white/15 px-3 py-1 text-xs text-slate-300 hover:border-emerald-400 hover:text-white"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Sign out</span>
                </button>
              </div>
            ) : (
              <Link
                href="/auth"
                className="rounded-full bg-emerald-500 px-4 py-1.5 text-xs font-extrabold text-black shadow-lg shadow-emerald-500/20 hover:bg-emerald-400 transition"
              >
                Sign in / Join
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-3 pb-20 pt-4 sm:px-6">
        {error && (
          <div role="alert" className="mb-4 rounded-xl border border-rose-700 bg-rose-950/60 p-4 text-sm text-rose-200">
            {error}
          </div>
        )}

        {/* 2-Column Broadcast Grid on Desktop, Stacked on Mobile */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* LEFT / MAIN BROADCAST COLUMN (7 cols) */}
          <div className="space-y-4 lg:col-span-7">
            {match ? (
              <>
                <Scoreboard
                  match={match}
                  balls={balls}
                  wsStatus={wsStatus}
                  wicketAlerts={wicketAlerts}
                  onToggleWicketAlerts={toggleWicketAlerts}
                />
                <CricketGround match={match} balls={balls} />
                <MatchInsights match={match} />
              </>
            ) : (
              <div className="h-52 animate-pulse rounded-2xl bg-white/5" aria-busy="true" />
            )}

            {/* Admin Match Director */}
            {user?.role === "admin" && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/40 bg-amber-950/30 px-3.5 py-2.5 text-xs">
                <span className="font-bold text-amber-300">Admin Match Director</span>
                <div className="flex flex-wrap gap-1.5">
                  <button type="button" onClick={() => adminSimulate({ runs_off_bat: 6 })} className="rounded-lg bg-yellow-400 px-2.5 py-1 font-bold text-black hover:bg-yellow-300">
                    +6 Six
                  </button>
                  <button type="button" onClick={() => adminSimulate({ runs_off_bat: 4 })} className="rounded-lg bg-sky-400 px-2.5 py-1 font-bold text-black hover:bg-sky-300">
                    +4 Four
                  </button>
                  <button type="button" onClick={() => adminSimulate({ is_wicket: true })} className="rounded-lg bg-rose-600 px-2.5 py-1 font-bold text-white hover:bg-rose-500">
                    Wicket!
                  </button>
                  <button type="button" onClick={() => adminSimulate({ extra_type: "wide" })} className="rounded-lg bg-amber-500 px-2.5 py-1 font-bold text-black hover:bg-amber-400">
                    Wide
                  </button>
                </div>
              </div>
            )}

            {/* Desktop Left Column Tabs: Live Feed / Full Scorecard */}
            <div className="hidden lg:block space-y-3">
              <div className="flex gap-2 rounded-xl border border-white/10 bg-white/[0.03] p-1">
                <button
                  type="button"
                  onClick={() => setLeftTab("feed")}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
                    leftTab === "feed" ? "bg-emerald-500 text-black" : "text-slate-300 hover:text-white"
                  }`}
                >
                  <Radio className="h-3.5 w-3.5" /> Ball-by-Ball Commentary
                </button>
                <button
                  type="button"
                  onClick={() => setLeftTab("scorecard")}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
                    leftTab === "scorecard" ? "bg-emerald-500 text-black" : "text-slate-300 hover:text-white"
                  }`}
                >
                  <ClipboardList className="h-3.5 w-3.5" /> Full Scorecard
                </button>
              </div>
              {leftTab === "feed" && <BallFeed balls={balls} loading={loading} />}
              {leftTab === "scorecard" && match && <ScorecardTab match={match} />}
            </div>
          </div>

          {/* RIGHT / INTERACTIVE FAN ARENA (5 cols, sticky on desktop) */}
          <div className="space-y-4 lg:col-span-5">
            <div className="lg:sticky lg:top-20 space-y-4">
              {/* Crowd Pulse Bar */}
              <div className="relative flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 backdrop-blur-md">
                <span className="text-xs font-bold text-emerald-300">Crowd Pulse</span>
                <div className="flex items-center gap-1.5">
                  {["🔥", "🏏", "💀", "👏", "😱"].map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => sendReaction(emoji)}
                      aria-label={`React with ${emoji}`}
                      className="rounded-lg bg-white/5 px-2.5 py-1 text-sm hover:scale-110 hover:bg-emerald-500/20 active:scale-95 transition"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
                {floatingReactions.length > 0 && (
                  <div className="pointer-events-none absolute -top-6 right-3 flex gap-1.5">
                    {floatingReactions.map((r) => (
                      <span key={r.id} className="animate-bounce text-lg drop-shadow">
                        {r.emoji}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Mobile-only 5-tab bar */}
              <nav aria-label="Match sections" className="grid grid-cols-5 gap-1 rounded-xl border border-white/10 bg-white/[0.04] p-1 lg:hidden">
                {[
                  { id: "feed" as MobileTab, label: "Live", icon: Radio },
                  { id: "scorecard" as MobileTab, label: "Card", icon: ClipboardList },
                  { id: "predict" as MobileTab, label: "Predict", icon: Trophy },
                  { id: "chat" as MobileTab, label: "Chat", icon: MessageSquare },
                  { id: "ask" as MobileTab, label: "Ask AI", icon: Sparkles },
                ].map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setMobileTab(id)}
                    aria-pressed={mobileTab === id}
                    className={`flex items-center justify-center gap-1 rounded-lg py-2 text-[11px] font-bold transition ${
                      mobileTab === id ? "bg-emerald-500 text-black shadow" : "text-slate-300 hover:text-white"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{label}</span>
                  </button>
                ))}
              </nav>

              {/* Mobile Tab Content */}
              <div className="lg:hidden">
                {mobileTab === "feed" && <BallFeed balls={balls} loading={loading} />}
                {mobileTab === "scorecard" && match && <ScorecardTab match={match} />}
                {mobileTab === "predict" && match && (
                  <Predictions
                    matchId={matchId}
                    currentInnings={match.scoreboard.current_innings}
                    currentOver={match.scoreboard.current_over}
                    user={user}
                    myPredictions={myPredictions}
                    leaderboard={leaderboard}
                    onPredicted={() => {
                      refreshMyPredictions();
                      refreshMatchAndLeaderboard();
                    }}
                  />
                )}
                {mobileTab === "chat" && <FanChat matchId={matchId} messages={messages} user={user} />}
                {mobileTab === "ask" && <AskMatch matchId={matchId} />}
              </div>

              {/* Desktop Right Column Fan Arena Tabs */}
              <div className="hidden lg:block space-y-3">
                <div className="grid grid-cols-3 gap-1 rounded-xl border border-white/10 bg-white/[0.04] p-1">
                  {[
                    { id: "predict" as DesktopRightTab, label: "Predict & Rank", icon: Trophy },
                    { id: "chat" as DesktopRightTab, label: "Fan Chat", icon: MessageSquare },
                    { id: "ask" as DesktopRightTab, label: "Ask AI", icon: Sparkles },
                  ].map(({ id, label, icon: Icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setRightTab(id)}
                      className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
                        rightTab === id ? "bg-emerald-500 text-black shadow" : "text-slate-300 hover:text-white"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>

                {rightTab === "predict" && match && (
                  <Predictions
                    matchId={matchId}
                    currentInnings={match.scoreboard.current_innings}
                    currentOver={match.scoreboard.current_over}
                    user={user}
                    myPredictions={myPredictions}
                    leaderboard={leaderboard}
                    onPredicted={() => {
                      refreshMyPredictions();
                      refreshMatchAndLeaderboard();
                    }}
                  />
                )}
                {rightTab === "chat" && <FanChat matchId={matchId} messages={messages} user={user} />}
                {rightTab === "ask" && <AskMatch matchId={matchId} />}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
