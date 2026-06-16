# Dark UI Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tüm ekranları Jackbox tarzı koyu/dramatik temaya taşı — Deep Navy (#0D0F1E) arka plan, coral CTA, teal/kırmızı blöf renk dili.

**Architecture:** Tek kaynak olarak `src/lib/colors.ts` güncellenir, ardından her ekran ve komponent sırayla yeni token'ları kullanacak şekilde düzenlenir. Oyun mantığına (Supabase, Agora, timer) dokunulmaz.

**Tech Stack:** React Native StyleSheet, NativeWind (kullanılmıyorsa ignore), `src/lib/colors.ts` token sistemi.

---

## Dosya Haritası

| Dosya | Değişiklik |
|---|---|
| `src/lib/colors.ts` | Tüm token'lar dark theme'e taşınır |
| `src/app/index.tsx` | Beige → dark, büyük başlık, dark butonlar |
| `src/app/create-room.tsx` | Beige → dark, input/label güncellemesi |
| `src/app/join-room.tsx` | Beige → dark, input/label güncellemesi |
| `src/app/lobby/[code].tsx` | Beige → dark, player card/mute/start güncellemesi |
| `src/components/game/InitialsAvatar.tsx` | Küçük dokunuş — dark border |
| `src/components/game/ItemCard.tsx` | Frosted glass → dark surface |
| `src/components/game/GameTopBar.tsx` | Timer renkleri ve bar background |
| `src/app/game/[code].tsx` | Reveal/result kartlar dark'a çevrilir, accent renkler güncellenir |

---

## Task 1: colors.ts — Dark Theme Token'ları

**Files:**
- Modify: `src/lib/colors.ts`

- [ ] **Step 1: Token'ları güncelle**

```typescript
export const colors = {
  // Backgrounds
  bg:        '#0D0F1E',
  surface:   '#161827',

  // Accents
  coral:     '#FF6B35',
  teal:      '#00E5CC',
  bluff:     '#FF4D6D',
  gold:      '#FFB800',

  // Text
  textPrimary: '#FFFFFF',
  textMuted:   '#A0A8C0',

  // Legacy aliases (gerekirse silinir)
  mint:      '#00E5CC',
  beige:     '#0D0F1E',
  beigeCard: '#161827',
} as const;

export const overlay = {
  dark:       'rgba(0,0,0,0.40)',
  darkStrong: 'rgba(0,0,0,0.65)',
  surface:    'rgba(22,24,39,0.95)',
} as const;
```

- [ ] **Step 2: Commit**

```bash
git add src/lib/colors.ts
git commit -m "feat: update color tokens to dark theme"
```

---

## Task 2: Home Screen

**Files:**
- Modify: `src/app/index.tsx`

- [ ] **Step 1: Ekranı güncelle**

`src/app/index.tsx` içindeki tüm JSX ve StyleSheet'i şununla değiştir:

```tsx
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { colors } from "../lib/colors";

export default function HomeScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={s.safe}>
      <View style={s.container}>
        <View style={s.hero}>
          <Text style={s.icon}>📦</Text>
          <Text style={s.title}>{"KUTUMDA\nNE VAR?"}</Text>
          <Text style={s.subtitle}>Blöf mü söylüyorsun?</Text>
        </View>

        <View style={s.buttons}>
          <TouchableOpacity style={[s.btn, s.btnPrimary]} onPress={() => router.push("/create-room")}>
            <Text style={s.btnText}>ODA OLUŞTUR</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[s.btn, s.btnOutline]} onPress={() => router.push("/join-room")}>
            <Text style={s.btnOutlineText}>ODAYA KATIL</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28, gap: 56 },
  hero: { alignItems: 'center', gap: 16 },
  icon: { fontSize: 72 },
  title: {
    fontSize: 56,
    fontWeight: '900',
    color: colors.coral,
    textAlign: 'center',
    lineHeight: 64,
    letterSpacing: 2,
  },
  subtitle: { fontSize: 16, color: colors.textMuted, textAlign: 'center' },
  buttons: { width: '100%', gap: 14 },
  btn: { borderRadius: 14, paddingVertical: 18, alignItems: 'center' },
  btnPrimary: { backgroundColor: colors.coral },
  btnOutline: { borderWidth: 2, borderColor: colors.teal },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '800', letterSpacing: 1 },
  btnOutlineText: { color: colors.teal, fontSize: 16, fontWeight: '800', letterSpacing: 1 },
});
```

