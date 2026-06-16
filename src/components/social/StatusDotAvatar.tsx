import { View, StyleSheet } from 'react-native';
import { colors } from '../../lib/colors';
import { InitialsAvatar } from '../game/InitialsAvatar';
import type { ProfileStatus } from '../../lib/profile';

type Props = {
  name: string;
  size?: number;
  status?: ProfileStatus;
  tint?: 'coral' | 'teal';
};

const STATUS_COLOR: Record<ProfileStatus, string | null> = {
  online: colors.teal,
  in_game: colors.gold,
  offline: null, // no dot when offline — "Son görülme" text carries that info instead
};

// Wraps the existing InitialsAvatar (reused, not duplicated) with a small
// colored presence dot in the bottom-right corner.
export function StatusDotAvatar({ name, size = 44, status, tint = 'coral' }: Props) {
  const dotColor = status ? STATUS_COLOR[status] : null;
  const dotSize = Math.max(10, Math.round(size * 0.32));

  return (
    <View style={{ width: size, height: size }}>
      <InitialsAvatar name={name} size={size} tint={tint} />
      {dotColor && (
        <View
          style={[
            styles.dot,
            {
              width: dotSize,
              height: dotSize,
              borderRadius: dotSize / 2,
              backgroundColor: dotColor,
            },
          ]}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  dot: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    borderWidth: 2,
    borderColor: colors.bg,
  },
});
