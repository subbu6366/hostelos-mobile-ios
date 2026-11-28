import React, { useState } from 'react';
import { Share, View } from 'react-native';
import { Button, Card, Empty, Icon, IconTile, LoadError, Sheet, SkeletonList, Text, statusBadge } from '../../components/ui';
import { Screen } from '../../components/Screen';
import { useFetch } from '../../hooks/useFetch';
import { useResidentPay } from '../../payments/useResidentPay';
import { colors } from '../../theme';
import { fmtDate, inr } from '../../utils/currency';

export default function ResidentHome() {
  const { data, loading, error, refreshing, reload } = useFetch<any>('/me/summary');
  const { pay, busy } = useResidentPay(reload);
  const [agr, setAgr] = useState(false);

  if (loading || !data) {
    return <Screen bar="resident"><SkeletonList count={3} height={120} />{!!error && <LoadError msg={error} onRetry={reload} />}</Screen>;
  }
  const open = data.invoices.filter((i: any) => ['ISSUED', 'PARTIAL'].includes(i.status));
  return (
    <Screen bar="resident" onRefresh={reload} refreshing={refreshing}>
      <View style={{ backgroundColor: colors.brand[800], borderRadius: 28, padding: 22, overflow: 'hidden' }}>
        <View style={{ position: 'absolute', right: -40, top: -40, width: 160, height: 160, borderRadius: 80, backgroundColor: 'rgba(245,158,11,0.4)' }} />
        <Text variant="body" tone="brandLight">Hi {data.name.split(' ')[0]}</Text>
        <Text variant="display" tone="white" style={{ marginTop: 4 }}>{data.duePaise ? inr(data.duePaise) : 'All paid'}</Text>
        <Text variant="small" tone="brandLight" style={{ marginTop: 4 }}>{data.duePaise ? 'due across your open invoices' : 'Nothing due right now. Thank you!'}</Text>
        {!!open.length && <Button variant="spark" icon="CreditCard" style={{ marginTop: 18, alignSelf: 'flex-start' }} loading={busy} title={busy ? 'Opening…' : `Pay ${inr(data.duePaise)}`} onPress={() => void pay(open.map((i: any) => i._id))} />}
      </View>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Card style={{ flex: 1, gap: 4 }}>
          <IconTile icon="BedDouble" />
          <Text variant="small" tone="muted" style={{ marginTop: 8 }}>Your bed</Text>
          <Text variant="h2">{data.bed ? `${data.bed.roomNumber}-${data.bed.label}` : 'Not assigned'}</Text>
          {data.bed && <Text variant="small" tone="muted">{data.bed.floor} floor</Text>}
        </Card>
        <Card style={{ flex: 1, gap: 4 }} onPress={() => setAgr(true)} disabled={!data.agreement}>
          <IconTile icon="FileText" tone="spark" />
          <Text variant="small" tone="muted" style={{ marginTop: 8 }}>Agreement</Text>
          <Text variant="h2">{data.agreement ? `Version ${data.agreement.version}` : '—'}</Text>
          <Text variant="small" tone="muted">Tap to read</Text>
        </Card>
      </View>
      <Card style={{ gap: 4 }}>
        <Text variant="h3" style={{ marginBottom: 6 }}>Invoices</Text>
        {!data.invoices.length ? <Text variant="small" tone="muted" style={{ textAlign: 'center', paddingVertical: 20 }}>Invoices appear here each month.</Text> : data.invoices.map((i: any, idx: number) => (
          <View key={i._id} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, paddingVertical: 12, borderTopWidth: idx ? 1 : 0, borderTopColor: colors.slate[100] }}>
            <View style={{ flex: 1 }}>
              <Text variant="body" weight="semibold">{i.lines[0]?.description}</Text>
              <Text variant="tiny" tone="muted">Due {fmtDate(i.dueDate)}</Text>
            </View>
            <Text variant="body" weight="semibold">{inr(i.totalPaise)}</Text>
            {i.status === 'PAID' ? <Icon name="CircleCheck" size={20} color={colors.brand[600]} /> : statusBadge(i.status)}
          </View>
        ))}
      </Card>
      <Sheet open={agr} title="Your agreement" onClose={() => setAgr(false)}>
        <View style={{ backgroundColor: colors.slate[50], borderRadius: 16, padding: 14 }}><Text variant="small" selectable>{data.agreement?.snapshot}</Text></View>
        <Button title="Share / save a copy" icon="Share2" variant="ghost" onPress={() => void Share.share({ message: data.agreement?.snapshot || '', title: 'HostelOS agreement' })} />
      </Sheet>
    </Screen>
  );
}
