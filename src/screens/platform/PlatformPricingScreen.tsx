import React, { useEffect, useState } from 'react';
import { PlatformPage } from '../../components/PlatformPage';
import { Button, Card, Field, Text } from '../../components/ui';
import { usePlatformData } from '../../store/platformData';
import { toPaise } from '../../utils/currency';

type Key = 'basicPricePaise' | 'premiumPricePaise';

function PlanPriceCard({ title, saved, busy, onSave }: { title: string; saved: number; busy: boolean; onSave: (paise: number) => void }) {
  const [value, setValue] = useState((saved / 100).toFixed(2));
  useEffect(() => { setValue((saved / 100).toFixed(2)); }, [saved]);
  const next = toPaise(value);
  const changed = Number.isFinite(next) && next >= 1 && next !== saved; // disabled until the value changes
  return (
    <Card style={{ gap: 12 }}>
      <Text variant="h2">{title}</Text>
      <Text variant="small" tone="muted">Monthly charge per active property. Existing invoices keep their issued amount.</Text>
      <Field label="INR per property / month" keyboardType="decimal-pad" value={value} onChangeText={setValue} />
      <Button title="Save Price" disabled={busy || !changed} onPress={() => onSave(next)} />
    </Card>
  );
}

export default function PlatformPricingScreen() {
  const { prices, busy, savePlanPrice } = usePlatformData();
  return (
    <PlatformPage title="Pricing" sub="Set the monthly price of each plan." back>
      {prices && <>
        <PlanPriceCard title="Basic Plan" saved={prices.basicPricePaise} busy={busy} onSave={(p) => void savePlanPrice('basicPricePaise', p)} />
        <PlanPriceCard title="Premium Plan" saved={prices.premiumPricePaise} busy={busy} onSave={(p) => void savePlanPrice('premiumPricePaise', p)} />
      </>}
    </PlatformPage>
  );
}
