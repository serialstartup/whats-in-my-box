import { View, Text, StyleSheet } from 'react-native';
import { colors } from '../../lib/colors';

type Props = {
  name: string;
  size?: number;
  tint?: 'coral' | 'teal';
};

export function InitialsAvatar({ name, size = 28, tint = 'coral' }: Props) {
  const initial = name.trim().charAt(0).toUpperCase();
  const bg = tint === 'coral' ? colors.coral : colors.teal;

  return (
    <View
      style={[
        styles.circle,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: bg },
      ]}
    >
      <Text style={[styles.letter, { fontSize: size * 0.44 }]}>{initial}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  letter: { color: '#fff', fontWeight: '800' },
});
