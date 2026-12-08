import React, { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import * as Clipboard from 'expo-clipboard';
import { PlatformPage } from '../../components/PlatformPage';
import { Badge, Button, Card, ConfirmSheet, ErrorBanner, Field, Sheet, Text } from '../../components/ui';
import { usePlatformData, OrgDetail, Property } from '../../store/platformData';
import { platformApi, platformErr } from '../../api/platform';
import { colors } from '../../theme';
import { fmtDate } from '../../utils/currency';

const emptyProp = { name: '', city: '', address: '' };
const emptyRz = { keyId: '', keySecret: '', webhookSecret: '', accountId: '', accountName: '' };
type Confirm = null | { kind: 'delete' } | { kind: 'unlink' } | { kind: 'archive' | 'restore'; property: Property };

export default function PlatformOrganizationDetailScreen({ route, navigation }: any) {
  const id: string = route.params.id;
  const load = usePlatformData((s) => s.load);
  const [org, setOrg] = useState<OrgDetail | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [prop, setProp] = useState(emptyProp);
  const [propError, setPropError] = useState('');
  const [rzOpen, setRzOpen] = useState(false);
  const [rz, setRz] = useState(emptyRz);
  const [rzError, setRzError] = useState('');
  const [confirm, setConfirm] = useState<Confirm>(null);
  const [copied, setCopied] = useState(false);

  const reload = useCallback(async () => {
    try { const { data } = await platformApi.get(`/platform/admin/organizations/${id}`); setOrg(data); setError(''); }
    catch (e) { setError(platformErr(e, 'Could not load this organization.')); }
  }, [id]);
  useFocusEffect(useCallback(() => { void reload(); }, [reload]));
  useEffect(() => { void reload(); }, [reload]);

  const run = async (fn: () => Promise<any>, fallback: string, after?: () => void) => {
    setBusy(true); setError('');
    try { await fn(); after?.(); await Promise.all([reload(), load(false)]); }
    catch (e) { setError(platformErr(e, fallback)); }
    finally { setBusy(false); }
  };

  const addProperty = async () => {
    setPropError(''); setBusy(true);
    try {
      await platformApi.post(`/platform/admin/organizations/${id}/properties`, { name: prop.name, city: prop.city || undefined, address: prop.address || undefined });
      setAddOpen(false); setProp(emptyProp); await Promise.all([reload(), load(false)]);
    } catch (e) { setPropError(platformErr(e, 'Could not add the property.')); }
    finally { setBusy(false); }
  };

  const saveRazorpay = async () => {
    setRzError(''); setBusy(true);
    try {
      await platformApi.put(`/platform/admin/organizations/${id}/razorpay`, {
        keyId: rz.keyId.trim(), keySecret: rz.keySecret.trim(), webhookSecret: rz.webhookSecret.trim(),
        accountId: rz.accountId.trim() || undefined, accountName: rz.accountName.trim() || undefined,
      });
      setRzOpen(false); setRz(emptyRz); await Promise.all([reload(), load(false)]);
    } catch (e) { setRzError(platformErr(e, 'Could not save the Razorpay details.')); }
    finally { setBusy(false); }
  };

  const doConfirm = () => {
    const c = confirm; setConfirm(null);
    if (!c || !org) return;
    if (c.kind === 'delete') return void run(() => platformApi.delete(`/platform/admin/organizations/${org._id}`), 'Could not delete the organization.', () => navigation.goBack());
    if (c.kind === 'unlink') return void run(() => platformApi.delete(`/platform/admin/organizations/${org._id}/razorpay`), 'Could not remove the Razorpay account.');
    if (c.kind === 'archive') return void run(() => platformApi.delete(`/platform/admin/properties/${c.property._id}`), 'Could not archive this property.');
    return void run(() => platformApi.post(`/platform/admin/properties/${c.property._id}/restore`, {}), 'Could not restore this property.');
  };

  const copy = async () => { if (!org) return; await Clipboard.setStringAsync(org.razorpay.webhookUrl); setCopied(true); setTimeout(() => setCopied(false), 1800); };

  return (
    <PlatformPage back title={org?.name || 'Organization'} sub={org ? `${org.owner?.name || '—'} · ${org.owner?.email || '—'}` : undefined}>
      <View style={{ gap: 14 }}>
        {!!error && <ErrorBanner msg={error} />}
        {org && (
          <>
            <Card style={{ gap: 6 }}>
              <Text variant="small" tone="muted">Created {fmtDate(org.createdAt)} · {org.propertyCount} {org.propertyCount === 1 ? 'property' : 'properties'}</Text>
              {!!org.owner?.phone && <Text variant="small" tone="muted">Phone: {org.owner.phone}</Text>}
              <Button size="sm" variant="danger" icon="Trash2" title="Delete organization" disabled={busy} onPress={() => setConfirm({ kind: 'delete' })} style={{ alignSelf: 'flex-start', marginTop: 6 }} />
            </Card>

            <Card style={{ gap: 12 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Text variant="h3">Properties</Text>
                <Button size="sm" icon="Plus" title="Add Property" onPress={() => { setProp(emptyProp); setPropError(''); setAddOpen(true); }} />
              </View>
              {org.properties.map((p) => (
                <View key={p._id} style={{ backgroundColor: colors.slate[50], borderRadius: 14, padding: 12, gap: 8 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                    <View style={{ flex: 1 }}>
                      <Text variant="body" weight="bold">{p.name}</Text>
                      <Text variant="small" tone="muted">{[p.city, p.address].filter(Boolean).join(' · ') || 'No address'}</Text>
                    </View>
                    <Badge tone={p.status === 'ACTIVE' ? 'brand' : 'mute'} label={p.status} />
                  </View>
                  {p.status === 'ACTIVE'
                    ? <Button size="sm" variant="danger" title="Archive" disabled={busy} onPress={() => setConfirm({ kind: 'archive', property: p })} style={{ alignSelf: 'flex-start' }} />
                    : <Button size="sm" title="Restore" disabled={busy} onPress={() => setConfirm({ kind: 'restore', property: p })} style={{ alignSelf: 'flex-start' }} />}
                </View>
              ))}
              {!org.properties.length && <Text variant="small" tone="muted">No properties yet.</Text>}
            </Card>

            <Card style={{ gap: 10 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <Text variant="h3" style={{ flex: 1 }}>Student payments · Razorpay</Text>
                <Badge tone={org.razorpay.linked ? 'brand' : 'spark'} label={org.razorpay.linked ? 'Connected' : 'Not connected'} />
              </View>
              <Text variant="small" tone="muted">This organization's own Razorpay account. Student rent and fees are collected here and settle directly to the hostel.</Text>
              {org.razorpay.linked && (
                <View style={{ gap: 2 }}>
                  <Text variant="small">Key ID: <Text variant="mono">{org.razorpay.keyId}</Text></Text>
                   <Text variant="small" tone="muted">Mode: {org.razorpay.mode || "Unknown"}</Text>
                  <Text variant="small">Account: {[org.razorpay.accountName, org.razorpay.accountId].filter(Boolean).join(' · ') || '—'}</Text>
                  <Text variant="small" tone="muted">Secrets stored encrypted · {org.razorpay.webhookConfigured ? 'webhook secret set' : 'webhook secret missing'}</Text>
                </View>
              )}
              <View style={{ backgroundColor: colors.slate[50], borderRadius: 12, padding: 10, gap: 6 }}>
                <Text variant="tiny" weight="bold">Webhook URL for this organization's Razorpay dashboard (payment.captured)</Text>
                <Text variant="tiny" tone="muted" selectable>{org.razorpay.webhookUrl}</Text>
                <Button size="sm" variant="ghost" icon="Copy" title={copied ? 'Copied' : 'Copy URL'} onPress={() => void copy()} style={{ alignSelf: 'flex-start' }} />
              </View>
              <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                <Button size="sm" title={org.razorpay.linked ? 'Update credentials' : 'Add credentials'} disabled={busy} onPress={() => { setRz(emptyRz); setRzError(''); setRzOpen(true); }} />
                {org.razorpay.linked && <Button size="sm" variant="danger" title="Remove" disabled={busy} onPress={() => setConfirm({ kind: 'unlink' })} />}
              </View>
            </Card>
          </>
        )}
      </View>

      <Sheet open={addOpen} title="Add property" onClose={() => setAddOpen(false)}>
        <View style={{ gap: 12 }}>
          {!!propError && <ErrorBanner msg={propError} />}
          <Field label="Property name" value={prop.name} onChangeText={(v) => setProp({ ...prop, name: v })} />
          <Field label="City" value={prop.city} onChangeText={(v) => setProp({ ...prop, city: v })} />
          <Field label="Address" value={prop.address} onChangeText={(v) => setProp({ ...prop, address: v })} />
          <Button title="Add property" loading={busy} disabled={!prop.name} onPress={() => void addProperty()} />
        </View>
      </Sheet>

      <Sheet open={rzOpen} title={org?.razorpay.linked ? 'Update Razorpay credentials' : 'Add Razorpay credentials'} onClose={() => setRzOpen(false)}>
        <View style={{ gap: 12 }}>
          {!!rzError && <ErrorBanner msg={rzError} />}
          <Text variant="small" tone="muted">Collected from the Organization Owner. Secrets are encrypted and cannot be viewed again.</Text>
          <Field label="Key ID" placeholder="rzp_live_…" autoCapitalize="none" autoCorrect={false} value={rz.keyId} onChangeText={(v) => setRz({ ...rz, keyId: v })} />
          <Field label="Key Secret" secure autoCapitalize="none" value={rz.keySecret} onChangeText={(v) => setRz({ ...rz, keySecret: v })} />
          <Field label="Webhook secret" secure autoCapitalize="none" value={rz.webhookSecret} onChangeText={(v) => setRz({ ...rz, webhookSecret: v })} />
          <Field label="Account ID (optional)" autoCapitalize="none" value={rz.accountId} onChangeText={(v) => setRz({ ...rz, accountId: v })} />
          <Field label="Account name (optional)" value={rz.accountName} onChangeText={(v) => setRz({ ...rz, accountName: v })} />
          <Button title="Save credentials" loading={busy} disabled={!rz.keyId || !rz.keySecret || !rz.webhookSecret} onPress={() => void saveRazorpay()} />
        </View>
      </Sheet>

      <ConfirmSheet
        danger={!confirm || confirm.kind !== 'restore'} open={!!confirm}
        title={confirm?.kind === 'delete' ? 'Delete organization' : confirm?.kind === 'unlink' ? 'Remove Razorpay account' : confirm?.kind === 'restore' ? 'Restore property' : 'Archive property'}
        confirmLabel={confirm?.kind === 'delete' ? 'Delete' : confirm?.kind === 'unlink' ? 'Remove' : confirm?.kind === 'restore' ? 'Restore' : 'Archive'}
        onClose={() => setConfirm(null)} onConfirm={doConfirm}
        body={confirm?.kind === 'delete' ? 'It will be deleted permanently. Are you sure you want to delete?'
          : confirm?.kind === 'unlink' ? 'Residents will not be able to pay online until new credentials are added.'
          : confirm?.kind === 'restore' ? `Restore ${confirm.property.name} to active status?`
          : confirm?.kind === 'archive' ? `Archive ${confirm.property.name}? Historical invoices and records will be retained.` : ''}
      />
    </PlatformPage>
  );
}
