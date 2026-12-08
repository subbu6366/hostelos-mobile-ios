import React from 'react';
import { View } from 'react-native';
import { Button, Card, Icon, Sheet, Text } from './ui';
import { inr } from '../utils/currency';
import { colors } from '../theme';

export type Plan = { id: 'BASIC' | 'PREMIUM'; name: string; pricePaise: number; features: string[] };

/** Side-by-side Basic vs Premium. Prices come from the DB (GET /platform/public/plans). */
export function PlanComparison({ open, plans, busy, onChoose, onClose }: { open: boolean; plans: Plan[]; busy: boolean; onChoose: (plan: Plan['id']) => void; onClose: () => void }) {
  return (
    <Sheet open={open} title="Choose your plan" onClose={onClose}>
      <Text variant="small" tone="muted">Billed monthly per property. Your first month is paid now.</Text>
      <View style={{ flexDirection: 'row', gap: 10, alignItems: 'stretch' }}>
        {plans.map((plan) => (
          <Card key={plan.id} style={{ flex: 1, gap: 8, borderWidth: plan.id === 'PREMIUM' ? 2 : 0, borderColor: colors.brand[600] }}>
            <Text variant="body" weight="bold">{plan.name}</Text>
            <Text variant="h2">{inr(plan.pricePaise)}<Text variant="small" tone="muted"> /mo</Text></Text>
            <View style={{ gap: 6, flex: 1 }}>
              {plan.features.map((f) => (
                <View key={f} style={{ flexDirection: 'row', gap: 4, alignItems: 'flex-start' }}>
                  <Icon name="Check" size={14} color={colors.brand[700]} />
                  <Text variant="small" style={{ flex: 1 }}>{f}</Text>
                </View>
              ))}
            </View>
          </Card>
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {plans.map((plan) => (
          <View key={plan.id} style={{ flex: 1 }}>
            <Button title={`Pay ${inr(plan.pricePaise)}`} variant={plan.id === 'PREMIUM' ? 'primary' : 'ghost'} loading={busy} disabled={busy} onPress={() => onChoose(plan.id)} />
          </View>
        ))}
      </View>
    </Sheet>
  );
}
