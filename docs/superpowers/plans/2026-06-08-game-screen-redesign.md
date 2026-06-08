# Game Screen Redesign — Video Call Layout Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild the game screen from a card-based dark UI to a video-call overlay layout — opponent video full-screen, self-view PiP bottom-right, item card bottom-left, game controls as overlay.

**Architecture:** Absolute-positioned layers stacked over a full-screen video background. Game logic (Supabase realtime, timer, phase transitions) is untouched — only the render section changes. Agora video degrades gracefully to a dark placeholder when the native module is absent (Expo Go).

**Tech Stack:** React Native StyleSheet (absolute positioning), NativeWind v4 (kept for non-layout classes), react-native-agora (audio + video), Supabase Realtime

---

## File Map

| File | Action | Responsibility |
|------|--------|----------------|
| `src/lib/colors.ts` | Create | Design token constants (coral, mint, beige, overlays) |
| `src/components/game/InitialsAvatar.tsx` | Create | Avatar circle with initials + optional score badge |
| `src/components/game/ItemCard.tsx` | Create | Small bottom-left card, tappable → full-screen modal |
| `src/components/game/GameTopBar.tsx` | Create | Absolute overlay: avatars, scores, round, timer |
| `src/lib/agora.ts` | Modify | Add video channel support + mute helpers |
| `src/app/game/[code].tsx` | Major modify | Video-call overlay layout, reveal 12s countdown |

---

## Task 1: Design Tokens

**Files:**
- Create: `src/lib/colors.ts`

- [ ] Create `src/lib/colors.ts`:

```ts
export const colors = {
  coral: '#FF8C69',
  mint: '#98D8C8',
  beige: '#FFFDF9',
  beigeCard: '#FFF5F0',
  textPrimary: '#333333',
  textMuted: '#999999',
} as const;

export const overlay = {
  dark: 'rgba(0,0,0,0.40)',
  darkStrong: 'rgba(0,0,0,0.65)',
  frosted: 'rgba(255,255,255,0.92)',
} as const;
```

- [ ] Commit:

```bash
git add src/lib/colors.ts
git commit -m "feat: design token colors (coral/mint/beige palette)"
```

---

## Task 2: InitialsAvatar Component

**Files:**
- Create: `src/components/game/InitialsAvatar.tsx`

- [ ] Create directory and file:

```bash
mkdir -p src/components/game
```

- [ ] Create `src/components/game/InitialsAvatar.tsx`:

```tsx
import { View, Text, StyleSheet } from 'react-native';
import { colors } from '../../lib/colors';

type Props = {
  name: string;
  size?: number;
  tint?: 'coral' | 'mint';
};

export function InitialsAvatar({ name, size = 28, tint = 'coral' }: Props) {
  const initial = name.trim().charAt(0).toUpperCase();
  const bg = tint === 'coral' ? colors.coral : colors.mint;

  return (
    <View
      style={[
        styles.circle,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: bg },
      ]}
    >
      <Text style={[styles.letter, { fontSize: size * 0.44 }]}>{initial}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
  letter: { color: '#fff', fontWeight: '800' },
});
```

- [ ] Commit:

```bash
git add src/components/game/InitialsAvatar.tsx
git commit -m "feat: InitialsAvatar component"
```

---

## Task 3: ItemCard Component

**Files:**
- Create: `src/components/game/ItemCard.tsx`

- [ ] Create `src/components/game/ItemCard.tsx`:

```tsx
import { useState } from 'react';
import { View, Text, TouchableOpacity, Modal, Pressable, StyleSheet } from 'react-native';
import { colors, overlay } from '../../lib/colors';
import type { GameItem } from '../../lib/supabase';

type Props = {
  item: GameItem;
};

export function ItemCard({ item }: Props) {
  const [expanded, setExpanded] = useState(false);

  return (
    <>
      {/* Small card — absolute bottom-left */}
      <TouchableOpacity
        style={styles.small}
        onPress={() => setExpanded(true)}
        activeOpacity={0.85}
      >
        <Text style={styles.smallEmoji}>{item.emoji}</Text>
        <Text style={styles.smallLabel} numberOfLines={1}>{item.label}</Text>
        <Text style={styles.hint}>👆 büyüt</Text>
      </TouchableOpacity>

      {/* Full-screen modal */}
      <Modal visible={expanded} transparent animationType="fade" statusBarTranslucent>
        <Pressable style={styles.backdrop} onPress={() => setExpanded(false)}>
          <View style={styles.modal}>
            <Text style={styles.bigEmoji}>{item.emoji}</Text>
            <Text style={styles.bigLabel}>{item.label}</Text>
            <Text style={styles.dismiss}>Kapat</Text>
          </View>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  small: {
    position: 'absolute',
    bottom: 90,
    left: 12,
    backgroundColor: overlay.frosted,
    borderRadius: 14,
    padding: 8,
    alignItems: 'center',
    width: 82,
    borderWidth: 2,
    borderColor: colors.coral + '88',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  smallEmoji: { fontSize: 28 },
  smallLabel: {
    color: colors.textPrimary,
    fontSize: 9,
    fontWeight: '800',
    marginTop: 3,
    textAlign: 'center',
  },
  hint: { color: colors.coral, fontSize: 8, marginTop: 2 },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modal: {
    backgroundColor: colors.beige,
    borderRadius: 24,
    padding: 36,
    alignItems: 'center',
    width: 280,
    gap: 12,
  },
  bigEmoji: { fontSize: 80 },
  bigLabel: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.textPrimary,
    textAlign: 'center',
  },
  dismiss: { color: colors.textMuted, fontSize: 14, marginTop: 8 },
});
```

