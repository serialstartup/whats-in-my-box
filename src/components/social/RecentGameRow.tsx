import { View, Text, StyleSheet } from 'react-native';
import { colors } from '../../lib/colors';
import { InitialsAvatar } from '../game/InitialsAvatar';
import { formatRelativeTime } from '../../lib/time';
import type { GameHistoryRow } from '../../hooks/useRecentGames';

type Props = {
  game: GameHistoryRow;
};

export function RecentGameRow({ game }: Props) {
  const won = game.result === 'win';
  return (
    <View style={styles.row}>
      <View style={styles.opponent}>
        <InitialsAvatar name={game.opponent_name_snapshot} size={32} tint="teal" />
        <View>
          <Text style={styles.name} numberOfLines={1}>{game.opponent_name_snapshot}</Text>
          <Text style={styles.time}>{formatRelativeTime(game.played_at)}</Text>
        </View>
      </View>
      <View style={styles.result}>
        <View style={[styles.pill, { backgroundColor: won ? colors.teal + '33' : colors.bluff + '33' }]}>
          <Text style={[styles.pillText, { color: won ? colors.teal : colors.bluff }]}>
            {won ? 'KAZANDIN' : game.result === 'tie' ? 'BERABERE' : 'KAYBETTİN'}
          </Text>
        </View>
        <Text style={styles.score}>{game.my_score} - {game.opponent_score}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#FFFFFF10',
  },
  opponent: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  name: { color: colors.textPrimary, fontSize: 14, fontWeight: '700' },
  time: { color: colors.textMuted, fontSize: 11, marginTop: 2 },
  result: { alignItems: 'flex-end', gap: 4 },
  pill: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
  pillText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  score: { color: colors.textPrimary, fontSize: 13, fontWeight: '700' },
});
