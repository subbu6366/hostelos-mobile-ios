import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { api, errMsg } from '../../api/client';
import { Screen } from '../../components/Screen';
import { Button, Card, Empty, Field, LoadError, MetricCards, Select, Sheet, SkeletonList, Text, statusBadge } from '../../components/ui';
import { useFetch } from '../../hooks/useFetch';
import { usePolling } from '../../hooks/usePolling';
import { useUI } from '../../store/ui';
import { fmtDate, inr, toPaise } from '../../utils/currency';
import { ExportButtons } from '../../components/ExportButtons';
import { DateRangeFilter } from '../../components/DateRangeFilter';
import { useAuth } from '../../store/auth';
import { exportRange, invoiceInRange, useDateRange } from '../../utils/dateRange';

export default function Billing() {
  const toast = useUI((s) => s.toast);
  const sum = useFetch<any>('/billing/summary');
  const inv = useFetch<any>('/billing/invoices');
  usePolling(() => { inv.reload(); sum.reload(); }, 30000); // live while the app is in the foreground
  // Normally this month's invoices; only the organization owner can widen / change the range.
  const dr = useDateRange('month', useAuth((s) => s.user?.role) === 'OWNER');
  const allInvoices: any[] = inv.data?.items || [];
  const invoices = useMemo(() => allInvoices.filter((r) => invoiceInRange(r, dr.bounds)), [allInvoices, dr.bounds]);
  const [pay, setPay] = useState<any>(null);
  const [amt, setAmt] = useState('');
  const [method, setMethod] = useState('CASH');
  const month = new Date().toISOString().slice(0, 7);
  const refresh = () => { inv.reload(); sum.reload(); };

  const generate = async () => { try { const r = await api.post('/billing/invoices/generate', { month }); toast(`${r.data.created} invoices created for ${month}`); refresh(); } catch (ex) { toast(errMsg(ex), 'warn'); } };
  const record = async () => {
    try { await api.post('/billing/payments/manual', { resident_id: pay.resident_id, amountPaise: toPaise(amt), method, invoice_ids: [pay._id] }); toast('Payment recorded'); setPay(null); refresh(); }
    catch (ex) { toast(errMsg(ex), 'warn'); }
  };

  return (
    <Screen title="Billing & dues" sub="Invoices, payments and reconciliation, in rupees." onRefresh={refresh} refreshing={inv.refreshing || sum.refreshing} action={<Button variant="spark" icon="Zap" title={`Generate ${month} invoices`} onPress={() => void generate()} />}>
      {sum.data && <MetricCards items={[{ label: 'Outstanding', value: inr(sum.data.duePaise), hint: `${sum.data.openInvoices} invoices`, tone: 'spark' }, { label: 'Collected this month', value: inr(sum.data.collectedThisMonthPaise) }]} />}
      <DateRangeFilter value={dr.range} onChange={dr.setRange} canPick={dr.canPick} defaultPreset={dr.defaultPreset} shown={invoices.length} total={allInvoices.length} />
      <ExportButtons label="Export" request={async (format) => (await api.post('/billing/invoices/export-link', { format, ...exportRange(dr.bounds) })).data.url} />
      {inv.loading ? <SkeletonList /> : inv.error ? <LoadError msg={inv.error} onRetry={inv.reload} /> : !invoices.length ? <Empty text={allInvoices.length ? 'No invoices in this date range.' : 'No invoices yet. Generate this month’s rent run.'} /> : invoices.map((r) => (
        <Card key={r._id} style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <View style={{ flex: 1 }}>
              <Text variant="body" weight="bold">{r.residentName}</Text>
              <Text variant="mono" tone="muted">{r.number}</Text>
            </View>
            {statusBadge(r.status)}
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text variant="small" tone="muted">Total <Text variant="small" weight="bold">{inr(r.totalPaise)}</Text></Text>
            <Text variant="small" tone="muted">Paid <Text variant="small" weight="bold">{inr(r.paidPaise)}</Text></Text>
            <Text variant="small" tone="muted">Due {fmtDate(r.dueDate)}</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            <ExportButtons formats={['pdf']} label="Invoice" request={async () => (await api.post(`/billing/invoices/${r._id}/export-link`, {})).data.url} />
            {r.status !== 'PAID' && <Button size="sm" variant="ghost" icon="HandCoins" title="Record payment" onPress={() => { setPay(r); setAmt(String((r.totalPaise - r.paidPaise) / 100)); }} />}
          </View>
        </Card>
      ))}
      <Sheet open={!!pay} title={`Record payment · ${pay?.number}`} onClose={() => setPay(null)}>
        <Field label="Amount (₹)" keyboardType="decimal-pad" value={amt} onChangeText={setAmt} />
        <Select label="Method" value={method} onChange={setMethod} options={[{ value: 'CASH', label: 'Cash' }, { value: 'UPI_MANUAL', label: 'UPI (manual)' }, { value: 'BANK', label: 'Bank transfer' }]} />
        <Button title="Save payment" disabled={!amt || Number(amt) <= 0} onPress={() => void record()} />
      </Sheet>
    </Screen>
  );
}
