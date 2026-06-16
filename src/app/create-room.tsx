import { useEffect, useState } from "react";
import { View, Text, TextInput, TouchableOpacity, Alert, ActivityIndicator, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { supabase } from "../lib/supabase";
import { setMyPlayerId } from "../lib/session";
import { getMyProfileId, useProfile } from "../lib/profile";
import { colors } from "../lib/colors";

function generateRoomCode(): string {
  return Math.random().toString(36).slice(2, 8).toUpperCase();
}

export default function CreateRoomScreen() {
  const router = useRouter();
  const { profile } = useProfile();
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);

  // Prefill from the persistent profile once it loads, but keep it editable
  // (least disruptive change — same UX, just removes typing friction).
  useEffect(() => {
    if (profile?.display_name && !name) setName(profile.display_name);
  }, [profile?.display_name]);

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
        .insert({ room_id: room.id, name: name.trim(), role: "host", profile_id: getMyProfileId() })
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
        <Text style={s.title}>ODA OLUŞTUR</Text>

        <View style={s.field}>
          <Text style={s.label}>ADIN</Text>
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
          {loading ? <ActivityIndicator color="white" /> : <Text style={s.btnText}>ODA OLUŞTUR</Text>}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { flex: 1, paddingHorizontal: 28, paddingTop: 16, gap: 10 },
  backBtn: { paddingVertical: 8, alignSelf: 'flex-start', marginBottom: 8 },
  backBtnText: { color: colors.textMuted, fontSize: 15, fontWeight: '600' },
  title: { fontSize: 32, fontWeight: '900', color: colors.textPrimary, marginBottom: 16, letterSpacing: 1 },
  field: { gap: 8 },
  label: { fontSize: 12, color: colors.textMuted, fontWeight: '700', letterSpacing: 2 },
  input: {
    backgroundColor: colors.surface,
    color: colors.textPrimary,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#FFFFFF20',
  },
  btn: { backgroundColor: colors.coral, borderRadius: 14, paddingVertical: 18, alignItems: 'center', marginTop: 16 },
  btnDisabled: { opacity: 0.5 },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '800', letterSpacing: 1 },
});
