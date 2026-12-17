import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import type { CatalogService } from '@/features/templates/domain/template';
import { useDisplay } from '@/shared/theme/display';
import { colors, radius, spacing } from '@/shared/theme/theme';
import { AppText } from '@/shared/ui/AppText';
import { Button } from '@/shared/ui/Button';
import { Icon } from '@/shared/ui/Icon';
import { Sheet } from '@/shared/ui/Sheet';
import { TextField } from '@/shared/ui/TextField';
import { formatMoney } from '@/shared/utils/money';
import { fold } from '@/shared/utils/text';

/** Below this, everything fits on the screen and a search box would only get in the way. */
const SEARCHABLE_FROM = 7;

interface ServicePickerSheetProps {
  services: CatalogService[];
  onAdd: (services: CatalogService[]) => void;
  onWriteOther: () => void;
  onClose: () => void;
}

export function ServicePickerSheet({
  services,
  onAdd,
  onWriteOther,
  onClose,
}: ServicePickerSheetProps) {
  const { touch } = useDisplay();
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const visible = services.filter((service) => fold(service.name).includes(fold(query.trim())));

  const toggle = (id: string) =>
    setSelected((ids) => (ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id]));

  return (
    <Sheet title="Adicionar serviço" onClose={onClose}>
      {services.length >= SEARCHABLE_FROM && (
        <TextField
          label="Buscar"
          value={query}
          onChangeText={setQuery}
          placeholder="Nome do serviço"
        />
      )}
      <View style={styles.list}>
        {visible.map((service) => {
          const isSelected = selected.includes(service.id);
          return (
            <Pressable
              key={service.id}
              role="checkbox"
              aria-checked={isSelected}
              onPress={() => toggle(service.id)}
              style={[styles.service, { minHeight: touch }, isSelected && styles.selected]}
            >
              <Icon
                name={isSelected ? 'checkbox-marked' : 'checkbox-blank-outline'}
                color={isSelected ? colors.link : colors.outline}
                size={22}
              />
              <AppText variant="bodyBold" style={styles.name}>
                {service.name}
              </AppText>
              {service.price > 0 && <AppText>{formatMoney(service.price)}</AppText>}
            </Pressable>
          );
        })}
      </View>
      <Button
        label={selected.length > 1 ? `Adicionar ${selected.length} serviços` : 'Adicionar'}
        icon="plus"
        disabled={selected.length === 0}
        onPress={() => onAdd(services.filter(({ id }) => selected.includes(id)))}
      />
      <Button label="Escrever outro serviço" variant="secondary" onPress={onWriteOther} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.sm + 2 },
  service: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md + 2,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.control,
    backgroundColor: colors.paper,
  },
  selected: { borderColor: colors.link, backgroundColor: colors.brandTint },
  name: { flex: 1 },
});
