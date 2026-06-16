import { useState } from "react";
import { View, Text, FlatList, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors } from "../../lib/colors";
import { getMyProfileId } from "../../lib/profile";
import { useLeaderboard, type LeaderboardMode } from "../../hooks/useLeaderboard";
import { useAchievements } from "../../hooks/useAchievements";
import { SegmentedControl } from "../../components/social/SegmentedControl";
import { Podium } from "../../components/social/Podium";
import { SectionHeader } from "../../components/social/SectionHeader";
import { InitialsAvatar } from "../../components/game/InitialsAvatar";
import { AchievementCard } from "../../components/social/BadgeIcon";

const MODES: { label: string; value: LeaderboardMode }[] = [
  { label: 'Global', value: 'global' },
  { label: 'Arkadaşlar', value: 'friends' },
  { label: 'Bu Hafta', value: 'week' },
];

export default function LeaderboardScreen() {
  const [mode, setMode] = useState<LeaderboardMode>('global');
  const { entries, loading } = useLeaderboard(mode);
  const { achievements } = useAchievements();
  const myId = getMyProfileId();

  const top3 = entries.slice(0, 3);
  const rest = entries.slice(3);

  return (
    <SafeAreaView style={s.safe}>
      <FlatList
        data={rest}
        keyExtractor={(e) => e.id}
        contentContainerStyle={s.listContent}
        ListHeaderComponent={
          <View style={{ gap: 24 }}>
            <Text style={s.title}>LEADERBOARD</Text>
            <SegmentedControl options={MODES} value={mode} onChange={setMode} />

            {!loading && top3.length > 0 && <Podium top3={top3} myId={myId} />}
            {!loading && entries.length === 0 && (
              <Text style={s.emptyText}>Henüz veri yok.</Text>
            )}

            {rest.length > 0 && <Text style={s.rankListLabel}>SIRALAMA</Text>}
          </View>
        }
        renderItem={({ item, index }) => {
          const isMe = item.id === myId;
          return (
            <View style={[s.rankRow, isMe && s.rankRowMe]}>
              <Text style={[s.rankNum, isMe && s.rankNumMe]}>{index + 4}</Text>
              <InitialsAvatar name={item.display_name} size={36} tint={isMe ? 'coral' : 'teal'} />
              <Text style={[s.rankName, isMe && s.rankNameMe]} numberOfLines={1}>
                {item.display_name}{isMe ? ' (Sen)' : ''}
              </Text>
              <Text style={[s.rankScore, isMe && s.rankNameMe]}>{item.score}</Text>
            </View>
          );
        }}
        ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
        ListFooterComponent={
          <View style={s.achievementsSection}>
            <SectionHeader title="BAŞARIMLAR" />
            <View style={{ gap: 10 }}>
              {achievements.slice(0, 3).map((a) => (
                <AchievementCard key={a.id} achievement={a} />
              ))}
            </View>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  listContent: { padding: 20, paddingBottom: 40 },
  title: { color: colors.textPrimary, fontSize: 20, fontWeight: '900', letterSpacing: 1 },
  emptyText: { color: colors.textMuted, fontSize: 13, textAlign: 'center' },
  rankListLabel: { color: colors.textMuted, fontSize: 13, fontWeight: '800', letterSpacing: 1, marginTop: 4 },

  rankRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 10,
    borderWidth: 1,
    borderColor: '#FFFFFF10',
  },
  rankRowMe: { borderColor: colors.coral + '66', backgroundColor: colors.coral + '14' },
  rankNum: { color: colors.textMuted, fontSize: 14, fontWeight: '800', width: 22 },
  rankNumMe: { color: colors.coral },
  rankName: { flex: 1, color: colors.textPrimary, fontSize: 14, fontWeight: '700' },
  rankNameMe: { color: colors.coral },
  rankScore: { color: colors.textMuted, fontSize: 13, fontWeight: '700' },

  achievementsSection: { marginTop: 28, gap: 12 },
});
