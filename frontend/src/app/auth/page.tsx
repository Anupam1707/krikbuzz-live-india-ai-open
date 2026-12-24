"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiFetch, setAuth } from "@/lib/api";
import { User } from "@/lib/types";

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const path = mode === "login" ? "/api/auth/login" : "/api/auth/signup";
      const body = mode === "login" ? { email, password } : { email, password, name };
      const res = await apiFetch<{ token: string; user: User }>(path, {
        method: "POST",
        body: JSON.stringify(body),
      });
      setAuth(res.token, res.user);
      router.push("/");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4">
      <div className="brutal-card p-6">
        <Link href="/" className="font-mono text-xs font-bold uppercase text-[#FF3300] hover:underline">
          ← Back to Live Match
        </Link>
        <h1 className="font-display mt-3 text-2xl font-extrabold uppercase text-[#111111]">
          {mode === "login" ? "Sign in to Pavilion" : "Join the Pavilion"}
        </h1>
        <p className="mt-1 font-mono text-xs text-[#555555]">
          Predict overs, climb the leaderboard, and join live fan chat.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-3">
          {mode === "signup" && (
            <div>
              <label htmlFor="name" className="block font-mono text-xs font-bold uppercase text-[#111111]">
                Name
              </label>
              <input
                id="name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full border-2 border-[#111111] bg-[#F4F4F0] px-3 py-2 text-sm text-[#111111] focus:bg-white focus:outline-none"
              />
            </div>
          )}

          <div>
            <label htmlFor="email" className="block font-mono text-xs font-bold uppercase text-[#111111]">
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full border-2 border-[#111111] bg-[#F4F4F0] px-3 py-2 text-sm text-[#111111] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="password" className="block font-mono text-xs font-bold uppercase text-[#111111]">
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full border-2 border-[#111111] bg-[#F4F4F0] px-3 py-2 text-sm text-[#111111] focus:bg-white focus:outline-none"
            />
          </div>

          {error && (
            <p role="alert" className="border-2 border-[#111111] bg-[#FF3300] px-3 py-2 font-mono text-xs font-bold text-white">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="brutal-btn w-full bg-[#FFCC00] py-2.5 font-mono text-xs font-bold uppercase text-[#111111] disabled:opacity-50"
          >
            {loading ? "Please wait..." : mode === "login" ? "Sign in" : "Sign up"}
          </button>
        </form>

        <div className="mt-4 flex items-center justify-between text-xs text-[#555555]">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setEmail("fan@krikbuzz.live");
              setPassword("FanPass123!");
            }}
            className="brutal-btn bg-[#EAEAE2] px-2.5 py-1 font-mono text-[11px] font-bold uppercase text-[#111111]"
          >
            Fill Demo Fan
          </button>
          <div>
            {mode === "login" ? (
              <>
                New here?{" "}
                <button type="button" onClick={() => setMode("signup")} className="font-bold text-[#FF3300] underline">
                  Create account
                </button>
              </>
            ) : (
              <>
                Already have an account?{" "}
                <button type="button" onClick={() => setMode("login")} className="font-bold text-[#FF3300] underline">
                  Sign in
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
