import React, { useState } from 'react';
import { Image, View } from 'react-native';
import { colors } from '../theme';
import { fmtDate, inr } from '../utils/currency';
import { Avatar, Badge, Icon, KV, Text } from './ui';
import { imageSource } from '../utils/files';

const METHOD: Record<string, string> = { RAZORPAY: 'Online (Razorpay)', CASH: 'Cash', UPI_MANUAL: 'UPI', BANK: 'Bank transfer' };

/** A student's own details + recent paid payments (bottom sheet on Home and the Profile screen). Read-only. */
export function ResidentProfileView({ p }: { p: any }) {
  const [broken, setBroken] = useState(false);
  const src = imageSource({ data: p.photoData, url: p.photoUrl });
  const bed = p.bed ? `${p.bed.roomNumber}-${p.bed.label}${p.bed.floor ? ` · ${p.bed.floor} floor` : ''}` : 'Not assigned';
  const where = [p.property?.name, p.property?.city].filter(Boolean).join(', ');
  const rows: Array<[string, string]> = [
    ['Phone', p.phone], ['Email', p.email], ['Guardian', p.guardianName], ['Guardian phone', p.guardianPhone],
    ['Hostel', where], ['Your bed', bed],
    ['Monthly rent', p.rentPaise != null ? inr(p.rentPaise) : ''], ['Deposit', p.depositPaise != null ? inr(p.depositPaise) : ''],
    ['Joined on', p.joinedOn || p.checkInAt ? fmtDate(p.joinedOn || p.checkInAt) : ''],
  ];
  return (
    <View style={{ gap: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        {src && !broken ? <Image source={src} onError={() => setBroken(true)} style={{ width: 68, height: 68, borderRadius: 34, borderWidth: 2, borderColor: colors.brand[200], backgroundColor: colors.white }} /> : <Avatar name={p.name} size={68} />}
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="h2" numberOfLines={1}>{p.name}</Text>
          {!!p.organization && <Text variant="small" tone="muted" numberOfLines={1}>{p.organization}</Text>}
          {!!p.status && <View style={{ alignSelf: 'flex-start', marginTop: 2 }}><Badge label={String(p.status).replace(/_/g, ' ').toLowerCase()} tone="brand" /></View>}
        </View>
      </View>
      <View style={{ backgroundColor: colors.slate[50], borderRadius: 16, paddingHorizontal: 14, paddingVertical: 6 }}>
        {rows.map(([k, v], idx) => (
          <View key={k} style={{ paddingVertical: 10, borderTopWidth: idx ? 1 : 0, borderTopColor: colors.slate[100] }}><KV k={k} v={v || '—'} /></View>
        ))}
      </View>
      <View style={{ gap: 8 }}>
        <Text variant="h3">Recent payments</Text>
        {!p.payments?.length ? (
          <Text variant="small" tone="muted" style={{ textAlign: 'center', paddingVertical: 18, backgroundColor: colors.slate[50], borderRadius: 16 }}>No payments yet.</Text>
        ) : (
          <View style={{ borderWidth: 1, borderColor: colors.slate[200], borderRadius: 16, overflow: 'hidden' }}>
            {p.payments.map((x: any, idx: number) => (
              <View key={x._id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderTopWidth: idx ? 1 : 0, borderTopColor: colors.slate[100], backgroundColor: colors.white }}>
                <View style={{ flex: 1 }}>
                  <Text variant="small" weight="semibold" numberOfLines={1}>{x.for?.length ? x.for.join(', ') : 'Payment'}</Text>
                  <Text variant="tiny" tone="muted">{fmtDate(x.paidAt)} · {METHOD[x.method] || x.method}{x.receiptNo ? ` · ${x.receiptNo}` : ''}</Text>
                </View>
                <Text variant="small" weight="bold">{inr(x.amountPaise)}</Text>
                <Icon name="CircleCheck" size={18} color={colors.brand[600]} />
              </View>
            ))}
          </View>
        )}
      </View>
    </View>
  );
}
