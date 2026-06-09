import { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, Alert, ActivityIndicator, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { supabase } from "../lib/supabase";
import { setMyPlayerId } from "../lib/session";
import { colors } from "../lib/colors";

function generateRoomCode(): string {
  return Math.random().toString(36).slice(2, 8).toUpperCase();
}

export default function CreateRoomScreen() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleCreate() {
    if (!name.trim()) {
      Alert.alert("İsim gerekli", "Lütfen adını gir.");
      return;
    }

    setLoading(true);
    try {
      const code = generateRoomCode();

      const { data: room, error: roomError } = await supabase
        .from("rooms")
        .insert({ code, status: "waiting" })
        .select()
        .single();

      if (roomError) throw roomError;

      const { data: player, error: playerError } = await supabase
        .from("room_players")
        .insert({ room_id: room.id, name: name.trim(), role: "host" })
        .select()
        .single();

      if (playerError) throw playerError;
      setMyPlayerId(player.id);

      router.push(`/lobby/${code}`);
    } catch (err) {
      Alert.alert("Hata", "Oda oluşturulamadı. Tekrar dene.");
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
        <Text style={s.title}>Oda Oluştur</Text>
        <Text style={s.subtitle}>İsmini gir, arkadaşın kodu girerek katılır.</Text>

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

        <TouchableOpacity
          style={[s.btn, loading && s.btnDisabled]}
          onPress={handleCreate}
          disabled={loading}
        >
          {loading ? <ActivityIndicator color="white" /> : <Text style={s.btnText}>Oda Oluştur</Text>}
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
  subtitle: { fontSize: 14, color: colors.textMuted, marginBottom: 24 },
  field: { gap: 6 },
  label: { fontSize: 13, color: colors.textMuted, fontWeight: '500' },
  input: { backgroundColor: colors.beigeCard, color: colors.textPrimary, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 13, fontSize: 16 },
  btn: { backgroundColor: colors.coral, borderRadius: 20, paddingVertical: 16, alignItems: 'center', marginTop: 16 },
  btnDisabled: { opacity: 0.6 },
  btnText: { color: '#fff', fontSize: 17, fontWeight: '700' },
});
