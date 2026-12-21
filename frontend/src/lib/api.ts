const API_BASE = process.env.NEXT_PUBLIC_API_URL || "";

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("krikbuzz_token");
}

export function getStoredUser(): { id: string; email: string; name: string; role: string } | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem("krikbuzz_user");
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function setAuth(token: string, user: unknown): void {
  localStorage.setItem("krikbuzz_token", token);
  localStorage.setItem("krikbuzz_user", JSON.stringify(user));
}

export function clearAuth(): void {
  localStorage.removeItem("krikbuzz_token");
  localStorage.removeItem("krikbuzz_user");
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers = new Headers(init.headers || {});
  if (!headers.has("Content-Type") && init.body) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(`${API_BASE}${path}`, { ...init, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.detail || `Request failed (${res.status})`) as Error & { status?: number };
    err.status = res.status;
    throw err;
  }
  return data as T;
}
