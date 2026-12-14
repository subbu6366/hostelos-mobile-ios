import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { platformApi, platformErr, platformLogout } from '../../api/platform';
import { Badge, Button, Card, ConfirmSheet, ErrorBanner, Field, PillTabs, PromptSheet, Text, Toaster } from '../../components/ui';
import { usePolling } from '../../hooks/usePolling';
import { usePlatformAdmin } from '../../store/platformAdmin';
import { colors } from '../../theme';
import { fmtDate, inr2 } from '../../utils/currency';
import { APP_NAME } from '../../brand';

type Summary = { organizations: number; properties: number; verifiedRequests: number; dueInvoices: number; duePaise: number; capturedPayments: number; capturedPaise: number };
type Req = { _id: string; ownerName: string; ownerEmail: string; organizationName: string; propertyName: string; city?: string; address?: string; amountPaise: number; status: string; createdAt: string };
type Property = { _id: string; name: string; city?: string; address?: string; status: string };
type Org = { _id: string; name: string; owner: { name: string; email: string } | null; properties: Property[]; status: string };
type Invoice = { _id: string; number: string; organizationName: string; propertyName: string; periodKey: string; amountPaise: number; paidPaise: number; status: string; dueDate: string; manualPayments: { _id: string; amountPaise: number; reference?: string }[] };
type Payment = { _id: string; amountPaise: number; method: string; status: string; reference?: string; razorpay_payment_id?: string; receivedAt?: string; createdAt: string; organizationName?: string; propertyName?: string; ownerEmail?: string };
type Note = { _id: string; title: string; body: string; category: string; href?: string; readAt?: string; createdAt: string };
type Draft = { name?: string; city?: string; address?: string; amount?: string; reference?: string };

const TABS = ['requests', 'property-requests', 'organizations', 'invoices', 'payments', 'notifications'] as const;
type Tab = (typeof TABS)[number];
const monthNow = () => new Date().toISOString().slice(0, 7);

