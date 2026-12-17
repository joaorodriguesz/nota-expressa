import { StyleSheet, View } from 'react-native';

import { useDisplay } from '@/shared/theme/display';
import { radius, themeColors, type ThemeColor } from '@/shared/theme/theme';

import { AppText } from './AppText';
import { Icon } from './Icon';

const SIZE = 42;
const CONNECTORS = /^(da|de|do|das|dos|seu|dona)$/i;

/** "João da Silva" becomes "JS". */
function initialsOf(name: string): string {
  const words = name.split(/\s+/).filter((word) => word && !CONNECTORS.test(word));
  const last = words.length > 1 ? words[words.length - 1] : undefined;
  return [words[0], last].map((word) => word?.charAt(0).toUpperCase() ?? '').join('');
}

/** Round badge that makes people easy to spot in a list, as in any messaging app. */
export function Avatar({ name, color }: { name: string; color: ThemeColor }) {
  const { scale } = useDisplay();
  const { soft, strong } = themeColors[color];
  const initials = initialsOf(name);
  return (
    <View
      style={[styles.circle, { width: scale(SIZE), height: scale(SIZE), backgroundColor: soft }]}
      aria-hidden
    >
      {initials ? (
        <AppText variant="heading" color={strong}>
          {initials}
        </AppText>
      ) : (
        <Icon name="account" size={22} color={strong} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.round,
  },
});