- [ ] Commit:

```bash
git add src/components/game/ItemCard.tsx
git commit -m "feat: ItemCard — small card + modal expand"
```

---

## Task 4: GameTopBar Component

**Files:**
- Create: `src/components/game/GameTopBar.tsx`

- [ ] Create `src/components/game/GameTopBar.tsx`:

```tsx
import { View, Text, StyleSheet } from 'react-native';
import { colors, overlay } from '../../lib/colors';
import { InitialsAvatar } from './InitialsAvatar';
import type { RoomPlayer } from '../../lib/supabase';

type Props = {
  players: RoomPlayer[];
  myPlayerId: string;
  scores: Record<string, number>;
  round: number;
  totalRounds: number;
  timeLeft: number | null; // null = timer not active
};

export function GameTopBar({
  players,
  myPlayerId,
  scores,
  round,
  totalRounds,
  timeLeft,
}: Props) {
  const me = players.find((p) => p.id === myPlayerId);
  const opponent = players.find((p) => p.id !== myPlayerId);
  const myScore = scores[myPlayerId] ?? 0;
  const opponentScore = opponent ? (scores[opponent.id] ?? 0) : 0;

  const timerColor =
    timeLeft === null ? colors.coral
    : timeLeft > 15 ? colors.mint
    : timeLeft > 8 ? '#F59E0B'
    : '#EF4444';

  return (
    <View style={styles.bar}>
      {/* My avatar + score */}
      <View style={styles.player}>
        <InitialsAvatar name={me?.name ?? '?'} size={28} tint="coral" />
        <View>
          <Text style={styles.name} numberOfLines={1}>{me?.name ?? '?'}</Text>
          <Text style={[styles.score, { color: colors.coral }]}>{myScore}p</Text>
        </View>
      </View>

      {/* Center: round + timer */}
      <View style={styles.center}>
        <Text style={styles.round}>{round}/{totalRounds}</Text>
        {timeLeft !== null && (
          <View style={[styles.timerPill, { borderColor: timerColor }]}>
            <Text style={[styles.timerNum, { color: timerColor }]}>{timeLeft}</Text>
            <Text style={styles.timerUnit}> sn</Text>
          </View>
        )}
      </View>

      {/* Opponent avatar + score */}
      <View style={[styles.player, styles.playerRight]}>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={styles.name} numberOfLines={1}>{opponent?.name ?? '?'}</Text>
          <Text style={[styles.score, { color: colors.mint }]}>{opponentScore}p</Text>
        </View>
        <InitialsAvatar name={opponent?.name ?? '?'} size={28} tint="mint" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 52,
    paddingBottom: 12,
    paddingHorizontal: 14,
    backgroundColor: overlay.darkStrong,
  },
  player: { flexDirection: 'row', alignItems: 'center', gap: 7, maxWidth: 110 },
  playerRight: { flexDirection: 'row-reverse' },
  name: { color: '#fff', fontSize: 10, fontWeight: '700' },
  score: { fontSize: 10, fontWeight: '700' },
  center: { alignItems: 'center', gap: 3 },
  round: { color: 'rgba(255,255,255,0.55)', fontSize: 10, fontWeight: '600' },
  timerPill: {
    flexDirection: 'row',
    alignItems: 'baseline',
    borderWidth: 1.5,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 3,
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  timerNum: { fontSize: 16, fontWeight: '900' },
  timerUnit: { color: 'rgba(255,255,255,0.45)', fontSize: 9 },
});
```

- [ ] Commit:

