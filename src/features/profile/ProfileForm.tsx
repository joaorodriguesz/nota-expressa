import { TextField } from '@/shared/ui/TextField';
import { formatDocument } from '@/shared/utils/document';
import { formatPhone, normalizePhone } from '@/shared/utils/phone';

import { updateProfile, useProfile } from './profileStore';

/** Saves as the user types, so there is nothing to lose by leaving early. */
export function ProfileForm() {
  const profile = useProfile();
  return (
    <>
      <TextField
        label="Nome da empresa"
        value={profile.businessName}
        onChangeText={(businessName) => void updateProfile({ businessName })}
        placeholder="Ex.: Estética do João"
        autoCapitalize="words"
      />
      <TextField
        label="Telefone"
        value={formatPhone(profile.phone)}
        onChangeText={(phone) => void updateProfile({ phone: normalizePhone(phone) })}
        placeholder="(48) 99999-9999"
        keyboardType="phone-pad"
      />
      <TextField
        label="CNPJ (se tiver)"
        value={formatDocument(profile.document)}
        onChangeText={(document) => void updateProfile({ document })}
        placeholder="00.000.000/0000-00"
        keyboardType="number-pad"
      />
      <TextField
        label="Chave Pix (se quiser)"
        value={profile.pixKey}
        onChangeText={(pixKey) => void updateProfile({ pixKey })}
        placeholder="Telefone, e-mail, CPF ou CNPJ"
        autoCapitalize="none"
        autoCorrect={false}
      />
    </>
  );
}
