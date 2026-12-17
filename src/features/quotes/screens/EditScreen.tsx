import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { View } from 'react-native';

import { rememberService, useTemplate } from '@/features/templates/templateStore';
import type { CatalogService, FieldSection } from '@/features/templates/domain/template';
import { colors } from '@/shared/theme/theme';
import { AppText } from '@/shared/ui/AppText';
import { Button } from '@/shared/ui/Button';
import { ConfirmSheet } from '@/shared/ui/ConfirmSheet';
import { Notice } from '@/shared/ui/Notice';
import { Screen } from '@/shared/ui/Screen';
import { Card } from '@/shared/ui/Card';
import { TextField } from '@/shared/ui/TextField';
import { UndoBar } from '@/shared/ui/UndoBar';
import { formatDate } from '@/shared/utils/date';
import { createId } from '@/shared/utils/id';
import { formatPhone, normalizePhone } from '@/shared/utils/phone';

import { DiscountSheet } from '../components/DiscountSheet';
import { ItemRow } from '../components/ItemRow';
import { ItemSheet } from '../components/ItemSheet';
import { ServicePickerSheet } from '../components/ServicePickerSheet';
import { Totals } from '../components/Totals';
import type { Quote, QuoteItem } from '../domain/quote';
import { itemFromService } from '../domain/quoteFactory';
import { deleteQuote, updateQuote } from '../quoteStore';

type OpenSheet =
  | { type: 'item'; item: QuoteItem; isNew: boolean }
  | { type: 'picker' }
  | { type: 'discount' }
  | { type: 'erase' }
  | null;

const emptyItem = (): QuoteItem => ({
  id: createId(),
  name: '',
  details: '',
  quantity: 1,
  unit: '',
  unitPrice: 0,
});

