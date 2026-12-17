import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { Animated, Platform, Pressable, StyleSheet, View } from 'react-native';

import { useDisplay } from '@/shared/theme/display';
import { colors, radius } from '@/shared/theme/theme';
import { Icon } from '@/shared/ui/Icon';

const SIZE = 80;
const MAX_GROWTH = 0.45;

interface MicButtonProps {
  isListening: boolean;
  /** From 0 to 1. The ring follows the voice, proving that the app is hearing it. */
  volume: number;
  onPress: () => void;
}

export function MicButton({ isListening, volume, onPress }: MicButtonProps) {
  const { scale: sized } = useDisplay();
  const size = sized(SIZE);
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
    <View style={[styles.area, { width: size * 1.5, height: size * 1.5 }]}>
      <Animated.View style={[styles.ring, { width: size, height: size, transform: [{ scale }] }]} />
      <Pressable
        role="button"
        aria-label={isListening ? 'Terminei de falar' : 'Tocar para falar'}
        onPress={press}
        style={({ pressed }) => [
          styles.button,
          { width: size, height: size },
          pressed && styles.pressed,
        ]}
      >
        <Icon name={isListening ? 'check-bold' : 'microphone'} size={38} color={colors.onMic} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  area: { alignItems: 'center', justifyContent: 'center' },
  ring: {
    position: 'absolute',
    borderRadius: radius.round,
    backgroundColor: colors.brand,
    opacity: 0.25,
  },
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.round,
    backgroundColor: colors.mic,
  },
  pressed: { backgroundColor: colors.stage },
});
