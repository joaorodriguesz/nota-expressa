import { AppText } from '@/shared/ui/AppText';
import { Screen } from '@/shared/ui/Screen';

import { ProfileForm } from './ProfileForm';

export function ProfileScreen() {
  return (
    <Screen insideTabs title="Minha empresa">
      <AppText>Aparece em todos os orçamentos que você gerar. Salva sozinho.</AppText>
      <ProfileForm />
    </Screen>
  );
}
