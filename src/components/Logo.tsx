import React from 'react';
import { View } from 'react-native';
import Svg, { Defs, LinearGradient, Line, Polyline, Stop } from 'react-native-svg';
import { colors } from '../theme';
import { Text } from './ui';
import { APP_NAME } from '../brand';

/** GenStayX house-and-X mark. `light` = shown on a dark (navy) surface: the second X stroke is white; otherwise it is navy. */
export function LogoMark({ size = 32, light = false }: { size?: number; light?: boolean }) {
  return (
    <Svg width={size} height={size * 1.05} viewBox="364 52 304 320">
      <Defs>
        <LinearGradient id="gsxRoof" x1="378" y1="190" x2="646" y2="70" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#228fea" />
          <Stop offset="1" stopColor="#24c6ee" />
        </LinearGradient>
      </Defs>
      <Polyline points="380,178 512,72 644,178" fill="none" stroke="url(#gsxRoof)" strokeWidth={34} strokeLinecap="round" strokeLinejoin="round" />
      <Line x1={440} y1={202} x2={584} y2={356} stroke="#2792ec" strokeWidth={46} strokeLinecap="round" />
      <Line x1={582} y1={202} x2={442} y2={354} stroke={light ? colors.white : colors.slate[900]} strokeWidth={46} strokeLinecap="round" />
    </Svg>
  );
}

/** Mark + wordmark. The trailing "X" is always the logo cyan. */
export function Logo({ light = false, size = 32 }: { light?: boolean; size?: number }) {
  const accent = APP_NAME.endsWith('X');
  const name = accent ? APP_NAME.slice(0, -1) : APP_NAME;
  const base = light ? colors.white : colors.slate[900];
  // lineHeight must exceed fontSize, otherwise the descender of "y" is clipped ("GenStavX").
  const type = { fontSize: size * 0.7, lineHeight: Math.round(size * 0.7 * 1.4) };
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <LogoMark size={size} light={light} />
      <Text variant="h2" style={{ color: base, ...type, paddingBottom: 2 }}>
        {name}{accent ? <Text variant="h2" style={{ color: light ? colors.spark[400] : colors.spark[500], ...type }}>X</Text> : null}
      </Text>
    </View>
  );
}
