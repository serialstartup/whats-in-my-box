import { useState } from "react";
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { colors } from "../../lib/colors";
import { useProfile } from "../../lib/profile";
import { useAchievements } from "../../hooks/useAchievements";
import { StatusDotAvatar } from "../../components/social/StatusDotAvatar";
import { SectionHeader } from "../../components/social/SectionHeader";
import { StatBlock } from "../../components/social/StatBlock";
import { BadgeIcon } from "../../components/social/BadgeIcon";

export default function ProfileScreen() {
  const router = useRouter();
  const { profile } = useProfile();
  const { achievements } = useAchievements();
  const [copied, setCopied] = useState(false);

  const winRate = profile && profile.total_games > 0
    ? `%${Math.round((profile.total_wins / profile.total_games) * 100)}`
    : '—';

  async function handleCopyId() {
    if (!profile?.friend_code) return;
    await Clipboard.setStringAsync(profile.friend_code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <SafeAreaView style={s.safe}>
      <ScrollView contentContainerStyle={s.container} showsVerticalScrollIndicator={false}>
        <View style={s.headerRow}>
          <Text style={s.headerTitle}>PROFİL</Text>
          <TouchableOpacity onPress={() => router.push('/settings')}>
            <Ionicons name="settings-outline" size={22} color={colors.textPrimary} />
          </TouchableOpacity>
        </View>

        <View style={s.identity}>
          <StatusDotAvatar name={profile?.display_name ?? '?'} size={72} />
          <Text style={s.name}>{profile?.display_name ?? 'Oyuncu'}</Text>
          <TouchableOpacity style={s.idRow} onPress={handleCopyId}>
            <Text style={s.idText}>ID: #{profile?.friend_code ?? '------'}</Text>
            <Ionicons name={copied ? 'checkmark' : 'copy-outline'} size={14} color={colors.textMuted} />
          </TouchableOpacity>
        </View>

        <View style={s.statsRow}>
          <StatBlock value={profile?.total_games ?? 0} label="Toplam Oyun" />
          <StatBlock value={profile?.total_wins ?? 0} label="Kazandın" color={colors.teal} />
          <StatBlock value={profile?.total_losses ?? 0} label="Kaybettin" color={colors.bluff} />
          <StatBlock value={winRate} label="Kazanma Oranı" color={colors.gold} />
        </View>

        <View style={s.section}>
          <SectionHeader title="BADGE KOLEKSİYONU" />
          <View style={s.badgeRow}>
            {achievements.slice(0, 4).map((a) => (
              <BadgeIcon key={a.id} achievement={a} />
            ))}
          </View>
        </View>

        <View style={s.section}>
          <SectionHeader title="KARİYER İSTATİSTİKLERİ" />
          <View style={s.careerCard}>
            <CareerRow label="En Uzun Galibiyet Serisi" value={profile?.longest_win_streak ?? 0} />
            <CareerRow label="Toplam Kandırma" value={profile?.total_bluffs_succeeded ?? 0} />
            <CareerRow label="Doğru Anlatım" value={profile?.total_truths_guessed ?? 0} />
            <CareerRow label="Toplam Elmas" value={profile?.diamonds ?? 0} last />
          </View>
        </View>

        <View style={s.section}>
          <NavRow icon="storefront-outline" label="Mağaza" onPress={() => router.push('/store')} />
          <NavRow icon="settings-outline" label="Ayarlar" onPress={() => router.push('/settings')} />
          <NavRow icon="help-circle-outline" label="Yardım & Destek" onPress={() => router.push('/help')} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function CareerRow({ label, value, last }: { label: string; value: number; last?: boolean }) {
  return (
    <View style={[s.careerRow, !last && s.careerRowBorder]}>
      <Text style={s.careerLabel}>{label}</Text>
      <Text style={s.careerValue}>{value}</Text>
    </View>
  );
}

function NavRow({ icon, label, onPress }: { icon: any; label: string; onPress: () => void }) {
  return (
    <TouchableOpacity style={s.navRow} onPress={onPress}>
      <Ionicons name={icon} size={20} color={colors.textPrimary} />
      <Text style={s.navLabel}>{label}</Text>
      <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { padding: 20, gap: 24, paddingBottom: 40 },

  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerTitle: { color: colors.textPrimary, fontSize: 20, fontWeight: '900', letterSpacing: 1 },

  identity: { alignItems: 'center', gap: 8 },
  name: { color: colors.textPrimary, fontSize: 18, fontWeight: '800' },
  idRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  idText: { color: colors.textMuted, fontSize: 13 },

  statsRow: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: 16,
    paddingVertical: 16,
    borderWidth: 1,
    borderColor: '#FFFFFF10',
  },

  section: { gap: 12 },
  badgeRow: { flexDirection: 'row', gap: 12 },

  careerCard: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#FFFFFF10',
  },
  careerRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12 },
  careerRowBorder: { borderBottomWidth: 1, borderBottomColor: '#FFFFFF0F' },
  careerLabel: { color: colors.textMuted, fontSize: 13 },
  careerValue: { color: colors.textPrimary, fontSize: 14, fontWeight: '800' },

  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surface,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#FFFFFF10',
  },
  navLabel: { flex: 1, color: colors.textPrimary, fontSize: 14, fontWeight: '600' },
});
