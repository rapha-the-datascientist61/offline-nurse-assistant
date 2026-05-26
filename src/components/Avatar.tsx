import { StyleSheet, Text, View } from 'react-native';
import { avatarColorFor, initialsFromName } from '../utils';
import { colors, radius, typography } from '../theme';

interface AvatarProps {
  name: string;
  size?: number;
}

export function Avatar({ name, size = 44 }: AvatarProps) {
  const bg = avatarColorFor(name);
  const initials = initialsFromName(name);
  return (
    <View
      accessibilityElementsHidden
      style={[
        styles.base,
        { width: size, height: size, borderRadius: radius.pill, backgroundColor: bg },
      ]}
    >
      <Text style={[styles.text, { fontSize: Math.round(size * 0.4) }]}>{initials}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    ...typography.bodyBold,
    color: colors.textInverse,
  },
});