```bash
git add src/components/game/GameTopBar.tsx
git commit -m "feat: GameTopBar overlay — avatars, scores, round, timer"
```

---

## Task 5: Extend Agora for Video

**Files:**
- Modify: `src/lib/agora.ts`

- [ ] Replace the entire contents of `src/lib/agora.ts` with:

```ts
// react-native-agora requires a native development build — not available in Expo Go.
// All functions degrade gracefully when the native module is absent.

type AgoraEngine = {
  initialize: (config: object) => void;
  enableAudio: () => Promise<void>;
  enableVideo: () => Promise<void>;
  startPreview: () => void;
  muteLocalAudioStream: (muted: boolean) => void;
  muteLocalVideoStream: (muted: boolean) => void;
  joinChannel: (token: string, channelName: string, uid: number, options: object) => void;
  leaveChannel: () => void;
  release: () => void;
};

let engine: AgoraEngine | null = null;
let agoraModule: any = null;

function loadAgora() {
  if (agoraModule) return agoraModule;
  const prev = console.error;
  console.error = () => {};
  try {
    agoraModule = require('react-native-agora');
    return agoraModule;
  } catch {
    return null;
  } finally {
    console.error = prev;
  }
}

function getAgoraEngine(): AgoraEngine | null {
  if (engine) return engine;
  const agora = loadAgora();
  if (!agora) return null;
  try {
    const instance = agora.createAgoraRtcEngine();
    instance.initialize({
      appId: process.env.EXPO_PUBLIC_AGORA_APP_ID,
      channelProfile: agora.ChannelProfileType.ChannelProfileCommunication,
    });
    engine = instance;
    return engine;
  } catch {
    return null;
  }
}

export function isAgoraAvailable(): boolean {
  return loadAgora() !== null;
}

/** Audio + video channel — use in game screen (EAS build only) */
export async function joinVideoChannel(channelName: string, uid: number): Promise<boolean> {
  const agora = loadAgora();
  const rtcEngine = getAgoraEngine();
  if (!rtcEngine || !agora) return false;
  await rtcEngine.enableAudio();
  await rtcEngine.enableVideo();
  rtcEngine.startPreview();
  rtcEngine.joinChannel('', channelName, uid, {
    clientRoleType: agora.ClientRoleType.ClientRoleBroadcaster,
  });
  return true;
}

/** Audio-only channel — used by lobby */
export async function joinVoiceChannel(channelName: string, uid: number) {
  const agora = loadAgora();
  const rtcEngine = getAgoraEngine();
  if (!rtcEngine || !agora) throw new Error('Agora native modülü yüklü değil');
  await rtcEngine.enableAudio();
  rtcEngine.joinChannel('', channelName, uid, {
    clientRoleType: agora.ClientRoleType.ClientRoleBroadcaster,
  });
}

export function muteLocalAudio(muted: boolean) {
  engine?.muteLocalAudioStream(muted);
}

export function muteLocalVideo(muted: boolean) {
  engine?.muteLocalVideoStream(muted);
}

export function leaveVoiceChannel() {
  engine?.leaveChannel();
}

export function destroyAgoraEngine() {
  if (engine) {
    engine.release();
    engine = null;
  }
}
```

- [ ] Commit:

```bash
git add src/lib/agora.ts
git commit -m "feat: extend Agora with video support + mute helpers"
```

---

## Task 6: Rebuild Game Screen

**Files:**
- Modify: `src/app/game/[code].tsx`

This task replaces only the **render section and imports** of the game screen. All state, effects, and action handlers (`handleChoice`, `handleGuess`, `handleNextRound`, etc.) are preserved exactly as-is.

- [ ] Replace the import block at the top of `src/app/game/[code].tsx` (lines 1–12):

```tsx
import { useEffect, useState, useRef, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { supabase, type GameState, type RoomPlayer } from '../../lib/supabase';
import { getRandomItem } from '../../data/items';
import { getMyPlayerId } from '../../lib/session';
import { colors, overlay } from '../../lib/colors';
import { InitialsAvatar } from '../../components/game/InitialsAvatar';
import { ItemCard } from '../../components/game/ItemCard';
import { GameTopBar } from '../../components/game/GameTopBar';
```

- [ ] Add reveal countdown constants and state. After the existing line `const [timeLeft, setTimeLeft] = useState<number>(TIMER_SECONDS);` (line 25), insert:

```tsx
const REVEAL_SECONDS = 12;
const [revealLeft, setRevealLeft] = useState(REVEAL_SECONDS);
const [revealReady, setRevealReady] = useState(false);
const revealTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
```

- [ ] Add reveal countdown effect. After the existing timer `useEffect` block (after line 118), insert:

```tsx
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
```

- [ ] Replace the **loading render** (lines 217–224) with:

```tsx
if (loading || !gameState || !myPlayerId) {
  return (
    <View style={gs.loadingScreen}>
      <ActivityIndicator color={colors.coral} size="large" />
      <Text style={gs.loadingText}>Oyun yükleniyor...</Text>
    </View>
  );
}
```

- [ ] Replace the entire **reveal phase block** (lines 227–277) with:

```tsx
if (gameState.phase === 'reveal') {
  if (isDescriber) {
    return (
      <View style={gs.screen}>
        <VideoBg />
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
      <VideoBg />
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
```

- [ ] Replace the entire **playing phase block** (lines 280–351) with:

```tsx
if (gameState.phase === 'playing') {
  const questionsLeft = 3 - gameState.questions_used;

  if (isDescriber) {
    return (
      <View style={gs.screen}>
        <VideoBg />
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
        <ItemCard item={gameState.item} />
        <PiPView />
      </View>
    );
  }

  return (
    <View style={gs.screen}>
      <VideoBg />
      <GameTopBar
        players={players} myPlayerId={myPlayerId}
        scores={gameState.scores} round={gameState.round}
        totalRounds={ROUND_COUNT} timeLeft={timeLeft}
      />
      <View style={gs.roleBadgeWrap}>
        <View style={[gs.roleBadge, { backgroundColor: colors.mint + 'cc' }]}>
          <Text style={gs.roleBadgeText}>👂 Rakip anlatıyor</Text>
        </View>
      </View>
      <PiPView />
      <View style={gs.actionRow}>
        <TouchableOpacity
          style={[gs.btn, questionsLeft > 0 ? gs.btnMint : gs.btnMuted]}
          onPress={handleAskQuestion}
          disabled={questionsLeft === 0}
        >
          <Text style={gs.btnText}>
            {questionsLeft > 0 ? `Soru Sor (${questionsLeft} hak)` : 'Soru hakkın bitti'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
```

- [ ] Replace the entire **guessing phase block** (lines 354–401) with:

```tsx
if (gameState.phase === 'guessing') {
  if (isGuesser) {
    return (
      <View style={gs.screen}>
        <VideoBg />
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
      <VideoBg />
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
```

- [ ] Replace the entire **result phase block** (lines 404–495) with:

```tsx
if (gameState.phase === 'result') {
  const guessCorrect = gameState.guess !== null && gameState.guess === gameState.choice;
  const myScore = gameState.scores[myPlayerId] ?? 0;
  const opponentId = players.find((p) => p.id !== myPlayerId)?.id;
  const opponentScore = opponentId ? (gameState.scores[opponentId] ?? 0) : 0;
  const iWon = (isGuesser && guessCorrect) || (isDescriber && !guessCorrect);
  const isHost = players.find((p) => p.role === 'host')?.id === myPlayerId;

  return (
    <View style={gs.screen}>
      <VideoBg />
      <GameTopBar
        players={players} myPlayerId={myPlayerId}
        scores={gameState.scores} round={gameState.round}
        totalRounds={ROUND_COUNT} timeLeft={null}
      />
      <View style={gs.resultOverlay}>
        <Text style={gs.waitEmoji}>{iWon ? '🎉' : '😅'}</Text>
        <Text style={[gs.resultTitle, { color: iWon ? colors.mint : colors.coral }]}>
          {iWon ? 'KAZANDIN!' : 'KAYBETTİN!'}
        </Text>
        <View style={gs.resultCard}>
          <View style={gs.resultRow}>
            <Text style={{ fontSize: 36 }}>{gameState.item.emoji}</Text>
            <Text style={gs.resultItemLabel}>{gameState.item.label}</Text>
          </View>
          <View style={gs.resultMeta}>
            <Text style={[gs.resultChip, { color: gameState.choice === 'truth' ? colors.mint : colors.coral }]}>
              {gameState.choice === 'truth' ? 'Doğru anlattı ✓' : 'Blöf yaptı 🎭'}
            </Text>
            <Text style={[gs.resultChip, { color: guessCorrect ? colors.mint : colors.coral }]}>
              {gameState.guess === 'truth' ? 'Doğru dedi' : 'Yalan dedi'} {guessCorrect ? '✓' : '✗'}
            </Text>
          </View>
          <View style={gs.scoreRow}>
            <Text style={[gs.scoreBig, { color: colors.coral }]}>{myScore}</Text>
            <Text style={gs.scoreSep}>—</Text>
            <Text style={[gs.scoreBig, { color: colors.mint }]}>{opponentScore}</Text>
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
```

