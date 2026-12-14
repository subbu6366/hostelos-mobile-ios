import React from 'react';
import { View } from 'react-native';
import { PlatformPage } from '../../components/PlatformPage';
import { Card, Icon, IconTile, SkeletonList, Text } from '../../components/ui';
import { usePlatformData } from '../../store/platformData';
import { colors } from '../../theme';
import { inr2 } from '../../utils/currency';
import { APP_NAME } from '../../brand';

export default function PlatformOverviewScreen({ navigation }: any) {
  const { summary, loaded, requests, propertyRequests, invoices, notes } = usePlatformData();
  const toProvision = requests.filter((r) => r.status === 'PAYMENT_VERIFIED').length;
  const propsToProvision = propertyRequests.filter((r) => r.status === 'PAYMENT_VERIFIED').length;
  const open = invoices.filter((i) => i.status !== 'PAID').length;
  const links: { icon: string; title: string; hint: string; go: () => void }[] = [
    { icon: 'UserPlus', title: 'Requests', hint: `${toProvision} onboarding · ${propsToProvision} property ready to provision`, go: () => navigation.navigate('Requests') },
    { icon: 'FileText', title: 'Invoices', hint: `${open} not fully paid`, go: () => navigation.navigate('Invoices') },
    { icon: 'IndianRupee', title: 'Payments', hint: 'Payment ledger', go: () => navigation.navigate('PlatformPayments') },
  ];
  return (
    <PlatformPage title="Overview" sub={`Everything that needs your attention across ${APP_NAME}.`}>
      {!summary && !loaded ? <SkeletonList count={3} height={80} /> : null}
      {summary && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {([['Organizations', summary.organizations], ['Properties', summary.properties], ['Paid requests to provision', summary.verifiedRequests], ['Invoices due', `${summary.dueInvoices} · ${inr2(summary.duePaise)}`], ['Payments captured', `${summary.capturedPayments} · ${inr2(summary.capturedPaise)}`]] as [string, any][]).map(([l, v]) => (
            <Card key={l} style={{ width: '47.5%', flexGrow: 1, padding: 12 }}>
              <Text variant="tiny" tone="muted" weight="bold">{l.toUpperCase()}</Text>
              <Text variant="h3" style={{ marginTop: 6 }}>{v}</Text>
            </Card>
          ))}
        </View>
      )}
      <View style={{ gap: 10 }}>
        {links.map((l) => (
          <Card key={l.title} onPress={l.go} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <IconTile icon={l.icon} />
            <View style={{ flex: 1 }}><Text variant="body" weight="bold">{l.title}</Text><Text variant="small" tone="muted">{l.hint}</Text></View>
            <Icon name="ChevronRight" size={18} color={colors.slate[400]} />
          </Card>
        ))}
      </View>
      <Card style={{ gap: 8 }}>
        <Text variant="h3">Recent notifications</Text>
        {notes.slice(0, 4).map((n) => (
          <View key={n._id} style={{ padding: 10, borderRadius: 12, backgroundColor: n.readAt ? colors.slate[50] : colors.brand[50] }}>
            <Text variant="small" weight="bold">{n.title}</Text>
            <Text variant="tiny" tone="muted">{n.body}</Text>
          </View>
        ))}
        {!notes.length && <Text variant="small" tone="muted">No platform notifications yet.</Text>}
      </Card>
    </PlatformPage>
  );
}
