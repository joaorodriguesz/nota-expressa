import { useState } from 'react';

import { Button } from '@/shared/ui/Button';
import { Sheet } from '@/shared/ui/Sheet';
import { TextField } from '@/shared/ui/TextField';
import { centsToInput, parseMoney } from '@/shared/utils/money';

import type { CatalogService } from '../domain/template';
import { ServiceFields } from './ServiceFields';

interface ServiceSheetProps {
  service: CatalogService;
  isNew: boolean;
  onSave: (service: CatalogService) => void;
  onRemove: () => void;
  onClose: () => void;
}

export function ServiceSheet({ service, isNew, onSave, onRemove, onClose }: ServiceSheetProps) {
  const [name, setName] = useState(service.name);
  const [details, setDetails] = useState(service.details);
  const [price, setPrice] = useState(centsToInput(service.price));

  return (
    <Sheet title={isNew ? 'Novo serviço' : 'Mudar serviço'} onClose={onClose}>
      <ServiceFields
        name={name}
        details={details}
        onChangeName={setName}
        onChangeDetails={setDetails}
      />
      <TextField
        label="Preço de sempre em R$ (se quiser)"
        value={price}
        onChangeText={setPrice}
        keyboardType="decimal-pad"
        placeholder="0,00"
        hint="Com ele, basta falar o nome do serviço."
      />
      <Button
        label="Salvar serviço"
        icon="check-bold"
        disabled={!name.trim()}
        onPress={() =>
          onSave({
            ...service,
            name: name.trim(),
            details: details.trim(),
            price: parseMoney(price),
          })
        }
      />
      {!isNew && (
        <Button label="Apagar serviço" icon="delete-outline" variant="danger" onPress={onRemove} />
      )}
    </Sheet>
  );
}