export default function PlatformAdminDashboard() {
  const insets = useSafeAreaInsets();
  const adminEmail = usePlatformAdmin((s) => s.email);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [requests, setRequests] = useState<Req[]>([]);
  const [propertyRequests, setPropertyRequests] = useState<Req[]>([]);
  const [organizations, setOrganizations] = useState<Org[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [unread, setUnread] = useState(0);
  const [price, setPrice] = useState('');
  const [tab, setTab] = useState<Tab>('requests');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [manualFor, setManualFor] = useState<Invoice | null>(null);
  const [reverse, setReverse] = useState<{ invoice: Invoice; paymentId: string } | null>(null);
  const [archive, setArchive] = useState<{ property: Property; restore: boolean } | null>(null);

  const load = useCallback(async (settings = true) => {
    setError('');
    try {
      const [overview, rq, prq, org, inv, pay, set, nt] = await Promise.all([
        platformApi.get('/platform/admin/summary'), platformApi.get('/platform/admin/requests'), platformApi.get('/platform/admin/property-requests'),
        platformApi.get('/platform/admin/organizations'), platformApi.get('/platform/admin/invoices'), platformApi.get('/platform/admin/payments'),
        settings ? platformApi.get('/platform/admin/settings') : Promise.resolve(null), platformApi.get('/platform/admin/notifications'),
      ]);
      setSummary(overview.data); setRequests(rq.data.items); setPropertyRequests(prq.data.items); setOrganizations(org.data.items);
      setInvoices(inv.data.items); setPayments(pay.data.items);
      if (set) setPrice((set.data.monthlyPricePaise / 100).toFixed(2));
      setNotes(nt.data.items); setUnread(nt.data.unreadCount);
    } catch (e) { setError(platformErr(e, 'Request failed.')); }
  }, []);
  useEffect(() => { void load(); }, [load]);
  usePolling(() => { void load(false); }, 30000);

  const run = async (fn: () => Promise<any>, fallback: string, reloadSettings = true) => {
    setBusy(true); setError('');
    try { await fn(); await load(reloadSettings); } catch (e) { setError(platformErr(e, fallback)); } finally { setBusy(false); }
  };
  const setDraft = (key: string, v: Draft) => setDrafts((d) => ({ ...d, [key]: { ...d[key], ...v } }));

  const savePrice = () => run(() => platformApi.patch('/platform/admin/settings', { monthlyPricePaise: Math.round(Number(price) * 100) }), 'Could not update the monthly price.');
  const provision = (id: string) => run(() => platformApi.post(`/platform/admin/requests/${id}/provision`, {}), 'Could not provision this organization.', false);
  const provisionProperty = (id: string) => run(() => platformApi.post(`/platform/admin/property-requests/${id}/provision`, {}), 'Could not provision the requested property.');
  const recordPayment = (inv: Invoice) => {
    const remaining = inv.amountPaise - inv.paidPaise;
    const d = { amount: (remaining / 100).toFixed(2), reference: '', ...drafts[inv._id] };
    return run(() => platformApi.post(`/platform/admin/invoices/${inv._id}/payments`, { amountPaise: Math.round(Number(d.amount) * 100), reference: d.reference }), 'Could not record the payment.');
  };
  const markPaid = (inv: Invoice, reference: string) => run(() => platformApi.post(`/platform/admin/invoices/${inv._id}/payments`, { amountPaise: inv.amountPaise - inv.paidPaise, reference }), 'Could not mark the invoice paid.', false);
  const doReverse = (inv: Invoice, paymentId: string, reason: string) => run(() => platformApi.post(`/platform/admin/invoices/${inv._id}/payments/${paymentId}/reverse`, { reason }), 'Could not reverse the payment.');
  const doArchive = (p: Property, restore: boolean) => run(() => (restore ? platformApi.post(`/platform/admin/properties/${p._id}/restore`, {}) : platformApi.delete(`/platform/admin/properties/${p._id}`)), restore ? 'Could not restore this property.' : 'Could not archive this property.');
  const addProperty = (orgId: string) => {
    const d = { name: '', city: '', address: '', ...drafts[orgId] };
    return run(async () => { await platformApi.post(`/platform/admin/organizations/${orgId}/properties`, { name: d.name, city: d.city || undefined, address: d.address || undefined }); setDrafts((x) => ({ ...x, [orgId]: {} })); }, 'Could not add the property.');
  };
  const generate = () => run(() => platformApi.post('/platform/admin/invoices/generate', { month: monthNow() }), 'Could not generate monthly invoices.');
  const readNote = async (n: Note) => { if (!n.readAt) { try { await platformApi.patch(`/platform/admin/notifications/${n._id}/read`, {}); await load(false); } catch (e) { setError(platformErr(e, 'Could not mark notification as read.')); } } };
  const readAll = async () => { try { await platformApi.post('/platform/admin/notifications/read-all', {}); await load(false); } catch (e) { setError(platformErr(e, 'Could not mark notifications as read.')); } };
  const signOut = async () => { try { await platformLogout(); } catch (e) { setError(platformErr(e, 'Could not sign out. Please try again.')); } };

  const tabs = TABS.map((t) => ({ value: t, label: `${t.replace('-', ' ')}${t === 'notifications' && unread > 0 ? ` (${unread})` : ''}` }));
  const empty = (text: string) => <Text variant="small" tone="muted" style={{ padding: 8 }}>{text}</Text>;

  return (
    <View style={{ flex: 1, backgroundColor: colors.slate[50] }}>
      <SafeAreaView edges={['top']} style={{ backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.slate[200] }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12 }}>
          <View style={{ flex: 1 }}>
            <Text variant="tiny" weight="bold" tone="brand" style={{ letterSpacing: 1.5 }}>{APP_NAME.toUpperCase()}</Text>
            <Text variant="h2">Platform administration</Text>
            <Text variant="tiny" tone="muted" numberOfLines={1}>{adminEmail}</Text>
          </View>
          <Button size="sm" variant="ghost" title="Sign out" onPress={() => void signOut()} />
        </View>
      </SafeAreaView>
      <ScrollView keyboardShouldPersistTaps="handled" refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} tintColor={colors.brand[700]} />} contentContainerStyle={{ padding: 16, paddingBottom: 32 + insets.bottom, gap: 14 }}>
        <ErrorBanner msg={error} />
        {summary && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {([['Organizations', summary.organizations], ['Properties', summary.properties], ['Paid requests to provision', summary.verifiedRequests], ['Invoices due', `${summary.dueInvoices} · ${inr2(summary.duePaise)}`], ['Payments captured', `${summary.capturedPayments} · ${inr2(summary.capturedPaise)}`]] as [string, any][]).map(([l, v]) => (
              <Card key={l} style={{ width: '47.5%', flexGrow: 1, padding: 12 }}>
                <Text variant="tiny" tone="muted" weight="bold">{l.toUpperCase()}</Text>
                <Text variant="h3" style={{ marginTop: 6 }}>{v}</Text>
              </Card>
            ))}
          </View>
        )}
        <Card style={{ gap: 12 }}>
          <View><Text variant="h3">Platform pricing</Text><Text variant="small" tone="muted">Monthly charge for each active property. Existing invoices keep their issued amount.</Text></View>
          <Field label="INR per property / month" keyboardType="decimal-pad" value={price} onChangeText={setPrice} />
          <Button title="Save price" disabled={busy || !(Number(price) > 0)} onPress={() => void savePrice()} />
        </Card>

        <PillTabs options={tabs as any} value={tab} onChange={(v) => setTab(v as Tab)} />
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          <Button size="sm" variant="spark" title="Generate this month’s invoices" disabled={busy} onPress={() => void generate()} />
          <Button size="sm" variant="ghost" title="Refresh" onPress={() => void load()} />
        </View>

        {tab === 'requests' && (
          <Card style={{ gap: 12 }}>
            <View><Text variant="h3">Onboarding requests</Text><Text variant="small" tone="muted">Provision only after Razorpay payment is verified.</Text></View>
            {requests.map((r) => (
              <View key={r._id} style={{ gap: 6, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.slate[100] }}>
                <Text variant="body" weight="bold">{r.organizationName} · {r.propertyName}</Text>
                <Text variant="small">{r.ownerName} · {r.ownerEmail}</Text>
                <Text variant="tiny" tone="muted">{fmtDate(r.createdAt)} · {inr2(r.amountPaise)} · {r.status.replace(/_/g, ' ')}</Text>
                {r.status === 'PAYMENT_VERIFIED' && <Button size="sm" title="Create organization & property" disabled={busy} onPress={() => void provision(r._id)} style={{ alignSelf: 'flex-start' }} />}
              </View>
            ))}
            {!requests.length && empty('No onboarding requests yet.')}
          </Card>
        )}

        {tab === 'property-requests' && (
          <Card style={{ gap: 12 }}>
            <View><Text variant="h3">Property requests</Text><Text variant="small" tone="muted">Provision only after Razorpay verifies the first month’s payment. The payment is applied to the new property’s current-month invoice.</Text></View>
            {propertyRequests.map((r) => (
              <View key={r._id} style={{ gap: 6, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.slate[100] }}>
                <Text variant="body" weight="bold">{r.propertyName} · {r.organizationName}</Text>
                <Text variant="small">{r.ownerName} · {r.ownerEmail}</Text>
                <Text variant="small" tone="muted">{[r.city, r.address].filter(Boolean).join(' · ') || 'Location not provided'}</Text>
                <Text variant="tiny" tone="muted">{fmtDate(r.createdAt)} · {inr2(r.amountPaise || 0)} · {r.status.replace(/_/g, ' ')}</Text>
                {r.status === 'PAYMENT_VERIFIED' && <Button size="sm" title="Provision property" disabled={busy} onPress={() => void provisionProperty(r._id)} style={{ alignSelf: 'flex-start' }} />}
                {(r.status === 'PENDING_PAYMENT' || r.status === 'PENDING') && <Badge tone="spark" label="Awaiting payment" />}
              </View>
            ))}
            {!propertyRequests.length && empty('No property requests yet.')}
          </Card>
        )}

        {tab === 'organizations' && (
          <View style={{ gap: 12 }}>
            {organizations.map((o) => {
              const d = { name: '', city: '', address: '', ...drafts[o._id] };
              return (
                <Card key={o._id} style={{ gap: 12 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                    <View style={{ flex: 1 }}>
                      <Text variant="h3">{o.name}</Text>
                      <Text variant="small" tone="muted">Owner: {o.owner?.name || '—'} · {o.owner?.email || '—'}</Text>
                    </View>
                    <Badge tone="brand" label={`${o.properties.length} properties`} />
                  </View>
                  {o.properties.map((p) => (
                    <View key={p._id} style={{ backgroundColor: colors.slate[50], borderRadius: 14, padding: 12, gap: 8 }}>
                      <View>
                        <Text variant="body" weight="bold">{p.name}</Text>
                        <Text variant="small" tone="muted">{[p.city, p.address].filter(Boolean).join(' · ') || 'No address'} · {p.status}</Text>
                      </View>
                      {p.status === 'ACTIVE' ? <Button size="sm" variant="danger" title="Archive" disabled={busy} onPress={() => setArchive({ property: p, restore: false })} style={{ alignSelf: 'flex-start' }} /> : <Button size="sm" title="Restore" disabled={busy} onPress={() => setArchive({ property: p, restore: true })} style={{ alignSelf: 'flex-start' }} />}
                    </View>
                  ))}
                  <View style={{ gap: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.slate[100] }}>
                    <Text variant="label" tone="brand" weight="bold">Add a property</Text>
                    <Field label="Property name" value={d.name} onChangeText={(t) => setDraft(o._id, { name: t })} />
                    <Field label="City" value={d.city} onChangeText={(t) => setDraft(o._id, { city: t })} />
                    <Field label="Address" value={d.address} onChangeText={(t) => setDraft(o._id, { address: t })} />
                    <Button title="Add property" disabled={busy || !d.name} onPress={() => void addProperty(o._id)} />
                  </View>
                </Card>
              );
            })}
            {!organizations.length && <Card>{empty('No organizations provisioned yet.')}</Card>}
          </View>
        )}

        {tab === 'invoices' && (
          <View style={{ gap: 12 }}>
            <View><Text variant="h3">Organization invoices</Text><Text variant="small" tone="muted">Record external receipts only after verifying payment.</Text></View>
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
            {!invoices.length && <Card>{empty('No invoices yet.')}</Card>}
          </View>
        )}

        {tab === 'payments' && (
          <View style={{ gap: 10 }}>
            <Text variant="h3">Payment ledger</Text>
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
            {!payments.length && <Card>{empty('No payments recorded.')}</Card>}
          </View>
        )}

        {tab === 'notifications' && (
          <Card style={{ gap: 10 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <View style={{ flex: 1 }}><Text variant="h3">Platform notifications</Text><Text variant="small" tone="muted">Billing, onboarding and property events.</Text></View>
              {unread > 0 && <Button size="sm" variant="ghost" title="Mark all read" onPress={() => void readAll()} />}
            </View>
            {notes.map((n) => (
              <Pressable key={n._id} onPress={() => void readNote(n)} style={{ padding: 12, borderRadius: 14, backgroundColor: n.readAt ? colors.slate[50] : colors.brand[50], gap: 3 }}>
                <Text variant="body" weight="bold">{n.title}</Text>
                <Text variant="small" tone="muted">{n.body}</Text>
                <Text variant="tiny" tone="muted">{fmtDate(n.createdAt)}</Text>
              </Pressable>
            ))}
            {!notes.length && empty('No platform notifications yet.')}
          </Card>
        )}
      </ScrollView>

      <PromptSheet open={!!manualFor} title="Mark invoice paid" label="Verified receipt or transaction reference" confirmLabel="Mark paid" onClose={() => setManualFor(null)} onSubmit={(ref) => manualFor && void markPaid(manualFor, ref)} />
      <PromptSheet open={!!reverse} title="Reverse payment" label="Reason for reversing this externally verified payment" confirmLabel="Reverse" onClose={() => setReverse(null)} onSubmit={(reason) => reverse && void doReverse(reverse.invoice, reverse.paymentId, reason)} />
      <ConfirmSheet open={!!archive} title={archive?.restore ? 'Restore property' : 'Archive property'} body={archive ? (archive.restore ? `Restore ${archive.property.name} to active status?` : `Archive ${archive.property.name}? Historical invoices and records will be retained.`) : ''} confirmLabel={archive?.restore ? 'Restore' : 'Archive'} onClose={() => setArchive(null)} onConfirm={() => { const a = archive; setArchive(null); if (a) void doArchive(a.property, a.restore); }} />
      <Toaster />
    </View>
  );
}
