import React from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Card, LoadError, Metric, MetricCards, SkeletonList, Skeleton, Text, IconTile } from '../../components/ui';
import { Screen } from '../../components/Screen';
import { useFetch } from '../../hooks/useFetch';
import { usePermissions } from '../../hooks/usePermissions';
import { navFor } from '../../navigation/nav';
import { useAuth } from '../../store/auth';
import { colors } from '../../theme';
import { inr } from '../../utils/currency';
import { BannerCarousel } from '../../components/BannerCarousel';
import { useBranding } from '../../hooks/useBranding';

function Ring({ pct }: { pct: number }) {
  const r = 52; const c = 2 * Math.PI * r;
  return (
    <View style={{ width: 140, height: 140, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={140} height={140} viewBox="0 0 140 140" style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle cx="70" cy="70" r={r} stroke={colors.spark[200]} strokeWidth={16} fill="none" />
        <Circle cx="70" cy="70" r={r} stroke={colors.brand[500]} strokeWidth={16} fill="none" strokeDasharray={`${(pct / 100) * c} ${c}`} strokeLinecap="butt" />
      </Svg>
      <Text variant="h1" style={{ fontSize: 30 }}>{pct}%</Text>
    </View>
  );
}

export default function Dashboard({ navigation }: any) {
  const { can } = usePermissions();
  const user = useAuth((s) => s.user);
  const brand = useBranding();
  const { data, loading, error, refreshing, reload } = useFetch<any>('/ops/dashboard');
  const bill = useFetch<any>(can('billing') ? '/billing/summary' : null);
  const refresh = () => { reload(); bill.reload(); };

  if (error && !data) return <Screen><LoadError msg={error} onRetry={reload} /></Screen>;
  if (loading || !data) return <Screen><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>{[0, 1, 2, 3].map((i) => <Skeleton key={i} height={112} style={{ width: '47.5%', flexGrow: 1 }} />)}</View></Screen>;

  const b = data.beds || {};
  const total = (Object.values(b) as number[]).reduce((a, n) => a + n, 0);
  const occ = b.occupied || 0;
  const pct = total ? Math.round((occ / total) * 100) : 0;
  const m: Metric[] = [
    { label: 'Occupancy', value: `${pct}%`, hint: `${occ} of ${total} beds`, icon: 'BedDouble' },
    { label: 'Free beds', value: b.available || 0, hint: `${b.reserved || 0} on hold`, icon: 'Users', tone: 'spark' },
  ];
  if (data.openComplaints !== undefined) m.push({ label: 'Open complaints', value: data.openComplaints, icon: 'Wrench', tone: 'spark' });
  if (data.pendingLeaves !== undefined) m.push({ label: 'Leaves to approve', value: data.pendingLeaves, hint: `${data.visitorsInside} visitors inside`, icon: 'Clock' });
  if (bill.data) m.push({ label: 'Outstanding dues', value: inr(bill.data.duePaise), hint: `${bill.data.openInvoices} open invoices`, icon: 'IndianRupee', tone: 'spark' }, { label: 'Collected this month', value: inr(bill.data.collectedThisMonthPaise), icon: 'DoorOpen' });

  const quick = navFor(user?.role).slice(0, 6);
  return (
    <Screen title={`Good to see you, ${user?.name.split(' ')[0]}`} sub="Here’s how this property is doing right now." onRefresh={refresh} refreshing={refreshing}>
      {!!brand.name && <BannerCarousel key={brand.propertyId} images={brand.images} name={brand.name} sub={brand.organizationName || 'Your hostel'} />}
      <MetricCards items={m} />
      <Card style={{ alignItems: 'center', gap: 14 }}>
        <Ring pct={pct} />
        <Text variant="h3">Occupancy at a glance</Text>
        <Text variant="small" tone="muted" style={{ textAlign: 'center' }}>Indigo is occupied, amber is room still to fill. Hold a bed for an enquiry from Enquiries and it stays reserved until the hold expires.</Text>
      </Card>
      {quick.length > 0 && (
        <View style={{ gap: 10 }}>
          <Text variant="h3">Quick actions</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {quick.map((n) => (
              <Pressable key={n.screen} onPress={() => navigation.navigate(n.screen)} style={{ width: '31.5%', flexGrow: 1 }}>
                <Card style={{ alignItems: 'center', gap: 8, padding: 12 }}>
                  <IconTile icon={n.icon} size={40} />
                  <Text variant="tiny" weight="bold" style={{ textAlign: 'center' }} numberOfLines={2}>{n.label}</Text>
                </Card>
              </Pressable>
            ))}
          </View>
        </View>
      )}
    </Screen>
  );
}
