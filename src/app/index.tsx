import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { colors } from "../lib/colors";

export default function HomeScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={s.safe}>
      <View style={s.container}>
        <View style={s.hero}>
          <Text style={s.icon}>📦</Text>
          <Text style={s.title}>{"KUTUMDA\nNE VAR?"}</Text>
          <Text style={s.subtitle}>Blöf mü söylüyorsun?</Text>
        </View>

        <View style={s.buttons}>
          <TouchableOpacity style={[s.btn, s.btnPrimary]} onPress={() => router.push("/create-room")}>
            <Text style={s.btnText}>ODA OLUŞTUR</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[s.btn, s.btnOutline]} onPress={() => router.push("/join-room")}>
            <Text style={s.btnOutlineText}>ODAYA KATIL</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28, gap: 56 },
  hero: { alignItems: 'center', gap: 16 },
  icon: { fontSize: 72 },
  title: {
    fontSize: 56,
    fontWeight: '900',
    color: colors.coral,
    textAlign: 'center',
    lineHeight: 64,
    letterSpacing: 2,
  },
  subtitle: { fontSize: 16, color: colors.textMuted, textAlign: 'center' },
  buttons: { width: '100%', gap: 14 },
  btn: { borderRadius: 14, paddingVertical: 18, alignItems: 'center' },
  btnPrimary: { backgroundColor: colors.coral },
  btnOutline: { borderWidth: 2, borderColor: colors.teal },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '800', letterSpacing: 1 },
  btnOutlineText: { color: colors.teal, fontSize: 16, fontWeight: '800', letterSpacing: 1 },
});
