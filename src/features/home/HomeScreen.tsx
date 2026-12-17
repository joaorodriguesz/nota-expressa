import { Redirect, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';

import logo from '@assets/logo-mark.png';
import { useProfile } from '@/features/profile/profileStore';
import { QuoteRow } from '@/features/quotes/components/QuoteRow';
import type { Quote } from '@/features/quotes/domain/quote';
import { useQuotes } from '@/features/quotes/quoteStore';
import type { Template } from '@/features/templates/domain/template';
import { useTemplates } from '@/features/templates/templateStore';
import { colors, radius, spacing, themeColors, TOUCH_TARGET } from '@/shared/theme/theme';
import { AppText } from '@/shared/ui/AppText';
import { Button } from '@/shared/ui/Button';
import { Icon } from '@/shared/ui/Icon';
import { Screen } from '@/shared/ui/Screen';
import { Sheet } from '@/shared/ui/Sheet';

const RECENT_QUOTES = 3;

/** The template used last is already selected, so most quotes start with a single tap. */
function lastUsed(templates: Template[], quotes: Quote[]): Template | undefined {
  const latest = quotes.find((quote) => templates.some(({ id }) => id === quote.templateId));
  return templates.find(({ id }) => id === latest?.templateId) ?? templates[0];
}

export function HomeScreen() {
  const router = useRouter();
  const { hasOnboarded } = useProfile();
  const quotes = useQuotes();
  const templates = useTemplates();
  const [chosenId, setChosenId] = useState<string | null>(null);
  const [isChoosing, setIsChoosing] = useState(false);
  const template = useMemo(
    () => templates.find(({ id }) => id === chosenId) ?? lastUsed(templates, quotes),
    [templates, quotes, chosenId],
  );

  if (!hasOnboarded) return <Redirect href="/welcome" />;

  return (
    <Screen insideTabs>
      <View style={styles.brand}>
        <Image
          source={logo}
          style={styles.logo}
          resizeMode="contain"
          accessibilityIgnoresInvertColors
        />
        <AppText variant="heading" style={styles.fill}>
          Nota Expressa
        </AppText>
      </View>

      {template ? (
        <>
          <Pressable
            role="button"
            onPress={() =>
              router.push({ pathname: '/record/[templateId]', params: { templateId: template.id } })
            }
            style={({ pressed }) => [styles.generate, pressed && styles.generatePressed]}
          >
            <View style={styles.mic}>
              <Icon name="microphone" size={72} color={colors.brand} />
            </View>
            <AppText variant="hero" align="center" color={colors.onBrand}>
              Gerar orçamento
            </AppText>
            <AppText align="center" color={colors.onBrand}>
              Toque, fale e diga “finalizar”
            </AppText>
          </Pressable>
          <TemplateRow template={template} action="Trocar" onPress={() => setIsChoosing(true)} />
        </>
      ) : (
        <Button
          label="Criar meu modelo"
          icon="plus"
          onPress={() => router.push({ pathname: '/template/[id]', params: { id: 'new' } })}
        />
      )}

      {quotes.length > 0 && (
        <View style={styles.list}>
          <AppText variant="heading">Últimos orçamentos</AppText>
          {quotes.slice(0, RECENT_QUOTES).map((quote) => (
            <QuoteRow
              key={quote.id}
              quote={quote}
              onPress={() => router.push({ pathname: '/quote/[id]', params: { id: quote.id } })}
            />
          ))}
        </View>
      )}

      {isChoosing && (
        <Sheet title="Qual modelo?" onClose={() => setIsChoosing(false)}>
          <View style={styles.list}>
            {templates.map((option) => (
              <TemplateRow
                key={option.id}
                template={option}
                onPress={() => {
                  setChosenId(option.id);
                  setIsChoosing(false);
                }}
              />
            ))}
          </View>
        </Sheet>
      )}
    </Screen>
  );
}

interface TemplateRowProps {
  template: Template;
  action?: string;
  onPress: () => void;
}

function TemplateRow({ template, action, onPress }: TemplateRowProps) {
  return (
    <Pressable
      role="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.template,
        { backgroundColor: themeColors[template.color].soft },
        pressed && styles.pressed,
      ]}
    >
      <AppText variant="button" style={styles.fill}>
        {template.name}
      </AppText>
      {action && <AppText variant="label">{action}</AppText>}
      <Icon name={action ? 'swap-horizontal' : 'chevron-right'} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  logo: { width: 52, height: 42 },
  generate: {
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.sheet,
    backgroundColor: colors.brand,
  },
  generatePressed: { backgroundColor: colors.brandPressed },
  mic: {
    width: 128,
    height: 128,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.round,
    backgroundColor: colors.ink,
  },
  template: {
    minHeight: TOUCH_TARGET + 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.control,
  },
  pressed: { opacity: 0.7 },
  list: { gap: spacing.md },
});
