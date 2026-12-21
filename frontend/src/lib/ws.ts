export type WsStatus = "connecting" | "live" | "reconnecting" | "offline";

export function getWsBaseUrl(): string {
  if (process.env.NEXT_PUBLIC_WS_URL) {
    return process.env.NEXT_PUBLIC_WS_URL
      .replace(/^https:\/\//, "wss://")
      .replace(/^http:\/\//, "ws://")
      .replace(/\/$/, "");
  }
  if (typeof window !== "undefined") {
    const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
    return `${proto}//${window.location.hostname}:8000`;
  }
  return "ws://localhost:8000";
}

export class MatchWsClient {
  private ws: WebSocket | null = null;
  private closedByUser = false;
  private retryDelay = 1000;
  private lastSeq = 0;

  constructor(
    private matchId: string,
    initialSeq: number,
    private onMessage: (msg: Record<string, unknown>) => void,
    private onStatus: (status: WsStatus) => void
  ) {
    this.lastSeq = initialSeq;
  }

  updateLastSeq(seq: number) {
    if (seq > this.lastSeq) {
      this.lastSeq = seq;
    }
  }

  connect() {
    this.closedByUser = false;
    this.onStatus(this.lastSeq > 0 ? "reconnecting" : "connecting");

    const url = `${getWsBaseUrl()}/ws?matchId=${encodeURIComponent(this.matchId)}&since=${this.lastSeq}`;
    const socket = new WebSocket(url);
    this.ws = socket;

    socket.onopen = () => {
      this.retryDelay = 1000;
      this.onStatus("live");
    };

    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === "ball" && typeof data.seq === "number") {
          if (data.seq <= this.lastSeq) return;
          this.lastSeq = data.seq;
        }
        this.onMessage(data);
      } catch {
        // ignore malformed frames
      }
    };

    socket.onclose = () => {
      if (this.closedByUser) return;
      this.onStatus(navigator.onLine ? "reconnecting" : "offline");
      setTimeout(() => {
        if (!this.closedByUser) this.connect();
      }, this.retryDelay);
      this.retryDelay = Math.min(this.retryDelay * 1.5, 8000);
    };

    socket.onerror = () => {
      socket.close();
    };
  }

  disconnect() {
    this.closedByUser = true;
    this.ws?.close();
    this.ws = null;
  }
}
