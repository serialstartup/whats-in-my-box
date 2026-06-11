import { useState } from 'react';
import { View, Text, TouchableOpacity, Modal, Pressable, StyleSheet } from 'react-native';
import { colors } from '../../lib/colors';
import type { GameItem } from '../../lib/supabase';

type Props = {
  item: GameItem;
};

export function ItemCard({ item }: Props) {
  const [expanded, setExpanded] = useState(false);

  return (
    <>
      <TouchableOpacity
        style={styles.small}
        onPress={() => setExpanded(true)}
        activeOpacity={0.85}
      >
        <Text style={styles.smallEmoji}>{item.emoji}</Text>
        <Text style={styles.smallLabel} numberOfLines={1}>{item.label}</Text>
        <Text style={styles.hint}>👆 büyüt</Text>
      </TouchableOpacity>

      <Modal visible={expanded} transparent animationType="fade" statusBarTranslucent>
        <Pressable style={styles.backdrop} onPress={() => setExpanded(false)}>
          <View style={styles.modal}>
            <Text style={styles.bigEmoji}>{item.emoji}</Text>
            <Text style={styles.bigLabel}>{item.label}</Text>
            <Text style={styles.dismiss}>Kapat</Text>
          </View>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  small: {
    position: 'absolute',
    bottom: 90,
    left: 12,
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 8,
    alignItems: 'center',
    width: 82,
    borderWidth: 1,
    borderColor: colors.coral + '66',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 6,
  },
  smallEmoji: { fontSize: 28 },
  smallLabel: {
    color: colors.textPrimary,
    fontSize: 9,
    fontWeight: '800',
    marginTop: 3,
    textAlign: 'center',
  },
  hint: { color: colors.coral, fontSize: 8, marginTop: 2 },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.8)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modal: {
    backgroundColor: colors.surface,
    borderRadius: 24,
    padding: 36,
    alignItems: 'center',
    width: 280,
    gap: 12,
    borderWidth: 1,
    borderColor: '#FFFFFF15',
  },
  bigEmoji: { fontSize: 80 },
  bigLabel: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.textPrimary,
    textAlign: 'center',
  },
  dismiss: { color: colors.textMuted, fontSize: 14, marginTop: 8 },
});
