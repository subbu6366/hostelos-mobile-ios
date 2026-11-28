import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { api, errMsg, issueMsg } from '../../api/client';
import { Screen } from '../../components/Screen';
import { Badge, Button, Card, ConfirmSheet, Empty, ErrorBanner, Field, Sheet, SkeletonList, Text, statusBadge } from '../../components/ui';
import { useFetch } from '../../hooks/useFetch';
import { useUI } from '../../store/ui';
import { colors } from '../../theme';
import { ROLE_LABEL } from '../../utils/rbac';

const ROLES = ['ACCOUNTANT', 'WARDEN', 'MANAGER', 'RECEPTIONIST', 'MAINTENANCE'] as const;
const BLURB: Record<string, string> = { ACCOUNTANT: 'Billing, payments, ledger, deposit settlement', WARDEN: 'Check-ins, gate scans, leaves, room clearance, complaints', MANAGER: 'Beds, enquiries, admissions and daily operations', RECEPTIONIST: 'Enquiries and visitors', MAINTENANCE: 'Complaints only' };

export default function Team() {
  const toast = useUI((s) => s.toast);
  const staff = useFetch<any>('/org/staff');
  const props = useFetch<any>('/org/properties');
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ email: '', role: 'ACCOUNTANT', property_ids: [] as string[] });
  const [err, setErr] = useState('');
  const [revoke, setRevoke] = useState<any>(null);

  const invite = async () => {
    setErr('');
    try { const r = await api.post('/org/staff/invitations', { ...f, email: f.email.trim() }); toast(r.data.message); setOpen(false); setF({ email: '', role: 'ACCOUNTANT', property_ids: [] }); staff.reload(); }
    catch (ex) { setErr(issueMsg(ex)); }
  };
  const patch = async (id: string, body: any, msg: string) => { try { await api.patch(`/org/staff/${id}`, body); toast(msg); staff.reload(); } catch (ex) { toast(errMsg(ex), 'warn'); } };
  const toggle = (id: string) => setF((s) => ({ ...s, property_ids: s.property_ids.includes(id) ? s.property_ids.filter((x) => x !== id) : [...s.property_ids, id] }));
  const pname = (id: string) => props.data?.items.find((p: any) => p._id === id)?.name || '…';

  return (
    <Screen title="Team & roles" sub="Invite your accountant and warden, and choose exactly which properties they can open." onRefresh={staff.reload} refreshing={staff.refreshing} action={<Button icon="UserPlus" title="Invite staff" onPress={() => { setErr(''); setOpen(true); }} />}>
      {staff.loading ? <SkeletonList /> : !(staff.data?.items || []).length ? <Empty text="No staff yet. Invite an accountant or warden to share the work." /> : (staff.data.items as any[]).map((r) => (
        <Card key={r._id} style={{ gap: 10 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
            <View style={{ flex: 1 }}>
              <Text variant="body" weight="bold">{r.user?.name}</Text>
              <Text variant="small" tone="muted">{r.user?.email}</Text>
            </View>
            {statusBadge(r.status)}
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <Badge tone="brand" label={ROLE_LABEL[r.role as keyof typeof ROLE_LABEL]} />
            <Text variant="small" tone="muted" style={{ flex: 1 }}>{r.property_ids.map(pname).join(', ')}</Text>
          </View>
          {r.status !== 'REVOKED' && (
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {r.status === 'ACTIVE'
                ? <Button size="sm" variant="ghost" icon="CirclePause" title="Suspend" onPress={() => void patch(r._id, { status: 'SUSPENDED' }, 'Suspended. They’re signed out now.')} />
                : <Button size="sm" icon="CirclePlay" title="Restore" onPress={() => void patch(r._id, { status: 'ACTIVE' }, 'Access restored')} />}
              <Button size="sm" variant="ghost" icon="Ban" title="Remove" onPress={() => setRevoke(r)} />
            </View>
          )}
        </Card>
      ))}
      {!!staff.data?.invites?.length && (
        <View style={{ gap: 8 }}>
          <Text variant="h3">Waiting to accept</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{staff.data.invites.map((i: any) => <Badge key={i._id} tone="spark" label={`${i.email} · ${i.role.toLowerCase()}`} />)}</View>
        </View>
      )}

      <Sheet open={open} title="Invite a team member" onClose={() => setOpen(false)}>
        <ErrorBanner msg={err} />
        <Field label="Email" keyboardType="email-address" autoCapitalize="none" value={f.email} onChangeText={(t) => setF({ ...f, email: t })} />
        <View style={{ gap: 8 }}>
          <Text variant="label">Role</Text>
          {ROLES.map((r) => {
            const on = f.role === r;
            return (
              <Pressable key={r} onPress={() => setF({ ...f, role: r })} style={{ padding: 12, borderRadius: 14, borderWidth: 1, borderColor: on ? colors.brand[700] : colors.slate[200], backgroundColor: on ? colors.brand[700] : colors.white }}>
                <Text variant="body" weight="bold" style={{ color: on ? colors.white : colors.slate[900] }}>{ROLE_LABEL[r]}</Text>
                <Text variant="tiny" style={{ color: on ? colors.brand[100] : colors.slate[500] }}>{BLURB[r]}</Text>
              </Pressable>
            );
          })}
        </View>
        <View style={{ gap: 8 }}>
          <Text variant="label">Properties they can open</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {(props.data?.items || []).map((p: any) => {
              const on = f.property_ids.includes(p._id);
              return (
                <Pressable key={p._id} onPress={() => toggle(p._id)} style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: on ? colors.spark[500] : colors.slate[200], backgroundColor: on ? colors.spark[400] : colors.white }}>
                  <Text variant="label" weight="bold" style={{ color: on ? colors.slate[900] : colors.slate[600] }}>{p.name}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
        <Button title="Send invitation" disabled={!f.property_ids.length || !f.email} onPress={() => void invite()} />
      </Sheet>

      <ConfirmSheet open={!!revoke} title="Remove this team member?" body={`${revoke?.user?.name || 'They'} will lose access immediately and be signed out everywhere.`} confirmLabel="Remove access" onClose={() => setRevoke(null)} onConfirm={async () => { await patch(revoke._id, { status: 'REVOKED' }, 'Access removed'); setRevoke(null); }} />
    </Screen>
  );
}
