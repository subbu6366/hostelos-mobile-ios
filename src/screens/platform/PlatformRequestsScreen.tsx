import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { PlatformPage } from '../../components/PlatformPage';
import { Badge, Button, Card, ConfirmSheet, Empty, Field, PromptSheet, Segmented, Text } from '../../components/ui';
import { usePlatformData } from '../../store/platformData';
import { colors } from '../../theme';
import { fmtDate, inr2 } from '../../utils/currency';

export default function PlatformRequestsScreen({ navigation }: any) {
  const { requests, propertyRequests, busy, provision, provisionProperty } = usePlatformData();
  const [kind, setKind] = useState<'onboarding' | 'property'>('onboarding');

  const empty = (text: string) => <Text variant="small" tone="muted" style={{ padding: 8 }}>{text}</Text>;
  return (
    <PlatformPage title="Requests" sub="Provision only after Razorpay payment is verified.">
      <Segmented value={kind} onChange={setKind} options={[{ value: 'onboarding', label: 'Onboarding' }, { value: 'property', label: 'Property' }]} />
      {kind === 'onboarding' ? (
        <Card style={{ gap: 12 }}>
          <View><Text variant="h3">Onboarding requests</Text><Text variant="small" tone="muted">Provision only after Razorpay payment is verified.</Text></View>
          {requests.map((r) => (
            <View key={r._id} style={{ gap: 6, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.slate[100] }}>
              <Text variant="body" weight="bold">{r.organizationName} · {r.propertyName}</Text>
              <Text variant="small">{r.ownerName} · {r.ownerEmail}</Text>
              <Text variant="tiny" tone="muted">{fmtDate(r.createdAt)} · {inr2(r.amountPaise)} · {r.status.replace(/_/g, ' ')}</Text>
              {r.status === 'PAYMENT_VERIFIED' && <Button size="sm" title="Create organization & property" disabled={busy} onPress={() => void provision(r._id)} style={{ alignSelf: 'flex-start' }} />}
            </View>
          ))}
          {!requests.length && empty('No paid onboarding requests yet. Requests appear here only after the Razorpay payment is verified.')}
        </Card>
      ) : (
        <Card style={{ gap: 12 }}>
          <View><Text variant="h3">Property requests</Text><Text variant="small" tone="muted">Provision only after Razorpay verifies the first month’s payment. The payment is applied to the new property’s current-month invoice.</Text></View>
          {propertyRequests.map((r) => (
            <View key={r._id} style={{ gap: 6, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.slate[100] }}>
              <Text variant="body" weight="bold">{r.propertyName} · {r.organizationName}</Text>
              <Text variant="small">{r.ownerName} · {r.ownerEmail}</Text>
              <Text variant="small" tone="muted">{[r.city, r.address].filter(Boolean).join(' · ') || 'Location not provided'}</Text>
              <Text variant="tiny" tone="muted">{fmtDate(r.createdAt)} · {inr2(r.amountPaise || 0)} · {r.status.replace(/_/g, ' ')}</Text>
              {r.status === 'PAYMENT_VERIFIED' && <Button size="sm" title="Provision property" disabled={busy} onPress={() => void provisionProperty(r._id)} style={{ alignSelf: 'flex-start' }} />}
              {(r.status === 'PENDING_PAYMENT' || r.status === 'PENDING') && <Badge tone="spark" label="Awaiting payment" />}
            </View>
          ))}
          {!propertyRequests.length && empty('No property requests yet.')}
        </Card>
      )}
    </PlatformPage>
  );
}
