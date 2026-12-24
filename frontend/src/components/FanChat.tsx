"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { Send } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { ChatMessage, User } from "@/lib/types";

interface FanChatProps {
  matchId: string;
  messages: ChatMessage[];
  user: User | null;
}

export default function FanChat({ matchId, messages, user }: FanChatProps) {
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSend(e: FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    setError(null);
    setSending(true);
    try {
      await apiFetch(`/api/matches/${matchId}/chat`, {
        method: "POST",
        body: JSON.stringify({ text: text.trim() }),
      });
      setText("");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to send message");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="glass-card flex flex-col rounded-xl p-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-extrabold text-white">Live Fan Chat</h2>
        <span className="font-mono text-[10px] text-slate-400">AI-moderated · 5/10s</span>
      </div>

      <div className="max-h-72 space-y-2 overflow-y-auto pr-1" aria-live="polite">
        {messages.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-400">
            No messages yet. Start the match banter!
          </p>
        ) : (
          messages.map((m) => (
            <div key={m.id} className="rounded-lg border border-white/[0.06] bg-black/30 px-3 py-2 text-sm">
              <span className="font-bold text-sky-400">{m.user_name}: </span>
              <span className="text-slate-100">{m.text}</span>
            </div>
          ))
        )}
      </div>

      {error && (
        <p role="alert" className="mt-2 rounded-lg bg-rose-950/60 px-3 py-1.5 text-xs text-rose-300">
          {error}
        </p>
      )}

      {!user ? (
        <div className="mt-3 rounded-xl border border-white/10 bg-black/30 p-3 text-xs text-slate-300">
          <Link href="/auth" className="font-bold text-sky-400 underline">
            Sign in
          </Link>{" "}
          to join the live fan chat.
        </div>
      ) : (
        <form onSubmit={handleSend} className="mt-3 flex gap-2">
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Say something nice..."
            maxLength={500}
            aria-label="Chat message"
            className="flex-1 rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
          />
          <button
            type="submit"
            disabled={sending || !text.trim()}
            aria-label="Send chat message"
            className="inline-flex items-center justify-center rounded-xl bg-sky-400 px-3.5 py-2 text-sm font-bold text-slate-950 hover:bg-sky-300 disabled:opacity-50 transition"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      )}
    </div>
  );
}
