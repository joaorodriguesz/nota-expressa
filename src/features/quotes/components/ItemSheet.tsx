import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ServiceFields } from '@/features/templates/components/ServiceFields';
import { useDisplay } from '@/shared/theme/display';
import { colors, radius, spacing } from '@/shared/theme/theme';
import { AppText } from '@/shared/ui/AppText';
import { Button } from '@/shared/ui/Button';
import { Icon } from '@/shared/ui/Icon';
import { Sheet } from '@/shared/ui/Sheet';
import { TextField } from '@/shared/ui/TextField';
import { centsToInput, formatMoney, parseDecimal, parseMoney } from '@/shared/utils/money';

import { formatQuantity } from '../domain/calculations';
import type { QuoteItem } from '../domain/quote';

interface ItemSheetProps {
  item: QuoteItem;
  isNew: boolean;
  onSave: (item: QuoteItem, rememberService: boolean) => void;
  onRemove: () => void;
  onClose: () => void;
}

export function ItemSheet({ item, isNew, onSave, onRemove, onClose }: ItemSheetProps) {
  const { touch } = useDisplay();
  const [name, setName] = useState(item.name);
  const [details, setDetails] = useState(item.details);
  const [quantity, setQuantity] = useState(formatQuantity(item.quantity));
  const [price, setPrice] = useState(centsToInput(item.unitPrice));
  const [remember, setRemember] = useState(false);

  const amount = parseDecimal(quantity);
  const unitPrice = parseMoney(price);
  const step = (delta: number) => setQuantity(formatQuantity(Math.max(1, amount + delta)));

  const save = () => {
    const { issue: _resolved, ...rest } = item;
    onSave(
      {
        ...rest,
        name: name.trim(),
        details: details.trim(),
        quantity: amount || 1,
        unitPrice,
        ...(unitPrice === 0 && { issue: 'missing-price' as const }),
      },
      remember,
    );
  };

  return (
    <Sheet title={isNew ? 'Novo serviço' : 'Mudar serviço'} onClose={onClose}>
      <TextField
        label={item.unit ? `Preço por ${item.unit} (R$)` : 'Preço de cada um (R$)'}
        value={price}
        onChangeText={setPrice}
        keyboardType="decimal-pad"
        placeholder="0,00"
        autoFocus={item.issue === 'missing-price' && !isNew}
        highlighted={unitPrice === 0}
      />
      <View style={styles.quantity}>
        <StepButton icon="minus" label="Diminuir quantidade" onPress={() => step(-1)} />
        <View style={styles.quantityInput}>
          <TextField
            label={item.unit ? `Quantidade (${item.unit})` : 'Quantidade'}
            value={quantity}
            onChangeText={setQuantity}
            keyboardType="decimal-pad"
          />
        </View>
        <StepButton icon="plus" label="Aumentar quantidade" onPress={() => step(1)} />
      </View>
      <ServiceFields
        name={name}
        details={details}
        onChangeName={setName}
        onChangeDetails={setDetails}
      />
      <Pressable
        role="checkbox"
        aria-checked={remember}
        onPress={() => setRemember((value) => !value)}
        style={[styles.remember, { minHeight: touch }]}
      >
        <Icon
          name={remember ? 'checkbox-marked' : 'checkbox-blank-outline'}
          color={colors.link}
          size={22}
        />
        <AppText style={styles.rememberText}>
          Guardar este serviço e preço no modelo, para eu reconhecer na próxima vez
        </AppText>
      </Pressable>
      <Button
        label={`Salvar ${formatMoney(Math.round((amount || 1) * unitPrice))}`}
        icon="check-bold"
        disabled={!name.trim()}
        onPress={save}
      />
      {!isNew && (
        <Button label="Apagar serviço" icon="delete-outline" variant="danger" onPress={onRemove} />
      )}
    </Sheet>
  );
}

function StepButton({
  icon,
  label,
  onPress,
}: {
  icon: 'plus' | 'minus';
  label: string;
  onPress: () => void;
}) {
  const { touch } = useDisplay();
  return (
    <Pressable
      role="button"
      aria-label={label}
      onPress={onPress}
      style={[styles.step, { width: touch, height: touch }]}
    >
      <Icon name={icon} size={20} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  quantity: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.md },
  quantityInput: { flex: 1 },
  step: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.control,
    backgroundColor: colors.brandTint,
  },
  remember: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  rememberText: { flex: 1 },
});
