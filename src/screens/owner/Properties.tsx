import React, { useState } from 'react';
import { View } from 'react-native';
import { api, errMsg } from '../../api/client';
import { Screen } from '../../components/Screen';
import { Badge, Button, Card, ErrorBanner, Field, Icon, IconTile, Skeleton, Text } from '../../components/ui';
import { useFetch } from '../../hooks/useFetch';
import { CheckoutDismissed, openCheckout } from '../../payments/razorpay';
import { syncAfterCheckout } from '../../payments/sync';
import { useAuth } from '../../store/auth';
import { useUI } from '../../store/ui';
import { colors } from '../../theme';
import { inr2 } from '../../utils/currency';
import { UpgradeBanner } from '../../components/UpgradeBanner';

type PropertyRequest = { _id: string; propertyName: string; city?: string; address?: string; amountPaise: number; status: string; createdAt: string };
type Order = { requestId: string; orderId: string; amountPaise: number; currency: string; keyId: string; ownerName: string; ownerEmail: string };

export default function Properties() {
  const toast = useUI((s) => s.toast);
  const { setProperty, propertyId } = useAuth();
  const user = useAuth((s) => s.user);
  const { data, loading, refreshing, reload } = useFetch<any>('/org/properties');
  const requests = useFetch<{ items: PropertyRequest[]; monthlyPricePaise: number }>(user?.role === 'OWNER' ? '/platform/owner/property-requests' : null);
  const monthlyPricePaise = requests.data?.monthlyPricePaise || 0;
  const [requestOpen, setRequestOpen] = useState(false);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [draft, setDraft] = useState({ name: '', city: '', address: '' });

  const checkout = async (order: Order) => {
    try {
      const payment = await openCheckout({ key: order.keyId, order_id: order.orderId, amount: order.amountPaise, currency: order.currency, description: 'First month property platform fee', prefill: { name: order.ownerName, email: order.ownerEmail } });
      try {
        const { data: res } = await api.post('/platform/owner/property-requests/verify', payment);
        toast(res.message || 'Property payment verified.', res.verified ? 'ok' : 'warn');
      } catch (e) { setError(errMsg(e)); }
    } catch (e: any) {
      if (e instanceof CheckoutDismissed) {
        void syncAfterCheckout(async () => {
          const { data } = await api.get('/platform/owner/property-requests'); // server re-checks Razorpay on this call
          requests.reload();
          return !(data.items || []).some((i: any) => i.status === 'PENDING_PAYMENT');
        });
      } else setError(e?.message || 'Could not start payment.');
    } finally { setBusy(''); requests.reload(); }
  };

  const submitRequest = async () => {
    setBusy('new'); setError('');
    try {
      const { data: order } = await api.post('/platform/owner/property-requests', { name: draft.name, city: draft.city || undefined, address: draft.address || undefined });
      setDraft({ name: '', city: '', address: '' }); setRequestOpen(false); requests.reload();
      await checkout(order);
    } catch (e) { setError(errMsg(e)); setBusy(''); }
  };
  const payForRequest = async (id: string) => {
    setBusy(id); setError('');
    try { const { data: order } = await api.post(`/platform/owner/property-requests/${id}/order`, {}); await checkout(order); }
    catch (e) { setError(errMsg(e)); setBusy(''); }
  };
  const refresh = () => { reload(); requests.reload(); };

  return (
    <Screen title="Properties" sub="View your organization’s properties and request another from the platform team." onRefresh={refresh} refreshing={refreshing}
      action={user?.role === 'OWNER' ? <Button icon="Plus" title="Request property" onPress={() => { setRequestOpen((o) => !o); setError(''); }} /> : undefined}>
      <UpgradeBanner />
      {requestOpen && (
        <Card style={{ gap: 14 }}>
          <Text variant="h3">Request an additional property</Text>
          <Text variant="small" tone="muted">{monthlyPricePaise ? `Pay the first month’s ${inr2(monthlyPricePaise)} by Razorpay. The platform team can provision the property after payment is verified.` : 'Platform pricing is not configured yet. Contact the platform team before requesting a property.'}</Text>
          <Field label="Property name" value={draft.name} onChangeText={(t) => setDraft({ ...draft, name: t })} />
          <Field label="City" value={draft.city} onChangeText={(t) => setDraft({ ...draft, city: t })} />
          <Field label="Address" value={draft.address} onChangeText={(t) => setDraft({ ...draft, address: t })} />
          <Button title={busy === 'new' ? 'Opening secure payment…' : 'Request and pay with Razorpay'} loading={busy === 'new'} disabled={!!busy || !monthlyPricePaise || !draft.name} onPress={() => void submitRequest()} />
          <Button variant="ghost" title="Cancel" disabled={!!busy} onPress={() => setRequestOpen(false)} />
        </Card>
      )}
      <ErrorBanner msg={error} />
      {user?.role === 'OWNER' && (
        <Card style={{ gap: 10 }}>
          <View><Text variant="h3">Property requests</Text><Text variant="small" tone="muted">Track payment and provisioning status.</Text></View>
          <ErrorBanner msg={requests.error} />
          {requests.loading ? <Skeleton height={48} /> : requests.data?.items.length ? requests.data.items.map((r) => (
            <View key={r._id} style={{ backgroundColor: colors.slate[50], borderRadius: 14, padding: 12, gap: 8 }}>
              <View>
                <Text variant="body" weight="bold">{r.propertyName} · {inr2(r.amountPaise || monthlyPricePaise)}</Text>
                <Text variant="small" tone="muted">{[r.city, r.address].filter(Boolean).join(' · ') || 'Location not provided'}</Text>
              </View>
              {['PENDING_PAYMENT', 'PENDING'].includes(r.status)
                ? <Button size="sm" title={busy === r._id ? 'Opening checkout…' : 'Pay first month'} loading={busy === r._id} disabled={!!busy} onPress={() => void payForRequest(r._id)} style={{ alignSelf: 'flex-start' }} />
                : <Badge tone={r.status === 'PROVISIONED' || r.status === 'PAYMENT_VERIFIED' ? 'brand' : 'mute'} label={r.status === 'PAYMENT_VERIFIED' ? 'Paid · awaiting provisioning' : r.status === 'PROVISIONED' ? 'Provisioned' : 'Declined'} />}
            </View>
          )) : <Text variant="small" tone="muted">No property requests yet.</Text>}
        </Card>
      )}
      {loading ? <Skeleton height={140} /> : (data?.items || []).map((p: any) => (
        <Card key={p._id} onPress={() => { setProperty(p._id); toast(`Switched to ${p.name}`); }} style={{ gap: 6, borderWidth: propertyId === p._id ? 2 : 1, borderColor: propertyId === p._id ? colors.brand[700] : colors.slate[200] }}>
          <IconTile icon="Building2" />
          <Text variant="h3" style={{ marginTop: 6 }}>{p.name}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><Icon name="MapPin" size={14} color={colors.slate[500]} /><Text variant="small" tone="muted" style={{ flex: 1 }}>{[p.address, p.city].filter(Boolean).join(', ') || 'No address yet'}</Text></View>
          {propertyId === p._id && <Badge tone="spark" label="Active" />}
        </Card>
      ))}
    </Screen>
  );
}
