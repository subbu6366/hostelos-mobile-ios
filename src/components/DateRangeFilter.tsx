import React from 'react';
import { ScrollView, View } from 'react-native';
import { colors } from '../theme';
import { DateRange, PRESET_LABEL, RangePreset, boundsFor, initialRange, rangeLabel } from '../utils/dateRange';
import { DateField } from './DateField';
import { Button, Card, Icon, Text } from './ui';

const ALL_PRESETS: RangePreset[] = ['month', 'last-month', 'quarter', 'all', 'custom'];

/**
 * Date-range bar for phones. Owners / super admins (canPick) get the picker;
 * everyone else just sees which period the list is showing (or nothing when it is "all").
 */
export function DateRangeFilter({ value, onChange, canPick, defaultPreset, shown, total }: {
  value: DateRange; onChange: (r: DateRange) => void; canPick: boolean; defaultPreset: RangePreset; shown?: number; total?: number;
}) {
  const count = shown !== undefined && total !== undefined ? ` · ${shown} of ${total}` : '';
  if (!canPick) {
    if (value.preset === 'all') return null;
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Icon name="CalendarDays" size={16} color={colors.brand[700]} />
        <Text variant="small" tone="muted" style={{ flex: 1 }}>Showing {rangeLabel(value)}{count}</Text>
      </View>
    );
  }
  const choose = (preset: RangePreset) => {
    if (preset !== 'custom') return onChange(initialRange(preset));
    const b = boundsFor(value.preset === 'custom' ? value : initialRange('month'));
    onChange({ preset: 'custom', from: value.from || b.from || '', to: value.to || b.to || '' });
  };
  return (
    <Card style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Icon name="CalendarDays" size={16} color={colors.brand[700]} />
        <Text variant="label" weight="bold">Date range</Text>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 2 }}>
        {ALL_PRESETS.map((p) => <Button key={p} size="sm" title={PRESET_LABEL[p]} variant={value.preset === p ? 'primary' : 'ghost'} onPress={() => choose(p)} />)}
      </ScrollView>
      {value.preset === 'custom' && (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}><DateField label="From" value={value.from} onChange={(v) => onChange({ ...value, from: v, to: value.to && v > value.to ? v : value.to })} /></View>
          <View style={{ flex: 1 }}><DateField label="To" value={value.to} min={value.from || undefined} onChange={(v) => onChange({ ...value, to: v })} /></View>
        </View>
      )}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <Text variant="small" tone="muted" style={{ flex: 1 }}>Showing <Text variant="small" weight="bold">{rangeLabel(value)}</Text>{count}</Text>
        {value.preset !== defaultPreset && <Button size="sm" variant="ghost" icon="RotateCcw" title="Reset" onPress={() => onChange(initialRange(defaultPreset))} />}
      </View>
    </Card>
  );
}
