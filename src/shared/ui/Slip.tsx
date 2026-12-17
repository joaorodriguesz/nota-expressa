import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { colors, themeColors, spacing, type ThemeColor } from '@/shared/theme/theme';

const TOOTH_WIDTH = 14;
const TOOTH_HEIGHT = 8;
const HOLES = 9;

function tornEdge(width: number): string {
  const teeth = Math.max(1, Math.round(width / TOOTH_WIDTH));
  const step = width / teeth;
  const points = Array.from(
    { length: teeth },
    (_, index) => `L${(index + 0.5) * step} ${TOOTH_HEIGHT} L${(index + 1) * step} 0`,
  );
  return `M0 0 ${points.join(' ')} Z`;
}

interface SlipProps {
  color: ThemeColor;
  header: ReactNode;
  children: ReactNode;
}

/** A sheet from the order pad: punched binding at the top and a torn edge at the bottom. */
export function Slip({ color, header, children }: SlipProps) {
  const [width, setWidth] = useState(0);
  return (
    <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
      <View style={[styles.header, { backgroundColor: themeColors[color].soft }]}>
        <View style={styles.holes}>
          {Array.from({ length: HOLES }, (_, index) => (
            <View key={index} style={styles.hole} />
          ))}
        </View>
        {header}
      </View>
      <View style={styles.body}>{children}</View>
      {width > 0 && (
        <Svg width={width} height={TOOTH_HEIGHT}>
          <Path d={tornEdge(width)} fill={colors.paper} />
        </Svg>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
    gap: spacing.md,
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
  },
  holes: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: spacing.sm + 2 },
  hole: { width: 12, height: 12, borderRadius: 6, backgroundColor: 'rgba(255, 255, 255, 0.75)' },
  body: { padding: spacing.lg, gap: spacing.lg, backgroundColor: colors.paper },
});
