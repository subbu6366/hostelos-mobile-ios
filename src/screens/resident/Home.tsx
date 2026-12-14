import { Image } from 'react-native';
import { imageSource } from '../../utils/files';
import React, { useState } from 'react';
import { Share, View } from 'react-native';
import { Pressable } from 'react-native';
import { api } from '../../api/client';
import { Button, Card, Empty, Icon, IconTile, LoadError, Sheet, SkeletonList, Text, statusBadge } from '../../components/ui';
import { ExportButtons } from '../../components/ExportButtons';
import { DateRangeFilter } from '../../components/DateRangeFilter';
import { ResidentProfileView } from '../../components/ResidentProfileView';
import { exportRange, invoiceInRange, useDateRange } from '../../utils/dateRange';
import { Avatar } from '../../components/ui';
import { Screen } from '../../components/Screen';
import { useFetch } from '../../hooks/useFetch';
import { useBranding } from '../../hooks/useBranding';
import { BannerCarousel } from '../../components/BannerCarousel';
import { useResidentPay } from '../../payments/useResidentPay';
import { colors } from '../../theme';
import { fmtDate, inr } from '../../utils/currency';
import { APP_NAME } from '../../brand';

export default function ResidentHome() {
  const { data, loading, error, refreshing, reload } = useFetch<any>('/me/summary');
  const brand = useBranding(); // same hostel pictures the owner sets for the dashboard
  const { pay, busy } = useResidentPay(reload);
  const [agr, setAgr] = useState(false);
  const [details, setDetails] = useState(false);
  const profile = useFetch<any>(details ? '/me/profile' : null);
  // students can always pick their own range (default: everything)
  const dr = useDateRange('all', true);
  const [photoBroken, setPhotoBroken] = useState(false);
  React.useEffect(() => { setPhotoBroken(false); }, [data?.photoData, data?.photoUrl]);

  if (loading || !data) {
    return <Screen bar="resident"><SkeletonList count={3} height={120} />{!!error && <LoadError msg={error} onRetry={reload} />}</Screen>;
  }
  const all: any[] = data.invoices;
  const shown = all.filter((i) => invoiceInRange(i, dr.bounds));
  const open = data.invoices.filter((i: any) => ['ISSUED', 'PARTIAL'].includes(i.status));
  return (
    <Screen bar="resident" onRefresh={reload} refreshing={refreshing}>
      {!!brand.name && <BannerCarousel key={brand.propertyId} images={brand.images} name={brand.name} sub={brand.organizationName || 'Your hostel'} />}
      <Pressable onPress={() => setDetails(true)} accessibilityRole="button" accessibilityLabel="Open your details" style={({ pressed }) => ({ backgroundColor: colors.brand[200], borderRadius: 28, padding: 22, overflow: 'hidden', opacity: pressed ? 0.94 : 1 })}>
        <View style={{ position: 'absolute', right: -40, top: -40, width: 160, height: 160, borderRadius: 80, backgroundColor: 'rgba(255,255,255,0.55)' }} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          {(data.photoData || data.photoUrl) && !photoBroken ? <Image source={imageSource({ data: data.photoData, url: data.photoUrl })!} onError={() => setPhotoBroken(true)} style={{ width: 52, height: 52, borderRadius: 26, borderWidth: 2, borderColor: colors.white, backgroundColor: colors.white }} /> : <Avatar name={data.name} size={52} />}
          <Text variant="body" tone="brand">Hi {data.name.split(' ')[0]}</Text>
        </View>
        <Text variant="display" style={{ marginTop: 4 }}>{data.duePaise ? inr(data.duePaise) : 'All paid'}</Text>
        <Text variant="small" tone="brand" style={{ marginTop: 4 }}>{data.duePaise ? 'due across your open invoices' : 'Nothing due right now. Thank you!'}</Text>
        {!!open.length && <Button variant="spark" icon="CreditCard" style={{ marginTop: 18, alignSelf: 'flex-start' }} loading={busy} title={busy ? 'Opening…' : `Pay ${inr(data.duePaise)}`} onPress={() => void pay(open.map((i: any) => i._id))} />}
      </Pressable>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Card style={{ flex: 1, gap: 4 }}>
          <IconTile icon="BedDouble" />
          <Text variant="small" tone="muted" style={{ marginTop: 8 }}>Your bed</Text>
          <Text variant="h2">{data.bed ? `${data.bed.roomNumber}-${data.bed.label}` : 'Not assigned'}</Text>
          {data.bed && <Text variant="small" tone="muted">{data.bed.floor} floor</Text>}
        </Card>
        <Card style={{ flex: 1, gap: 4 }} onPress={() => setAgr(true)} disabled={!data.agreement}>
          <IconTile icon="FileText" tone="spark" />
          <Text variant="small" tone="muted" style={{ marginTop: 8 }}>Agreement</Text>
          <Text variant="h2">{data.agreement ? `Version ${data.agreement.version}` : '—'}</Text>
          <Text variant="small" tone="muted">Tap to read</Text>
        </Card>
      </View>
      <View style={{ gap: 10 }}>
        <Text variant="h3">Invoices</Text>
        {!!all.length && <ExportButtons request={async (format) => (await api.post('/me/invoices/export-link', { format, ...exportRange(dr.bounds) })).data.url} />}
        {!!all.length && <DateRangeFilter value={dr.range} onChange={dr.setRange} canPick defaultPreset={dr.defaultPreset} shown={shown.length} total={all.length} />}
        <Card style={{ gap: 4 }}>
          {!all.length ? <Text variant="small" tone="muted" style={{ textAlign: 'center', paddingVertical: 20 }}>Invoices appear here each month.</Text> : !shown.length ? <Text variant="small" tone="muted" style={{ textAlign: 'center', paddingVertical: 20 }}>No invoices in this date range.</Text> : shown.map((i: any, idx: number) => (
            <View key={i._id} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, paddingVertical: 12, borderTopWidth: idx ? 1 : 0, borderTopColor: colors.slate[100] }}>
              <View style={{ flex: 1 }}>
                <Text variant="body" weight="semibold">{i.lines[0]?.description}</Text>
                <Text variant="tiny" tone="muted">Due {fmtDate(i.dueDate)}</Text>
              </View>
              <Text variant="body" weight="semibold">{inr(i.totalPaise)}</Text>
              {i.status === 'PAID' ? <Icon name="CircleCheck" size={20} color={colors.brand[600]} /> : statusBadge(i.status)}
            </View>
          ))}
        </Card>
      </View>
      <Sheet open={details} title="Your details" onClose={() => setDetails(false)}>
        {profile.loading && !profile.data ? <SkeletonList count={2} height={90} /> : profile.data ? <ResidentProfileView p={profile.data} /> : <Text variant="small" tone="muted" style={{ textAlign: 'center', paddingVertical: 18 }}>{profile.error || 'Could not load your details.'}</Text>}
      </Sheet>
      <Sheet open={agr} title="Your agreement" onClose={() => setAgr(false)}>
        <View style={{ backgroundColor: colors.slate[50], borderRadius: 16, padding: 14 }}><Text variant="small" selectable>{data.agreement?.snapshot}</Text></View>
        <Button title="Share / save a copy" icon="Share2" variant="ghost" onPress={() => void Share.share({ message: data.agreement?.snapshot || '', title: `${APP_NAME} agreement` })} />
      </Sheet>
    </Screen>
  );
}
