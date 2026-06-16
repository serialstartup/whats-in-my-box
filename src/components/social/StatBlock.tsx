import { View, Text, StyleSheet } from 'react-native';
import { colors } from '../../lib/colors';

type Props = {
  value: string | number;
  label: string;
  color?: string;
};

export function StatBlock({ value, label, color = colors.textPrimary }: Props) {
  return (
    <View style={styles.wrap}>
      <Text style={[styles.value, { color }]}>{value}</Text>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center', gap: 2 },
  value: { fontSize: 20, fontWeight: '900' },
  label: { color: colors.textMuted, fontSize: 10, textAlign: 'center' },
});
