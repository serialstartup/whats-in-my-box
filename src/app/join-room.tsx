import { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, Alert, ActivityIndicator } from "react-native";
import { useRouter } from "expo-router";
import { supabase } from "../lib/supabase";
import { setMyPlayerId } from "../lib/session";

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
    <View className="flex-1 bg-slate-900 px-8 pt-16 gap-6">
      <Text className="text-white text-3xl font-bold">Odaya Katıl</Text>
      <Text className="text-slate-400">Arkadaşının sana verdiği kodu gir.</Text>

      <View className="gap-6 mt-4">
        <View className="gap-3">
          <Text className="text-slate-300 text-sm">Adın</Text>
          <TextInput
            className="bg-slate-800 text-white rounded-xl px-4 py-3 text-base"
            placeholder="Adını gir"
            placeholderTextColor="#64748b"
            value={name}
            onChangeText={setName}
            autoFocus
            maxLength={20}
          />
        </View>

        <View className="gap-3">
          <Text className="text-slate-300 text-sm">Oda Kodu</Text>
          <TextInput
            className="bg-slate-800 text-white rounded-xl px-4 py-3 text-2xl font-bold tracking-widest text-center"
            placeholder="KUT439"
            placeholderTextColor="#64748b"
            value={code}
            onChangeText={(t) => setCode(t.toUpperCase())}
            maxLength={6}
            autoCapitalize="characters"
          />
        </View>
      </View>

      <TouchableOpacity
        className={`rounded-2xl py-4 items-center mt-4 ${loading ? "bg-slate-600" : "bg-slate-700"}`}
        onPress={handleJoin}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="white" />
        ) : (
          <Text className="text-white text-lg font-semibold">Katıl</Text>
        )}
      </TouchableOpacity>
    </View>
  );
}
