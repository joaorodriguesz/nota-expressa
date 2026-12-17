import { useState } from 'react';

import { Button } from '@/shared/ui/Button';
import { Sheet } from '@/shared/ui/Sheet';
import { TextField } from '@/shared/ui/TextField';

import { fieldFromLabel } from '../domain/fieldCatalog';
import type { TemplateField } from '../domain/template';

interface FieldSheetProps {
  field: TemplateField;
  isNew: boolean;
  onSave: (field: TemplateField) => void;
  onRemove: () => void;
  onClose: () => void;
}

export function FieldSheet({ field, isNew, onSave, onRemove, onClose }: FieldSheetProps) {
  const [label, setLabel] = useState(field.label);
  const [defaultValue, setDefaultValue] = useState(field.defaultValue);

  const save = () => {
    const base = label === field.label ? field : fieldFromLabel(field.id, label);
    onSave({ ...base, defaultValue: defaultValue.trim() });
  };

  return (
    <Sheet title={isNew ? 'Nova informação' : 'Mudar informação'} onClose={onClose}>
      <TextField
        label="Nome"
        value={label}
        onChangeText={setLabel}
        placeholder="Ex.: Cor da tinta"
        hint="Na hora de falar, diga este nome e depois a resposta."
        autoFocus={isNew}
      />
      <TextField
        label="Texto que já vem pronto (se quiser)"
        value={defaultValue}
        onChangeText={setDefaultValue}
        multiline
        placeholder="Ex.: Pix. Outras formas, consultar."
      />
      <Button label="Salvar informação" icon="check-bold" disabled={!label.trim()} onPress={save} />
      {!isNew && (
        <Button label="Tirar do modelo" icon="delete-outline" variant="danger" onPress={onRemove} />
      )}
    </Sheet>
  );
}
