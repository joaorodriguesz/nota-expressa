import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useDisplay } from '@/shared/theme/display';
import { colors, radius, spacing } from '@/shared/theme/theme';

import { AppText } from './AppText';

const VISIBLE_FOR_MS = 8000;

interface UndoBarProps {
  message: string;
  onUndo: () => void;
  onExpire: () => void;
}

/** Undoing is faster and safer than asking "are you sure?" before every removal. */
export function UndoBar({ message, onUndo, onExpire }: UndoBarProps) {
  const { touch } = useDisplay();

  useEffect(() => {
    const timer = setTimeout(onExpire, VISIBLE_FOR_MS);
    return () => clearTimeout(timer);
  }, [onExpire]);

  return (
    <View style={styles.bar} role="status">
      <AppText color={colors.onDark} style={styles.message}>
        {message}
      </AppText>
      <Pressable role="button" onPress={onUndo} style={[styles.action, { minHeight: touch }]}>
        <AppText variant="button" color={colors.onDark}>
          Desfazer
        </AppText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: spacing.lg,
    borderRadius: radius.control,
    backgroundColor: colors.ink,
  },
  message: { flex: 1 },
  action: { justifyContent: 'center', paddingHorizontal: spacing.lg },
});
