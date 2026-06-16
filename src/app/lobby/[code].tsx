import { useEffect, useState, useRef } from "react";
import { View, Text, TouchableOpacity, ActivityIndicator, Share, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { supabase, generateMatchId, type RoomPlayer, type GameState } from "../../lib/supabase";
import { joinVoiceChannel, leaveVoiceChannel, destroyAgoraEngine, muteLocalAudio } from "../../lib/agora";
import { getRandomItem } from "../../data/items";
import { getMyPlayerId } from "../../lib/session";
import { sendHeartbeat } from "../../lib/presence";
import { InitialsAvatar } from "../../components/game/InitialsAvatar";
import { colors } from "../../lib/colors";

export default function LobbyScreen() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const router = useRouter();
  const [players, setPlayers] = useState<RoomPlayer[]>([]);
  const [roomId, setRoomId] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [starting, setStarting] = useState(false);
  const uidRef = useRef(Math.floor(Math.random() * 100000));

  useEffect(() => {
    if (!code) return;

    loadPlayers();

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
    sendHeartbeat('in_game');

    return () => {
      supabase.removeChannel(channel);
      leaveVoiceChannel();
      destroyAgoraEngine();
      sendHeartbeat('online');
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
      questions: [],
      guess: null,
      scores: {},
      matchId: generateMatchId(),
    };

    await supabase
      .from("rooms")
      .update({ game_state: initialState, status: "playing" })
      .eq("id", roomId);

    router.replace(`/game/${code}`);
  }

  async function handleLeave() {
    const myPlayerId = getMyPlayerId();
    if (!myPlayerId || !roomId) {
      router.replace('/');
      return;
    }
    await supabase.from('room_players').delete().eq('id', myPlayerId);
    if (isHost) {
      await supabase.from('rooms').delete().eq('id', roomId);
    }
    router.replace('/');
  }

  function toggleMute() {
    const next = !isMuted;
    setIsMuted(next);
    muteLocalAudio(next);
  }

  async function handleShare() {
    await Share.share({
      message: `Kutumda Ne Var? oynamak ister misin? Oda kodum: ${code}`,
    });
  }

  const myPlayerId = getMyPlayerId();
  const isHost = players.find((p) => p.role === "host")?.id === myPlayerId;
  const isReady = players.length >= 2;

  return (
    <SafeAreaView style={s.safe}>
      <View style={s.container}>

        {/* Code section */}
        <View style={s.codeSection}>
          <Text style={s.codeLabel}>ODA KODU</Text>
          <View style={s.codeRow}>
            <Text style={s.code}>{code}</Text>
            <TouchableOpacity style={s.shareBtn} onPress={handleShare}>
              <Text style={s.shareBtnText}>Paylaş</Text>
            </TouchableOpacity>
          </View>
          <TouchableOpacity onPress={handleLeave}>
            <Text style={s.leaveText}>Odadan Ayrıl</Text>
          </TouchableOpacity>
        </View>

        {/* Players */}
        <View style={s.playersRow}>
          {[0, 1].map((idx) => {
            const player = players[idx];
            return (
              <View key={idx} style={s.playerSlot}>
                <InitialsAvatar
                  name={player?.name ?? '?'}
                  size={56}
                  tint={idx === 0 ? 'coral' : 'teal'}
                />
                <Text style={s.playerName} numberOfLines={1}>
                  {player?.name ?? '...'}
                </Text>
                {player?.role === 'host' && (
                  <View style={s.hostBadge}>
                    <Text style={s.hostBadgeText}>HOST</Text>
                  </View>
                )}
                {!player && (
                  <Text style={s.waiting}>Bekleniyor…</Text>
                )}
              </View>
            );
          })}
        </View>

        {/* Footer */}
        <View style={s.footer}>
          <TouchableOpacity
            style={[s.muteBtn, isMuted && s.muteBtnMuted]}
            onPress={toggleMute}
          >
            <Text style={s.muteBtnText}>{isMuted ? '🔇 Sessiz' : '🎙️ Mikrofon Açık'}</Text>
          </TouchableOpacity>

          {isHost ? (
            <TouchableOpacity
              style={[s.startBtn, (!isReady || starting) && s.startBtnDisabled]}
              disabled={!isReady || starting}
              onPress={handleStartGame}
            >
              {starting ? (
                <ActivityIndicator color="white" />
              ) : (
                <Text style={s.startBtnText}>
                  {isReady ? 'OYUNU BAŞLAT' : 'OYUNCU BEKLENİYOR…'}
                </Text>
              )}
            </TouchableOpacity>
          ) : (
            <View style={s.guestWait}>
              <Text style={s.guestWaitText}>
                {isReady ? 'Oda sahibi başlatacak…' : 'Oyuncu bekleniyor…'}
              </Text>
            </View>
          )}
        </View>

      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { flex: 1, paddingHorizontal: 28, paddingTop: 32, gap: 32 },

  codeSection: { gap: 6 },
  codeLabel: { fontSize: 12, fontWeight: '700', color: colors.textMuted, letterSpacing: 2 },
  codeRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  code: { fontSize: 44, fontWeight: '900', color: colors.textPrimary, letterSpacing: 6 },
  shareBtn: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: '#FFFFFF20',
  },
  shareBtnText: { color: colors.teal, fontWeight: '700', fontSize: 13 },
  leaveText: { fontSize: 13, fontWeight: '600', color: colors.bluff, marginTop: 4 },

  playersRow: { flexDirection: 'row', gap: 16 },
  playerSlot: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: 18,
    paddingVertical: 20,
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#FFFFFF10',
  },
  playerName: { fontSize: 14, fontWeight: '700', color: colors.textPrimary, textAlign: 'center' },
  hostBadge: {
    backgroundColor: colors.teal + '33',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: colors.teal + '66',
  },
  hostBadgeText: { color: colors.teal, fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  waiting: { fontSize: 12, color: colors.textMuted },

  footer: { marginTop: 'auto', marginBottom: 16, gap: 12 },
  muteBtn: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FFFFFF15',
  },
  muteBtnMuted: { borderColor: colors.bluff + '66' },
  muteBtnText: { fontSize: 15, fontWeight: '600', color: colors.textPrimary },
  startBtn: { backgroundColor: colors.coral, borderRadius: 14, paddingVertical: 18, alignItems: 'center' },
  startBtnDisabled: { opacity: 0.4 },
  startBtnText: { color: '#fff', fontSize: 16, fontWeight: '800', letterSpacing: 1 },
  guestWait: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    paddingVertical: 18,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FFFFFF10',
  },
  guestWaitText: { color: colors.textMuted, fontSize: 15, fontWeight: '600' },
});
