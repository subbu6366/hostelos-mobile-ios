import React, { useMemo } from 'react';
import { Pressable, View } from 'react-native';
import { bedStyle, colors } from '../theme';
import { Button, Card, Text } from './ui';

export interface Bed { _id: string; floor: string; roomNumber: string; roomType?: string; label: string; status: string; rentPaise: number }
export const BED_LEGEND: [string, string][] = [['available', 'Available'], ['reserved', 'Reserved'], ['occupied', 'Occupied'], ['blocked_maintenance', 'Maintenance'], ['inactive', 'Inactive']];
type RoomForNewBed = { floor: string; roomNumber: string; rentPaise: number };

export function BedMatrixGrid({ beds, onPick, onOccupiedPick, onAddBed }: { beds: Bed[]; onPick?: (b: Bed) => void; onOccupiedPick?: (b: Bed) => void; onAddBed?: (room: RoomForNewBed) => void }) {
  const floors = useMemo(() => {
    const f: Record<string, Record<string, Bed[]>> = {};
    beds.forEach((b) => { ((f[b.floor] ||= {})[b.roomNumber] ||= []).push(b); });
    return Object.entries(f);
  }, [beds]);
  return (
    <View style={{ gap: 22 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        {BED_LEGEND.map(([k, l]) => (
          <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <View style={{ width: 16, height: 16, borderRadius: 5, backgroundColor: bedStyle[k].bg, borderWidth: bedStyle[k].border ? 1.5 : 0, borderColor: bedStyle[k].border }} />
            <Text variant="tiny" tone="muted">{l}</Text>
          </View>
        ))}
      </View>
      {floors.map(([floor, rooms]) => (
        <View key={floor} style={{ gap: 10 }}>
          <Text variant="h3">{floor} floor</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
            {(Object.entries(rooms) as [string, Bed[]][]).map(([room, bs]) => (
              <Card key={room} style={{ width: '47.5%', flexGrow: 1, padding: 12, gap: 10 }}>
                <Text variant="tiny" tone="muted" weight="bold">Room {room}</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {bs.map((b) => {
                    const st = bedStyle[b.status] || bedStyle.inactive;
                    return (
                      <Pressable
                        key={b._id}
                        onPress={() => (b.status === 'occupied' ? onOccupiedPick?.(b) : onPick?.(b))}
                        accessibilityLabel={`Bed ${room}-${b.label}, ${b.status}`}
                        style={({ pressed }) => ({ width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: st.bg, borderWidth: st.border ? 1.5 : 0, borderColor: st.border, transform: [{ scale: pressed ? 0.92 : 1 }] })}
                      >
                        <Text variant="label" weight="bold" style={{ color: st.fg, fontSize: 14 }}>{b.label}</Text>
                      </Pressable>
                    );
                  })}
                </View>
                {onAddBed && <Button size="sm" variant="ghost" icon="Plus" title="Add bed" onPress={() => onAddBed({ floor, roomNumber: room, rentPaise: bs[0].rentPaise })} />}
              </Card>
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}
