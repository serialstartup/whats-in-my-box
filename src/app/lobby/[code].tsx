import { useEffect, useState, useRef } from "react";
import { View, Text, TouchableOpacity, ActivityIndicator, Share, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { supabase, type RoomPlayer, type GameState } from "../../lib/supabase";
import { joinVoiceChannel, leaveVoiceChannel, destroyAgoraEngine, muteLocalAudio } from "../../lib/agora";
import { getRandomItem } from "../../data/items";
import { getMyPlayerId } from "../../lib/session";
import { InitialsAvatar } from "../../components/game/InitialsAvatar";
import { colors } from "../../lib/colors";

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
      questions: [],
      guess: null,
      scores: {},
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
        <View style={s.codeSection}>
          <View style={s.codeLabelRow}>
            <Text style={s.codeLabel}>ODA KODU</Text>
            <TouchableOpacity onPress={handleLeave}>
              <Text style={s.leaveText}>Ayrıl</Text>
            </TouchableOpacity>
          </View>
          <View style={s.codeRow}>
            <Text style={s.code}>{code}</Text>
            <TouchableOpacity style={s.shareBtn} onPress={handleShare}>
              <Text style={s.shareBtnText}>Paylaş</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={s.section}>
          <Text style={s.sectionLabel}>OYUNCULAR</Text>

          {players.map((player, idx) => (
            <View key={player.id} style={s.playerCard}>
              <InitialsAvatar
                name={player.name}
                size={42}
                tint={idx === 0 ? 'coral' : 'mint'}
              />
              <View style={s.playerInfo}>
                <Text style={s.playerName}>{player.name}</Text>
                <Text style={s.playerRole}>
                  {player.role === "host" ? "Oda sahibi" : "Katıldı"}
                </Text>
              </View>
            </View>
          ))}

          {players.length < 2 && (
            <View style={s.waitingCard}>
              <Text style={s.waitingText}>2. oyuncu bekleniyor...</Text>
            </View>
          )}
        </View>

        <View style={s.footer}>
          <TouchableOpacity
            style={[s.muteBtn, isMuted && s.muteBtnMuted]}
            onPress={toggleMute}
          >
            <Text style={s.muteBtnText}>{isMuted ? "🔇 Sessizde" : "🎙️ Aktif"}</Text>
            {!voiceReady && (
              <Text style={s.voiceNote}>(Ses: EAS Build gerekli)</Text>
            )}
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
                  {isReady ? "Oyunu Başlat" : "Oyuncu Bekleniyor"}
                </Text>
              )}
            </TouchableOpacity>
          ) : (
            <View style={s.guestWait}>
              <Text style={s.guestWaitText}>
                {isReady ? "Oda sahibi oyunu başlatacak..." : "Oyuncu Bekleniyor"}
              </Text>
            </View>
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.beige },
  container: { flex: 1, paddingHorizontal: 28, paddingTop: 32, gap: 28 },
  codeSection: { gap: 6 },
  codeLabelRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  codeLabel: { fontSize: 11, fontWeight: '700', color: colors.textMuted, letterSpacing: 1.5 },
  leaveText: { fontSize: 13, fontWeight: '600', color: '#EF4444' },
  codeRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  code: { fontSize: 40, fontWeight: '800', color: colors.coral, letterSpacing: 6 },
  shareBtn: { backgroundColor: colors.coral + '20', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 6 },
  shareBtnText: { color: colors.coral, fontWeight: '700', fontSize: 13 },
  section: { gap: 10 },
  sectionLabel: { fontSize: 11, fontWeight: '700', color: colors.textMuted, letterSpacing: 1.5 },
  playerCard: { backgroundColor: colors.beigeCard, borderRadius: 18, paddingHorizontal: 16, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 12 },
  playerInfo: { flex: 1 },
  playerName: { fontSize: 16, fontWeight: '600', color: colors.textPrimary },
  playerRole: { fontSize: 12, color: colors.textMuted, marginTop: 1 },
  waitingCard: { backgroundColor: colors.beigeCard, borderRadius: 18, paddingVertical: 18, alignItems: 'center', borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#ddd' },
  waitingText: { fontSize: 14, color: colors.textMuted },
  footer: { marginTop: 'auto', marginBottom: 16, gap: 10 },
  muteBtn: { backgroundColor: colors.mint, borderRadius: 16, paddingVertical: 12, alignItems: 'center' },
  muteBtnMuted: { backgroundColor: '#ddd' },
  muteBtnText: { fontSize: 15, fontWeight: '600', color: colors.textPrimary },
  voiceNote: { fontSize: 11, color: colors.textMuted, marginTop: 2 },
  startBtn: { backgroundColor: colors.coral, borderRadius: 20, paddingVertical: 16, alignItems: 'center' },
  startBtnDisabled: { backgroundColor: '#ccc' },
  startBtnText: { color: '#fff', fontSize: 17, fontWeight: '700' },
  guestWait: { backgroundColor: colors.beigeCard, borderRadius: 20, paddingVertical: 16, alignItems: 'center' },
  guestWaitText: { color: colors.textMuted, fontSize: 15, fontWeight: '600' },
});
