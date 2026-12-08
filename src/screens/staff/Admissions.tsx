import React, { useMemo, useState } from 'react';
import { Share, View } from 'react-native';
import { api, errMsg, issueMsg } from '../../api/client';
import { Screen } from '../../components/Screen';
import { Button, Card, Empty, ErrorBanner, Field, KV, LoadError, Select, Sheet, SkeletonList, Text, statusBadge } from '../../components/ui';
import { useFetch } from '../../hooks/useFetch';
import { usePermissions } from '../../hooks/usePermissions';
import { useUI } from '../../store/ui';
import { colors } from '../../theme';
import { fmtDate, inr, toPaise } from '../../utils/currency';
import { DocGallery, DocPicker } from '../../components/ResidentDocs';
import { uploadAllDocs } from '../../api/upload';
import { PendingDocs, StoredDoc, StoredPhoto, emptyDocs } from '../../utils/files';
import { DateRangeFilter } from '../../components/DateRangeFilter';
import { useAuth } from '../../store/auth';
import { inRange, useDateRange } from '../../utils/dateRange';

export default function Admissions() {
  const { can } = usePermissions();
  const toast = useUI((s) => s.toast);
  const { data, loading, error, refreshing, reload } = useFetch<any>('/admissions');
  // Normally everyone is shown; the organization owner can narrow to a date range (by joining / admission date).
  const dr = useDateRange('all', useAuth((s) => s.user?.role) === 'OWNER');
  const allAdmissions: any[] = data?.items || [];
  const admissions = useMemo(() => allAdmissions.filter((r) => inRange(r.joinedOn || r.createdAt, dr.bounds)), [allAdmissions, dr.bounds]);
  const beds = useFetch<any>(can('admissions') ? '/inventory/beds' : null);
  const [add, setAdd] = useState(false);
  const [agr, setAgr] = useState<any>(null);
  const [err, setErr] = useState('');
  const [edit, setEdit] = useState<any>(null);
  const [editErr, setEditErr] = useState('');
  const [editF, setEditF] = useState({ name: '', phone: '', email: '', bed_id: '' });
  const [f, setF] = useState({ bed_id: '', name: '', phone: '', email: '', password: '', rent: '6500', deposit: '13000' });
  const [docs, setDocs] = useState<PendingDocs>(emptyDocs());
  const [editDocs, setEditDocs] = useState<PendingDocs>(emptyDocs());
  const [saving, setSaving] = useState(false);
  const [stored, setStored] = useState<{ residentId: string; photoUrl: string | null; photoPath?: string | null; photoData?: string | null; documents: StoredDoc[] } | null>(null);
  const storedPhoto: StoredPhoto | null = stored ? { data: stored.photoData, path: stored.photoPath, url: stored.photoUrl } : null;
  const uploadNote = (failed: number, reason: string) => `${failed} file${failed > 1 ? 's' : ''} could not be uploaded${reason ? ` (${reason})` : ''}.`;
  const loadStored = async (admissionId: string) => {
    try { const r = await api.get(`/admissions/${admissionId}/documents`); setStored(r.data); } catch { setStored(null); }
  };

  const create = async () => {
    setErr('');
    setSaving(true);
    try {
      const created = await api.post('/admissions', { bed_id: f.bed_id, name: f.name, phone: f.phone, email: f.email || undefined, password: f.password || undefined, rentPaise: toPaise(f.rent), depositPaise: toPaise(f.deposit) });
      const { failed, reason } = await uploadAllDocs(created.data.resident_id, docs);
      toast(failed ? `Admission created, but ${uploadNote(failed, reason)} Open Edit to add ${failed > 1 ? 'them' : 'it'} again.` : 'Admission created. Bed reserved until check-in.', failed ? 'warn' : undefined);
      setAdd(false); setDocs(emptyDocs()); reload(); beds.reload();
    } catch (ex) { setErr(issueMsg(ex)); }
    finally { setSaving(false); }
  };
  const saveNewDocs = async () => {
    if (!edit || !stored) return;
    setSaving(true);
    const { failed, reason } = await uploadAllDocs(stored.residentId, editDocs);
    setSaving(false);
    if (failed) setEditErr(uploadNote(failed, reason));
    toast(failed ? uploadNote(failed, reason) : 'Documents saved', failed ? 'warn' : undefined);
    setEditDocs(emptyDocs()); void loadStored(edit._id);
  };
  const deleteDoc = async (d: StoredDoc) => {
    if (!stored) return;
    try { await api.delete(`/files/kyc/${stored.residentId}/${d.key}`); toast('File deleted'); void loadStored(edit._id); }
    catch (ex) { toast(errMsg(ex), 'warn'); }
  };
  const openEdit = (row: any) => { setEdit(row); setEditErr(''); setEditDocs(emptyDocs()); setStored(null); void loadStored(row._id); setEditF({ name: row.resident?.name || '', phone: row.resident?.phone || '', email: row.resident?.email || '', bed_id: row.bed_id || '' }); };
  const saveEdit = async () => {
    if (!edit) return;
    setEditErr('');
    try {
      await api.patch(`/admissions/${edit._id}`, { name: editF.name, phone: editF.phone, email: editF.email || undefined, bed_id: editF.bed_id || undefined });
      toast('Resident details updated'); setEdit(null); reload(); beds.reload();
    } catch (ex: any) { setEditErr(ex?.response?.data?.error || errMsg(ex)); }
  };
  const checkIn = async (id: string) => { try { await api.post(`/admissions/${id}/check-in`); toast('Checked in. Bed is now occupied.'); reload(); } catch (ex) { toast(errMsg(ex), 'warn'); } };
  const showAgr = async (id: string) => { try { const r = await api.get(`/admissions/${id}/agreement`); setAgr(r.data); } catch (ex) { toast(errMsg(ex), 'warn'); } };

  const freeBeds = (beds.data?.items || []).filter((b: any) => ['available', 'reserved'].includes(b.status));
  return (
    <Screen title="Admissions" sub="Allocate a bed, then confirm physical check-in at the gate." onRefresh={reload} refreshing={refreshing} action={can('admissions') ? <Button icon="Plus" title="New admission" onPress={() => { setErr(''); setAdd(true); }} /> : undefined}>
      <DateRangeFilter value={dr.range} onChange={dr.setRange} canPick={dr.canPick} defaultPreset={dr.defaultPreset} shown={admissions.length} total={allAdmissions.length} />
      {loading ? <SkeletonList /> : error ? <LoadError msg={error} onRetry={reload} /> : !admissions.length ? <Empty text={allAdmissions.length ? 'No admissions in this date range.' : 'No admissions yet.'} /> : admissions.map((r) => (
        <Card key={r._id} style={{ gap: 10 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
            <View style={{ flex: 1 }}>
              <Text variant="body" weight="bold">{r.resident?.name}</Text>
              <Text variant="small" tone="muted">Bed {r.bed ? `${r.bed.roomNumber}-${r.bed.label}` : '—'} · {inr(r.rentPaise)} · since {fmtDate(r.joinedOn || r.createdAt)}</Text>
            </View>
            {statusBadge(r.status)}
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <Button size="sm" variant="ghost" title="Edit" onPress={() => openEdit(r)} />
            <Button size="sm" variant="ghost" icon="FileText" title="Agreement" onPress={() => void showAgr(r._id)} />
            {r.status === 'PENDING_CHECKIN' && can('checkin') && <Button size="sm" variant="spark" icon="LogIn" title="Check in" onPress={() => void checkIn(r._id)} />}
          </View>
        </Card>
      ))}

      <Sheet open={add} title="New admission" onClose={() => setAdd(false)}>
        <Select label="Bed" value={f.bed_id} onChange={(v) => setF({ ...f, bed_id: v })} placeholder="Select an available bed…" options={freeBeds.map((b: any) => ({ value: b._id, label: `${b.floor} · ${b.roomNumber}-${b.label} (${b.status})` }))} />
        <Field label="Resident name" value={f.name} onChangeText={(t) => setF({ ...f, name: t })} />
        <Field label="Phone" keyboardType="phone-pad" value={f.phone} onChangeText={(t) => setF({ ...f, phone: t })} />
        <Field label="Email (for portal)" keyboardType="email-address" autoCapitalize="none" value={f.email} onChangeText={(t) => setF({ ...f, email: t })} />
        <Field label="Portal password (optional)" secure autoCapitalize="none" placeholder="Leave blank to use default password" value={f.password} onChangeText={(t) => setF({ ...f, password: t })} hint="The default is Hostel@1234!" />
        <Field label="Rent (₹/month)" keyboardType="number-pad" value={f.rent} onChangeText={(t) => setF({ ...f, rent: t.replace(/\D/g, '') })} />
        <Field label="Deposit (₹)" keyboardType="number-pad" value={f.deposit} onChangeText={(t) => setF({ ...f, deposit: t.replace(/\D/g, '') })} />
        <DocPicker value={docs} onChange={setDocs} />
        <ErrorBanner msg={err} />
        <Button title="Create admission" loading={saving} disabled={!f.bed_id || !f.name || !f.phone} onPress={() => void create()} />
      </Sheet>

      <Sheet open={!!edit} title="Edit resident / admission" onClose={() => setEdit(null)}>
        {edit && (
          <>
            <Field label="Resident name" value={editF.name} onChangeText={(t) => setEditF({ ...editF, name: t })} />
            <Field label="Phone" keyboardType="phone-pad" value={editF.phone} onChangeText={(t) => setEditF({ ...editF, phone: t })} />
            <Field label="Email" keyboardType="email-address" autoCapitalize="none" value={editF.email} onChangeText={(t) => setEditF({ ...editF, email: t })} />
            <Select label="Room / bed" value={editF.bed_id} onChange={(v) => setEditF({ ...editF, bed_id: v })} options={[
              { value: edit.bed_id, label: `Keep current: ${edit.bed ? `${edit.bed.roomNumber}-${edit.bed.label}` : 'Current bed'}` },
              ...(beds.data?.items || []).filter((b: any) => b.status === 'available' && b._id !== edit.bed_id).map((b: any) => ({ value: b._id, label: `${b.floor} · ${b.roomNumber}-${b.label}` })),
            ]} />
            <ErrorBanner msg={editErr} />
            <Button title="Save changes" disabled={!editF.name || !editF.phone} onPress={() => void saveEdit()} />
            <Text variant="h3" style={{ marginTop: 8 }}>Photo & documents</Text>
            {stored ? <DocGallery photo={storedPhoto} documents={stored.documents} onDelete={can('admissions') ? (d) => void deleteDoc(d) : undefined} /> : <Text variant="small" tone="muted">Loading…</Text>}
            {can('admissions') && stored && (
              <>
                <DocPicker value={editDocs} onChange={setEditDocs} />
                <Button variant="ghost" title="Upload selected files" loading={saving} disabled={!editDocs.photo && !editDocs.aadhaar.length && !editDocs.extras.length} onPress={() => void saveNewDocs()} />
              </>
            )}
          </>
        )}
      </Sheet>

      <Sheet open={!!agr} title={`Agreement v${agr?.version}`} onClose={() => setAgr(null)}>
        <View style={{ backgroundColor: colors.slate[50], borderRadius: 16, padding: 14 }}><Text variant="small" selectable>{agr?.snapshot}</Text></View>
        <Button variant="ghost" icon="Share2" title="Share / print" onPress={() => void Share.share({ message: agr?.snapshot || '', title: `Agreement v${agr?.version}` })} />
      </Sheet>
    </Screen>
  );
}
