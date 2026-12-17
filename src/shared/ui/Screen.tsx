import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useDisplay } from '@/shared/theme/display';
import { colors, spacing } from '@/shared/theme/theme';

import { AppText } from './AppText';
import { Icon } from './Icon';

interface ScreenProps {
  children: ReactNode;
  title?: string;
  /** Stays visible at the bottom, within reach of the thumb. */
  footer?: ReactNode;
  showBack?: boolean;
  /** Tab screens leave the bottom inset to the tab bar. */
  insideTabs?: boolean;
}

export function Screen({
  children,
  title,
  footer,
  showBack = false,
  insideTabs = false,
}: ScreenProps) {
  return (
    <SafeAreaView style={styles.fill} edges={insideTabs ? ['top'] : ['top', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.fill}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {showBack && <BackButton />}
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {title && (
            <AppText variant="title" role="heading">
              {title}
            </AppText>
          )}
          {children}
        </ScrollView>
        {footer && <View style={styles.footer}>{footer}</View>}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function BackButton({
  color = colors.link,
  label = 'Voltar',
}: {
  color?: string;
  label?: string;
}) {
  const router = useRouter();
  const { touch } = useDisplay();
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));
  return (
    <Pressable role="button" onPress={goBack} style={[styles.back, { minHeight: touch }]}>
      <Icon name="arrow-left" color={color} />
      <AppText variant="button" color={color}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.desk },
  content: {
    flexGrow: 1,
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
    gap: spacing.lg,
  },
  footer: {
    width: '100%',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    gap: spacing.sm,
    backgroundColor: colors.paper,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  back: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
});
