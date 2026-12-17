import { useRouter } from 'expo-router';
import { Image, StyleSheet } from 'react-native';

import logo from '@assets/logo-mark.png';
import { LargeDisplaySwitch } from '@/features/settings/LargeDisplaySwitch';
import { AppText } from '@/shared/ui/AppText';
import { Button } from '@/shared/ui/Button';
import { Screen } from '@/shared/ui/Screen';

import { ProfileForm } from './ProfileForm';
import { updateProfile, useProfile } from './profileStore';

/** First run: fill in the company once, and from then on everything is done by voice. */
export function WelcomeScreen() {
  const router = useRouter();
  const { businessName } = useProfile();

  const finish = () => {
    void updateProfile({ hasOnboarded: true });
    router.replace('/');
  };

  return (
    <Screen
      footer={
        <Button
          label={businessName.trim() ? 'Começar' : 'Preencher depois'}
          variant={businessName.trim() ? 'primary' : 'secondary'}
          onPress={finish}
        />
      }
    >
      <Image
        source={logo}
        style={styles.logo}
        resizeMode="contain"
        accessibilityIgnoresInvertColors
      />
      <AppText variant="hero" role="heading">
        Qual é a sua empresa?
      </AppText>
      <AppText>Você preenche uma vez e aparece em todos os orçamentos. O resto é só falar.</AppText>
      <ProfileForm />
      <LargeDisplaySwitch />
    </Screen>
  );
}

const styles = StyleSheet.create({ logo: { width: 84, height: 66 } });
