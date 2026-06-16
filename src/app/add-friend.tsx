import { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, FlatList, ActivityIndicator, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "../lib/colors";
import { InitialsAvatar } from "../components/game/InitialsAvatar";
import { searchProfiles, sendFriendRequest, type SearchResult } from "../hooks/useFriends";

export default function AddFriendScreen() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [sentIds, setSentIds] = useState<Set<string>>(new Set());

  async function handleSearch(text: string) {
    setQuery(text);
    if (text.trim().length < 2) {
      setResults([]);
      return;
    }
    setSearching(true);
    const found = await searchProfiles(text);
    setResults(found);
    setSearching(false);
  }

  async function handleSend(id: string) {
    const { error } = await sendFriendRequest(id);
    if (!error) setSentIds((prev) => new Set(prev).add(id));
  }

  function statusLabel(r: SearchResult) {
    if (sentIds.has(r.id) || r.requestStatus === 'pending_outgoing') return 'İstek gönderildi';
    if (r.requestStatus === 'accepted') return 'Zaten arkadaşsınız';
    if (r.requestStatus === 'pending_incoming') return 'Sana istek gönderdi';
    return null;
  }

  return (
    <SafeAreaView style={s.safe}>
      <View style={s.container}>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()}>
          <Text style={s.backBtnText}>← Geri</Text>
        </TouchableOpacity>
        <Text style={s.title}>ARKADAŞ EKLE</Text>

        <View style={s.searchBar}>
          <Ionicons name="search" size={16} color={colors.textMuted} />
          <TextInput
            style={s.searchInput}
            placeholder="İsim veya davet kodu ara..."
            placeholderTextColor={colors.textMuted}
            value={query}
            onChangeText={handleSearch}
            autoFocus
            autoCapitalize="none"
          />
          {searching && <ActivityIndicator size="small" color={colors.coral} />}
        </View>

        <FlatList
          data={results}
          keyExtractor={(r) => r.id}
          contentContainerStyle={{ gap: 10, marginTop: 16 }}
          ListEmptyComponent={
            query.trim().length >= 2 && !searching ? (
              <Text style={s.emptyText}>Sonuç bulunamadı.</Text>
            ) : null
          }
          renderItem={({ item }) => {
            const label = statusLabel(item);
            return (
              <View style={s.row}>
                <InitialsAvatar name={item.display_name} size={40} tint="coral" />
                <View style={{ flex: 1 }}>
                  <Text style={s.name}>{item.display_name}</Text>
                  <Text style={s.code}>#{item.friend_code}</Text>
                </View>
                {label ? (
                  <Text style={s.statusLabel}>{label}</Text>
                ) : (
                  <TouchableOpacity style={s.sendBtn} onPress={() => handleSend(item.id)}>
                    <Text style={s.sendBtnText}>İstek Gönder</Text>
                  </TouchableOpacity>
                )}
              </View>
            );
          }}
        />
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { flex: 1, paddingHorizontal: 28, paddingTop: 16 },
  backBtn: { paddingVertical: 8, alignSelf: 'flex-start' },
  backBtnText: { color: colors.textMuted, fontSize: 15, fontWeight: '600' },
  title: { fontSize: 28, fontWeight: '900', color: colors.textPrimary, marginBottom: 16, letterSpacing: 1 },

  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.surface,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#FFFFFF20',
  },
  searchInput: { flex: 1, color: colors.textPrimary, fontSize: 15 },
  emptyText: { color: colors.textMuted, fontSize: 13, textAlign: 'center', marginTop: 20 },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#FFFFFF10',
  },
  name: { color: colors.textPrimary, fontSize: 14, fontWeight: '700' },
  code: { color: colors.textMuted, fontSize: 11, marginTop: 2 },
  statusLabel: { color: colors.textMuted, fontSize: 11, fontWeight: '600', maxWidth: 100, textAlign: 'right' },
  sendBtn: {
    backgroundColor: colors.coral,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  sendBtnText: { color: '#fff', fontSize: 12, fontWeight: '800' },
});
