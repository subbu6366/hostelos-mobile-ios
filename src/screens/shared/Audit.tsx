import React from 'react';
import { View } from 'react-native';
import { Screen } from '../../components/Screen';
import { Badge, Card, Empty, LoadError, SkeletonList, Text } from '../../components/ui';
import { useFetch } from '../../hooks/useFetch';
import { fmtDateTime } from '../../utils/currency';

export default function Audit() {
  const { data, loading, error, refreshing, reload } = useFetch<any>('/org/audit');
  return (
    <Screen title="Audit log" sub="Security and operational events across your organization. Entries can’t be edited or deleted." onRefresh={reload} refreshing={refreshing}>
      {loading ? <SkeletonList /> : error ? <LoadError msg={error} onRetry={reload} /> : !(data?.items || []).length ? <Empty /> : (data.items as any[]).map((r) => (
        <Card key={r._id} style={{ gap: 6 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <Badge label={r.action.replace(/_/g, ' ').toLowerCase()} tone={r.severity === 'INFO' ? 'mute' : 'spark'} />
            <Text variant="tiny" tone="muted">{r.actorRole || '—'}</Text>
          </View>
          <Text variant="tiny" tone="muted">{fmtDateTime(r.createdAt)} · {r.ip}</Text>
          <Text variant="mono" tone="muted">{r.path}</Text>
        </Card>
      ))}
    </Screen>
  );
}