/** Everything the app understood, ready to be corrected. Every change is saved as it happens. */
export function EditScreen({ quote }: { quote: Quote }) {
  const router = useRouter();
  const [sheet, setSheet] = useState<OpenSheet>(null);
  const [removedItem, setRemovedItem] = useState<{ item: QuoteItem; index: number } | null>(null);
  const [showsTranscript, setShowsTranscript] = useState(false);
  const closeSheet = () => setSheet(null);
  const forgetRemoved = useCallback(() => setRemovedItem(null), []);

  const change = (patch: Partial<Quote>) =>
    void updateQuote(quote.id, (current) => ({ ...current, ...patch }));
  const pending = quote.items.filter((item) => item.issue);

  const saveItem = (item: QuoteItem, remember: boolean) => {
    const exists = quote.items.some(({ id }) => id === item.id);
    change({
      items: exists
        ? quote.items.map((current) => (current.id === item.id ? item : current))
        : [...quote.items, item],
    });
    if (remember) void rememberService(quote.templateId, item);
    closeSheet();
  };

  const services = useTemplate(quote.templateId)?.services ?? [];
  const writeService = () => setSheet({ type: 'item', item: emptyItem(), isNew: true });
  const addServices = (chosen: CatalogService[]) => {
    change({ items: [...quote.items, ...chosen.map(itemFromService)] });
    closeSheet();
  };

  const removeItem = (item: QuoteItem) => {
    setRemovedItem({ item, index: quote.items.findIndex(({ id }) => id === item.id) });
    change({ items: quote.items.filter(({ id }) => id !== item.id) });
    closeSheet();
  };

  const erase = () => {
    router.dismissTo('/');
    void deleteQuote(quote.id);
  };

  const undoRemoval = () => {
    if (!removedItem) return;
    const items = [...quote.items];
    items.splice(removedItem.index, 0, removedItem.item);
    change({ items });
    forgetRemoved();
  };

  const renderFields = (...sections: FieldSection[]) =>
    quote.fields
      .filter((field) => sections.includes(field.section))
      .map((field) => (
        <TextField
          key={field.id}
          label={field.label}
          value={field.value}
          multiline={field.section === 'conditions'}
          onChangeText={(value) =>
            change({
              fields: quote.fields.map((item) =>
                item.id === field.id ? { ...item, value } : item,
              ),
            })
          }
        />
      ));

  return (
    <Screen
      showBack
      title="Mudar orçamento"
      footer={
        <>
          {removedItem && (
            <UndoBar
              message={`${removedItem.item.name} apagado`}
              onUndo={undoRemoval}
              onExpire={forgetRemoved}
            />
          )}
          <Button
            label="Pronto"
            icon="check-bold"
            onPress={() => router.dismissTo({ pathname: '/quote/[id]', params: { id: quote.id } })}
          />
        </>
      }
    >
      {pending.length > 0 && (
        <Notice
          tone="warning"
          icon="alert-circle-outline"
          onPress={() => pending[0] && setSheet({ type: 'item', item: pending[0], isNew: false })}
        >
          {pending.length === 1 ? 'Confira 1 serviço' : `Confira ${pending.length} serviços`}
        </Notice>
      )}

      <Card
        color={quote.color}
        header={
          <View>
            <AppText variant="heading">{quote.templateName}</AppText>
            <AppText>
              Nº {quote.code}, {formatDate(quote.createdAt)}
            </AppText>
          </View>
        }
      >
        <View>
          <AppText variant="heading">Serviços</AppText>
          {quote.items.map((item) => (
            <ItemRow
              key={item.id}
              item={item}
              onPress={() => setSheet({ type: 'item', item, isNew: false })}
            />
          ))}
          {quote.items.length === 0 && (
            <AppText color={colors.inkSoft}>
              Nenhum serviço ainda. Fale de novo ou coloque à mão.
            </AppText>
          )}
          <Button
            label="Adicionar serviço"
            icon="plus"
            variant="quiet"
            onPress={() => (services.length > 0 ? setSheet({ type: 'picker' }) : writeService())}
          />
          <Totals quote={quote} onEditDiscount={() => setSheet({ type: 'discount' })} />
        </View>

        <AppText variant="heading">Cliente</AppText>
        <TextField
          label="Nome"
          value={quote.clientName}
          onChangeText={(clientName) => change({ clientName })}
          placeholder="Nome do cliente"
          highlighted={!quote.clientName.trim()}
          autoCapitalize="words"
        />
        <TextField
          label="WhatsApp"
          value={formatPhone(quote.clientPhone)}
          onChangeText={(phone) => change({ clientPhone: normalizePhone(phone) })}
          placeholder="(48) 99999-9999"
          keyboardType="phone-pad"
        />
        {renderFields('details')}

        {quote.fields.some((field) => field.section !== 'details') && (
          <AppText variant="heading">Condições</AppText>
        )}
        {renderFields('conditions', 'header')}
      </Card>

      <Button
        label="Falar mais"
        icon="microphone"
        variant="secondary"
        onPress={() =>
          router.push({
            pathname: '/record/[templateId]',
            params: { templateId: quote.templateId, quoteId: quote.id },
          })
        }
      />
      <Button
        label={showsTranscript ? 'Esconder o que eu falei' : 'Ver o que eu falei'}
        variant="quiet"
        onPress={() => setShowsTranscript((value) => !value)}
      />
      {showsTranscript && <AppText>{quote.transcript}</AppText>}

      <Button
        label="Apagar orçamento"
        icon="trash-can-outline"
        variant="quiet"
        onPress={() => setSheet({ type: 'erase' })}
      />

      {sheet?.type === 'erase' && (
        <ConfirmSheet
          title="Apagar este orçamento?"
          message="Depois de apagar, não dá para voltar atrás."
          confirmLabel="Sim, apagar"
          confirmIcon="trash-can-outline"
          cancelLabel="Não apagar"
          onConfirm={erase}
          onCancel={closeSheet}
        />
      )}
      {sheet?.type === 'item' && (
        <ItemSheet
          key={sheet.item.id}
          item={sheet.item}
          isNew={sheet.isNew}
          onSave={saveItem}
          onRemove={() => removeItem(sheet.item)}
          onClose={closeSheet}
        />
      )}
      {sheet?.type === 'picker' && (
        <ServicePickerSheet
          services={services}
          onAdd={addServices}
          onWriteOther={writeService}
          onClose={closeSheet}
        />
      )}
      {sheet?.type === 'discount' && (
        <DiscountSheet
          discount={quote.discount}
          onSave={(discount) => {
            change({ discount });
            closeSheet();
          }}
          onClose={closeSheet}
        />
      )}
    </Screen>
  );
}
