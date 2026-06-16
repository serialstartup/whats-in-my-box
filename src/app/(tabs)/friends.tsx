import { View, Text, TouchableOpacity, FlatList, Share, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "../../lib/colors";
import { useProfile } from "../../lib/profile";
import { useFriendsList, useIncomingRequests, acceptFriendRequest, declineFriendRequest } from "../../hooks/useFriends";
import { FriendRow } from "../../components/social/FriendRow";
import { InitialsAvatar } from "../../components/game/InitialsAvatar";

export default function FriendsScreen() {
  const router = useRouter();
  const { profile } = useProfile();
  const { friends, loading, reload: reloadFriends } = useFriendsList();
  const { requests, reload: reloadRequests } = useIncomingRequests();

  async function handleAccept(requesterId: string) {
    if (!profile) return;
    await acceptFriendRequest(profile.id, requesterId);
    reloadRequests();
    reloadFriends();
  }

  async function handleDecline(requesterId: string) {
    if (!profile) return;
    await declineFriendRequest(profile.id, requesterId);
    reloadRequests();
  }

  async function handleShareReferral() {
    const code = profile?.friend_code ?? '';
    await Share.share({
      message: `Kutumda Ne Var? oynamaya gel! Davet kodumla katıl, ikimiz de 50 elmas kazanalım: ${code}\nsuprisebox://invite/${code}`,
    });
  }

  return (
    <SafeAreaView style={s.safe}>
      <View style={s.header}>
        <Text style={s.headerTitle}>ARKADAŞLAR</Text>
      </View>

      <TouchableOpacity style={s.searchBar} onPress={() => router.push('/add-friend')}>
        <Ionicons name="search" size={16} color={colors.textMuted} />
        <Text style={s.searchPlaceholder}>Arkadaş ara...</Text>
      </TouchableOpacity>

      <TouchableOpacity style={s.addBtn} onPress={() => router.push('/add-friend')}>
        <Ionicons name="person-add-outline" size={16} color="#fff" />
        <Text style={s.addBtnText}>Arkadaş Ekle</Text>
      </TouchableOpacity>

      <FlatList
        data={friends}
        keyExtractor={(f) => f.id}
        contentContainerStyle={s.listContent}
        ListHeaderComponent={
          <>
            {requests.length > 0 && (
              <View style={s.requestsSection}>
                <Text style={s.listLabel}>BEKLEYEN İSTEKLER</Text>
                {requests.map((r) => (
                  <View key={r.requesterId} style={s.requestRow}>
                    <InitialsAvatar name={r.display_name} size={36} tint="teal" />
                    <Text style={[s.name, { flex: 1 }]}>{r.display_name}</Text>
                    <TouchableOpacity style={s.acceptBtn} onPress={() => handleAccept(r.requesterId)}>
                      <Ionicons name="checkmark" size={16} color="#fff" />
                    </TouchableOpacity>
                    <TouchableOpacity style={s.declineBtn} onPress={() => handleDecline(r.requesterId)}>
                      <Ionicons name="close" size={16} color={colors.textMuted} />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}
            {!loading && friends.length > 0 && <Text style={s.listLabel}>ARKADAŞ LİSTESİ</Text>}
          </>
        }
        ListEmptyComponent={!loading ? (
          <Text style={s.emptyText}>Henüz arkadaşın yok. "Arkadaş Ekle" ile başla!</Text>
        ) : null}
        ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
        renderItem={({ item }) => <FriendRow friend={item} />}
        ListFooterComponent={
          <View style={s.referralCard}>
            <Text style={s.referralEmoji}>🎁</Text>
            <Text style={s.referralTitle}>DAVET ET & KAZAN</Text>
            <Text style={s.referralSubtitle}>
              Arkadaşını davet et, ikiniz de 50 elmas kazanın!
            </Text>
            <TouchableOpacity style={s.referralBtn} onPress={handleShareReferral}>
              <Text style={s.referralBtnText}>DAVET LİNKİNİ PAYLAŞ</Text>
            </TouchableOpacity>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 12 },
  headerTitle: { color: colors.textPrimary, fontSize: 20, fontWeight: '900', letterSpacing: 1 },

  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 20,
    backgroundColor: colors.surface,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#FFFFFF15',
  },
  searchPlaceholder: { color: colors.textMuted, fontSize: 14 },

  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginHorizontal: 20,
    marginTop: 10,
    backgroundColor: colors.coral,
    borderRadius: 12,
    paddingVertical: 12,
  },
  addBtnText: { color: '#fff', fontSize: 14, fontWeight: '800' },

  listContent: { paddingHorizontal: 20, paddingTop: 18, paddingBottom: 40 },
  listLabel: { color: colors.textMuted, fontSize: 13, fontWeight: '800', letterSpacing: 1, marginBottom: 10 },
  emptyText: { color: colors.textMuted, fontSize: 13, textAlign: 'center', marginTop: 20 },

  requestsSection: { marginBottom: 18 },
  requestRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 10,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#FFFFFF10',
  },
  name: { color: colors.textPrimary, fontSize: 14, fontWeight: '700' },
  acceptBtn: {
    backgroundColor: colors.teal,
    borderRadius: 10,
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  declineBtn: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: '#FFFFFF20',
    borderRadius: 10,
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },

  referralCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 18,
    alignItems: 'center',
    gap: 6,
    marginTop: 20,
    borderWidth: 1,
    borderColor: '#FFFFFF10',
  },
  referralEmoji: { fontSize: 32 },
  referralTitle: { color: colors.textPrimary, fontSize: 13, fontWeight: '800', letterSpacing: 1 },
  referralSubtitle: { color: colors.textMuted, fontSize: 12, textAlign: 'center' },
  referralBtn: {
    backgroundColor: colors.teal,
    borderRadius: 12,
    paddingHorizontal: 18,
    paddingVertical: 10,
    marginTop: 6,
  },
  referralBtnText: { color: colors.bg, fontSize: 13, fontWeight: '800' },
});
