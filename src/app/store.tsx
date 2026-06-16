import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { colors } from "../lib/colors";

// Stub — wireframe only shows a nav row to this screen, no detail to build from yet.
export default function StoreScreen() {
  const router = useRouter();
  return (
    <SafeAreaView style={s.safe}>
      <View style={s.container}>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()}>
          <Text style={s.backBtnText}>← Geri</Text>
        </TouchableOpacity>
        <View style={s.center}>
          <Text style={s.emoji}>🛍️</Text>
          <Text style={s.title}>Mağaza</Text>
          <Text style={s.subtitle}>Yakında burada elmaslarını kullanabileceksin.</Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { flex: 1, paddingHorizontal: 28, paddingTop: 16 },
  backBtn: { paddingVertical: 8, alignSelf: 'flex-start' },
  backBtnText: { color: colors.textMuted, fontSize: 15, fontWeight: '600' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
  emoji: { fontSize: 48 },
  title: { color: colors.textPrimary, fontSize: 22, fontWeight: '900' },
  subtitle: { color: colors.textMuted, fontSize: 14, textAlign: 'center' },
});
