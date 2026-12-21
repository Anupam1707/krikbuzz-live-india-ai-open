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
    <div className="flex flex-col rounded-xl border border-emerald-900/60 bg-pitch-900/50 p-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-bold text-white">Live Fan Chat</h2>
        <span className="text-[11px] text-emerald-300/70">AI-moderated · 5 msgs / 10s</span>
      </div>

      <div className="max-h-72 space-y-2 overflow-y-auto pr-1" aria-live="polite">
        {messages.length === 0 ? (
          <p className="py-6 text-center text-xs text-emerald-300/70">
            No messages yet. Start the match banter!
          </p>
        ) : (
          messages.map((m) => (
            <div key={m.id} className="rounded-lg bg-black/30 px-3 py-2 text-sm">
              <span className="font-semibold text-emerald-400">{m.user_name}: </span>
              <span className="text-emerald-50">{m.text}</span>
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
        <div className="mt-3 rounded-lg bg-black/30 p-3 text-xs text-emerald-200">
          <Link href="/auth" className="font-semibold text-emerald-400 underline">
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
            className="flex-1 rounded-xl border border-emerald-800 bg-pitch-950 px-3 py-2 text-sm text-white placeholder:text-emerald-400/50 focus:border-emerald-400 focus:outline-none"
          />
          <button
            type="submit"
            disabled={sending || !text.trim()}
            aria-label="Send chat message"
            className="inline-flex items-center justify-center rounded-xl bg-emerald-500 px-3.5 py-2 text-sm font-bold text-black hover:bg-emerald-400 disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-emerald-300"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      )}
    </div>
  );
}
