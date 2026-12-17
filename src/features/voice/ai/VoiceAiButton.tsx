import { useState } from 'react';

import { colors } from '@/shared/theme/theme';
import { AppText } from '@/shared/ui/AppText';
import { Button } from '@/shared/ui/Button';
import { Sheet } from '@/shared/ui/Sheet';

import { MODEL_SIZE_LABEL } from './localModel';
import { turnModelOff, turnModelOn, useModelStatus, type ModelStatus } from './modelStatus';

function buttonLabel(status: ModelStatus): string {
  if (status.name === 'installed') return 'IA ligada';
  if (status.name === 'downloading') return `Baixando a IA, ${status.percent}%`;
  return 'Ligar IA';
}

/** Turns the on-device AI on right where it is used: next to the microphone. */
export function VoiceAiButton() {
  const status = useModelStatus();
  const [isOpen, setIsOpen] = useState(false);
  if (status.name === 'unsupported') return null;

  return (
    <>
      <Button
        label={buttonLabel(status)}
        icon="creation"
        variant="quiet"
        onPress={() => setIsOpen(true)}
      />
      {isOpen && (
        <Sheet title="IA no microfone" onClose={() => setIsOpen(false)}>
          <AppText>
            Quando você termina de falar, ela procura o nome do cliente e os preços que o app não
            entendeu. Roda no próprio celular, sem internet.
          </AppText>
          {status.name === 'failed' && (
            <AppText color={colors.warning}>
              O download parou. Confira o Wi-Fi e o espaço livre e tente de novo.
            </AppText>
          )}
          {status.name === 'installed' ? (
            <Button
              label={`Desligar e liberar ${MODEL_SIZE_LABEL}`}
              variant="danger"
              onPress={() => void turnModelOff()}
            />
          ) : (
            <Button
              label={
                status.name === 'downloading'
                  ? `Baixando ${status.percent}%`
                  : `Ligar (baixa ${MODEL_SIZE_LABEL})`
              }
              icon="download"
              disabled={status.name === 'downloading'}
              onPress={() => void turnModelOn()}
            />
          )}
          <AppText variant="small" color={colors.inkSoft}>
            Use o Wi-Fi. Recomendado para celulares com 4 GB de memória ou mais.
          </AppText>
        </Sheet>
      )}
    </>
  );
}
