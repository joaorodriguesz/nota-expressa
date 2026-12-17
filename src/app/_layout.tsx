import { BricolageGrotesque_700Bold } from '@expo-google-fonts/bricolage-grotesque/700Bold';
import { BricolageGrotesque_800ExtraBold } from '@expo-google-fonts/bricolage-grotesque/800ExtraBold';
import { HankenGrotesk_500Medium } from '@expo-google-fonts/hanken-grotesk/500Medium';
import { HankenGrotesk_700Bold } from '@expo-google-fonts/hanken-grotesk/700Bold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';

import { hydrateStores } from '@/shared/storage/hydrateStores';
import { colors } from '@/shared/theme/theme';
import { profileStore } from '@/features/profile/profileStore';
import { quoteStore } from '@/features/quotes/quoteStore';
import { templateStore } from '@/features/templates/templateStore';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded, fontsError] = useFonts({
    BricolageGrotesque_700Bold,
    BricolageGrotesque_800ExtraBold,
    HankenGrotesk_500Medium,
    HankenGrotesk_700Bold,
  });
  const [storesReady, setStoresReady] = useState(false);
  const isReady = storesReady && (fontsLoaded || fontsError !== null);

  useEffect(() => {
    void hydrateStores([templateStore, quoteStore, profileStore]).then(() => setStoresReady(true));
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
