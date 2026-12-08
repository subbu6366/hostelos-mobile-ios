import React from 'react';
import QRCode from 'react-native-qrcode-svg';
import { colors } from '../theme';

export function QrCode({ value, size = 240 }: { value: string; size?: number }) {
  return <QRCode value={value} size={size} color="#000000" backgroundColor="#ffffff" ecl="M" quietZone={12} />;
}
