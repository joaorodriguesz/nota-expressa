import { useState } from 'react';

import { Button } from '@/shared/ui/Button';
import { Choice } from '@/shared/ui/Choice';
import { Sheet } from '@/shared/ui/Sheet';
import { TextField } from '@/shared/ui/TextField';
import { centsToInput, parseDecimal, parseMoney } from '@/shared/utils/money';

import type { Discount } from '../domain/quote';

interface DiscountSheetProps {
  discount: Discount | null;
  onSave: (discount: Discount | null) => void;
  onClose: () => void;
}

const toInput = (discount: Discount | null): string => {
  if (!discount) return '';
  return discount.kind === 'percent'
    ? String(discount.percent).replace('.', ',')
    : centsToInput(discount.amount);
};

function toDiscount(kind: Discount['kind'], input: string): Discount | null {
  if (parseDecimal(input) === 0) return null;
  return kind === 'percent'
    ? { kind, percent: Math.min(parseDecimal(input), 100) }
    : { kind, amount: parseMoney(input) };
}

export function DiscountSheet({ discount, onSave, onClose }: DiscountSheetProps) {
  const [kind, setKind] = useState<Discount['kind']>(discount?.kind ?? 'percent');
  const [value, setValue] = useState(toInput(discount));

  return (
    <Sheet title="Desconto" onClose={onClose}>
      <Choice
        label="Tipo de desconto"
        value={kind}
        onChange={setKind}
        options={[
          { value: 'percent', label: 'Porcentagem (%)' },
          { value: 'amount', label: 'Valor (R$)' },
        ]}
      />
      <TextField
        label={kind === 'percent' ? 'Quantos por cento?' : 'Quantos reais?'}
        value={value}
        onChangeText={setValue}
        keyboardType="decimal-pad"
        placeholder="0"
        autoFocus
      />
      <Button
        label="Salvar desconto"
        icon="check-bold"
        onPress={() => onSave(toDiscount(kind, value))}
      />
      {discount && <Button label="Tirar desconto" variant="danger" onPress={() => onSave(null)} />}
    </Sheet>
  );
}
