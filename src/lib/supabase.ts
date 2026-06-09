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
};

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
};