- [ ] Replace the entire **finished phase block** (lines 498–538) with:

```tsx
if (gameState.phase === 'finished') {
  const myScore = gameState.scores[myPlayerId] ?? 0;
  const opponentId = players.find((p) => p.id !== myPlayerId)?.id;
  const opponentScore = opponentId ? (gameState.scores[opponentId] ?? 0) : 0;
  const iWon = myScore > opponentScore;
  const tied = myScore === opponentScore;
  const isHost = players.find((p) => p.role === 'host')?.id === myPlayerId;

  return (
    <View style={gs.screen}>
      <VideoBg />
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
          <Text style={[gs.scoreBig, { color: colors.mint, fontSize: 52 }]}>{opponentScore}</Text>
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
```

- [ ] Delete the **old sub-components** at the bottom of the file (everything from line 543 onwards: `RoundBadge`, `TimerBar`, `ScoreChip`). Replace with new sub-components and StyleSheet:

```tsx
// ── Video background (placeholder — replace with Agora RtcSurfaceView in EAS build) ──
function VideoBg() {
  return <View style={[StyleSheet.absoluteFillObject, { backgroundColor: '#1a1a2e' }]} />;
}

// ── Self-view PiP bottom-right (placeholder — replace with Agora local stream) ──────
function PiPView() {
  return (
    <View style={gs.pip}>
      <Text style={{ fontSize: 22, opacity: 0.4 }}>👤</Text>
    </View>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────────────
const gs = StyleSheet.create({
  screen: { flex: 1 },
  loadingScreen: {
    flex: 1,
    backgroundColor: colors.beige,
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
    backgroundColor: '#2a1a2e',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.3)',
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
  waitText: { color: '#fff', fontSize: 20, fontWeight: '800' },
  waitSub: { color: 'rgba(255,255,255,0.6)', fontSize: 14 },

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
    backgroundColor: 'rgba(255,253,249,0.96)',
    borderRadius: 24,
    padding: 28,
    alignItems: 'center',
    gap: 10,
    width: 270,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 10,
  },
  revealEmoji: { fontSize: 76 },
  revealLabel: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.textPrimary,
    textAlign: 'center',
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
    backgroundColor: overlay.darkStrong,
  },
  btn: {
    flex: 1,
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnMint: { backgroundColor: colors.mint + 'ee' },
  btnCoral: { backgroundColor: colors.coral + 'ee' },
  btnMuted: { backgroundColor: 'rgba(255,255,255,0.15)' },
  btnText: { color: '#fff', fontSize: 13, fontWeight: '800', letterSpacing: 0.5 },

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
  resultTitle: { fontSize: 28, fontWeight: '900', color: '#fff', marginTop: 6 },
  resultCard: {
    backgroundColor: 'rgba(255,253,249,0.95)',
    borderRadius: 20,
    padding: 20,
    width: '100%',
    gap: 10,
    marginTop: 14,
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
});
```

- [ ] Commit:

```bash
git add src/app/game/[code].tsx
git commit -m "feat: rebuild game screen — video-call overlay layout, reveal countdown"
```

---

## Task 7: Verify in Expo Go

- [ ] Start dev server:

```bash
npx expo start
```

- [ ] Test şu akışı iki simülatörde (veya iki tab):
  1. Oda oluştur → lobi → "Oyunu Başlat"
  2. Her iki cihaz `game/[code]` ekranına geçer
  3. **Reveal (describer):** koyu arka plan, ortada item kartı, "Strateji belirle... 12sn" sayacı, 12sn sonra DOĞRU ANLAT / ALDAT butonları
  4. **Reveal (guesser):** "Rakip hazırlanıyor..." metni
  5. **Playing:** item sol altta küçük kart → tıklayınca modal açılır; PiP sağ altta; top bar'da timer sayıyor
  6. **Guessing:** guesser'da iki tahmin butonu
  7. **Result:** sonuç overlay, skorlar, "Sonraki Tur"
  8. **Finished:** final skor, "Tekrar Oyna"

- [ ] Gözlemlenen görsel sorunları düzelt, commit et.

---

## Sonraki Adım: Agora Video (EAS Build Hazır Olunca)

1. `VideoBg` içindeki `View`'i `<RtcSurfaceView canvas={{ uid: remoteUid }} style={StyleSheet.absoluteFillObject} />` ile değiştir
2. `PiPView` içini `<RtcSurfaceView canvas={{ uid: 0 }} style={gs.pip} />` ile değiştir
3. Mount'ta `joinVideoChannel(code, myUid)` çağır
4. `onUserPublished` event'i ile `remoteUid`'i yakala
