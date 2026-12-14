import React from 'react';
import { View } from 'react-native';
import Svg, { Rect } from 'react-native-svg';
import { colors } from '../theme';
import { Text } from './ui';
import { APP_NAME } from '../brand';

export function LogoMark({ size = 32, light = false }: { size?: number; light?: boolean }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32">
      <Rect width="32" height="32" rx="9" fill={light ? colors.white : colors.brand[400]} />
      <Rect x="6" y="6" width="9" height="9" rx="2.5" fill={light ? colors.brand[700] : colors.white} />
      <Rect x="17" y="6" width="9" height="9" rx="2.5" fill={colors.spark[500]} />
      <Rect x="6" y="17" width="9" height="9" rx="2.5" fill={colors.spark[500]} />
      <Rect x="17" y="17" width="9" height="9" rx="2.5" fill={light ? colors.brand[700] : colors.white} />
    </Svg>
  );
}

export function Logo({ light = false, size = 32 }: { light?: boolean; size?: number }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <LogoMark size={size} light={light} />
      <Text variant="h2" style={{ color: light ? colors.white : colors.slate[900], fontSize: size * 0.7 }}>{APP_NAME}</Text>
    </View>
  );
}
