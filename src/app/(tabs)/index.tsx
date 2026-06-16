import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "../../lib/colors";
import { useProfile } from "../../lib/profile";
import { useFriendsList, usePendingRequestCount } from "../../hooks/useFriends";
import { useRecentGames } from "../../hooks/useRecentGames";
import { getLeagueProgress } from "../../lib/leagues";
import { SectionHeader } from "../../components/social/SectionHeader";
import { StatusDotAvatar } from "../../components/social/StatusDotAvatar";
import { RecentGameRow } from "../../components/social/RecentGameRow";

export default function HomeScreen() {
  const router = useRouter();
  const { profile } = useProfile();
  const { friends } = useFriendsList(6);
  const { games } = useRecentGames(5);
  const pendingCount = usePendingRequestCount();

  const leagueProgress = getLeagueProgress(profile?.season_points ?? 0);

  return (
    <SafeAreaView style={s.safe}>
      <ScrollView contentContainerStyle={s.container} showsVerticalScrollIndicator={false}>
        {/* Top row */}
        <View style={s.topRow}>
          <View style={s.topRowLeft}>
            <StatusDotAvatar name={profile?.display_name ?? '?'} size={44} />
            <View>
              <Text style={s.greetingName}>{profile?.display_name ?? 'Oyuncu'}</Text>
              <Text style={s.greetingSub}>Hoş geldin!</Text>
            </View>
          </View>
          <TouchableOpacity style={s.bellWrap}>
            <Ionicons name="notifications-outline" size={24} color={colors.textPrimary} />
            {pendingCount > 0 && <View style={s.bellBadge} />}
          </TouchableOpacity>
        </View>

        {/* Season card */}
        <View style={s.seasonCard}>
          <View style={s.seasonHeaderRow}>
            <Ionicons name="trophy" size={18} color={colors.gold} />
            <Text style={s.seasonLabel}>Sezon {profile?.season_number ?? 1}</Text>
          </View>
          <Text style={s.seasonPoints}>{profile?.season_points ?? 0}</Text>
          <Text style={s.seasonPointsLabel}>Sezon Puanın</Text>

          <View style={s.leagueRow}>
            <View style={s.leagueBarTrack}>
              <View
                style={[
                  s.leagueBarFill,
                  {
                    width: leagueProgress.pointsForNextLeague
                      ? `${Math.min(100, (leagueProgress.pointsIntoLeague / leagueProgress.pointsForNextLeague) * 100)}%`
                      : '100%',
                  },
                ]}
              />
            </View>
            <Text style={s.leagueText}>
              {leagueProgress.league}
              {leagueProgress.pointsForNextLeague != null &&
                `  ${leagueProgress.pointsIntoLeague}/${leagueProgress.pointsForNextLeague}`}
            </Text>
          </View>
        </View>

        {/* CTA buttons — unchanged behavior from the original splash screen */}
        <View style={s.buttons}>
          <TouchableOpacity style={[s.btn, s.btnPrimary]} onPress={() => router.push("/create-room")}>
            <Ionicons name="add-circle-outline" size={20} color="#fff" />
            <Text style={s.btnText}>ODA OLUŞTUR</Text>
            <Text style={s.btnSubtext}>Yeni bir oda kur</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[s.btn, s.btnOutline]} onPress={() => router.push("/join-room")}>
            <Ionicons name="log-in-outline" size={20} color={colors.teal} />
            <Text style={s.btnOutlineText}>ODAYA KATIL</Text>
            <Text style={s.btnOutlineSubtext}>Odaya katıl</Text>
          </TouchableOpacity>
        </View>

        {/* Online friends */}
        <View style={s.section}>
          <SectionHeader title="ONLINE ARKADAŞLAR" onSeeAll={() => router.push('/(tabs)/friends')} />
          {friends.length === 0 ? (
            <Text style={s.emptyText}>Henüz arkadaşın yok.</Text>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.friendsRow}>
              {friends.map((f) => (
                <View key={f.id} style={s.friendItem}>
                  <StatusDotAvatar name={f.display_name} size={52} status={f.status} />
                  <Text style={s.friendName} numberOfLines={1}>{f.display_name}</Text>
                  <Text style={s.friendStatus}>
                    {f.status === 'online' ? 'Online' : f.status === 'in_game' ? 'Oyunda' : 'Çevrimdışı'}
                  </Text>
                </View>
              ))}
              <TouchableOpacity style={s.friendItem} onPress={() => router.push('/add-friend')}>
                <View style={[s.addFriendCircle]}>
                  <Ionicons name="add" size={22} color={colors.textPrimary} />
                </View>
                <Text style={s.friendName}>Davet Et</Text>
              </TouchableOpacity>
            </ScrollView>
          )}
        </View>

        {/* Recent games */}
        <View style={s.section}>
          <SectionHeader title="SON OYUNLAR" />
          {games.length === 0 ? (
            <Text style={s.emptyText}>Henüz oynanmış bir oyun yok.</Text>
          ) : (
            <View style={{ gap: 8 }}>
              {games.map((g) => (
                <RecentGameRow key={g.id} game={g} />
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { padding: 20, gap: 24, paddingBottom: 40 },

  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  topRowLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  greetingName: { color: colors.textPrimary, fontSize: 17, fontWeight: '800' },
  greetingSub: { color: colors.textMuted, fontSize: 13 },
  bellWrap: { padding: 4 },
  bellBadge: {
    position: 'absolute',
    top: 2,
    right: 2,
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: colors.bluff,
    borderWidth: 1.5,
    borderColor: colors.bg,
  },

  seasonCard: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    padding: 18,
    gap: 4,
    borderWidth: 1,
    borderColor: '#FFFFFF10',
  },
  seasonHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  seasonLabel: { color: colors.textMuted, fontSize: 12, fontWeight: '700' },
  seasonPoints: { color: colors.textPrimary, fontSize: 38, fontWeight: '900', marginTop: 4 },
  seasonPointsLabel: { color: colors.textMuted, fontSize: 12 },
  leagueRow: { marginTop: 12, gap: 6 },
  leagueBarTrack: { height: 6, borderRadius: 3, backgroundColor: '#FFFFFF15', overflow: 'hidden' },
  leagueBarFill: { height: 6, borderRadius: 3, backgroundColor: colors.gold },
  leagueText: { color: colors.textMuted, fontSize: 12, fontWeight: '700' },

  buttons: { flexDirection: 'row', gap: 12 },
  btn: { flex: 1, borderRadius: 14, paddingVertical: 16, alignItems: 'center', gap: 4 },
  btnPrimary: { backgroundColor: colors.coral },
  btnOutline: { borderWidth: 2, borderColor: colors.teal },
  btnText: { color: '#fff', fontSize: 14, fontWeight: '800', letterSpacing: 0.5, marginTop: 4 },
  btnSubtext: { color: '#FFFFFFCC', fontSize: 11 },
  btnOutlineText: { color: colors.teal, fontSize: 14, fontWeight: '800', letterSpacing: 0.5, marginTop: 4 },
  btnOutlineSubtext: { color: colors.textMuted, fontSize: 11 },

  section: { gap: 12 },
  emptyText: { color: colors.textMuted, fontSize: 13 },

  friendsRow: { flexDirection: 'row' },
  friendItem: { alignItems: 'center', width: 72, marginRight: 14, gap: 4 },
  friendName: { color: colors.textPrimary, fontSize: 11, fontWeight: '700' },
  friendStatus: { color: colors.textMuted, fontSize: 10 },
  addFriendCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: '#FFFFFF20',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
