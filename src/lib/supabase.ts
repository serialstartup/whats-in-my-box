import { createClient } from "@supabase/supabase-js";
import AsyncStorage from "@react-native-async-storage/async-storage";

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

export type GamePhase =
  | "reveal"
  | "playing"
  | "guessing"
  | "result"
  | "finished";

export type GameItem = {
  id: string;
  label: string;
  emoji: string;
};

export type RoundLogEntry = {
  describerId: string;
  choice: "truth" | "bluff";
  guess: "truth" | "bluff";
  correct: boolean;
};

export type GameState = {
  round: number;
  phase: GamePhase;
  describer_id: string;
  item: GameItem;
  choice: "truth" | "bluff" | null;
  timer_end: string | null;
  questions_used: number;
  questions: string[];
  guess: "truth" | "bluff" | null;
  scores: Record<string, number>;
  // Per-round history, used once at the 'finished' phase to tally each
  // player's "Toplam Kandırma" / "Doğru Anlatım" contribution for finish_game().
  roundLog?: RoundLogEntry[];
  // Unique per play-through, NOT the same as the room code: "Tekrar Oyna" reuses
  // the same room/code for a second match, but finish_game()'s idempotency check
  // needs a fresh key per match so the rematch's results aren't silently dropped.
  matchId?: string;
};

// Used to key finish_game()'s idempotency check (see GameState.matchId above).
export function generateMatchId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export type Room = {
  id: string;
  code: string;
  status: "waiting" | "playing" | "finished";
  game_state: GameState | null;
  created_at: string;
};

export type RoomPlayer = {
  id: string;
  room_id: string;
  name: string;
  role: "host" | "guest";
  created_at: string;
  profile_id?: string | null;
};
