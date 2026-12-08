import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { api, errMsg, issueMsg } from '../../api/client';
import { Screen } from '../../components/Screen';
import { Button, Card, Empty, ErrorBanner, Field, LoadError, Select, Sheet, SkeletonList, Text, confirmAction } from '../../components/ui';
import { useFetch } from '../../hooks/useFetch';
import { useUI } from '../../store/ui';
import { fmtDate } from '../../utils/currency';
import { DateRangeFilter } from '../../components/DateRangeFilter';
import { useAuth } from '../../store/auth';
import { inRange, useDateRange } from '../../utils/dateRange';

const STATUSES = ['NEW', 'CONTACTED', 'VISITED', 'CONVERTED', 'LOST'].map((s) => ({ value: s, label: s }));

export default function Enquiries() {
  const toast = useUI((s) => s.toast);
  const { data, loading, error, refreshing, reload } = useFetch<any>('/crm/enquiries');
  const dr = useDateRange('all', useAuth((s) => s.user?.role) === 'OWNER');
  const allEnquiries: any[] = data?.items || [];
  const enquiries = useMemo(() => allEnquiries.filter((r) => inRange(r.createdAt, dr.bounds)), [allEnquiries, dr.bounds]);
  const beds = useFetch<any>('/inventory/beds');
  const [add, setAdd] = useState(false);
  const [hold, setHold] = useState<any>(null);
  const [bed, setBed] = useState('');
  const [f, setF] = useState({ name: '', phone: '', notes: '' });
  const [err, setErr] = useState('');

  const create = async () => {
    setErr('');
    try { await api.post('/crm/enquiries', { ...f, notes: f.notes || undefined }); setAdd(false); setF({ name: '', phone: '', notes: '' }); reload(); toast('Enquiry added'); }
    catch (ex) { setErr(issueMsg(ex)); }
  };
  const advance = async (id: string, status: string) => { try { await api.patch(`/crm/enquiries/${id}`, { status }); reload(); } catch (ex) { toast(errMsg(ex), 'warn'); } };
  const archive = async (id: string) => {
    if (!(await confirmAction('Archive enquiry', 'Archive this enquiry? Its record will be retained.', 'Archive'))) return;
    try { await api.delete(`/crm/enquiries/${id}`); reload(); toast('Enquiry archived'); } catch (ex) { toast(errMsg(ex), 'warn'); }
  };
  const doHold = async () => {
    try {
      const r = await api.post('/crm/bookings/hold', { bed_id: bed, enquiry_id: hold._id, guestName: hold.name, hours: 24 });
      toast(r.status === 202 ? 'Bed was taken, added to waitlist' : 'Bed held for 24 hours', r.status === 202 ? 'warn' : 'ok');
      setHold(null); setBed(''); beds.reload();
    } catch (ex) { toast(errMsg(ex), 'warn'); }
  };

  return (
    <Screen title="Enquiries & holds" sub="Capture leads and hold a bed for 24 hours." onRefresh={reload} refreshing={refreshing} action={<Button icon="Plus" title="New enquiry" onPress={() => { setErr(''); setAdd(true); }} />}>
      <DateRangeFilter value={dr.range} onChange={dr.setRange} canPick={dr.canPick} defaultPreset={dr.defaultPreset} shown={enquiries.length} total={allEnquiries.length} />
      {loading ? <SkeletonList /> : error ? <LoadError msg={error} onRetry={reload} /> : !enquiries.length ? <Empty text={allEnquiries.length ? 'No enquiries in this date range.' : 'No enquiries yet. Add one when someone calls or walks in.'} /> : enquiries.map((r) => (
        <Card key={r._id} style={{ gap: 10 }}>
          <View>
            <Text variant="body" weight="bold">{r.name}</Text>
            <Text variant="small" tone="muted">{r.phone} · added {fmtDate(r.createdAt)}</Text>
            {!!r.notes && <Text variant="small" tone="muted" style={{ marginTop: 4 }}>{r.notes}</Text>}
          </View>
          <Select value={r.status} options={STATUSES} onChange={(v) => void advance(r._id, v)} />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Button size="sm" variant="ghost" icon="Lock" title="Hold bed" onPress={() => { setBed(''); setHold(r); }} />
            <Button size="sm" variant="danger" icon="Trash2" title="Archive" onPress={() => void archive(r._id)} />
          </View>
        </Card>
      ))}
      <Sheet open={add} title="New enquiry" onClose={() => setAdd(false)}>
        <ErrorBanner msg={err} />
        <Field label="Name" value={f.name} onChangeText={(t) => setF({ ...f, name: t })} />
        <Field label="Phone" keyboardType="phone-pad" value={f.phone} onChangeText={(t) => setF({ ...f, phone: t })} />
        <Field label="Notes" value={f.notes} onChangeText={(t) => setF({ ...f, notes: t })} multiline />
        <Button title="Save enquiry" disabled={!f.name || !f.phone} onPress={() => void create()} />
      </Sheet>
      <Sheet open={!!hold} title={`Hold a bed for ${hold?.name || ''}`} onClose={() => setHold(null)}>
        <Select label="Choose an available bed" value={bed} onChange={setBed} options={(beds.data?.items || []).filter((b: any) => b.status === 'available').map((b: any) => ({ value: b._id, label: `${b.floor} · ${b.roomNumber}-${b.label}` }))} />
        <Button variant="spark" title="Hold for 24 hours" disabled={!bed} onPress={() => void doHold()} />
      </Sheet>
    </Screen>
  );
}
