import { Pressable, StyleSheet, View } from 'react-native';

import { colors, spacing, TOUCH_TARGET } from '@/shared/theme/theme';
import { AppText } from '@/shared/ui/AppText';
import { Icon } from '@/shared/ui/Icon';

interface EditableRowProps {
  title: string;
  subtitle?: string;
  onPress: () => void;
}

export function EditableRow({ title, subtitle, onPress }: EditableRowProps) {
  return (
    <Pressable
      role="button"
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={styles.text}>
        <AppText variant="bodyBold">{title}</AppText>
        {subtitle ? (
          <AppText variant="small" color={colors.inkSoft} numberOfLines={2}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      <Icon name="pencil" size={22} color={colors.link} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: TOUCH_TARGET,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  pressed: { opacity: 0.6 },
  text: { flex: 1 },
});
