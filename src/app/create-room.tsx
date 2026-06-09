import { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, Alert, ActivityIndicator } from "react-native";
import { useRouter } from "expo-router";
import { supabase } from "../lib/supabase";
import { setMyPlayerId } from "../lib/session";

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
    <View className="flex-1 bg-slate-900 px-8 pt-16 gap-6">
      <Text className="text-white text-3xl font-bold">Oda Oluştur</Text>
      <Text className="text-slate-400">İsmini gir, arkadaşın kodu girerek katılır.</Text>

      <View className="gap-3 mt-4">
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

      <TouchableOpacity
        className={`rounded-2xl py-4 items-center mt-4 ${loading ? "bg-violet-800" : "bg-violet-600"}`}
        onPress={handleCreate}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="white" />
        ) : (
          <Text className="text-white text-lg font-semibold">Oda Oluştur</Text>
        )}
      </TouchableOpacity>
    </View>
  );
}
