import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { colors } from '../theme';
import { Text } from './ui';

// Auth-screen hero: a living hostel floor. Beds quietly fill up, hold, and free again.
const ST = ['available', 'occupied', 'occupied', 'reserved', 'occupied', 'available'];
const COUNT = 40;
export function LiveBedGrid() {
  const [cells, setCells] = useState(() => Array.from({ length: COUNT }, (_, i) => ST[(i * 7) % ST.length]));
  useEffect(() => {
    const t = setInterval(() => {
      const i = Math.floor(Math.random() * COUNT);
      setCells((c) => c.map((s, k) => (k === i ? (s === 'available' ? 'reserved' : s === 'reserved' ? 'occupied' : 'available') : s)));
    }, 900);
    return () => clearInterval(t);
  }, []);
  const occ = cells.filter((c) => c === 'occupied').length;
  return (
    <View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {cells.map((s, i) => (
          <View key={i} style={{ width: '11%', aspectRatio: 1, borderRadius: 7, backgroundColor: s === 'available' ? 'rgba(255,255,255,0.15)' : s === 'occupied' ? colors.white : colors.spark[400], borderWidth: s === 'available' ? 1 : 0, borderColor: 'rgba(255,255,255,0.4)' }} />
        ))}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', marginTop: 10 }}>
        <Text variant="display" tone="white">{Math.round((occ / COUNT) * 100)}</Text>
        <Text variant="h2" style={{ color: colors.spark[300], marginBottom: 5, marginLeft: 2 }}>% full</Text>
      </View>
    </View>
  );
}
