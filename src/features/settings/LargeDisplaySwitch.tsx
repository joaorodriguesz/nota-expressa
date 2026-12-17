import { Platform, Pressable, StyleSheet, Switch } from 'react-native';

import { setLargeDisplay, useDisplay } from '@/shared/theme/display';
import { colors, spacing } from '@/shared/theme/theme';
import { AppText } from '@/shared/ui/AppText';

/** The browser version of Switch paints the active thumb teal unless told otherwise. */
const webThumb = Platform.OS === 'web' ? { activeThumbColor: colors.paper } : {};
const LABEL = 'Letras e botões grandes';

export function LargeDisplaySwitch() {
  const { isLarge, touch } = useDisplay();
  return (
    <Pressable
      onPress={() => void setLargeDisplay(!isLarge)}
      style={[styles.row, { minHeight: touch }]}
      accessible={false}
    >
      <AppText style={styles.label}>{LABEL}</AppText>
      <Switch
        accessibilityLabel={LABEL}
        value={isLarge}
        onValueChange={(value) => void setLargeDisplay(value)}
        trackColor={{ false: colors.outline, true: colors.brand }}
        thumbColor={colors.paper}
        {...webThumb}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  label: { flex: 1 },
});
