import React, { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { PlatformPage } from '../../components/PlatformPage';
import { Badge, Button, Card, ConfirmSheet, Empty, Field, PromptSheet, Segmented, Text } from '../../components/ui';
import { usePlatformData } from '../../store/platformData';
import { colors } from '../../theme';
import { fmtDate, inr2 } from '../../utils/currency';
import { DateRangeFilter } from '../../components/DateRangeFilter';
import { inRange, useDateRange } from '../../utils/dateRange';

export default function PlatformPaymentsScreen({ navigation }: any) {
  const { payments: allPayments } = usePlatformData();
  const dr = useDateRange('month', true);
  const payments = useMemo(() => allPayments.filter((p) => inRange(p.receivedAt || p.createdAt, dr.bounds)), [allPayments, dr.bounds]);

  const empty = (text: string) => <Text variant="small" tone="muted" style={{ padding: 8 }}>{text}</Text>;
  return (
    <PlatformPage title="Payments" sub="Every payment captured or recorded." back>
      <View style={{ gap: 10 }}>
        <Text variant="h3">Payment ledger</Text>
        <DateRangeFilter value={dr.range} onChange={dr.setRange} canPick={dr.canPick} defaultPreset={dr.defaultPreset} shown={payments.length} total={allPayments.length} />
        {payments.map((p) => (
          <Card key={p._id} style={{ gap: 4 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text variant="body" weight="bold">{inr2(p.amountPaise)}</Text>
              <Text variant="small" tone="muted">{fmtDate(p.receivedAt || p.createdAt)}</Text>
            </View>
            <Text variant="small">{p.organizationName}</Text>
            <Text variant="tiny" tone="muted">{p.propertyName}{p.ownerEmail ? ` · ${p.ownerEmail}` : ''}</Text>
            <Text variant="tiny" tone="muted">{p.method} · {p.status} · {p.reference || p.razorpay_payment_id || 'Razorpay'}</Text>
          </Card>
        ))}
        {!payments.length && <Card>{empty(allPayments.length ? 'No payments in this date range.' : 'No payments recorded.')}</Card>}
      </View>
    </PlatformPage>
  );
}
