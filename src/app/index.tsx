import { View, Text, TouchableOpacity } from "react-native";
import { useRouter } from "expo-router";

export default function HomeScreen() {
  const router = useRouter();

  return (
    <View className="flex-1 bg-slate-900 items-center justify-center gap-6 px-8">
      <Text className="text-white text-4xl font-bold text-center">
        Kutumda Ne Var?
      </Text>
      <Text className="text-slate-400 text-base text-center">
        Arkadaşınla oyna — gerçeği mi anlatıyor, yoksa blöf mü yapıyor?
      </Text>

      <View className="w-full gap-4 mt-4">
        <TouchableOpacity
          className="bg-violet-600 rounded-2xl py-4 items-center"
          onPress={() => router.push("/create-room")}
        >
          <Text className="text-white text-lg font-semibold">Oda Oluştur</Text>
        </TouchableOpacity>

        <TouchableOpacity
          className="bg-slate-700 rounded-2xl py-4 items-center"
          onPress={() => router.push("/join-room")}
        >
          <Text className="text-white text-lg font-semibold">Odaya Katıl</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
