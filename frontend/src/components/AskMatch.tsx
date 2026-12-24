"use client";

import { FormEvent, useState } from "react";
import { Mic, MicOff, Sparkles } from "lucide-react";
import { apiFetch } from "@/lib/api";

interface AskMatchProps {
  matchId: string;
}

const QUICK_PROMPTS = [
  "Who is the top scorer?",
  "What is the current score and run rate?",
  "Who has taken the most wickets?",
];

export default function AskMatch({ matchId }: AskMatchProps) {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submitQuestion(q: string) {
    if (!q.trim()) return;
    setError(null);
    setLoading(true);
    try {
      const res = await apiFetch<{ answer: string }>(`/api/matches/${matchId}/ask`, {
        method: "POST",
        body: JSON.stringify({ question: q.trim() }),
      });
      setAnswer(res.answer);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to ask the match");
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    submitQuestion(question);
  }

  function handleVoice() {
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        onresult: (e: { results: { [i: number]: { [j: number]: { transcript: string } } } }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        onresult: (e: { results: { [i: number]: { [j: number]: { transcript: string } } } }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      };
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setError("Voice input is not supported in this browser.");
      return;
    }
    const rec = new SpeechRec();
    rec.lang = "en-IN";
    setListening(true);
    rec.onresult = (e) => {
      const transcript = e.results[0][0].transcript;
      setQuestion(transcript);
      submitQuestion(transcript);
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    rec.start();
  }

  return (
    <div className="brutal-card p-4">
      <div className="flex items-center gap-2 font-display text-sm font-extrabold uppercase text-[#111111]">
        <Sparkles className="h-4 w-4 text-[#FF3300]" />
        <span>Ask the Match (Grounded AI)</span>
      </div>
      <p className="mt-1 font-mono text-[11px] text-[#555555]">
        Answers strictly from stored match data — zero invented stats.
      </p>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {QUICK_PROMPTS.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => {
              setQuestion(p);
              submitQuestion(p);
            }}
            className="border-2 border-[#111111] bg-[#EAEAE2] px-2.5 py-1 font-mono text-[11px] font-bold text-[#111111] hover:bg-[#FFCC00] transition"
          >
            {p}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="mt-3 flex gap-2">
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask about batters, bowlers, or score..."
          aria-label="Ask the match question"
          className="flex-1 border-2 border-[#111111] bg-[#F4F4F0] px-3 py-2 text-sm text-[#111111] placeholder:text-[#777777] focus:bg-white focus:outline-none"
        />
        <button
          type="button"
          onClick={handleVoice}
          aria-label="Voice question"
          className="brutal-btn inline-flex items-center justify-center bg-[#EAEAE2] px-3 py-2 text-[#111111]"
        >
          {listening ? <MicOff className="h-4 w-4 text-[#FF3300]" /> : <Mic className="h-4 w-4" />}
        </button>
        <button
          type="submit"
          disabled={loading || !question.trim()}
          className="brutal-btn bg-[#111111] px-4 py-2 font-mono text-xs font-bold uppercase text-white disabled:opacity-50"
        >
          {loading ? "..." : "Ask"}
        </button>
      </form>

      {error && <p role="alert" className="mt-2 font-mono text-xs font-bold text-[#FF3300]">{error}</p>}

      {answer && (
        <div className="font-editorial mt-3 border-2 border-[#111111] bg-[#FFCC00]/30 p-3 text-base italic leading-snug text-[#111111]">
          {answer}
        </div>
      )}
    </div>
  );
}
