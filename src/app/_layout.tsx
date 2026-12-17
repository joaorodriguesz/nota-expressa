import { PlusJakartaSans_500Medium } from '@expo-google-fonts/plus-jakarta-sans/500Medium';
import { PlusJakartaSans_700Bold } from '@expo-google-fonts/plus-jakarta-sans/700Bold';
import { PlusJakartaSans_800ExtraBold } from '@expo-google-fonts/plus-jakarta-sans/800ExtraBold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';

import { hydrateStores } from '@/shared/storage/hydrateStores';
import { displayStore } from '@/shared/theme/display';
import { colors } from '@/shared/theme/theme';
import { profileStore } from '@/features/profile/profileStore';
import { quoteStore } from '@/features/quotes/quoteStore';
import { templateStore } from '@/features/templates/templateStore';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded, fontsError] = useFonts({
    PlusJakartaSans_500Medium,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });
  const [storesReady, setStoresReady] = useState(false);
  const isReady = storesReady && (fontsLoaded || fontsError !== null);

  useEffect(() => {
    void hydrateStores([templateStore, quoteStore, profileStore, displayStore]).then(() =>
      setStoresReady(true),
    );
  }, []);

  useEffect(() => {
    if (isReady) void SplashScreen.hideAsync();
  }, [isReady]);

  if (!isReady) return null;
  return (
    <>
      <StatusBar style="auto" />
      <Stack
        screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.desk } }}
      />
    </>
  );
}
