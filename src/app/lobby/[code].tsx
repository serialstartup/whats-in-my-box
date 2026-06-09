import { useEffect, useState, useRef } from "react";
import { View, Text, TouchableOpacity, ActivityIndicator } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { supabase, type RoomPlayer, type GameState } from "../../lib/supabase";
import { joinVoiceChannel, leaveVoiceChannel, destroyAgoraEngine } from "../../lib/agora";
import { getRandomItem } from "../../data/items";
import { getMyPlayerId } from "../../lib/session";

export default function LobbyScreen() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const router = useRouter();
  const [players, setPlayers] = useState<RoomPlayer[]>([]);
  const [roomId, setRoomId] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [voiceReady, setVoiceReady] = useState(false);
  const [starting, setStarting] = useState(false);
  const uidRef = useRef(Math.floor(Math.random() * 100000));

  useEffect(() => {
    if (!code) return;

    loadPlayers();

    // Listen for game_state being set — navigate all players to game screen
    const channel = supabase
      .channel(`lobby-${code}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "room_players" },
        () => { loadPlayers(); }
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "rooms" },
        (payload) => {
          const updated = payload.new as { game_state: GameState | null; status: string };
          if (updated.status === "playing" && updated.game_state?.phase === "reveal") {
            router.replace(`/game/${code}`);
          }
        }
      )
      .subscribe();

    joinVoice();

    return () => {
      supabase.removeChannel(channel);
      leaveVoiceChannel();
      destroyAgoraEngine();
    };
  }, [code]);

  async function loadPlayers() {
    const { data: room } = await supabase
      .from("rooms")
      .select("id")
      .eq("code", code)
      .single();

    if (!room) return;
    setRoomId(room.id);

    const { data } = await supabase
      .from("room_players")
      .select()
      .eq("room_id", room.id)
      .order("created_at");

    if (data) setPlayers(data);
  }

  async function joinVoice() {
    try {
      await joinVoiceChannel(code!, uidRef.current);
      setVoiceReady(true);
    } catch (err) {
      console.warn("Ses bağlantısı kurulamadı:", err);
    }
  }

  async function handleStartGame() {
    if (!roomId || players.length < 2) return;
    setStarting(true);

    const hostPlayer = players.find((p) => p.role === "host")!;
    const item = getRandomItem();

    const initialState: GameState = {
      round: 1,
      phase: "reveal",
      describer_id: hostPlayer.id,
      item: { id: item.id, label: item.label, emoji: item.emoji },
      choice: null,
      timer_end: null,
      questions_used: 0,
      guess: null,
      scores: {},
    };

    await supabase
      .from("rooms")
      .update({ game_state: initialState, status: "playing" })
      .eq("id", roomId);

    // Host navigates immediately; guest navigates via real-time listener above
    router.replace(`/game/${code}`);
  }

  function toggleMute() {
    setIsMuted((prev) => !prev);
  }

  const myPlayerId = getMyPlayerId();
  const isHost = players.find((p) => p.role === "host")?.id === myPlayerId;
  const isReady = players.length >= 2;

  return (
    <View className="flex-1 bg-slate-900 px-8 pt-16 gap-8">
      <View className="gap-2">
        <Text className="text-slate-400 text-sm">Oda Kodu</Text>
        <Text className="text-white text-4xl font-bold tracking-widest">{code}</Text>
      </View>

      <View className="gap-4">
        <Text className="text-slate-400 text-sm">Oyuncular</Text>

        {players.map((player) => (
          <View
            key={player.id}
            className="bg-slate-800 rounded-2xl px-5 py-4 flex-row items-center gap-3"
          >
            <View className="w-10 h-10 rounded-full bg-violet-600 items-center justify-center">
              <Text className="text-white font-bold text-base">
                {player.name[0].toUpperCase()}
              </Text>
            </View>
            <View className="flex-1">
              <Text className="text-white font-semibold text-base">{player.name}</Text>
              <Text className="text-slate-400 text-xs">
                {player.role === "host" ? "Oda sahibi" : "Katıldı"}
              </Text>
            </View>
          </View>
        ))}

        {players.length < 2 && (
          <View className="bg-slate-800 rounded-2xl px-5 py-4 border border-dashed border-slate-600 items-center">
            <Text className="text-slate-500">2. oyuncu bekleniyor...</Text>
          </View>
        )}
      </View>

      <View className="gap-3 mt-auto mb-8">
        <TouchableOpacity
          className="bg-slate-700 rounded-2xl py-3 items-center"
          onPress={toggleMute}
        >
          <Text className="text-white font-medium">
            {isMuted ? "🔇 Sessizde" : "🎙️ Aktif"}
          </Text>
          {!voiceReady && (
            <Text className="text-slate-500 text-xs mt-1">
              (Ses: EAS Build gerekli)
            </Text>
          )}
        </TouchableOpacity>

        {isHost ? (
          <TouchableOpacity
            className={`rounded-2xl py-4 items-center ${
              isReady && !starting ? "bg-emerald-600" : "bg-slate-700 opacity-50"
            }`}
            disabled={!isReady || starting}
            onPress={handleStartGame}
          >
            {starting ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text className="text-white text-lg font-semibold">
                {isReady ? "Oyunu Başlat" : "Oyuncu Bekleniyor"}
              </Text>
            )}
          </TouchableOpacity>
        ) : (
          <View className="rounded-2xl py-4 items-center bg-slate-800">
            <Text className="text-slate-400 font-semibold">
              {isReady ? "Oda sahibi oyunu başlatacak..." : "Oyuncu Bekleniyor"}
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}
