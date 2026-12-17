import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { themeColors, spacing, type ThemeColor } from '@/shared/theme/theme';
import { AppText } from '@/shared/ui/AppText';
import { Button } from '@/shared/ui/Button';
import { Swatches } from '@/shared/ui/Choice';
import { ConfirmSheet } from '@/shared/ui/ConfirmSheet';
import { Screen } from '@/shared/ui/Screen';
import { Slip } from '@/shared/ui/Slip';
import { TextField } from '@/shared/ui/TextField';
import { createId } from '@/shared/utils/id';
import { formatMoney } from '@/shared/utils/money';

import { EditableRow } from '../components/EditableRow';
import { FieldSheet } from '../components/FieldSheet';
import { ServiceSheet } from '../components/ServiceSheet';
import {
  FIELD_CATALOG,
  fieldFromCatalog,
  fieldFromLabel,
  type CatalogKey,
} from '../domain/fieldCatalog';
import type { CatalogService, Template, TemplateField } from '../domain/template';
import { deleteTemplate, saveTemplate } from '../templateStore';

const COLOR_OPTIONS = (Object.keys(themeColors) as ThemeColor[]).map((value) => ({
  value,
  color: themeColors[value].strong,
  name: themeColors[value].name,
}));

type OpenSheet =
  | { type: 'field'; field: TemplateField; isNew: boolean }
  | { type: 'service'; service: CatalogService; isNew: boolean }
  | { type: 'delete' }
  | null;

/** Replaces the entry with the same id, or appends it. */
const upsert = <T extends { id: string }>(list: T[], entry: T): T[] =>
  list.some(({ id }) => id === entry.id)
    ? list.map((current) => (current.id === entry.id ? entry : current))
    : [...list, entry];

const without = <T extends { id: string }>(list: T[], id: string): T[] =>
  list.filter((item) => item.id !== id);

interface TemplateEditorScreenProps {
  template: Template;
  isNew: boolean;
}

export function TemplateEditorScreen({ template, isNew }: TemplateEditorScreenProps) {
  const router = useRouter();
  const [draft, setDraft] = useState(template);
  const [sheet, setSheet] = useState<OpenSheet>(null);
  const closeSheet = () => setSheet(null);

  const change = (patch: Partial<Template>) => {
    const next = { ...draft, ...patch };
    setDraft(next);
    // A named template is saved as it changes, so leaving the screen never loses work.
    if (next.name.trim()) void saveTemplate(next);
  };

  const suggestions = (Object.keys(FIELD_CATALOG) as CatalogKey[]).filter(
    (key) =>
      !draft.fields.some((field) => field.id === key || field.label === FIELD_CATALOG[key].label),
  );

  return (
    <Screen
      showBack
      title={isNew ? 'Criar modelo' : 'Mudar modelo'}
      footer={
        <Button
          label="Pronto"
          icon="check-bold"
          disabled={!draft.name.trim()}
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/templates'))}
        />
      }
    >
      <TextField
        label="Nome do modelo"
        value={draft.name}
        onChangeText={(name) => change({ name })}
        placeholder="Ex.: Jardinagem"
        highlighted={!draft.name.trim()}
      />
      <Swatches
        label="Cor do orçamento"
        options={COLOR_OPTIONS}
        value={draft.color}
        onChange={(color) => change({ color })}
      />

      <Slip
        color={draft.color}
        header={<AppText variant="heading">O que vai no orçamento</AppText>}
      >
        <AppText>Cliente, WhatsApp, serviços, preços e total sempre aparecem.</AppText>
        <View>
          {draft.fields.map((field) => (
            <EditableRow
              key={field.id}
              title={field.label}
              subtitle={field.defaultValue}
              onPress={() => setSheet({ type: 'field', field, isNew: false })}
            />
          ))}
        </View>
        {suggestions.length > 0 && (
          <View style={styles.suggestions}>
            <AppText variant="label">Toque para colocar</AppText>
            <View style={styles.chips}>
              {suggestions.map((key) => (
                <Button
                  key={key}
                  label={FIELD_CATALOG[key].label}
                  icon="plus"
                  variant="secondary"
                  style={styles.chip}
                  onPress={() => change({ fields: [...draft.fields, fieldFromCatalog(key)] })}
                />
              ))}
            </View>
          </View>
        )}
        <Button
          label="Outra informação"
          icon="plus"
          variant="quiet"
          onPress={() =>
            setSheet({ type: 'field', field: fieldFromLabel(createId(), ''), isNew: true })
          }
        />
      </Slip>

      <Slip color={draft.color} header={<AppText variant="heading">Serviços que você faz</AppText>}>
        <AppText>Quanto mais serviços aqui, melhor o app entende a sua voz.</AppText>
        <View>
          {draft.services.map((service) => (
            <EditableRow
              key={service.id}
              title={
                service.price ? `${service.name}, ${formatMoney(service.price)}` : service.name
              }
              subtitle={service.details}
              onPress={() => setSheet({ type: 'service', service, isNew: false })}
            />
          ))}
        </View>
        <Button
          label="Colocar serviço"
          icon="plus"
          variant="quiet"
          onPress={() =>
            setSheet({
              type: 'service',
              service: { id: createId(), name: '', details: '', price: 0 },
              isNew: true,
            })
          }
        />
      </Slip>

      {!isNew && (
        <Button
          label="Apagar modelo"
          icon="delete-outline"
          variant="danger"
          onPress={() => setSheet({ type: 'delete' })}
        />
      )}

      {sheet?.type === 'field' && (
        <FieldSheet
          field={sheet.field}
          isNew={sheet.isNew}
          onClose={closeSheet}
          onSave={(field) => {
            change({ fields: upsert(draft.fields, field) });
            closeSheet();
          }}
          onRemove={() => {
            change({ fields: without(draft.fields, sheet.field.id) });
            closeSheet();
          }}
        />
      )}
      {sheet?.type === 'service' && (
        <ServiceSheet
          service={sheet.service}
          isNew={sheet.isNew}
          onClose={closeSheet}
          onSave={(service) => {
            change({ services: upsert(draft.services, service) });
            closeSheet();
          }}
          onRemove={() => {
            change({ services: without(draft.services, sheet.service.id) });
            closeSheet();
          }}
        />
      )}
      {sheet?.type === 'delete' && (
        <ConfirmSheet
          title="Apagar este modelo?"
          message="Os orçamentos que você já fez com ele continuam no histórico."
          confirmLabel="Apagar modelo"
          cancelLabel="Ficar com ele"
          onCancel={closeSheet}
          onConfirm={() => {
            void deleteTemplate(draft.id);
            router.replace('/templates');
          }}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  suggestions: { gap: spacing.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm + 2 },
  chip: { minHeight: 52 },
});
