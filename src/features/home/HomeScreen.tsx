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
import { VoiceAiButton } from '@/features/voice/ai/VoiceAiButton';
import { useDisplay } from '@/shared/theme/display';
import { colors, radius, shadow, spacing, themeColors } from '@/shared/theme/theme';
import { AppText } from '@/shared/ui/AppText';
import { Button } from '@/shared/ui/Button';
import { GradientFill } from '@/shared/ui/GradientFill';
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
  const { scale } = useDisplay();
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
          Orçamento Expresso
        </AppText>
      </View>

      {template ? (
        <>
          <Pressable
            role="button"
            onPress={() =>
              router.push({ pathname: '/record/[templateId]', params: { templateId: template.id } })
            }
            style={({ pressed }) => [styles.generate, pressed && styles.pressed]}
          >
            <GradientFill from={colors.heroFrom} to={colors.heroTo} />
            <View style={[styles.mic, { width: scale(84), height: scale(84) }]}>
              <Icon name="microphone" size={40} color={colors.onMic} />
            </View>
            <AppText variant="hero" align="center">
              Gerar orçamento
            </AppText>
            <AppText align="center">Toque, fale e diga “finalizar”</AppText>
          </Pressable>
          <VoiceAiButton />
          {templates.length > 1 && (
            <TemplateRow template={template} action="Trocar" onPress={() => setIsChoosing(true)} />
          )}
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
                isSelected={option.id === template?.id}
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
  isSelected?: boolean;
  onPress: () => void;
}

function TemplateRow({ template, action, isSelected, onPress }: TemplateRowProps) {
  const { touch } = useDisplay();
  return (
    <Pressable
      role="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.template,
        { minHeight: touch },
        action ? { backgroundColor: themeColors[template.color].soft } : styles.option,
        isSelected && styles.optionSelected,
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
  logo: { width: 40, height: 32 },
  generate: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.xl + 4,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.sheet,
    overflow: 'hidden',
  },
  mic: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.round,
    backgroundColor: colors.mic,
  },
  template: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.control,
  },
  option: {
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.paper,
    boxShadow: shadow,
  },
  optionSelected: { borderColor: colors.brandTint, backgroundColor: colors.brandTint },
  pressed: { opacity: 0.7 },
  list: { gap: spacing.md },
});
