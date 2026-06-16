import "../global.css";
import { useEffect, useState } from "react";
import { View, ActivityIndicator } from "react-native";
import { Stack } from "expo-router";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { ensureSession } from "../lib/auth";
import { useHeartbeat } from "../lib/presence";
import { colors } from "../lib/colors";

export default function RootLayout() {
  const [booting, setBooting] = useState(true);

  useEffect(() => {
    ensureSession()
      .catch((e) => console.warn('[auth] ensureSession failed', e))
      .finally(() => setBooting(false));
  }, []);

  useHeartbeat(!booting);

  if (booting) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.coral} />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <Stack screenOptions={{ headerShown: false }} />
    </SafeAreaProvider>
  );
}
