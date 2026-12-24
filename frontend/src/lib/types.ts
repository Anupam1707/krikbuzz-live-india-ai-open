export interface User {
  id: string;
  email: string;
  name: string;
  role: "fan" | "admin";
}

export interface Ball {
  type: "ball";
  id: number;
  match_id: string;
  seq: number;
  innings: number;
  over_num: number;
  ball_in_over: number;
  is_legal: boolean;
  extra_type: string | null;
  runs_off_bat: number;
  extras: number;
  total_runs: number;
  is_wicket: boolean;
  wicket_kind: string | null;
  batter: string;
  non_striker: string;
  bowler: string;
  commentary: string | null;
  created_at?: string;
}

export interface Scoreboard {
  runs: number;
  wickets: number;
  legal_balls: number;
  overs: string;
  run_rate: number;
  current_innings: number;
  current_over: number;
  batting_team: string;
  bowling_team: string;
  last_seq: number;
  current_batter: string | null;
  current_non_striker: string | null;
  current_bowler: string | null;
  target?: number | null;
  required_run_rate?: number;
  partnership?: { runs: number; balls: number };
  pressure_index?: number;
  win_probability?: Record<string, number>;
  over_breakdown?: { over: number; runs: number; wickets: number }[];
  batters: { name: string; runs: number; balls: number; fours: number; sixes: number; out: boolean }[];
  bowlers: { name: string; overs: string; runs: number; wickets: number }[];
}

export interface MatchData {
  id: string;
  title: string;
  team_a: string;
  team_b: string;
  overs_per_innings: number;
  status: string;
  current_innings: number;
  scoreboard: Scoreboard;
  innings_summaries?: { innings: number; summary_text: string; highlights: string[] }[];
}

export interface Prediction {
  id: string;
  match_id: string;
  innings: number;
  over_num: number;
  bucket: "0-5" | "6-10" | "11+";
  points_awarded: number | null;
}

export interface LeaderboardEntry {
  user_id: string;
  name: string;
  points: number;
  predictions_count: number;
}

export interface ChatMessage {
  type: "chat";
  id: string;
  match_id: string;
  user_id: string;
  user_name: string;
  text: string;
  created_at: string;
}
