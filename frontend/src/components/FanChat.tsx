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
    <div className="brutal-card flex flex-col p-4">
      <div className="mb-3 flex items-center justify-between border-b-2 border-[#111111] pb-2">
        <h2 className="font-display text-sm font-extrabold uppercase text-[#111111]">Pavilion Chat</h2>
        <span className="font-mono text-[10px] font-bold uppercase text-[#555555]">AI-moderated · 5/10s</span>
      </div>

      <div className="max-h-72 space-y-2 overflow-y-auto pr-1" aria-live="polite">
        {messages.length === 0 ? (
          <p className="py-6 text-center font-mono text-xs text-[#555555]">
            No messages yet. Start the match banter!
          </p>
        ) : (
          messages.map((m) => (
            <div key={m.id} className="border-2 border-[#111111] bg-[#F4F4F0] px-3 py-2 text-sm">
              <span className="font-mono text-xs font-bold uppercase text-[#FF3300]">{m.user_name}: </span>
              <span className="text-[#111111]">{m.text}</span>
            </div>
          ))
        )}
      </div>

      {error && (
        <p role="alert" className="mt-2 border-2 border-[#111111] bg-[#FF3300] px-3 py-1.5 font-mono text-xs font-bold text-white">
          {error}
        </p>
      )}

      {!user ? (
        <div className="mt-3 border-2 border-[#111111] bg-[#EAEAE2] p-3 text-xs text-[#111111]">
          <Link href="/auth" className="font-bold text-[#FF3300] underline">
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
            className="flex-1 border-2 border-[#111111] bg-[#F4F4F0] px-3 py-2 text-sm text-[#111111] placeholder:text-[#777777] focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            disabled={sending || !text.trim()}
            aria-label="Send chat message"
            className="brutal-btn inline-flex items-center justify-center bg-[#FFCC00] px-3.5 py-2 text-sm font-bold text-[#111111] disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      )}
    </div>
  );
}
