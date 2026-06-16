import { useEffect, useState, useRef, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  StyleSheet,
  TextInput,
  StyleProp,
  ViewStyle,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { supabase, generateMatchId, type GameState, type RoomPlayer } from '../../lib/supabase';
import { getRandomItem, getRandomItemExcluding } from '../../data/items';
import { getMyPlayerId } from '../../lib/session';
import { sendHeartbeat } from '../../lib/presence';
import { joinVideoChannel, leaveVoiceChannel, destroyAgoraEngine } from '../../lib/agora';
import { colors } from '../../lib/colors';
import { ItemCard } from '../../components/game/ItemCard';
import { GameTopBar } from '../../components/game/GameTopBar';

const ROUND_COUNT = 3;
const TIMER_SECONDS = 30;

export default function GameScreen() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const router = useRouter();

  const [gameState, setGameState] = useState<GameState | null>(null);
  const [players, setPlayers] = useState<RoomPlayer[]>([]);
  const [roomId, setRoomId] = useState<string | null>(null);
  const [myPlayerId, setMyPlayerId] = useState<string | null>(null);
  const [timeLeft, setTimeLeft] = useState<number>(TIMER_SECONDS);
  const [loading, setLoading] = useState(true);
  const [questionText, setQuestionText] = useState('');
  const [remoteUid, setRemoteUid] = useState<number | null>(null);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const uidRef = useRef(Math.floor(Math.random() * 100000));

  const REVEAL_SECONDS = 12;
  const [revealLeft, setRevealLeft] = useState(REVEAL_SECONDS);
  const [revealReady, setRevealReady] = useState(false);
  const revealTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // ── Load initial state ───────────────────────────────────────────────────
  useEffect(() => {
    if (!code) return;
    loadRoom();
  }, [code]);

  // ── Agora video ──────────────────────────────────────────────────────────
  useEffect(() => {
    if (!code) return;
    joinVideoChannel(code, uidRef.current, setRemoteUid).catch((e) =>
      console.warn('[Agora] Video bağlantısı kurulamadı:', e)
    );
    sendHeartbeat('in_game');
    return () => {
      leaveVoiceChannel();
      destroyAgoraEngine();
      sendHeartbeat('online');
    };
  }, [code]);

  async function loadRoom() {
    const { data: room } = await supabase
      .from("rooms")
      .select("id, game_state")
      .eq("code", code)
      .single();

    if (!room) {
      Alert.alert("Hata", "Oda bulunamadı.");
      router.back();
      return;
    }

    setRoomId(room.id);

    const { data: roomPlayers } = await supabase
      .from("room_players")
      .select()
      .eq("room_id", room.id)
      .order("created_at");

    if (roomPlayers) setPlayers(roomPlayers);

    if (room.game_state) setGameState(room.game_state as GameState);

    setLoading(false);
  }

  // ── Real-time subscription ───────────────────────────────────────────────
  useEffect(() => {
    if (!roomId) return;

    const channel = supabase
      .channel(`game-${code}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "rooms", filter: `id=eq.${roomId}` },
        (payload) => {
          const updated = payload.new as { game_state: GameState };
          if (updated.game_state) setGameState(updated.game_state);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [roomId, code]);

  useEffect(() => {
    if (players.length === 0) return;
    const stored = getMyPlayerId();
    if (stored && players.find((p) => p.id === stored)) {
      setMyPlayerId(stored);
    }
  }, [players]);

  // ── Timer countdown ──────────────────────────────────────────────────────
  useEffect(() => {
    if (gameState?.phase !== "playing" || !gameState.timer_end) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    function tick() {
      const end = new Date(gameState!.timer_end!).getTime();
      const remaining = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setTimeLeft(remaining);
      if (remaining === 0) {
        if (timerRef.current) clearInterval(timerRef.current);
        // Only the describer triggers phase transition to avoid race
        if (myPlayerId === gameState!.describer_id) {
          advanceToGuessing();
        }
      }
    }

    tick();
    timerRef.current = setInterval(tick, 500);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [gameState?.phase, gameState?.timer_end, myPlayerId]);

  // ── Record finished game (once per match) ───────────────────────────────
  const finishReportedRef = useRef<string | null>(null);
  useEffect(() => {
    if (gameState?.phase !== 'finished' || !myPlayerId || !gameState) return;
    const matchKey = gameState.matchId ?? code ?? '';
    if (!matchKey || finishReportedRef.current === matchKey) return;
    finishReportedRef.current = matchKey;

    const me = players.find((p) => p.id === myPlayerId);
    const opponent = players.find((p) => p.id !== myPlayerId);
    if (!me?.profile_id) return; // no persistent profile linked yet — skip silently

    const myScore = gameState.scores[myPlayerId] ?? 0;
    const opponentScore = opponent ? (gameState.scores[opponent.id] ?? 0) : 0;
    const roundLog = gameState.roundLog ?? [];
    // "Toplam Kandırma": describer chose to bluff and the guesser was fooled.
    const bluffsSucceeded = roundLog.filter(
      (r) => r.describerId === myPlayerId && r.choice === 'bluff' && !r.correct
    ).length;
    // "Doğru Anlatım": describer chose "✓ DOĞRU ANLAT" (told the truth) this round.
    const truthsNarrated = roundLog.filter(
      (r) => r.describerId === myPlayerId && r.choice === 'truth'
    ).length;

    supabase
      .rpc('finish_game', {
        p_room_code: matchKey,
        p_me_profile_id: me.profile_id,
        p_opponent_profile_id: opponent?.profile_id ?? null,
        p_opponent_name: opponent?.name ?? '?',
        p_my_score: myScore,
        p_opponent_score: opponentScore,
        p_rounds_played: gameState.round,
        p_bluffs_succeeded: bluffsSucceeded,
        p_truths_guessed: truthsNarrated,
      })
      .then(({ error }) => {
        if (error) console.warn('[finish_game] failed', error);
      });
  }, [gameState?.phase, gameState?.matchId, myPlayerId, players]);

  // ── Helpers ──────────────────────────────────────────────────────────────
  const isDescriber = myPlayerId === gameState?.describer_id;
  const isGuesser = myPlayerId !== gameState?.describer_id && myPlayerId !== null;

  // ── Reveal countdown ─────────────────────────────────────────────────────
  useEffect(() => {
    if (gameState?.phase !== 'reveal' || !isDescriber) {
      if (revealTimerRef.current) clearInterval(revealTimerRef.current);
      setRevealLeft(REVEAL_SECONDS);
      setRevealReady(false);
      return;
    }
    setRevealLeft(REVEAL_SECONDS);
    setRevealReady(false);
    revealTimerRef.current = setInterval(() => {
      setRevealLeft((prev) => {
        if (prev <= 1) {
          clearInterval(revealTimerRef.current!);
          setRevealReady(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => {
      if (revealTimerRef.current) clearInterval(revealTimerRef.current);
    };
  }, [gameState?.phase, isDescriber]);

  const updateGameState = useCallback(
    async (patch: Partial<GameState>) => {
      if (!roomId || !gameState) return;
      const next = { ...gameState, ...patch };
      await supabase.from("rooms").update({ game_state: next }).eq("id", roomId);
    },
    [roomId, gameState]
  );

  // ── Actions ──────────────────────────────────────────────────────────────
  async function handleChoice(choice: "truth" | "bluff") {
    const timerEnd = new Date(Date.now() + TIMER_SECONDS * 1000).toISOString();
    await updateGameState({ choice, phase: "playing", timer_end: timerEnd });
  }

  async function handleAskQuestion() {
    if (!gameState || gameState.questions_used >= 3 || !questionText.trim()) return;
    const updatedQuestions = [...(gameState.questions ?? []), questionText.trim()];
    await updateGameState({
      questions_used: gameState.questions_used + 1,
      questions: updatedQuestions,
    });
    setQuestionText('');
  }

  async function advanceToGuessing() {
    await updateGameState({ phase: "guessing" });
  }

  async function handleGuess(guess: "truth" | "bluff") {
    if (!gameState) return;
    const correct =
      (guess === "truth" && gameState.choice === "truth") ||
      (guess === "bluff" && gameState.choice === "bluff");

    const scores = { ...(gameState.scores ?? {}) };
    const winner = correct ? myPlayerId! : gameState.describer_id;
    scores[winner] = (scores[winner] ?? 0) + 1;

    const roundLog = [
      ...(gameState.roundLog ?? []),
      { describerId: gameState.describer_id, choice: gameState.choice!, guess, correct },
    ];

    await updateGameState({ guess, phase: "result", scores, roundLog });
  }

  async function handleNextRound() {
    if (!gameState || !players.length) return;
    const nextRound = gameState.round + 1;

    if (nextRound > ROUND_COUNT) {
      await updateGameState({ phase: "finished" });
      await supabase.from("rooms").update({ status: "finished" }).eq("id", roomId!);
      return;
    }

    // Swap describer: find the other player
    const otherPlayer = players.find((p) => p.id !== gameState.describer_id);
    const nextDescriberId = otherPlayer?.id ?? gameState.describer_id;
    const nextItem = getRandomItemExcluding(gameState.item.id);

    await updateGameState({
      round: nextRound,
      phase: "reveal",
      describer_id: nextDescriberId,
      item: { id: nextItem.id, label: nextItem.label, emoji: nextItem.emoji },
      choice: null,
      timer_end: null,
      questions_used: 0,
      questions: [],
      guess: null,
    });
  }

  async function handlePlayAgain() {
    if (!roomId || !players.length) return;
    const item = getRandomItem();
    const hostPlayer = players.find((p) => p.role === "host")!;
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
  }

  // ── Loading ──────────────────────────────────────────────────────────────
  if (loading || !gameState || !myPlayerId) {
    return (
      <View style={gs.loadingScreen}>
        <ActivityIndicator color={colors.coral} size="large" />
        <Text style={gs.loadingText}>Oyun yükleniyor...</Text>
      </View>
    );
  }

  // ── Phase: reveal ────────────────────────────────────────────────────────
  if (gameState.phase === 'reveal') {
    if (isDescriber) {
      return (
        <View style={gs.screen}>
          <VideoBg remoteUid={remoteUid} />
          <GameTopBar
            players={players} myPlayerId={myPlayerId}
            scores={gameState.scores} round={gameState.round}
            totalRounds={ROUND_COUNT} timeLeft={null}
          />
          <View style={gs.revealCenter}>
            <View style={gs.revealCard}>
              <Text style={gs.revealEmoji}>{gameState.item.emoji}</Text>
              <Text style={gs.revealLabel}>{gameState.item.label}</Text>
              {!revealReady && (
                <Text style={gs.revealHint}>Strateji belirle... {revealLeft}sn</Text>
              )}
            </View>
          </View>
          {revealReady && (
            <View style={gs.actionRow}>
              <TouchableOpacity
                style={[gs.btn, gs.btnMint]}
                onPress={() => handleChoice('truth')}
              >
                <Text style={gs.btnText}>✓ DOĞRU ANLAT</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[gs.btn, gs.btnCoral]}
                onPress={() => handleChoice('bluff')}
              >
                <Text style={gs.btnText}>✗ ALDAT</Text>
              </TouchableOpacity>
            </View>
          )}
          <PiPView />
        </View>
      );
    }

    return (
      <View style={gs.screen}>
        <VideoBg remoteUid={remoteUid} />
        <GameTopBar
          players={players} myPlayerId={myPlayerId}
          scores={gameState.scores} round={gameState.round}
          totalRounds={ROUND_COUNT} timeLeft={null}
        />
        <View style={gs.centeredOverlay}>
          <Text style={gs.waitEmoji}>🕵️</Text>
          <Text style={gs.waitText}>Rakip hazırlanıyor...</Text>
        </View>
        <PiPView />
      </View>
    );
  }

  // ── Phase: playing ───────────────────────────────────────────────────────
  if (gameState.phase === 'playing') {
    const questionsLeft = 3 - gameState.questions_used;

    if (isDescriber) {
      return (
        <View style={gs.screen}>
          <VideoBg remoteUid={remoteUid} />
          <GameTopBar
            players={players} myPlayerId={myPlayerId}
            scores={gameState.scores} round={gameState.round}
            totalRounds={ROUND_COUNT} timeLeft={timeLeft}
          />
          <View style={gs.roleBadgeWrap}>
            <View style={gs.roleBadge}>
              <Text style={gs.roleBadgeText}>🎙 Sen anlatıyorsun</Text>
            </View>
          </View>
          {gameState.questions && gameState.questions.length > 0 && (
            <View style={gs.questionBanner}>
              <Text style={gs.questionBannerText}>
                ❓ {gameState.questions[gameState.questions.length - 1]}
              </Text>
            </View>
          )}
          <ItemCard item={gameState.item} />
          <PiPView />
        </View>
      );
    }

    return (
      <View style={gs.screen}>
        <VideoBg remoteUid={remoteUid} />
        <GameTopBar
          players={players} myPlayerId={myPlayerId}
          scores={gameState.scores} round={gameState.round}
          totalRounds={ROUND_COUNT} timeLeft={timeLeft}
        />
        <View style={gs.roleBadgeWrap}>
          <View style={[gs.roleBadge, { backgroundColor: colors.teal + 'cc' }]}>
            <Text style={gs.roleBadgeText}>👂 Rakip anlatıyor</Text>
          </View>
        </View>
        <PiPView />
        <View style={gs.questionInputArea}>
          <TextInput
            style={gs.questionInput}
            placeholder={questionsLeft > 0 ? `Soru sor (${questionsLeft} hak)` : 'Soru hakkın bitti'}
            placeholderTextColor="rgba(255,255,255,0.45)"
            value={questionText}
            onChangeText={setQuestionText}
            editable={questionsLeft > 0}
            returnKeyType="send"
            onSubmitEditing={handleAskQuestion}
            maxLength={80}
          />
          <TouchableOpacity
            style={[gs.sendBtn, (questionsLeft === 0 || !questionText.trim()) && gs.sendBtnDisabled]}
            onPress={handleAskQuestion}
            disabled={questionsLeft === 0 || !questionText.trim()}
          >
            <Text style={gs.sendBtnText}>Gönder</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // ── Phase: guessing ──────────────────────────────────────────────────────
  if (gameState.phase === 'guessing') {
    if (isGuesser) {
      return (
        <View style={gs.screen}>
          <VideoBg remoteUid={remoteUid} />
          <GameTopBar
            players={players} myPlayerId={myPlayerId}
            scores={gameState.scores} round={gameState.round}
            totalRounds={ROUND_COUNT} timeLeft={null}
          />
          <View style={gs.centeredOverlay}>
            <Text style={gs.waitEmoji}>🤔</Text>
            <Text style={gs.waitText}>Tahmin Vakti!</Text>
            <Text style={gs.waitSub}>Gerçeği mi söyledi?</Text>
          </View>
          <PiPView />
          <View style={gs.actionRow}>
            <TouchableOpacity style={[gs.btn, gs.btnMint]} onPress={() => handleGuess('truth')}>
              <Text style={gs.btnText}>DOĞRU SÖYLÜYOR 🟢</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[gs.btn, gs.btnCoral]} onPress={() => handleGuess('bluff')}>
              <Text style={gs.btnText}>YALAN SÖYLÜYOR 🔴</Text>
            </TouchableOpacity>
          </View>
        </View>
      );
    }

    return (
      <View style={gs.screen}>
        <VideoBg remoteUid={remoteUid} />
        <GameTopBar
          players={players} myPlayerId={myPlayerId}
          scores={gameState.scores} round={gameState.round}
          totalRounds={ROUND_COUNT} timeLeft={null}
        />
        <View style={gs.centeredOverlay}>
          <Text style={gs.waitEmoji}>⏳</Text>
          <Text style={gs.waitText}>Rakip tahmin ediyor...</Text>
        </View>
        <PiPView />
      </View>
    );
  }

  // ── Phase: result ────────────────────────────────────────────────────────
  if (gameState.phase === 'result') {
    const guessCorrect = gameState.guess !== null && gameState.guess === gameState.choice;
    const myScore = gameState.scores[myPlayerId] ?? 0;
    const opponentId = players.find((p) => p.id !== myPlayerId)?.id;
    const opponentScore = opponentId ? (gameState.scores[opponentId] ?? 0) : 0;
    const iWon = (isGuesser && guessCorrect) || (isDescriber && !guessCorrect);
    const isHost = players.find((p) => p.role === 'host')?.id === myPlayerId;

    return (
      <View style={gs.screen}>
        <VideoBg remoteUid={remoteUid} />
        <GameTopBar
          players={players} myPlayerId={myPlayerId}
          scores={gameState.scores} round={gameState.round}
          totalRounds={ROUND_COUNT} timeLeft={null}
        />
        <View style={gs.resultOverlay}>
          <Text style={gs.waitEmoji}>{iWon ? '🎉' : '😅'}</Text>
          <Text style={[gs.resultTitle, { color: iWon ? colors.teal : colors.bluff }]}>
            {iWon ? 'KAZANDIN!' : 'KAYBETTİN!'}
          </Text>
          <View style={gs.resultCard}>
            <View style={gs.resultRow}>
              <Text style={{ fontSize: 36 }}>{gameState.item.emoji}</Text>
              <Text style={gs.resultItemLabel}>{gameState.item.label}</Text>
            </View>
            <View style={gs.resultMeta}>
              <Text style={[gs.resultChip, { color: gameState.choice === 'truth' ? colors.teal : colors.bluff }]}>
                {gameState.choice === 'truth' ? 'Doğru anlattı ✓' : 'Blöf yaptı 🎭'}
              </Text>
              <Text style={[gs.resultChip, { color: guessCorrect ? colors.teal : colors.bluff }]}>
                {gameState.guess === 'truth' ? 'Doğru dedi' : 'Yalan dedi'} {guessCorrect ? '✓' : '✗'}
              </Text>
            </View>
            <View style={gs.scoreRow}>
              <Text style={[gs.scoreBig, { color: colors.coral }]}>{myScore}</Text>
              <Text style={gs.scoreSep}>—</Text>
              <Text style={[gs.scoreBig, { color: colors.teal }]}>{opponentScore}</Text>
            </View>
          </View>
          {isHost ? (
            <TouchableOpacity
              style={[gs.btn, gs.btnCoral, { marginTop: 14, width: '100%' }]}
              onPress={handleNextRound}
            >
              <Text style={gs.btnText}>
                {gameState.round < ROUND_COUNT
                  ? `Sonraki Tur → (${gameState.round}/${ROUND_COUNT})`
                  : 'Sonuçları Gör →'}
              </Text>
            </TouchableOpacity>
          ) : (
            <View style={{ alignItems: 'center', marginTop: 18 }}>
              <ActivityIndicator color={colors.coral} />
              <Text style={{ color: '#fff', fontSize: 12, marginTop: 6 }}>
                Oda sahibi devam ettiriyor...
              </Text>
            </View>
          )}
        </View>
      </View>
    );
  }

  // ── Phase: finished ──────────────────────────────────────────────────────
  if (gameState.phase === 'finished') {
    const myScore = gameState.scores[myPlayerId] ?? 0;
    const opponentId = players.find((p) => p.id !== myPlayerId)?.id;
    const opponentScore = opponentId ? (gameState.scores[opponentId] ?? 0) : 0;
    const iWon = myScore > opponentScore;
    const tied = myScore === opponentScore;
    const isHost = players.find((p) => p.role === 'host')?.id === myPlayerId;

    return (
      <View style={gs.screen}>
        <VideoBg remoteUid={remoteUid} />
        <View style={gs.finishedOverlay}>
          <Text style={{ fontSize: 72 }}>{tied ? '🤝' : iWon ? '🏆' : '🥈'}</Text>
          <Text style={gs.resultTitle}>
            {tied ? 'Berabere!' : iWon ? 'Kazandın!' : 'Kaybettin!'}
          </Text>
          <Text style={{ color: 'rgba(255,255,255,0.55)', fontSize: 13, marginTop: 4 }}>
            {ROUND_COUNT} tur tamamlandı
          </Text>
          <View style={[gs.scoreRow, { marginTop: 20 }]}>
            <Text style={[gs.scoreBig, { color: colors.coral, fontSize: 52 }]}>{myScore}</Text>
            <Text style={[gs.scoreSep, { fontSize: 28 }]}>—</Text>
            <Text style={[gs.scoreBig, { color: colors.teal, fontSize: 52 }]}>{opponentScore}</Text>
          </View>
          <View style={{ gap: 10, width: '100%', marginTop: 28 }}>
            {isHost && (
              <TouchableOpacity style={[gs.btn, gs.btnCoral]} onPress={handlePlayAgain}>
                <Text style={gs.btnText}>Tekrar Oyna</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity style={[gs.btn, gs.btnMuted]} onPress={() => router.replace('/')}>
              <Text style={[gs.btnText, { color: '#fff' }]}>Ana Sayfa</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  }

  return null;
}

function RtcView({ uid, style }: { uid: number; style: StyleProp<ViewStyle> }) {
  let RtcSurfaceView: any = null;
  try {
    RtcSurfaceView = require('react-native-agora').RtcSurfaceView;
  } catch {}
  if (!RtcSurfaceView) return <View style={style} />;
  return <RtcSurfaceView canvas={{ uid }} style={style} />;
}

function VideoBg({ remoteUid }: { remoteUid: number | null }) {
  if (remoteUid === null) {
    return <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.bg }]} />;
  }
  return <RtcView uid={remoteUid} style={StyleSheet.absoluteFill} />;
}

function PiPView() {
  let RtcSurfaceView: any = null;
  try {
    RtcSurfaceView = require('react-native-agora').RtcSurfaceView;
  } catch {}
  return (
    <View style={gs.pip}>
      {RtcSurfaceView
        ? <RtcSurfaceView canvas={{ uid: 0 }} style={StyleSheet.absoluteFill} />
        : <Text style={{ fontSize: 22, opacity: 0.4 }}>👤</Text>
      }
    </View>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────────────
const gs = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  loadingScreen: {
    flex: 1,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: { color: colors.textMuted, fontSize: 14 },

  pip: {
    position: 'absolute',
    bottom: 90,
    right: 12,
    width: 64,
    height: 80,
    borderRadius: 14,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },

  roleBadgeWrap: {
    position: 'absolute',
    top: 115,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  roleBadge: {
    backgroundColor: colors.coral + 'cc',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 4,
  },
  roleBadgeText: { color: '#fff', fontSize: 11, fontWeight: '700' },

  centeredOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  waitEmoji: { fontSize: 58 },
  waitText: { color: '#fff', fontSize: 22, fontWeight: '900' },
  waitSub: { color: colors.textMuted, fontSize: 14 },

  revealCenter: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  revealCard: {
    backgroundColor: colors.surface,
    borderRadius: 24,
    padding: 32,
    alignItems: 'center',
    gap: 12,
    width: 280,
    borderWidth: 1,
    borderColor: '#FFFFFF15',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 10,
  },
  revealEmoji: { fontSize: 80 },
  revealLabel: {
    fontSize: 24,
    fontWeight: '900',
    color: colors.textPrimary,
    textAlign: 'center',
    letterSpacing: 1,
  },
  revealHint: { color: colors.coral, fontSize: 13, fontWeight: '600' },

  actionRow: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 14,
    paddingBottom: 30,
    paddingTop: 12,
    backgroundColor: 'rgba(13,15,30,0.95)',
    borderTopWidth: 1,
    borderTopColor: '#FFFFFF10',
  },
  btn: {
    flex: 1,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnMint: { backgroundColor: colors.teal },
  btnCoral: { backgroundColor: colors.bluff },
  btnMuted: { backgroundColor: colors.surface, borderWidth: 1, borderColor: '#FFFFFF20' },
  btnText: { color: '#fff', fontSize: 14, fontWeight: '900', letterSpacing: 1 },

  resultOverlay: {
    position: 'absolute',
    top: 90,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  resultTitle: { fontSize: 32, fontWeight: '900', color: '#fff', marginTop: 6, letterSpacing: 1 },
  resultCard: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 20,
    width: '100%',
    gap: 10,
    marginTop: 14,
    borderWidth: 1,
    borderColor: '#FFFFFF15',
  },
  resultRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  resultItemLabel: { fontSize: 16, fontWeight: '800', color: colors.textPrimary, flex: 1 },
  resultMeta: { flexDirection: 'row', gap: 14, flexWrap: 'wrap' },
  resultChip: { fontSize: 13, fontWeight: '700' },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    marginTop: 8,
  },
  scoreBig: { fontSize: 36, fontWeight: '900' },
  scoreSep: { color: colors.textMuted, fontSize: 18 },

  finishedOverlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingTop: 60,
  },

  questionBanner: {
    position: 'absolute',
    bottom: 160,
    left: 16,
    right: 16,
    backgroundColor: colors.surface,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#FFFFFF15',
  },
  questionBannerText: { color: '#fff', fontSize: 14, fontWeight: '500' },

  questionInputArea: {
    position: 'absolute',
    bottom: 40,
    left: 16,
    right: 16,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  questionInput: {
    flex: 1,
    backgroundColor: colors.surface,
    color: '#fff',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    borderWidth: 1,
    borderColor: '#FFFFFF20',
  },
  sendBtn: {
    backgroundColor: colors.teal,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  sendBtnDisabled: { opacity: 0.4 },
  sendBtnText: { color: colors.bg, fontWeight: '800', fontSize: 14 },
});
