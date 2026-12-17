import { ProfileForm } from '@/features/profile/ProfileForm';
import { LocalModelCard } from '@/features/voice/ai/LocalModelCard';
import { colors } from '@/shared/theme/theme';
import { AppText } from '@/shared/ui/AppText';
import { Card } from '@/shared/ui/Card';
import { Screen } from '@/shared/ui/Screen';

import { LargeDisplaySwitch } from './LargeDisplaySwitch';

export function SettingsScreen() {
  return (
    <Screen insideTabs title="Ajustes">
      <Card>
        <AppText variant="heading">Tela</AppText>
        <LargeDisplaySwitch />
      </Card>
      <Card>
        <AppText variant="heading">Empresa</AppText>
        <AppText variant="small" color={colors.inkSoft}>
          Aparece em todos os orçamentos. Salva sozinho.
        </AppText>
        <ProfileForm />
      </Card>
      <LocalModelCard />
    </Screen>
  );
}
