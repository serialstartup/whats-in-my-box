import { View, Text, TouchableOpacity, Share, StyleSheet } from 'react-native';
import { colors } from '../../lib/colors';
import { StatusDotAvatar } from './StatusDotAvatar';
import { formatRelativeTime } from '../../lib/time';
import type { FriendSummary } from '../../hooks/useFriends';

type Props = {
  friend: FriendSummary;
};

export function FriendRow({ friend }: Props) {
  async function handleInvite() {
    // v1: deep-link-free game invite, same Share() mechanism the lobby screen
    // already uses for room codes — no push-notification delivery yet (see plan).
    await Share.share({
      message: `${friend.display_name}, Kutumda Ne Var? oynamak ister misin? Bir oda kur ve kodu bana gönder!`,
    });
  }

  const statusLabel =
    friend.status === 'online' ? 'Online'
    : friend.status === 'in_game' ? 'Oyunda'
    : `Son görülme: ${formatRelativeTime(friend.last_seen_at)}`;

  const statusColor =
    friend.status === 'online' ? colors.teal
    : friend.status === 'in_game' ? colors.gold
    : colors.textMuted;

  return (
    <View style={styles.row}>
      <StatusDotAvatar name={friend.display_name} size={44} status={friend.status} />
      <View style={{ flex: 1 }}>
        <Text style={styles.name}>{friend.display_name}</Text>
        <Text style={[styles.status, { color: statusColor }]}>{statusLabel}</Text>
      </View>
      <TouchableOpacity style={styles.inviteBtn} onPress={handleInvite}>
        <Text style={styles.inviteBtnText}>Davet Gönder</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#FFFFFF10',
  },
  name: { color: colors.textPrimary, fontSize: 14, fontWeight: '700' },
  status: { fontSize: 11, marginTop: 2 },
  inviteBtn: {
    backgroundColor: colors.coral + '22',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: colors.coral + '55',
  },
  inviteBtnText: { color: colors.coral, fontSize: 11, fontWeight: '800' },
});
