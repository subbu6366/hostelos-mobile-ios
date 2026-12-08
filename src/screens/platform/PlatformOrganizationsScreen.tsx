import React, { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { PlatformPage } from '../../components/PlatformPage';
import { Badge, Button, Card, ConfirmSheet, Empty, ErrorBanner, Field, Icon, Sheet, Text } from '../../components/ui';
import { usePlatformData } from '../../store/platformData';
import { platformApi, platformErr } from '../../api/platform';
import { checkPassword } from '../../utils/password';
import { colors } from '../../theme';

const blank = { organizationName: '', ownerName: '', ownerEmail: '', phone: '', password: '', propertyName: '', city: '', address: '' };

export default function PlatformOrganizationsScreen({ navigation }: any) {
  const { organizations, load } = usePlatformData();
  const [query, setQuery] = useState('');
  const [create, setCreate] = useState(false);
  const [form, setForm] = useState(blank);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState<any>(null);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return organizations;
    return organizations.filter((o) => [o.name, o.owner?.name, o.owner?.email].some((v) => (v || '').toLowerCase().includes(q)));
  }, [organizations, query]);
  const set = (k: keyof typeof blank) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async () => {
    setFormError('');
    const problem = checkPassword(form.password);
    if (problem) return setFormError(problem);
    setSaving(true);
    try {
      const { data } = await platformApi.post('/platform/admin/organizations', { ...form, phone: form.phone || undefined, city: form.city || undefined, address: form.address || undefined });
      setCreate(false); setForm(blank);
      setNotice(`${data.organization.name} was created.${data.invoiceCreated ? '' : ' No platform invoice was issued because the monthly price is not set.'}`);
      await load(false);
    } catch (e) { setFormError(platformErr(e, 'Could not create the organization.')); }
    finally { setSaving(false); }
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    setDeleting(true); setError('');
    try {
      await platformApi.delete(`/platform/admin/organizations/${toDelete._id}`);
      setNotice(`${toDelete.name} was deleted permanently.`);
      await load(false);
    } catch (e) { setError(platformErr(e, 'Could not delete the organization.')); }
    finally { setDeleting(false); setToDelete(null); }
  };

  return (
    <PlatformPage title="Organizations" sub="Open an organization to see its properties and payment setup." action={<Button size="sm" icon="Plus" title="Create" onPress={() => { setForm(blank); setFormError(''); setCreate(true); }} />}>
      <View style={{ gap: 12 }}>
        <Field placeholder="Search organization, owner or email" value={query} onChangeText={setQuery} autoCapitalize="none" autoCorrect={false} returnKeyType="search" />
        {!!error && <ErrorBanner msg={error} />}
        {!!notice && <Card><Text variant="small" tone="brand" weight="bold">{notice}</Text></Card>}
        {shown.map((o) => (
          <Card key={o._id} style={{ gap: 10 }}>
            <Pressable onPress={() => navigation.navigate('PlatformOrganizationDetail', { id: o._id })} accessibilityRole="button" accessibilityLabel={`Open ${o.name}`} style={{ gap: 6 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                <View style={{ flex: 1 }}>
                  <Text variant="h3">{o.name}</Text>
                  <Text variant="small" tone="muted">{o.owner?.name || '—'}</Text>
                  <Text variant="small" tone="muted">{o.owner?.email || '—'}</Text>
                </View>
                <Badge tone="brand" label={`${o.propertyCount} ${o.propertyCount === 1 ? 'property' : 'properties'}`} />
              </View>
            </Pressable>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Button size="sm" variant="ghost" title="View" icon="ChevronRight" onPress={() => navigation.navigate('PlatformOrganizationDetail', { id: o._id })} />
              <Button size="sm" variant="danger" icon="Trash2" title="Delete" onPress={() => setToDelete(o)} />
            </View>
          </Card>
        ))}
        {!shown.length && <Card><Empty text={organizations.length ? 'No organizations match your search.' : 'No organizations yet.'} /></Card>}
      </View>

      <ConfirmSheet danger open={!!toDelete} title="Delete organization" confirmLabel="Delete" busy={deleting} onClose={() => setToDelete(null)} onConfirm={() => void confirmDelete()}
        body={`It will be deleted permanently. Are you sure you want to delete?${toDelete ? `\n\n${toDelete.name}` : ''}`} />

      <Sheet open={create} title="Create organization" onClose={() => setCreate(false)}>
        <View style={{ gap: 12 }}>
          {!!formError && <ErrorBanner msg={formError} />}
          <Field label="Organization name" value={form.organizationName} onChangeText={set('organizationName')} />
          <Field label="Owner name" value={form.ownerName} onChangeText={set('ownerName')} />
          <Field label="Owner email (login)" value={form.ownerEmail} onChangeText={set('ownerEmail')} keyboardType="email-address" autoCapitalize="none" />
          <Field label="Owner phone" value={form.phone} onChangeText={set('phone')} keyboardType="phone-pad" />
          <Field label="Owner password" secure value={form.password} onChangeText={set('password')} hint="10+ characters with upper, lower, number and symbol." />
          <Text variant="label" tone="brand" weight="bold">Initial property</Text>
          <Field label="Property name" value={form.propertyName} onChangeText={set('propertyName')} />
          <Field label="City" value={form.city} onChangeText={set('city')} />
          <Field label="Address" value={form.address} onChangeText={set('address')} />
          <Button title="Create organization" loading={saving} disabled={!form.organizationName || !form.ownerName || !form.ownerEmail || !form.password || !form.propertyName} onPress={() => void submit()} />
        </View>
      </Sheet>
    </PlatformPage>
  );
}
