import { Tabs } from 'expo-router/js-tabs';
import type { ColorValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, fonts } from '@/shared/theme/theme';
import { Icon, type IconName } from '@/shared/ui/Icon';

const TAB_HEIGHT = 72;

const tab = (title: string, icon: IconName) => ({
  title,
  tabBarIcon: ({ color }: { color: ColorValue }) => (
    <Icon name={icon} color={String(color)} size={30} />
  ),
});

export default function TabsLayout() {
  const { bottom } = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.link,
        tabBarInactiveTintColor: colors.inkSoft,
        tabBarLabelPosition: 'below-icon',
        tabBarLabelStyle: { fontFamily: fonts.bodyBold, fontSize: 15, lineHeight: 20 },
        tabBarStyle: {
          height: TAB_HEIGHT + bottom,
          paddingTop: 6,
          paddingBottom: bottom + 6,
          backgroundColor: colors.paper,
          borderTopColor: colors.line,
        },
      }}
    >
      <Tabs.Screen name="index" options={tab('Início', 'home-variant')} />
      <Tabs.Screen name="history" options={tab('Histórico', 'history')} />
      <Tabs.Screen name="templates" options={tab('Modelos', 'file-document-edit-outline')} />
      <Tabs.Screen name="profile" options={tab('Empresa', 'store-outline')} />
    </Tabs>
  );
}
