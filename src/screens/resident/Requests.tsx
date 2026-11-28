import React, { useState } from 'react';
import { View } from 'react-native';
import { api, errMsg, issueMsg } from '../../api/client';
import { DateField } from '../../components/DateField';
import { QrCode } from '../../components/QrCode';
import { Screen } from '../../components/Screen';
import { Button, Card, ErrorBanner, Field, Select, Segmented, Sheet, SkeletonList, Text, statusBadge } from '../../components/ui';
import { useFetch } from '../../hooks/useFetch';
import { useUI } from '../../store/ui';
import { fmtDate } from '../../utils/currency';

const TABS = [{ value: 'complaints', label: 'Complaint' }, { value: 'leaves', label: 'Leave' }, { value: 'visitors', label: 'Visitor' }] as const;
type Tab = (typeof TABS)[number]['value'];
const opts = (a: string[]) => a.map((x) => ({ value: x, label: x }));

export default function Requests() {
  const toast = useUI((s) => s.toast);
  const [tab, setTab] = useState<Tab>('complaints');
  const list = useFetch<any>(`/me/${tab}`);
  const [f, setF] = useState<any>({});
  const [err, setErr] = useState('');
  const [qr, setQr] = useState('');
  const [busy, setBusy] = useState(false);
  const s = (k: string) => (v: string) => setF({ ...f, [k]: v });

  const submit = async () => {
    setErr(''); setBusy(true);
    const body = tab === 'complaints'
      ? { title: f.title, description: f.description || undefined, category: f.category || 'OTHER', priority: f.priority || 'MEDIUM' }
      : tab === 'leaves'
        ? { fromDate: f.from, toDate: f.to, reason: f.reason || undefined }
        : { visitorName: f.name, phone: f.phone || undefined, purpose: f.purpose || undefined, expectedAt: f.when ? new Date(f.when).toISOString() : undefined };
    try { await api.post(`/me/${tab}`, body); toast('Request sent'); setF({}); void list.reload(); }
    catch (ex) { setErr(issueMsg(ex)); } finally { setBusy(false); }
  };
  const showQr = async (id: string) => { try { const r = await api.get(`/me/visitors/${id}/qr`); setQr(r.data.token); } catch (ex) { toast(errMsg(ex), 'warn'); } };
  const ready = tab === 'complaints' ? !!f.title : tab === 'leaves' ? !!f.from && !!f.to : !!f.name && !!f.when;

  return (
    <Screen bar="resident" title="Requests" onRefresh={list.reload} refreshing={list.refreshing}>
      <Segmented options={TABS as any} value={tab} onChange={(v) => { setTab(v as Tab); setF({}); setErr(''); }} />
      <Card style={{ gap: 14 }}>
        <ErrorBanner msg={err} />
        {tab === 'complaints' && (
          <>
            <Field label="What’s wrong?" value={f.title || ''} onChangeText={s('title')} />
            <Field label="Details" value={f.description || ''} onChangeText={s('description')} multiline />
            <Select label="Category" value={f.category || 'OTHER'} onChange={s('category')} options={opts(['ELECTRICAL', 'PLUMBING', 'FOOD', 'CLEANING', 'INTERNET', 'OTHER'])} />
            <Select label="Urgency" value={f.priority || 'MEDIUM'} onChange={s('priority')} options={opts(['LOW', 'MEDIUM', 'HIGH'])} />
          </>
        )}
        {tab === 'leaves' && (
          <>
            <DateField label="Leaving on" value={f.from || ''} onChange={s('from')} />
            <DateField label="Back on" value={f.to || ''} min={f.from} onChange={s('to')} />
            <Field label="Reason" value={f.reason || ''} onChangeText={s('reason')} />
          </>
        )}
        {tab === 'visitors' && (
          <>
            <Field label="Visitor name" value={f.name || ''} onChangeText={s('name')} />
            <Field label="Phone" keyboardType="phone-pad" value={f.phone || ''} onChangeText={s('phone')} />
            <Field label="Purpose" value={f.purpose || ''} onChangeText={s('purpose')} />
            <DateField label="Visiting on" withTime value={f.when || ''} onChange={s('when')} />
          </>
        )}
        <Button title="Send request" loading={busy} disabled={!ready} onPress={() => void submit()} />
      </Card>
      {list.loading ? <SkeletonList count={3} height={64} /> : (list.data?.items || []).map((r: any) => (
        <Card key={r._id} style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Text variant="body" weight="semibold">{r.title || r.visitorName || `${fmtDate(r.fromDate)} → ${fmtDate(r.toDate)}`}</Text>
              <Text variant="tiny" tone="muted">{fmtDate(r.createdAt)}</Text>
            </View>
            {statusBadge(r.status)}
          </View>
          {tab === 'visitors' && ['APPROVED', 'IN'].includes(r.status) && <Button size="sm" variant="spark" title="Show pass" onPress={() => void showQr(r._id)} style={{ alignSelf: 'flex-start' }} />}
        </Card>
      ))}
      <Sheet open={!!qr} title="Visitor pass" onClose={() => setQr('')}>
        <View style={{ alignItems: 'center', paddingVertical: 10 }}>{!!qr && <QrCode value={qr} size={240} />}</View>
      </Sheet>
    </Screen>
  );
}
