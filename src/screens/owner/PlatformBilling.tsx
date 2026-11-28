import React, { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { api, errMsg } from '../../api/client';
import { Screen } from '../../components/Screen';
import { Badge, Button, Card, Empty, ErrorBanner, SkeletonList, Text } from '../../components/ui';
import { CheckoutDismissed, openCheckout } from '../../payments/razorpay';
import { useUI } from '../../store/ui';
import { fmtDate, inr2 } from '../../utils/currency';

type Invoice = { _id: string; number: string; propertyName: string; periodKey: string; amountPaise: number; paidPaise: number; status: string; dueDate: string };

export default function PlatformBilling() {
  const [invoices, setInvoices] = useState<Invoice[] | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const toast = useUI((s) => s.toast);

  const load = useCallback(async () => {
    setError('');
    try { const { data } = await api.get('/platform/owner/invoices'); setInvoices(data.items); } catch (e) { setError(errMsg(e)); setInvoices((c) => c || []); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  const pay = async (invoice: Invoice) => {
    setBusy(invoice._id); setError('');
    try {
      const { data: order } = await api.post(`/platform/owner/invoices/${invoice._id}/order`, {});
      const response = await openCheckout({ key: order.keyId, order_id: order.orderId, amount: order.amountPaise, currency: order.currency, description: `Platform invoice ${invoice.number}`, prefill: { name: order.ownerName, email: order.ownerEmail } });
      try { const { data } = await api.post('/platform/owner/payments/verify', response); toast(data.message || 'Platform invoice payment verified.'); await load(); }
      catch (e) { toast(errMsg(e), 'warn'); }
    } catch (e: any) {
      if (!(e instanceof CheckoutDismissed)) setError(e?.response?.data?.error || e?.message || 'Could not start payment.');
    } finally { setBusy(''); }
  };

  return (
    <Screen title="Platform invoices" sub="Monthly subscription charges for your organization's properties." onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} refreshing={refreshing}>
      <ErrorBanner msg={error} />
      {invoices === null ? <SkeletonList count={3} height={100} /> : !invoices.length && !error ? <Empty text="No platform invoices found." /> : invoices.map((invoice) => {
        const balance = invoice.amountPaise - invoice.paidPaise;
        return (
          <Card key={invoice._id} style={{ gap: 10 }}>
            <View>
              <Text variant="body" weight="bold">{invoice.number} · {invoice.propertyName}</Text>
              <Text variant="small" tone="muted">{invoice.periodKey} · due {fmtDate(invoice.dueDate)}</Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text variant="small">{inr2(invoice.paidPaise)} paid of {inr2(invoice.amountPaise)}</Text>
              <Badge label={invoice.status} />
            </View>
            {balance > 0 && <Button title={busy === invoice._id ? 'Opening checkout…' : `Pay ${inr2(balance)}`} loading={busy === invoice._id} disabled={!!busy} onPress={() => void pay(invoice)} />}
          </Card>
        );
      })}
    </Screen>
  );
}
