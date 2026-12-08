import React from 'react';
import { View } from 'react-native';
import { useAuth } from '../store/auth';
import { useUpgrade } from '../store/upgrade';
import { colors } from '../theme';
import { Button, Card, Icon, Text } from './ui';

/** Owner-only prompt for Basic organizations (Properties and Account screens); opens the shared Upgrade sheet. */
export function UpgradeBanner() {
  const user = useAuth((s) => s.user); const show = useUpgrade((s) => s.show);
  if (user?.role !== 'OWNER') return null;
  if (user.plan === 'PREMIUM') return <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Icon name="Crown" size={20} color={colors.spark[700]} /><Text variant="small" weight="bold" style={{ flex: 1 }}>You are on the Premium plan. All features are unlocked.</Text></Card>;
  if (user.plan !== 'BASIC') return null;
  return (
    <Card style={{ gap: 10, backgroundColor: colors.spark[100] }}>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Icon name="Crown" size={20} color={colors.spark[700]} />
        <View style={{ flex: 1 }}>
          <Text variant="body" weight="bold">You are on the Basic plan</Text>
          <Text variant="small" tone="muted">Unlock the AI assistant, WhatsApp automation and staff management. Pay only the difference.</Text>
        </View>
      </View>
      <Button icon="Crown" title="Upgrade to Premium" onPress={() => show()} />
    </Card>
  );
}
