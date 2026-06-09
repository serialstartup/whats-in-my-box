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
          <Text style={s.title}>Kutumda{"\n"}Ne Var?</Text>
          <Text style={s.subtitle}>
            Arkadaşınla oyna — gerçeği mi anlatıyor,{"\n"}yoksa blöf mü yapıyor?
          </Text>
        </View>

        <View style={s.buttons}>
          <TouchableOpacity style={[s.btn, s.btnCoral]} onPress={() => router.push("/create-room")}>
            <Text style={s.btnLightText}>Oda Oluştur</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[s.btn, s.btnOutline]} onPress={() => router.push("/join-room")}>
            <Text style={s.btnCoralText}>Odaya Katıl</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.beige },
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32, gap: 52 },
  hero: { alignItems: 'center', gap: 14 },
  title: { fontSize: 44, fontWeight: '800', color: colors.textPrimary, textAlign: 'center', lineHeight: 52 },
  subtitle: { fontSize: 15, color: colors.textMuted, textAlign: 'center', lineHeight: 23 },
  buttons: { width: '100%', gap: 12 },
  btn: { borderRadius: 20, paddingVertical: 16, alignItems: 'center' },
  btnCoral: { backgroundColor: colors.coral },
  btnOutline: { borderWidth: 2, borderColor: colors.coral },
  btnLightText: { color: '#fff', fontSize: 17, fontWeight: '700' },
  btnCoralText: { color: colors.coral, fontSize: 17, fontWeight: '700' },
});
