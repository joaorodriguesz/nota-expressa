import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { Animated, Platform, Pressable, StyleSheet, View } from 'react-native';

import { colors, radius } from '@/shared/theme/theme';
import { Icon } from '@/shared/ui/Icon';

const SIZE = 128;
const MAX_GROWTH = 0.45;

interface MicButtonProps {
  isListening: boolean;
  /** From 0 to 1. The ring follows the voice, proving that the app is hearing it. */
  volume: number;
  onPress: () => void;
}

export function MicButton({ isListening, volume, onPress }: MicButtonProps) {
  const [scale] = useState(() => new Animated.Value(1));

  useEffect(() => {
    Animated.spring(scale, {
      toValue: isListening ? 1.08 + volume * MAX_GROWTH : 1,
      friction: 6,
      tension: 90,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [isListening, scale, volume]);

  const press = () => {
    if (Platform.OS !== 'web') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onPress();
  };

  return (
    <View style={styles.area}>
      <Animated.View style={[styles.ring, { transform: [{ scale }] }]} />
      <Pressable
        role="button"
        aria-label={isListening ? 'Terminei de falar' : 'Tocar para falar'}
        onPress={press}
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}
      >
        <Icon name={isListening ? 'check-bold' : 'microphone'} size={64} color={colors.onBrand} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  area: { width: SIZE * 1.5, height: SIZE * 1.5, alignItems: 'center', justifyContent: 'center' },
  ring: {
    position: 'absolute',
    width: SIZE,
    height: SIZE,
    borderRadius: radius.round,
    backgroundColor: colors.brand,
    opacity: 0.35,
  },
  button: {
    width: SIZE,
    height: SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.round,
    backgroundColor: colors.brand,
  },
  pressed: { backgroundColor: colors.brandPressed },
});
