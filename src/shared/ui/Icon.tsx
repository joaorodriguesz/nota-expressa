import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { ComponentProps } from 'react';

import { useDisplay } from '@/shared/theme/display';
import { colors } from '@/shared/theme/theme';

export type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

interface IconProps {
  name: IconName;
  size?: number;
  color?: string;
}

/** Always decorative: every action in the app also has a written label. */
export function Icon({ name, size = 20, color = colors.ink }: IconProps) {
  const { scale } = useDisplay();
  return <MaterialCommunityIcons name={name} size={scale(size)} color={color} aria-hidden />;
}
