import React, { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { colors, radius } from '../theme';
import { fmtDate, fmtDateTime, pad2 } from '../utils/currency';
import { Button, Icon, Sheet, Text } from './ui';

// Pure-JS calendar so there is no native date-picker dependency to configure per platform.
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEK = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

const parse = (v: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/.exec(v || '');
  if (!m) return null;
  return { y: +m[1], mo: +m[2] - 1, d: +m[3], h: m[4] ? +m[4] : 9, mi: m[5] ? +m[5] : 0 };
};
const todayParts = () => { const n = new Date(); return { y: n.getFullYear(), mo: n.getMonth(), d: n.getDate(), h: n.getHours(), mi: Math.ceil(n.getMinutes() / 5) * 5 % 60 }; };

/** value: "YYYY-MM-DD" (date) or "YYYY-MM-DDTHH:mm" (withTime). Empty string = not chosen. */
export function DateField({ label, value, onChange, min, withTime = false, placeholder }: { label: string; value: string; onChange: (v: string) => void; min?: string; withTime?: boolean; placeholder?: string }) {
  const [open, setOpen] = useState(false);
  const base = parse(value) || todayParts();
  const [view, setView] = useState({ y: base.y, mo: base.mo });
  const [draft, setDraft] = useState({ y: base.y, mo: base.mo, d: base.d, h: base.h, mi: base.mi });
  const hasValue = !!parse(value);

  useEffect(() => {
    if (!open) return;
    const p = parse(value) || todayParts();
    setView({ y: p.y, mo: p.mo });
    setDraft({ y: p.y, mo: p.mo, d: p.d, h: p.h, mi: p.mi });
  }, [open]);

  const first = new Date(view.y, view.mo, 1).getDay();
  const count = new Date(view.y, view.mo + 1, 0).getDate();
  const cells: (number | null)[] = [...Array(first).fill(null), ...Array.from({ length: count }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  const key = (y: number, mo: number, d: number) => `${y}-${pad2(mo + 1)}-${pad2(d)}`;
  const move = (delta: number) => setView((v) => { const d = new Date(v.y, v.mo + delta, 1); return { y: d.getFullYear(), mo: d.getMonth() }; });
  const commit = (p = draft) => { onChange(withTime ? `${key(p.y, p.mo, p.d)}T${pad2(p.h)}:${pad2(p.mi)}` : key(p.y, p.mo, p.d)); setOpen(false); };
  const display = hasValue ? (withTime ? fmtDateTime(value.length > 10 ? value : `${value}T00:00`) : fmtDate(`${value}T00:00`)) : (placeholder || (withTime ? 'Pick date & time' : 'Pick a date'));

  return (
    <View style={{ gap: 6 }}>
      <Text variant="label" style={{ color: colors.slate[700] }}>{label}</Text>
      <Pressable onPress={() => setOpen(true)} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.white, borderRadius: radius.md, borderWidth: 1, borderColor: colors.slate[200], paddingHorizontal: 14, paddingVertical: 13 }}>
        <Text variant="body" tone={hasValue ? 'default' : 'muted'}>{display}</Text>
        <Icon name="CalendarDays" size={18} color={colors.slate[400]} />
      </Pressable>
      <Sheet open={open} title={label} onClose={() => setOpen(false)}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Pressable onPress={() => move(-1)} hitSlop={10} style={{ padding: 8 }}><Icon name="ChevronLeft" size={22} color={colors.brand[700]} /></Pressable>
          <Text variant="h3">{MONTHS[view.mo]} {view.y}</Text>
          <Pressable onPress={() => move(1)} hitSlop={10} style={{ padding: 8 }}><Icon name="ChevronRight" size={22} color={colors.brand[700]} /></Pressable>
        </View>
        <View style={{ flexDirection: 'row' }}>{WEEK.map((w, i) => <View key={i} style={{ width: `${100 / 7}%`, alignItems: 'center' }}><Text variant="tiny" tone="muted" weight="bold">{w}</Text></View>)}</View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {cells.map((d, i) => {
            if (!d) return <View key={i} style={{ width: `${100 / 7}%`, height: 44 }} />;
            const k = key(view.y, view.mo, d);
            const disabled = !!min && k < min;
            const selected = draft.y === view.y && draft.mo === view.mo && draft.d === d;
            const isToday = k === key(new Date().getFullYear(), new Date().getMonth(), new Date().getDate());
            return (
              <Pressable
                key={i}
                disabled={disabled}
                onPress={() => { const next = { ...draft, y: view.y, mo: view.mo, d }; setDraft(next); if (!withTime) commit(next); }}
                style={{ width: `${100 / 7}%`, height: 44, alignItems: 'center', justifyContent: 'center' }}
              >
                <View style={{ width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: selected ? colors.brand[700] : 'transparent', borderWidth: isToday && !selected ? 1.5 : 0, borderColor: colors.spark[500], opacity: disabled ? 0.3 : 1 }}>
                  <Text variant="body" weight={selected ? 'bold' : undefined} style={{ color: selected ? colors.white : colors.slate[900] }}>{d}</Text>
                </View>
              </Pressable>
            );
          })}
        </View>
        {withTime && (
          <View style={{ gap: 12 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 18 }}>
              <Stepper label="Hour" value={pad2(draft.h)} onUp={() => setDraft((x) => ({ ...x, h: (x.h + 1) % 24 }))} onDown={() => setDraft((x) => ({ ...x, h: (x.h + 23) % 24 }))} />
              <Text variant="h1">:</Text>
              <Stepper label="Minute" value={pad2(draft.mi)} onUp={() => setDraft((x) => ({ ...x, mi: (x.mi + 5) % 60 }))} onDown={() => setDraft((x) => ({ ...x, mi: (x.mi + 55) % 60 }))} />
            </View>
            <Button title="Use this date & time" onPress={() => commit()} />
          </View>
        )}
      </Sheet>
    </View>
  );
}

function Stepper({ label, value, onUp, onDown }: { label: string; value: string; onUp: () => void; onDown: () => void }) {
  return (
    <View style={{ alignItems: 'center', gap: 4 }}>
      <Text variant="tiny" tone="muted">{label}</Text>
      <Pressable onPress={onUp} hitSlop={8} style={{ padding: 6 }}><Icon name="ChevronUp" size={22} color={colors.brand[700]} /></Pressable>
      <Text variant="h1">{value}</Text>
      <Pressable onPress={onDown} hitSlop={8} style={{ padding: 6 }}><Icon name="ChevronDown" size={22} color={colors.brand[700]} /></Pressable>
    </View>
  );
}
