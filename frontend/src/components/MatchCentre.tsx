"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ClipboardList, LogOut, MessageSquare, Radio, Sparkles, Trophy, User as UserIcon, Volume2, VolumeX } from "lucide-react";
import AskMatch from "@/components/AskMatch";
import BallFeed from "@/components/BallFeed";
import CelebrationBurst, { BurstEvent } from "@/components/CelebrationBurst";
import CricketGround from "@/components/CricketGround";
import FanChat from "@/components/FanChat";
import MatchInsights from "@/components/MatchInsights";
import PreMatchBriefing from "@/components/PreMatchBriefing";
import Predictions from "@/components/Predictions";
import Scoreboard from "@/components/Scoreboard";
import ScorecardTab from "@/components/ScorecardTab";
import SplashIntro from "@/components/SplashIntro";
import { apiFetch, clearAuth, getStoredUser } from "@/lib/api";
import { playBatKnock, playBoundaryCheer, playWicketRattle } from "@/lib/sound";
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
  const [soundOn, setSoundOn] = useState(false);
  const [floatingReactions, setFloatingReactions] = useState<{ id: string; emoji: string }[]>([]);
  const [burst, setBurst] = useState<BurstEvent | null>(null);

  const wsRef = useRef<MatchWsClient | null>(null);
  const wicketAlertsRef = useRef(false);
  wicketAlertsRef.current = wicketAlerts;
  const soundOnRef = useRef(false);
  soundOnRef.current = soundOn;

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
              if (ball.is_wicket || ball.runs_off_bat === 6 || ball.runs_off_bat === 4) {
                const kind = ball.is_wicket ? "wicket" : ball.runs_off_bat === 6 ? "six" : "four";
                setBurst({
                  id: ball.seq,
                  kind,
                  subtitle: `${ball.bowler} → ${ball.batter}`,
                });
                setTimeout(() => setBurst((cur) => (cur?.id === ball.seq ? null : cur)), 1900);
              }
              if (soundOnRef.current) {
                if (ball.is_wicket) playWicketRattle();
                else if (ball.runs_off_bat === 6) playBoundaryCheer(true);
                else if (ball.runs_off_bat === 4) playBoundaryCheer(false);
                else playBatKnock();
              }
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
      <SplashIntro />
      <CelebrationBurst event={burst} />
      {/* Tricolour Stadium Ribbon */}
      <div className="h-[3px] w-full bg-gradient-to-r from-[#FF9933] via-white to-[#138808]" />
      {/* Top Broadside Navbar */}
      <header className="sticky top-0 z-30 border-b-2 border-[#111111] bg-[#F4F4F0]">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <span className="inline-flex h-9 w-9 items-center justify-center border-2 border-[#111111] bg-[#FF3300] text-white shadow-[3px_3px_0px_#111111]">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2">
                <circle cx="12" cy="12" r="9" />
                <path d="M8.5 5.5c2.5 4 2.5 9 0 13" strokeDasharray="2 2" />
                <path d="M15.5 5.5c-2.5 4-2.5 9 0 13" strokeDasharray="2 2" />
              </svg>
            </span>
            <div className="leading-none">
              <div className="font-display text-lg font-extrabold uppercase tracking-tight text-[#111111]">
                Krikbuzz <span className="bg-[#111111] px-1.5 text-[#FFCC00]">Live</span>
              </div>
              <div className="mt-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.2em] text-[#555555]">
                The Raw Pavilion
              </div>
            </div>
          </Link>

          {/* Center Broadside Marquee Ticker */}
          {match && (
            <div className="hidden md:flex items-center gap-3 border-2 border-[#111111] bg-white px-4 py-1.5 font-mono text-xs shadow-[3px_3px_0px_#111111]">
              <span className="inline-flex items-center gap-1.5 font-bold text-[#111111]">
                <span className="h-2 w-2 bg-[#FF3300] animate-ping" />
                {match.team_a} v {match.team_b}
              </span>
              <span className="text-[#D3D3C9]">|</span>
              <span className="font-bold text-[#008751] tabular-nums">
                {match.scoreboard.batting_team} {match.scoreboard.runs}/{match.scoreboard.wickets} ({match.scoreboard.overs})
              </span>
              <span className="text-[#D3D3C9]">|</span>
              <span className="font-bold text-[#FF3300]">BALL #{match.scoreboard.last_seq}</span>
            </div>
          )}

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setSoundOn((v) => !v);
                if (!soundOn) playBatKnock();
              }}
              aria-label={soundOn ? "Mute stadium sound" : "Enable stadium sound"}
              className={`brutal-btn inline-flex items-center gap-1 px-2.5 py-1.5 font-mono text-xs font-bold uppercase ${
                soundOn ? "bg-[#008751] text-white" : "bg-[#EAEAE2] text-[#111111]"
              }`}
            >
              {soundOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">{soundOn ? "SFX On" : "SFX"}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setRightTab("ask");
                setMobileTab("ask");
              }}
              className="brutal-btn hidden sm:inline-flex items-center gap-1.5 bg-[#FFCC00] px-3 py-1.5 font-mono text-xs font-bold uppercase text-[#111111]"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Ask AI
            </button>

            {user ? (
              <div className="flex items-center gap-2">
                <span className="hidden sm:inline-flex items-center gap-1.5 border-2 border-[#111111] bg-white px-3 py-1.5 font-mono text-xs font-bold text-[#111111]">
                  <UserIcon className="h-3.5 w-3.5 text-[#008751]" />
                  {user.name}
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  aria-label="Sign out"
                  className="brutal-btn inline-flex items-center gap-1 bg-[#EAEAE2] px-3 py-1.5 font-mono text-xs font-bold uppercase text-[#111111]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Out</span>
                </button>
              </div>
            ) : (
              <Link
                href="/auth"
                className="brutal-btn bg-[#111111] px-4 py-1.5 font-mono text-xs font-bold uppercase text-white"
              >
                Sign in
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Live Broadsheet Newsroom Ticker */}
      <div className="overflow-hidden border-b-2 border-[#111111] bg-[#111111] py-1 font-mono text-[11px] font-bold uppercase tracking-widest text-[#FFCC00]">
        <div className="animate-ticker">
          {[0, 1].map((dup) => (
            <span key={dup} className="whitespace-nowrap pr-8">
              ● LIVE PAVILION: {match ? `${match.team_a} vs ${match.team_b} · ${match.scoreboard.batting_team} ${match.scoreboard.runs}/${match.scoreboard.wickets} (${match.scoreboard.overs} OV) · CRR ${match.scoreboard.run_rate.toFixed(2)}` : "LOADING MATCH"} · OVER PREDICTIONS OPEN · AI ANALYST ONLINE · CROWD PULSE ACTIVE ·
            </span>
          ))}
        </div>
      </div>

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
              <PreMatchBriefing />
            )}

            {/* Admin Match Director */}
            {user?.role === "admin" && (
              <div className="brutal-card flex flex-wrap items-center justify-between gap-2 bg-[#FFCC00] px-3.5 py-2.5 text-xs">
                <span className="font-mono font-bold uppercase text-[#111111]">Admin Director</span>
                <div className="flex flex-wrap gap-1.5">
                  <button type="button" onClick={() => adminSimulate({ runs_off_bat: 6 })} className="brutal-btn bg-white px-2.5 py-1 font-mono font-bold text-[#111111]">
                    +6 SIX
                  </button>
                  <button type="button" onClick={() => adminSimulate({ runs_off_bat: 4 })} className="brutal-btn bg-[#008751] px-2.5 py-1 font-mono font-bold text-white">
                    +4 FOUR
                  </button>
                  <button type="button" onClick={() => adminSimulate({ is_wicket: true })} className="brutal-btn bg-[#FF3300] px-2.5 py-1 font-mono font-bold text-white">
                    WICKET!
                  </button>
                  <button type="button" onClick={() => adminSimulate({ extra_type: "wide" })} className="brutal-btn bg-[#EAEAE2] px-2.5 py-1 font-mono font-bold text-[#111111]">
                    WIDE
                  </button>
                </div>
              </div>
            )}

            {/* Desktop Left Column Tabs */}
            <div className="hidden lg:block space-y-3">
              <div className="brutal-card flex gap-1.5 p-1.5">
                <button
                  type="button"
                  onClick={() => setLeftTab("feed")}
                  className={`flex flex-1 items-center justify-center gap-1.5 border-2 border-[#111111] py-2 font-mono text-xs font-bold uppercase transition ${
                    leftTab === "feed" ? "bg-[#FFCC00] text-[#111111]" : "bg-[#F4F4F0] text-[#111111] hover:bg-[#EAEAE2]"
                  }`}
                >
                  <Radio className="h-3.5 w-3.5" /> Ball-by-Ball Ledger
                </button>
                <button
                  type="button"
                  onClick={() => setLeftTab("scorecard")}
                  className={`flex flex-1 items-center justify-center gap-1.5 border-2 border-[#111111] py-2 font-mono text-xs font-bold uppercase transition ${
                    leftTab === "scorecard" ? "bg-[#FFCC00] text-[#111111]" : "bg-[#F4F4F0] text-[#111111] hover:bg-[#EAEAE2]"
                  }`}
                >
                  <ClipboardList className="h-3.5 w-3.5" /> Full Scorecard
                </button>
              </div>
              {leftTab === "feed" && <BallFeed balls={balls} loading={loading} />}
              {leftTab === "scorecard" && match && <ScorecardTab match={match} />}
            </div>
          </div>

          {/* RIGHT / INTERACTIVE FAN ARENA */}
          <div className="space-y-4 lg:col-span-5">
            <div className="lg:sticky lg:top-20 space-y-4">
              {/* Crowd Pulse Bar */}
              <div className="brutal-card relative flex items-center justify-between gap-2 px-3.5 py-2.5">
                <span className="font-mono text-xs font-bold uppercase text-[#111111]">🇮🇳 Crowd Pulse</span>
                <div className="flex items-center gap-1.5">
                  {[
                    { emoji: "🔥", title: "Aag!" },
                    { emoji: "🏏", title: "Chhakka!" },
                    { emoji: "💀", title: "Gilli!" },
                    { emoji: "👏", title: "Wah!" },
                    { emoji: "😱", title: "Arre!" },
                  ].map(({ emoji, title }) => (
                    <button
                      key={emoji}
                      type="button"
                      title={title}
                      onClick={() => sendReaction(emoji)}
                      aria-label={`React ${title} ${emoji}`}
                      className="brutal-btn bg-[#F4F4F0] px-2.5 py-1 text-sm"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
                {floatingReactions.length > 0 && (
                  <div className="pointer-events-none absolute -top-6 right-3 flex gap-1.5">
                    {floatingReactions.map((r) => (
                      <span key={r.id} className="animate-bounce text-lg">
                        {r.emoji}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Mobile-only 5-tab bar */}
              <nav aria-label="Match sections" className="brutal-card grid grid-cols-5 gap-1 p-1 lg:hidden">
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
                    className={`flex items-center justify-center gap-1 border-2 border-[#111111] py-2 font-mono text-[10px] font-bold uppercase ${
                      mobileTab === id ? "bg-[#FFCC00] text-[#111111]" : "bg-[#F4F4F0] text-[#111111]"
                    }`}
                  >
                    <Icon className="h-3 w-3" />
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
                <div className="brutal-card grid grid-cols-3 gap-1.5 p-1.5">
                  {[
                    { id: "predict" as DesktopRightTab, label: "Predict & Rank", icon: Trophy },
                    { id: "chat" as DesktopRightTab, label: "Fan Chat", icon: MessageSquare },
                    { id: "ask" as DesktopRightTab, label: "Ask AI", icon: Sparkles },
                  ].map(({ id, label, icon: Icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setRightTab(id)}
                      className={`flex items-center justify-center gap-1.5 border-2 border-[#111111] py-2 font-mono text-xs font-bold uppercase transition ${
                        rightTab === id ? "bg-[#FFCC00] text-[#111111]" : "bg-[#F4F4F0] text-[#111111] hover:bg-[#EAEAE2]"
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