- [ ] **Step 2: Commit**

```bash
git add src/app/index.tsx
git commit -m "feat: dark theme for Home screen"
```

---

## Task 3: Create Room + Join Room Screens

**Files:**
- Modify: `src/app/create-room.tsx`
- Modify: `src/app/join-room.tsx`

- [ ] **Step 1: create-room.tsx StyleSheet'i değiştir**

`src/app/create-room.tsx` içindeki `return (...)` bloğunu ve `const s = StyleSheet.create(...)` bloğunu şununla değiştir:

```tsx
  return (
    <SafeAreaView style={s.safe}>
      <View style={s.container}>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()}>
          <Text style={s.backBtnText}>← Geri</Text>
        </TouchableOpacity>
        <Text style={s.title}>ODA OLUŞTUR</Text>

        <View style={s.field}>
          <Text style={s.label}>ADIN</Text>
          <TextInput
            style={s.input}
            placeholder="Adını gir"
            placeholderTextColor={colors.textMuted}
            value={name}
            onChangeText={setName}
            autoFocus
            maxLength={20}
          />
        </View>

        <TouchableOpacity
          style={[s.btn, loading && s.btnDisabled]}
          onPress={handleCreate}
          disabled={loading}
        >
          {loading ? <ActivityIndicator color="white" /> : <Text style={s.btnText}>ODA OLUŞTUR</Text>}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { flex: 1, paddingHorizontal: 28, paddingTop: 16, gap: 10 },
  backBtn: { paddingVertical: 8, alignSelf: 'flex-start', marginBottom: 8 },
  backBtnText: { color: colors.textMuted, fontSize: 15, fontWeight: '600' },
  title: { fontSize: 32, fontWeight: '900', color: colors.textPrimary, marginBottom: 16, letterSpacing: 1 },
  field: { gap: 8 },
  label: { fontSize: 12, color: colors.textMuted, fontWeight: '700', letterSpacing: 2 },
  input: {
    backgroundColor: colors.surface,
    color: colors.textPrimary,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#FFFFFF20',
  },
  btn: { backgroundColor: colors.coral, borderRadius: 14, paddingVertical: 18, alignItems: 'center', marginTop: 16 },
  btnDisabled: { opacity: 0.5 },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '800', letterSpacing: 1 },
});
```

- [ ] **Step 2: join-room.tsx StyleSheet'i değiştir**

`src/app/join-room.tsx` içindeki `return (...)` bloğunu ve `const s = StyleSheet.create(...)` bloğunu şununla değiştir:

