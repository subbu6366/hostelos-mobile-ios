import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { api, errMsg } from '../../api/client';
import { Screen } from '../../components/Screen';
import { Badge, Button, Card, Empty, ErrorBanner, SkeletonList, Text } from '../../components/ui';
import { CheckoutDismissed, openCheckout } from '../../payments/razorpay';
import { syncAfterCheckout } from '../../payments/sync';
import { useUI } from '../../store/ui';
import { fmtDate, inr2 } from '../../utils/currency';
import { ExportButtons } from '../../components/ExportButtons';
import { DateRangeFilter } from '../../components/DateRangeFilter';
import { invoiceInRange, useDateRange } from '../../utils/dateRange';

type Invoice = { _id: string; number: string; propertyName: string; periodKey: string; amountPaise: number; paidPaise: number; status: string; dueDate: string; plan?: string; renewalChoiceRequired?: boolean; renewalChoice?: string };
type PlanInfo = { id: 'BASIC' | 'PREMIUM'; name: string; pricePaise: number };

export default function PlatformBilling() {
  const [invoices, setInvoices] = useState<Invoice[] | null>(null);
  const [plans, setPlans] = useState<PlanInfo[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const toast = useUI((s) => s.toast);
  const dr = useDateRange('month', true); // organization owner: this month by default, can pick any range
  const shownInvoices = useMemo(() => (invoices || []).filter((i) => invoiceInRange(i, dr.bounds)), [invoices, dr.bounds]);

  const load = useCallback(async () => {
    setError('');
    try { const { data } = await api.get('/platform/owner/invoices'); setInvoices(data.items); setPlans(data.plans || []); } catch (e) { setError(errMsg(e)); setInvoices((c) => c || []); }
  }, []);

  // Monthly renewal for Basic owners: record the choice, then the (re-priced) invoice can be paid.
  const choosePlan = async (invoice: Invoice, plan: 'BASIC' | 'PREMIUM') => {
    setBusy(invoice._id); setError('');
    try {
      await api.post(`/platform/owner/invoices/${invoice._id}/renewal`, { plan });
      toast(plan === 'PREMIUM' ? 'Upgraded to Premium. Pay the invoice to finish.' : 'Continuing with your existing plan.');
      await load();
    } catch (e) { setError(errMsg(e)); } finally { setBusy(''); }
  };
  useEffect(() => { void load(); }, [load]);

  const pay = async (invoice: Invoice) => {
    setBusy(invoice._id); setError('');
    try {
      const { data: order } = await api.post(`/platform/owner/invoices/${invoice._id}/order`, {});
      const response = await openCheckout({ key: order.keyId, order_id: order.orderId, amount: order.amountPaise, currency: order.currency, description: `Platform invoice ${invoice.number}`, prefill: { name: order.ownerName, email: order.ownerEmail } });
      try { const { data } = await api.post('/platform/owner/payments/verify', response); toast(data.message || 'Platform invoice payment verified.'); await load(); }
      catch (e) { toast(errMsg(e), 'warn'); }
    } catch (e: any) {
      if (e instanceof CheckoutDismissed) {
        void syncAfterCheckout(async () => { // the server re-checks Razorpay whenever this list loads
          const { data } = await api.get('/platform/owner/invoices');
          setInvoices(data.items);
          const now = (data.items as Invoice[]).find((i) => i._id === invoice._id);
          return !!now && now.paidPaise > invoice.paidPaise;
        });
      } else setError(e?.response?.data?.error || e?.message || 'Could not start payment.');
    } finally { setBusy(''); }
  };

  return (
    <Screen title="Platform invoices" sub="Monthly subscription charges for your organization's properties." onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} refreshing={refreshing}>
      <ErrorBanner msg={error} />
      {!!invoices?.length && <DateRangeFilter value={dr.range} onChange={dr.setRange} canPick={dr.canPick} defaultPreset={dr.defaultPreset} shown={shownInvoices.length} total={invoices.length} />}
      {!!invoices?.length && <ExportButtons label="Export" request={async (format) => (await api.post('/platform/owner/invoices/export-link', { format })).data.url} />}
      {invoices === null ? <SkeletonList count={3} height={100} /> : !shownInvoices.length && !error ? <Empty text={invoices.length ? 'No platform invoices in this date range.' : 'No platform invoices found.'} /> : shownInvoices.map((invoice) => {
        const balance = invoice.amountPaise - invoice.paidPaise;
        const needsChoice = balance > 0 && !!invoice.renewalChoiceRequired && !invoice.renewalChoice && invoice.status === 'DUE';
        const premium = plans.find((p) => p.id === 'PREMIUM');
        return (
          <Card key={invoice._id} style={{ gap: 10 }}>
            <View>
              <Text variant="body" weight="bold">{invoice.number} · {invoice.propertyName}</Text>
              <Text variant="small" tone="muted">{invoice.periodKey} · due {fmtDate(invoice.dueDate)}</Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text variant="small">{inr2(invoice.paidPaise)} paid of {inr2(invoice.amountPaise)}</Text>
              <Badge label={invoice.status} />
              {!!invoice.plan && <Badge label={invoice.plan === 'PREMIUM' ? 'Premium' : 'Basic'} />}
            </View>
            <ExportButtons formats={['pdf']} label="Invoice" request={async () => (await api.post(`/platform/owner/invoices/${invoice._id}/export-link`, {})).data.url} />
            {needsChoice && <>
              <Button title="Continue with Existing Plan" variant="ghost" disabled={!!busy} onPress={() => void choosePlan(invoice, 'BASIC')} />
              <Button title={premium ? `Upgrade to Premium · ${inr2(premium.pricePaise)}/mo` : 'Upgrade to Premium'} disabled={!!busy} onPress={() => void choosePlan(invoice, 'PREMIUM')} />
            </>}
            {balance > 0 && !needsChoice && <Button title={busy === invoice._id ? 'Opening checkout…' : `Pay ${inr2(balance)}`} loading={busy === invoice._id} disabled={!!busy} onPress={() => void pay(invoice)} />}
          </Card>
        );
      })}
    </Screen>
  );
}
