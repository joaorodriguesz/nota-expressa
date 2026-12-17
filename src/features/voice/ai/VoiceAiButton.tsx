import { useState } from 'react';

import { colors } from '@/shared/theme/theme';
import { AppText } from '@/shared/ui/AppText';
import { Button } from '@/shared/ui/Button';
import { Sheet } from '@/shared/ui/Sheet';

import { MODEL_INFO } from './localModel';
import { turnModelOff, turnModelOn, useModelStatus, type ModelStatus } from './modelStatus';

function buttonLabel(status: ModelStatus): string {
  if (status.name === 'installed') return 'IA ligada no microfone';
  if (status.name === 'downloading') return `Baixando a IA, ${status.percent}%`;
  return 'Ligar a IA no microfone';
}

/** State of the AI behind the main microphone. Once on, every recording uses it by itself. */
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
            Fale do seu jeito. Quando a fala sai solta, a IA separa o cliente, os serviços e os
            preços. {MODEL_INFO.where}
          </AppText>
          {status.name === 'failed' && (
            <AppText color={colors.warning}>
              O download parou. Confira o Wi-Fi e o espaço livre e tente de novo.
            </AppText>
          )}
          {status.name === 'installed' && MODEL_INFO.size && (
            <Button
              label={`Desligar e liberar ${MODEL_INFO.size}`}
              variant="danger"
              onPress={() => void turnModelOff()}
            />
          )}
          {status.name !== 'installed' && (
            <>
              <Button
                label={
                  status.name === 'downloading'
                    ? `Baixando ${status.percent}%`
                    : `Ligar (baixa ${MODEL_INFO.size})`
                }
                icon="download"
                disabled={status.name === 'downloading'}
                onPress={() => void turnModelOn()}
              />
              <AppText variant="small" color={colors.inkSoft}>
                Use o Wi-Fi. Recomendado para celulares com 4 GB de memória ou mais.
              </AppText>
            </>
          )}
        </Sheet>
      )}
    </>
  );
}
