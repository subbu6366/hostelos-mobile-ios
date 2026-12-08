import React, { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { PlatformPage } from '../../components/PlatformPage';
import { Badge, Button, Card, ConfirmSheet, Empty, Field, PromptSheet, Segmented, Text } from '../../components/ui';
import { usePlatformData } from '../../store/platformData';
import { platformApi } from '../../api/platform';
import { ExportButtons } from '../../components/ExportButtons';
import { DateRangeFilter } from '../../components/DateRangeFilter';
import { exportRange, invoiceInRange, useDateRange } from '../../utils/dateRange';
import { colors } from '../../theme';
import { fmtDate, inr2 } from '../../utils/currency';

export default function PlatformInvoicesScreen({ navigation }: any) {
  const { invoices: allInvoices, busy, drafts, setDraft, recordPayment, markPaid, doReverse, generate } = usePlatformData();
  const dr = useDateRange('month', true); // super admin: this month by default, can pick any range
  const invoices = useMemo(() => allInvoices.filter((i) => invoiceInRange(i, dr.bounds)), [allInvoices, dr.bounds]);
  const [manualFor, setManualFor] = useState<any>(null);
  const [reverse, setReverse] = useState<{ invoice: any; paymentId: string } | null>(null);

  const empty = (text: string) => <Text variant="small" tone="muted" style={{ padding: 8 }}>{text}</Text>;
  return (
    <PlatformPage title="Invoices" sub="Record external receipts only after verifying payment." action={<Button size="sm" variant="spark" title="Generate this month’s invoices" disabled={busy} onPress={() => void generate()} />}>
      <View style={{ gap: 12 }}>
        <View><Text variant="h3">Organization invoices</Text><Text variant="small" tone="muted">Record external receipts only after verifying payment.</Text></View>
        <DateRangeFilter value={dr.range} onChange={dr.setRange} canPick={dr.canPick} defaultPreset={dr.defaultPreset} shown={invoices.length} total={allInvoices.length} />
        <ExportButtons label="Export" request={async (format) => (await platformApi.post('/platform/admin/invoices/export-link', { format, ...exportRange(dr.bounds) })).data.url} />
        {invoices.map((inv) => {
          const remaining = inv.amountPaise - inv.paidPaise;
          const d = { amount: (remaining / 100).toFixed(2), reference: '', ...drafts[inv._id] };
          return (
            <Card key={inv._id} style={{ gap: 10 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                <View style={{ flex: 1 }}>
                  <Text variant="body" weight="bold">{inv.number}</Text>
                  <Text variant="small">{inv.organizationName} · {inv.propertyName}</Text>
                  <Text variant="tiny" tone="muted">{inv.periodKey} · due {fmtDate(inv.dueDate)}</Text>
                </View>
                <Badge tone={inv.status === 'PAID' ? 'brand' : 'spark'} label={inv.status} />
              </View>
              <Text variant="small">{inr2(inv.amountPaise)} total / {inr2(inv.paidPaise)} paid</Text>
              <ExportButtons formats={['pdf']} label="Invoice" request={async () => (await platformApi.post(`/platform/admin/invoices/${inv._id}/export-link`, {})).data.url} />
              {remaining > 0 && (
                <>
                  <Field label="Payment amount (₹)" keyboardType="decimal-pad" value={d.amount} onChangeText={(t) => setDraft(inv._id, { amount: t, reference: d.reference })} />
                  <Field label="Payment reference" placeholder="UTR / reference" value={d.reference} onChangeText={(t) => setDraft(inv._id, { amount: d.amount, reference: t })} />
                  <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                    <Button size="sm" title="Record" disabled={busy || !d.reference.trim()} onPress={() => void recordPayment(inv)} />
                    <Button size="sm" variant="ghost" title="Mark paid manually" disabled={busy} onPress={() => setManualFor(inv)} />
                  </View>
                </>
              )}
              {inv.manualPayments?.map((p) => (
                <Pressable key={p._id} disabled={busy} onPress={() => setReverse({ invoice: inv, paymentId: p._id })}>
                  <Text variant="tiny" weight="bold" tone="sparkDark" style={{ textDecorationLine: 'underline' }}>{inv.paidPaise === p.amountPaise ? 'Mark Due' : 'Reverse partial receipt'} · {p.reference || inr2(p.amountPaise)}</Text>
                </Pressable>
              ))}
              {remaining <= 0 && !inv.manualPayments?.length && <Text variant="small" tone="muted">Settled via Razorpay</Text>}
            </Card>
          );
        })}
        {!invoices.length && <Card>{empty(allInvoices.length ? 'No invoices in this date range.' : 'No invoices yet.')}</Card>}
      </View>
      <PromptSheet open={!!manualFor} title="Mark invoice paid" label="Verified receipt or transaction reference" confirmLabel="Mark paid" onClose={() => setManualFor(null)} onSubmit={(ref) => manualFor && void markPaid(manualFor, ref)} />
      <PromptSheet open={!!reverse} title="Reverse payment" label="Reason for reversing this externally verified payment" confirmLabel="Reverse" onClose={() => setReverse(null)} onSubmit={(reason) => reverse && void doReverse(reverse.invoice, reverse.paymentId, reason)} />
    </PlatformPage>
  );
}
