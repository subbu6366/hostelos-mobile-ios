import React, { useState } from 'react';
import { View } from 'react-native';
import { api, errMsg } from '../../api/client';
import { Screen } from '../../components/Screen';
import { Button, Card, Empty, Segmented, SkeletonList, Text, statusBadge } from '../../components/ui';
import { useFetch } from '../../hooks/useFetch';
import { usePermissions } from '../../hooks/usePermissions';
import { useUI } from '../../store/ui';
import { fmtDate } from '../../utils/currency';

export default function Approvals() {
  const { can } = usePermissions();
  const toast = useUI((s) => s.toast);
  const [tab, setTab] = useState<'leaves' | 'visitors'>(can('ops') ? 'leaves' : 'visitors');
  const leaves = useFetch<any>(can('ops') ? '/ops/leaves' : null);
  const vis = useFetch<any>('/ops/visitors');
  const decide = async (path: string, id: string, status: string, reload: () => void) => {
    try { await api.patch(`/ops/${path}/${id}`, { status }); toast(status === 'APPROVED' ? 'Approved' : 'Declined'); reload(); } catch (ex) { toast(errMsg(ex), 'warn'); }
  };
  const Btns = ({ r, path, reload }: any) => r.status === 'PENDING' ? (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      <Button size="sm" icon="Check" title="Approve" onPress={() => void decide(path, r._id, 'APPROVED', reload)} />
      <Button size="sm" variant="ghost" icon="X" title="Decline" onPress={() => void decide(path, r._id, 'REJECTED', reload)} />
    </View>
  ) : null;
  const list = tab === 'leaves' ? leaves : vis;
  const options = [...(can('ops') ? [{ value: 'leaves', label: 'Leaves' }] : []), { value: 'visitors', label: 'Visitors' }] as { value: 'leaves' | 'visitors'; label: string }[];

  return (
    <Screen title="Leaves & visitors" sub="Approve requests from residents. Approved visitors get a scannable pass." onRefresh={list.reload} refreshing={list.refreshing}>
      <Segmented options={options} value={tab} onChange={setTab} />
      {list.loading ? <SkeletonList count={3} /> : !(list.data?.items || []).length ? <Empty text={tab === 'leaves' ? 'No leave requests.' : 'No visitor requests.'} /> : (list.data.items as any[]).map((r) => (
        <Card key={r._id} style={{ gap: 10 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
            <View style={{ flex: 1 }}>
              {tab === 'leaves' ? (
                <>
                  <Text variant="body" weight="bold">{r.residentName}</Text>
                  <Text variant="small" tone="muted">{fmtDate(r.fromDate)} → {fmtDate(r.toDate)}</Text>
                  <Text variant="small" tone="muted">{r.reason || '—'}</Text>
                </>
              ) : (
                <>
                  <Text variant="body" weight="bold">{r.visitorName}</Text>
                  <Text variant="small" tone="muted">{r.purpose || '—'} · expected {fmtDate(r.expectedAt)}</Text>
                </>
              )}
            </View>
            {statusBadge(r.status)}
          </View>
          <Btns r={r} path={tab} reload={list.reload} />
        </Card>
      ))}
    </Screen>
  );
}
