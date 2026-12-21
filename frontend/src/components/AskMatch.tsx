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
    <div className="rounded-xl border border-emerald-900/60 bg-pitch-900/50 p-4">
      <div className="flex items-center gap-2 text-sm font-bold text-white">
        <Sparkles className="h-4 w-4 text-emerald-400" />
        <span>Ask the Match (Grounded AI)</span>
      </div>
      <p className="mt-1 text-xs text-emerald-300/70">
        Answers strictly from stored match data — never invents stats.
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
            className="rounded-full border border-emerald-800 bg-pitch-950 px-2.5 py-1 text-xs text-emerald-200 hover:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-400"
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
          className="flex-1 rounded-xl border border-emerald-800 bg-pitch-950 px-3 py-2 text-sm text-white placeholder:text-emerald-400/50 focus:border-emerald-400 focus:outline-none"
        />
        <button
          type="button"
          onClick={handleVoice}
          aria-label="Voice question"
          className="inline-flex items-center justify-center rounded-xl border border-emerald-800 bg-pitch-950 px-3 py-2 text-emerald-300 hover:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-400"
        >
          {listening ? <MicOff className="h-4 w-4 text-rose-400" /> : <Mic className="h-4 w-4" />}
        </button>
        <button
          type="submit"
          disabled={loading || !question.trim()}
          className="rounded-xl bg-emerald-500 px-4 py-2 text-sm font-bold text-black hover:bg-emerald-400 disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-emerald-300"
        >
          {loading ? "..." : "Ask"}
        </button>
      </form>

      {error && <p role="alert" className="mt-2 text-xs text-rose-400">{error}</p>}

      {answer && (
        <div className="mt-3 rounded-xl border border-emerald-700/50 bg-black/40 p-3 text-sm leading-relaxed text-emerald-50">
          {answer}
        </div>
      )}
    </div>
  );
}
