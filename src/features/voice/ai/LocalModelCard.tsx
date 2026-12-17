import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors, radius, spacing } from '@/shared/theme/theme';
import { AppText } from '@/shared/ui/AppText';
import { Button } from '@/shared/ui/Button';

import {
  installModel,
  isModelInstalled,
  isModelSupported,
  MODEL_SIZE_LABEL,
  removeModel,
} from './localModel';

type Status = { name: 'idle' | 'installed' | 'failed' } | { name: 'downloading'; percent: number };

/** Opt-in, because the download is large and older phones may not have room or memory for it. */
export function LocalModelCard() {
  const [status, setStatus] = useState<Status>(() => ({
    name: isModelInstalled() ? 'installed' : 'idle',
  }));
  if (!isModelSupported) return null;

  const install = async () => {
    setStatus({ name: 'downloading', percent: 0 });
    try {
      await installModel((fraction) =>
        setStatus({ name: 'downloading', percent: Math.round(fraction * 100) }),
      );
      setStatus({ name: 'installed' });
    } catch {
      setStatus({ name: 'failed' });
    }
  };

  return (
    <View style={styles.card}>
      <AppText variant="heading">Ajuda da inteligência artificial (teste)</AppText>
      <AppText>
        Procura o cliente ou o preço quando o app fica em dúvida. Funciona sem internet e nada sai
        do seu celular.
      </AppText>
      {status.name === 'failed' && (
        <AppText color={colors.warning}>
          O download parou. Confira o Wi-Fi e o espaço livre e tente de novo.
        </AppText>
      )}
      {status.name === 'installed' ? (
        <Button
          label={`Apagar e liberar ${MODEL_SIZE_LABEL}`}
          variant="danger"
          onPress={() => void removeModel().then(() => setStatus({ name: 'idle' }))}
        />
      ) : (
        <Button
          label={
            status.name === 'downloading'
              ? `Baixando ${status.percent}%`
              : `Baixar ${MODEL_SIZE_LABEL}`
          }
          icon="download"
          variant="secondary"
          disabled={status.name === 'downloading'}
          onPress={() => void install()}
        />
      )}
      <AppText variant="small" color={colors.inkSoft}>
        Use o Wi-Fi. Recomendado para celulares com 4 GB de memória ou mais.
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.control,
    backgroundColor: colors.paper,
  },
});