```tsx
  return (
    <SafeAreaView style={s.safe}>
      <View style={s.container}>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()}>
          <Text style={s.backBtnText}>← Geri</Text>
        </TouchableOpacity>
        <Text style={s.title}>ODAYA KATIL</Text>

        <View style={s.fields}>
          <View style={s.field}>
            <Text style={s.label}>ADIN</Text>
            <TextInput
              style={s.input}
              placeholder="Adını gir"
              placeholderTextColor={colors.textMuted}
              value={name}
              onChangeText={setName}
              autoFocus
              maxLength={20}
            />
          </View>

          <View style={s.field}>
            <Text style={s.label}>ODA KODU</Text>
            <TextInput
              style={[s.input, s.codeInput]}
              placeholder="KUT439"
              placeholderTextColor={colors.textMuted}
              value={code}
              onChangeText={(t) => setCode(t.toUpperCase())}
              maxLength={6}
              autoCapitalize="characters"
            />
          </View>
        </View>

        <TouchableOpacity
          style={[s.btn, loading && s.btnDisabled]}
          onPress={handleJoin}
          disabled={loading}
        >
          {loading ? <ActivityIndicator color="white" /> : <Text style={s.btnText}>KATIL</Text>}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { flex: 1, paddingHorizontal: 28, paddingTop: 16, gap: 10 },
  backBtn: { paddingVertical: 8, alignSelf: 'flex-start', marginBottom: 8 },
  backBtnText: { color: colors.textMuted, fontSize: 15, fontWeight: '600' },
  title: { fontSize: 32, fontWeight: '900', color: colors.textPrimary, marginBottom: 16, letterSpacing: 1 },
  fields: { gap: 16 },
  field: { gap: 8 },
  label: { fontSize: 12, color: colors.textMuted, fontWeight: '700', letterSpacing: 2 },
  input: {
    backgroundColor: colors.surface,
    color: colors.textPrimary,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#FFFFFF20',
  },
  codeInput: { fontSize: 26, fontWeight: '700', letterSpacing: 6, textAlign: 'center' },
  btn: { backgroundColor: colors.coral, borderRadius: 14, paddingVertical: 18, alignItems: 'center', marginTop: 16 },
  btnDisabled: { opacity: 0.5 },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '800', letterSpacing: 1 },
});
```

- [ ] **Step 3: Commit**

```bash
git add src/app/create-room.tsx src/app/join-room.tsx
git commit -m "feat: dark theme for Create Room and Join Room screens"
```

---

## Task 4: Lobby Screen

**Files:**
- Modify: `src/app/lobby/[code].tsx`

- [ ] **Step 1: return bloğunu değiştir**

Mevcut `return (<SafeAreaView ...>)` bloğunu şununla değiştir:

```tsx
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
                  tint={idx === 0 ? 'coral' : 'mint'}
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
```

- [ ] **Step 2: StyleSheet'i değiştir**

Mevcut `const s = StyleSheet.create(...)` bloğunu şununla değiştir:

```typescript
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
```

- [ ] **Step 3: Commit**

```bash
git add src/app/lobby/[code].tsx
git commit -m "feat: dark theme for Lobby screen"
```

---

## Task 5: InitialsAvatar Component

**Files:**
- Modify: `src/components/game/InitialsAvatar.tsx`

- [ ] **Step 1: `tint` tipini genişlet, `mint` → `teal`**

`src/components/game/InitialsAvatar.tsx` içindeki tüm içeriği şununla değiştir:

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
  const bg = tint === 'coral' ? colors.coral : colors.teal;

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
    borderColor: 'rgba(255,255,255,0.2)',
  },
  letter: { color: '#fff', fontWeight: '800' },
});
```

- [ ] **Step 2: Commit**

```bash
git add src/components/game/InitialsAvatar.tsx
git commit -m "feat: dark theme for InitialsAvatar"
```

---

## Task 6: ItemCard Component

**Files:**
- Modify: `src/components/game/ItemCard.tsx`

- [ ] **Step 1: Kartı dark surface'e çevir**

`src/components/game/ItemCard.tsx` içindeki tüm içeriği şununla değiştir:

```tsx
import { useState } from 'react';
import { View, Text, TouchableOpacity, Modal, Pressable, StyleSheet } from 'react-native';
import { colors } from '../../lib/colors';
import type { GameItem } from '../../lib/supabase';

type Props = {
  item: GameItem;
};

