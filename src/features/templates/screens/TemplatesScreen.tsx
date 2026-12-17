import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { colors, radius, themeColors, spacing } from '@/shared/theme/theme';
import { AppText } from '@/shared/ui/AppText';
import { Button } from '@/shared/ui/Button';
import { Icon } from '@/shared/ui/Icon';
import { Screen } from '@/shared/ui/Screen';

import { useTemplates } from '../templateStore';

export function TemplatesScreen() {
  const router = useRouter();
  const templates = useTemplates();
  const open = (id: string) => router.push({ pathname: '/template/[id]', params: { id } });

  return (
    <Screen insideTabs title="Modelos">
      <AppText>O modelo diz o que o seu orçamento tem. Mude os prontos ou crie o seu.</AppText>
      <Button label="Criar modelo" icon="plus" onPress={() => open('new')} />
      <View style={styles.list}>
        {templates.map((template) => (
          <Pressable
            key={template.id}
            role="button"
            onPress={() => open(template.id)}
            style={({ pressed }) => [styles.row, pressed && styles.pressed]}
          >
            <View style={[styles.edge, { backgroundColor: themeColors[template.color].soft }]} />
            <View style={styles.text}>
              <AppText variant="heading">{template.name}</AppText>
              <AppText color={colors.inkSoft} numberOfLines={2}>
                {template.fields.map((field) => field.label).join(', ') || 'Só cliente e serviços'}
              </AppText>
            </View>
            <Icon name="pencil" color={colors.link} />
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.md },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
    paddingRight: spacing.lg,
    borderRadius: radius.control,
    backgroundColor: colors.paper,
  },
  pressed: { opacity: 0.6 },
  edge: { width: 12, alignSelf: 'stretch' },
  text: { flex: 1, padding: spacing.md + 2, gap: spacing.xs },
});
