import { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, Alert, ActivityIndicator, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { supabase } from "../lib/supabase";
import { setMyPlayerId } from "../lib/session";
import { colors } from "../lib/colors";

export default function JoinRoomScreen() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleJoin() {
    if (!name.trim()) {
      Alert.alert("İsim gerekli", "Lütfen adını gir.");
      return;
    }
    if (code.trim().length !== 6) {
      Alert.alert("Kod gerekli", "6 haneli oda kodunu gir.");
      return;
    }

    setLoading(true);
    try {
      const { data: room, error: roomError } = await supabase
        .from("rooms")
        .select()
        .eq("code", code.trim().toUpperCase())
        .eq("status", "waiting")
        .single();

      if (roomError || !room) {
        Alert.alert("Oda bulunamadı", "Kod yanlış veya oda dolu.");
        return;
      }

      const { data: existingPlayers } = await supabase
        .from("room_players")
        .select("id")
        .eq("room_id", room.id);

      if (existingPlayers && existingPlayers.length >= 2) {
        Alert.alert("Oda dolu", "Bu odada zaten 2 oyuncu var.");
        return;
      }

      const { data: player, error: playerError } = await supabase
        .from("room_players")
        .insert({ room_id: room.id, name: name.trim(), role: "guest" })
        .select()
        .single();

      if (playerError) throw playerError;
      setMyPlayerId(player.id);

      router.push(`/lobby/${room.code}`);
    } catch (err) {
      Alert.alert("Hata", "Odaya katılınamadı. Tekrar dene.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={s.safe}>
      <View style={s.container}>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()}>
          <Text style={s.backBtnText}>← Geri</Text>
        </TouchableOpacity>
        <Text style={s.title}>Odaya Katıl</Text>
        <Text style={s.subtitle}>Arkadaşının sana verdiği kodu gir.</Text>

        <View style={s.fields}>
          <View style={s.field}>
            <Text style={s.label}>Adın</Text>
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
            <Text style={s.label}>Oda Kodu</Text>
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
          {loading ? <ActivityIndicator color="white" /> : <Text style={s.btnText}>Katıl</Text>}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.beige },
  container: { flex: 1, paddingHorizontal: 28, paddingTop: 16, gap: 8 },
  backBtn: { paddingVertical: 8, alignSelf: 'flex-start', marginBottom: 8 },
  backBtnText: { color: colors.coral, fontSize: 15, fontWeight: '600' },
  title: { fontSize: 30, fontWeight: '800', color: colors.textPrimary, marginBottom: 4 },
  subtitle: { fontSize: 14, color: colors.textMuted, marginBottom: 16 },
  fields: { gap: 16 },
  field: { gap: 6 },
  label: { fontSize: 13, color: colors.textMuted, fontWeight: '500' },
  input: { backgroundColor: colors.beigeCard, color: colors.textPrimary, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 13, fontSize: 16 },
  codeInput: { fontSize: 26, fontWeight: '700', letterSpacing: 6, textAlign: 'center' },
  btn: { backgroundColor: colors.coral, borderRadius: 20, paddingVertical: 16, alignItems: 'center', marginTop: 16 },
  btnDisabled: { opacity: 0.6 },
  btnText: { color: '#fff', fontSize: 17, fontWeight: '700' },
});
