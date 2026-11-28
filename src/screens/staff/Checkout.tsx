import React, { useState } from 'react';
import { View } from 'react-native';
import { api, errMsg } from '../../api/client';
import { Screen } from '../../components/Screen';
import { Button, Card, Empty, Field, Icon, Sheet, Skeleton, Text } from '../../components/ui';
import { useFetch } from '../../hooks/useFetch';
import { usePermissions } from '../../hooks/usePermissions';
import { useUI } from '../../store/ui';
import { colors } from '../../theme';
import { inr, toPaise } from '../../utils/currency';

const Step = ({ ok, label }: { ok: boolean; label: string }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
    <Icon name={ok ? 'CircleCheck' : 'Circle'} size={16} color={ok ? colors.brand[700] : colors.slate[400]} />
    <Text variant="small" weight="medium" style={{ color: ok ? colors.brand[700] : colors.slate[400] }}>{label}</Text>
  </View>
);

export default function Checkout() {
  const { can } = usePermissions();
  const toast = useUI((s) => s.toast);
  const { data, loading, refreshing, reload } = useFetch<any>('/admissions?status=ACTIVE');
  const [search, setSearch] = useState('');
  const [fin, setFin] = useState<any>(null);
  const [f, setF] = useState({ ded: '0', ref: '0' });

  const done = (r: any) => { toast(r.data.finalized ? 'Checkout complete. Bed is available again.' : 'Sign-off saved. Waiting for the other side.'); setFin(null); reload(); };
  const signFin = async () => { try { done(await api.post(`/admissions/${fin._id}/checkout/financial`, { deductionPaise: toPaise(f.ded), refundPaise: toPaise(f.ref) })); } catch (ex) { toast(errMsg(ex), 'warn'); } };
  const signPhys = async (id: string) => { try { done(await api.post(`/admissions/${id}/checkout/physical`, {})); } catch (ex) { toast(errMsg(ex), 'warn'); } };
  const admissions = (data?.items || []).filter((a: any) => `${a.resident?.name || ''} ${a.resident?.phone || ''}`.toLowerCase().includes(search.trim().toLowerCase()));

  return (
    <Screen title="Checkout settlement" sub="The bed reopens only after the money and the room are both signed off." onRefresh={reload} refreshing={refreshing}>
      <Field placeholder="Search residents by name or phone…" value={search} onChangeText={setSearch} autoCapitalize="none" />
      {loading ? <Skeleton height={140} /> : !(data?.items || []).length ? <Empty text="No active residents." /> : !admissions.length ? <Empty text="No residents match that search." /> : admissions.map((a: any) => (
        <Card key={a._id} style={{ gap: 12 }}>
          <View>
            <Text variant="h3">{a.resident?.name}</Text>
            <Text variant="small" tone="muted">Bed {a.bed?.roomNumber}-{a.bed?.label} · Deposit {inr(a.depositPaise)}</Text>
          </View>
          <View style={{ gap: 6 }}>
            <Step ok={!!a.checkout?.financial?.at} label="Financial sign-off (Accountant / Owner)" />
            <Step ok={!!a.checkout?.physical?.at} label="Room clearance (Warden / Owner)" />
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {can('checkout_fin') && !a.checkout?.financial?.at && <Button size="sm" title="Settle deposit" onPress={() => { setF({ ded: '0', ref: '0' }); setFin(a); }} />}
            {can('checkout_phys') && !a.checkout?.physical?.at && <Button size="sm" variant="spark" title="Confirm room cleared" onPress={() => void signPhys(a._id)} />}
          </View>
        </Card>
      ))}
      <Sheet open={!!fin} title={`Settle deposit · ${fin?.resident?.name}`} onClose={() => setFin(null)}>
        <Text variant="small" tone="muted">Deposit held: <Text variant="small" weight="bold">{inr(fin?.depositPaise)}</Text>. Checkout is blocked while rent dues are open.</Text>
        <Field label="Deductions for damage (₹)" keyboardType="decimal-pad" value={f.ded} onChangeText={(t) => setF({ ...f, ded: t })} />
        <Field label="Refund to resident (₹)" keyboardType="decimal-pad" value={f.ref} onChangeText={(t) => setF({ ...f, ref: t })} />
        <Button title="Sign off financials" onPress={() => void signFin()} />
      </Sheet>
    </Screen>
  );
}
