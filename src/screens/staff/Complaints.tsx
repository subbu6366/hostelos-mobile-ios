import React from 'react';
import { View } from 'react-native';
import { api, errMsg } from '../../api/client';
import { Screen } from '../../components/Screen';
import { Card, Empty, LoadError, Select, SkeletonList, Text, statusBadge } from '../../components/ui';
import { useFetch } from '../../hooks/useFetch';
import { useUI } from '../../store/ui';
import { fmtDate } from '../../utils/currency';

export default function Complaints() {
  const toast = useUI((s) => s.toast);
  const { data, loading, error, refreshing, reload } = useFetch<any>('/ops/complaints');
  const set = async (id: string, status: string) => { try { await api.patch(`/ops/complaints/${id}`, { status }); reload(); } catch (ex) { toast(errMsg(ex), 'warn'); } };
  return (
    <Screen title="Complaints & maintenance" sub="Tickets are due by priority: high 24h, medium 3 days, low 7 days." onRefresh={reload} refreshing={refreshing}>
      {loading ? <SkeletonList /> : error ? <LoadError msg={error} onRetry={reload} /> : !(data?.items || []).length ? <Empty text="All quiet. No complaints right now." /> : (data.items as any[]).map((r) => (
        <Card key={r._id} style={{ gap: 10 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
            <View style={{ flex: 1 }}>
              <Text variant="body" weight="bold">{r.title}</Text>
              <Text variant="small" tone="muted">{r.category.toLowerCase()} · due {fmtDate(r.slaDueAt)}</Text>
            </View>
            {statusBadge(r.priority)}
          </View>
          <Select value={r.status} onChange={(v) => void set(r._id, v)} options={[{ value: 'OPEN', label: 'Open' }, { value: 'IN_PROGRESS', label: 'In progress' }, { value: 'RESOLVED', label: 'Resolved' }]} />
        </Card>
      ))}
    </Screen>
  );
}
