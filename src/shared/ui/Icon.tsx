import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { ComponentProps } from 'react';

import { colors } from '@/shared/theme/theme';

export type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

interface IconProps {
  name: IconName;
  size?: number;
  color?: string;
}

/** Always decorative: every action in the app also has a written label. */
export function Icon({ name, size = 26, color = colors.ink }: IconProps) {
  return <MaterialCommunityIcons name={name} size={size} color={color} aria-hidden />;
}