export function ItemCard({ item }: Props) {
  const [expanded, setExpanded] = useState(false);

  return (
    <>
      <TouchableOpacity
        style={styles.small}
        onPress={() => setExpanded(true)}
        activeOpacity={0.85}
      >
        <Text style={styles.smallEmoji}>{item.emoji}</Text>
        <Text style={styles.smallLabel} numberOfLines={1}>{item.label}</Text>
        <Text style={styles.hint}>👆 büyüt</Text>
      </TouchableOpacity>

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
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 8,
    alignItems: 'center',
    width: 82,
    borderWidth: 1,
    borderColor: colors.coral + '66',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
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
    backgroundColor: 'rgba(0,0,0,0.8)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modal: {
    backgroundColor: colors.surface,
    borderRadius: 24,
    padding: 36,
    alignItems: 'center',
    width: 280,
    gap: 12,
    borderWidth: 1,
    borderColor: '#FFFFFF15',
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

- [ ] **Step 2: Commit**

```bash
git add src/components/game/ItemCard.tsx
git commit -m "feat: dark theme for ItemCard"
```

---

## Task 7: GameTopBar Component

**Files:**
- Modify: `src/components/game/GameTopBar.tsx`

- [ ] **Step 1: Bar background ve timer renklerini güncelle**

`src/components/game/GameTopBar.tsx` içindeki tüm içeriği şununla değiştir:

```tsx
import { View, Text, StyleSheet } from 'react-native';
import { colors } from '../../lib/colors';
import { InitialsAvatar } from './InitialsAvatar';
import type { RoomPlayer } from '../../lib/supabase';

type Props = {
  players: RoomPlayer[];
  myPlayerId: string;
  scores: Record<string, number>;
  round: number;
  totalRounds: number;
  timeLeft: number | null;
};

export function GameTopBar({ players, myPlayerId, scores, round, totalRounds, timeLeft }: Props) {
  const me = players.find((p) => p.id === myPlayerId);
  const opponent = players.find((p) => p.id !== myPlayerId);
  const myScore = scores[myPlayerId] ?? 0;
  const opponentScore = opponent ? (scores[opponent.id] ?? 0) : 0;

  const timerColor =
    timeLeft === null ? colors.coral
    : timeLeft > 15 ? colors.teal
    : timeLeft > 8  ? '#F59E0B'
    : colors.bluff;

  return (
    <View style={styles.bar}>
      <View style={styles.player}>
        <InitialsAvatar name={me?.name ?? '?'} size={30} tint="coral" />
        <View>
          <Text style={styles.name} numberOfLines={1}>{me?.name ?? '?'}</Text>
          <Text style={[styles.score, { color: colors.coral }]}>{myScore}p</Text>
        </View>
      </View>

      <View style={styles.center}>
        <Text style={styles.round}>{round}/{totalRounds}</Text>
        {timeLeft !== null && (
          <View style={[styles.timerPill, { borderColor: timerColor }]}>
            <Text style={[styles.timerNum, { color: timerColor }]}>{timeLeft}</Text>
            <Text style={styles.timerUnit}> sn</Text>
          </View>
        )}
      </View>

      <View style={[styles.player, styles.playerRight]}>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={styles.name} numberOfLines={1}>{opponent?.name ?? '?'}</Text>
          <Text style={[styles.score, { color: colors.teal }]}>{opponentScore}p</Text>
        </View>
        <InitialsAvatar name={opponent?.name ?? '?'} size={30} tint="mint" />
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
    paddingBottom: 14,
    paddingHorizontal: 14,
    backgroundColor: 'rgba(13,15,30,0.92)',
    borderBottomWidth: 1,
    borderBottomColor: '#FFFFFF10',
  },
  player: { flexDirection: 'row', alignItems: 'center', gap: 7, maxWidth: 110 },
  playerRight: { flexDirection: 'row-reverse' },
  name: { color: '#fff', fontSize: 11, fontWeight: '700' },
  score: { fontSize: 11, fontWeight: '700' },
  center: { alignItems: 'center', gap: 4 },
  round: { color: colors.textMuted, fontSize: 10, fontWeight: '600' },
  timerPill: {
    flexDirection: 'row',
    alignItems: 'baseline',
    borderWidth: 1.5,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 3,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  timerNum: { fontSize: 18, fontWeight: '900' },
  timerUnit: { color: colors.textMuted, fontSize: 9 },
});
```

- [ ] **Step 2: Commit**

```bash
git add src/components/game/GameTopBar.tsx
git commit -m "feat: dark theme for GameTopBar"
```

---

## Task 8: Game Screen — Reveal/Result/Loading Kartlar

**Files:**
- Modify: `src/app/game/[code].tsx`

Sadece `gs = StyleSheet.create(...)` bloğundaki light-colored öğeler güncellenir. Tüm oyun mantığına dokunulmaz.

- [ ] **Step 1: `const gs = StyleSheet.create(...)` bloğunu değiştir**

`src/app/game/[code].tsx` dosyasında `const gs = StyleSheet.create({` ile başlayan bloğu şununla değiştir:

```typescript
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
```

- [ ] **Step 2: `VideoBg` fonksiyonunu güncelle**

```tsx
function VideoBg() {
  return <View style={[StyleSheet.absoluteFillObject, { backgroundColor: colors.bg }]} />;
}
```

- [ ] **Step 3: result fazındaki inline renkleri güncelle**

Game screen içindeki result fazında şu satırları bul ve güncelle:

```tsx
// ESKİ:
<Text style={[gs.resultTitle, { color: iWon ? colors.mint : colors.coral }]}>

// YENİ:
<Text style={[gs.resultTitle, { color: iWon ? colors.teal : colors.bluff }]}>
```

```tsx
// ESKİ:
<Text style={[gs.resultChip, { color: gameState.choice === 'truth' ? colors.mint : colors.coral }]}>

// YENİ:
<Text style={[gs.resultChip, { color: gameState.choice === 'truth' ? colors.teal : colors.bluff }]}>
```

```tsx
// ESKİ:
<Text style={[gs.resultChip, { color: guessCorrect ? colors.mint : colors.coral }]}>

// YENİ:
<Text style={[gs.resultChip, { color: guessCorrect ? colors.teal : colors.bluff }]}>
```

```tsx
// ESKİ (scoreRow):
<Text style={[gs.scoreBig, { color: colors.coral }]}>{myScore}</Text>
<Text style={[gs.scoreBig, { color: colors.mint }]}>{opponentScore}</Text>

// YENİ:
<Text style={[gs.scoreBig, { color: colors.coral }]}>{myScore}</Text>
<Text style={[gs.scoreBig, { color: colors.teal }]}>{opponentScore}</Text>
```

```tsx
// ESKİ (finished scoreRow):
<Text style={[gs.scoreBig, { color: colors.coral, fontSize: 52 }]}>{myScore}</Text>
<Text style={[gs.scoreBig, { color: colors.mint, fontSize: 52 }]}>{opponentScore}</Text>

// YENİ:
<Text style={[gs.scoreBig, { color: colors.coral, fontSize: 52 }]}>{myScore}</Text>
<Text style={[gs.scoreBig, { color: colors.teal, fontSize: 52 }]}>{opponentScore}</Text>
```

```tsx
// ESKİ (guesser playing fazı — roleBadge):
<View style={[gs.roleBadge, { backgroundColor: colors.mint + 'cc' }]}>

// YENİ:
<View style={[gs.roleBadge, { backgroundColor: colors.teal + 'cc' }]}>
```

- [ ] **Step 4: Commit**

```bash
git add src/app/game/[code].tsx
git commit -m "feat: dark theme for Game screen"
```

---

## Doğrulama

1. `npx expo start` ile Metro başlat, simulatörde veya Expo Go'da aç
2. **Home:** Koyu arka plan, büyük coral başlık, iki buton görünmeli
3. **Create Room / Join Room:** Koyu ekran, surface rengi input, coral buton
4. **Lobby:** Koyu ekran, büyük oda kodu, yan yana oyuncu slotları, teal HOST badge
5. **Game — Reveal:** Koyu kart (surface rengi), büyük emoji/isim, DOĞRU ANLAT + ALDAT butonları (teal ve kırmızı)
6. **Game — Playing:** Timer coral renkte, soru input'u koyu
7. **Game — Guessing:** İki büyük buton teal/kırmızı
8. **Game — Result:** Koyu kart, kazanmışsa teal metin, kaybetmişse bluff kırmızısı
9. **Game — Finished:** Büyük skor, Tekrar Oyna coral, Ana Sayfa muted
