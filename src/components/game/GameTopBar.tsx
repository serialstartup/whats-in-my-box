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
