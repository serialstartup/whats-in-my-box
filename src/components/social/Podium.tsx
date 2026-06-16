import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../lib/colors';
import { InitialsAvatar } from '../game/InitialsAvatar';
import type { LeaderboardEntry } from '../../hooks/useLeaderboard';

type Props = {
  top3: LeaderboardEntry[];
  myId?: string | null;
};

// Real ranking is always sorted strictly descending by score (unlike the
// wireframe's mock data, where #1 had a lower score than #2/#3).
export function Podium({ top3, myId }: Props) {
  const [first, second, third] = top3;
  return (
    <View style={styles.row}>
      <PodiumSlot entry={second} rank={2} myId={myId} />
      <PodiumSlot entry={first} rank={1} myId={myId} />
      <PodiumSlot entry={third} rank={3} myId={myId} />
    </View>
  );
}

function PodiumSlot({ entry, rank, myId }: { entry?: LeaderboardEntry; rank: 1 | 2 | 3; myId?: string | null }) {
  if (!entry) return <View style={{ flex: 1 }} />;
  const barHeight = rank === 1 ? 64 : rank === 2 ? 46 : 34;
  const avatarSize = rank === 1 ? 64 : 52;

  return (
    <View style={styles.slot}>
      {rank === 1 && <Ionicons name="trophy" size={20} color={colors.gold} style={{ marginBottom: 2 }} />}
      <InitialsAvatar name={entry.display_name} size={avatarSize} tint={rank === 1 ? 'coral' : 'teal'} />
      <Text style={styles.name} numberOfLines={1}>
        {entry.display_name}{entry.id === myId ? ' (Sen)' : ''}
      </Text>
      <Text style={styles.score}>{entry.score}</Text>
      <View style={[styles.bar, { height: barHeight }]}>
        <Text style={styles.rankNum}>{rank}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 8 },
  slot: { flex: 1, alignItems: 'center', gap: 4 },
  name: { color: colors.textPrimary, fontSize: 12, fontWeight: '700', maxWidth: 90 },
  score: { color: colors.textMuted, fontSize: 11, fontWeight: '700' },
  bar: {
    width: '70%',
    marginTop: 6,
    backgroundColor: colors.surface,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    borderWidth: 1,
    borderColor: '#FFFFFF15',
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingTop: 4,
  },
  rankNum: { color: colors.textMuted, fontSize: 13, fontWeight: '900' },
});
