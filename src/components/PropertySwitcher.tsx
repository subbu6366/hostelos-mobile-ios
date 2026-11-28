import React, { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { api } from '../api/client';
import { useAuth } from '../store/auth';
import { colors, radius } from '../theme';
import { Icon, Sheet, Text } from './ui';

export function PropertySwitcher() {
  const { propertyId, setProperty, user } = useAuth();
  const [items, setItems] = useState<{ _id: string; name: string }[]>([]);
  useEffect(() => {
    api.get('/org/properties').then((r) => {
      setItems(r.data.items);
      if (!useAuth.getState().propertyId && r.data.items[0]) setProperty(r.data.items[0]._id);
    }).catch(() => {});
  }, [user?.id]);
  if (!items.length) return <View style={{ flex: 1 }} />;
  return (
    <View style={{ flex: 1 }}>
      <CompactSelect value={propertyId || ''} options={items.map((p) => ({ value: p._id, label: p.name }))} onChange={setProperty} />
    </View>
  );
}

/** Pill-shaped trigger that reuses the Select sheet */
function CompactSelect({ value, options, onChange }: { value: string; options: { value: string; label: string }[]; onChange: (v: string) => void }) {
  const current = options.find((o) => o.value === value);
  const [open, setOpen] = useState(false);
  return (
    <>
      <Pressable onPress={() => setOpen(true)} accessibilityLabel="Active property" style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.white, borderRadius: radius.md, borderWidth: 1, borderColor: colors.slate[200], paddingHorizontal: 10, paddingVertical: 8, alignSelf: 'flex-start', maxWidth: '100%' }}>
        <Icon name="Building2" size={16} color={colors.brand[700]} />
        <Text variant="label" weight="bold" numberOfLines={1} style={{ flexShrink: 1 }}>{current?.label || 'Select property'}</Text>
        <Icon name="ChevronDown" size={16} color={colors.slate[400]} />
      </Pressable>
      <PropertySheet open={open} onClose={() => setOpen(false)} value={value} options={options} onChange={onChange} />
    </>
  );
}

function PropertySheet({ open, onClose, value, options, onChange }: { open: boolean; onClose: () => void; value: string; options: { value: string; label: string }[]; onChange: (v: string) => void }) {
  return (
    <Sheet open={open} title="Active property" onClose={onClose}>
      <View style={{ gap: 6 }}>
        {options.map((o) => {
          const on = o.value === value;
          return (
            <Pressable key={o.value} onPress={() => { onChange(o.value); onClose(); }} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14, borderRadius: radius.md, backgroundColor: on ? colors.brand[50] : colors.slate[50], borderWidth: 1, borderColor: on ? colors.brand[300] : 'transparent' }}>
              <Text variant="body" weight={on ? 'bold' : undefined} style={{ flex: 1 }}>{o.label}</Text>
              {on && <Icon name="Check" size={18} color={colors.brand[700]} />}
            </Pressable>
          );
        })}
      </View>
    </Sheet>
  );
}
