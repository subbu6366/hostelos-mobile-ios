import React from 'react';
import { View } from 'react-native';
import { PlatformPage } from '../../components/PlatformPage';
import { Button, Card, Icon, IconTile, Text } from '../../components/ui';
import { usePlatformAdmin } from '../../store/platformAdmin';
import { usePlatformData } from '../../store/platformData';
import { colors } from '../../theme';

export default function PlatformMoreScreen({ navigation }: any) {
  const email = usePlatformAdmin((s) => s.email);
  const signOut = usePlatformData((s) => s.signOut);
  const items = [
    { icon: 'IndianRupee', title: 'Payments', desc: 'Payment ledger', to: 'PlatformPayments' },
    { icon: 'Settings2', title: 'Pricing', desc: 'Monthly price per property', to: 'PlatformPricing' },
  ];
  return (
    <PlatformPage title="More" sub={email ? `Signed in as ${email}` : undefined}>
      <View style={{ gap: 10 }}>
        {items.map((n) => (
          <Card key={n.to} onPress={() => navigation.navigate(n.to)} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <IconTile icon={n.icon} />
            <View style={{ flex: 1 }}><Text variant="body" weight="bold">{n.title}</Text><Text variant="small" tone="muted">{n.desc}</Text></View>
            <Icon name="ChevronRight" size={18} color={colors.slate[400]} />
          </Card>
        ))}
      </View>
      <Button variant="danger" icon="LogOut" title="Sign out" onPress={() => void signOut()} />
    </PlatformPage>
  );
}
