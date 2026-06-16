import { View, Text, StyleSheet } from 'react-native';
import { colors } from '../../lib/colors';
import type { AchievementProgress } from '../../hooks/useAchievements';

type Props = {
  achievement: AchievementProgress;
};

// Compact badge variant (Profile screen's badge grid).
export function BadgeIcon({ achievement }: Props) {
  const done = !!achievement.completed_at;
  return (
    <View style={styles.wrap}>
      <View style={[styles.circle, done && styles.circleDone]}>
        <Text style={styles.emoji}>{achievement.icon}</Text>
      </View>
      <Text style={styles.title} numberOfLines={1}>{achievement.title}</Text>
    </View>
  );
}

// Full card variant (Leaderboard "BAŞARIMLAR" teaser) — same data, more detail.
export function AchievementCard({ achievement }: Props) {
  const pct = Math.min(100, Math.round((achievement.progress / achievement.target) * 100));
  return (
    <View style={styles.card}>
      <View style={[styles.circle, !!achievement.completed_at && styles.circleDone]}>
        <Text style={styles.emoji}>{achievement.icon}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.cardTitle}>{achievement.title}</Text>
        <Text style={styles.cardDesc}>{achievement.description}</Text>
        <View style={styles.barTrack}>
          <View style={[styles.barFill, { width: `${pct}%` }]} />
        </View>
        <Text style={styles.cardProgress}>{achievement.progress}/{achievement.target}</Text>
      </View>
      <View style={styles.rewardWrap}>
        <Text style={styles.rewardEmoji}>💎</Text>
        <Text style={styles.rewardText}>{achievement.reward_diamonds}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: 72, alignItems: 'center', gap: 6 },
  circle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: '#FFFFFF15',
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleDone: { borderColor: colors.gold, borderWidth: 2 },
  emoji: { fontSize: 22 },
  title: { color: colors.textPrimary, fontSize: 10, fontWeight: '700', textAlign: 'center' },

  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#FFFFFF10',
  },
  cardTitle: { color: colors.textPrimary, fontSize: 14, fontWeight: '800' },
  cardDesc: { color: colors.textMuted, fontSize: 11, marginTop: 1 },
  barTrack: { height: 5, borderRadius: 3, backgroundColor: '#FFFFFF15', marginTop: 6, overflow: 'hidden' },
  barFill: { height: 5, borderRadius: 3, backgroundColor: colors.teal },
  cardProgress: { color: colors.textMuted, fontSize: 10, marginTop: 3 },
  rewardWrap: { alignItems: 'center', gap: 2 },
  rewardEmoji: { fontSize: 16 },
  rewardText: { color: colors.gold, fontSize: 11, fontWeight: '800' },
});
