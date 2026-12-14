import React, { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { api, errMsg } from '../api/client';
import { CheckoutDismissed, openCheckout } from '../payments/razorpay';
import { syncAfterCheckout } from '../payments/sync';
import { useAuth } from '../store/auth';
import { useUI } from '../store/ui';
import { useUpgrade } from '../store/upgrade';
import { colors } from '../theme';
import { inr } from '../utils/currency';
import { FEATURE_LABEL } from '../utils/rbac';
import { Button, ErrorBanner, Icon, Sheet, Skeleton, Text } from './ui';
import { APP_NAME } from '../brand';

type PlanInfo = { plan: 'BASIC' | 'PREMIUM'; features: Record<string, boolean>; canUpgrade: boolean; upgrade: { basicPricePaise: number; premiumPricePaise: number; perPropertyPaise: number; propertyCount: number; totalPaise: number } };

/** Mounted once (RootNavigator). Opened by a locked menu item, a 403 PLAN_UPGRADE_REQUIRED, or any Upgrade button. */
export function UpgradeSheet() {
  const { open, feature, show, hide } = useUpgrade();
  const toast = useUI((s) => s.toast);
  const setPlan = useAuth((s) => s.setPlan);
  const [info, setInfo] = useState<PlanInfo | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const finished = useRef(false);

  const load = async () => {
    const { data } = await api.get<PlanInfo>('/platform/owner/plan'); // also settles a payment whose callback never arrived
    setInfo(data); setPlan(data.plan, data.features);
    return data;
  };
  useEffect(() => {
    if (!open) return;
    finished.current = false; setError(''); setInfo(null);
    load().then((d) => { if (d.plan === 'PREMIUM') { toast('Your plan is already Premium.'); hide(); } }).catch((e) => setError(errMsg(e)));
  }, [open]);

  const finish = async () => {
    if (finished.current) return;
    finished.current = true;
    try { await load(); } catch { setPlan('PREMIUM', { ai_assistant: true, whatsapp_automation: true, staff_management: true }); }
    toast('Upgraded to Premium. All features are unlocked.');
    hide();
  };

  const pay = async () => {
    setBusy(true); setError('');
    try {
      const { data: o } = await api.post('/platform/owner/plan/upgrade/order', {});
      if (o.upgraded) { await finish(); return; }
      hide(); // only one native modal at a time: the Razorpay sheet takes over
      await new Promise((r) => setTimeout(r, 450)); // let the sheet finish closing (iOS cannot present two modals at once)
      try {
        const resp = await openCheckout({ key: o.keyId, order_id: o.orderId, amount: o.amountPaise, currency: o.currency, description: 'Upgrade to Premium', prefill: { name: o.ownerName, email: o.ownerEmail } });
        const { data } = await api.post('/platform/owner/plan/upgrade/verify', resp);
        if (data.verified) await finish(); else { toast(data.message, 'warn'); show(feature); }
      } catch (e: any) {
        if (e instanceof CheckoutDismissed) {
          show(feature);
          void syncAfterCheckout(async () => { const d = await load(); if (d.plan !== 'PREMIUM') return false; await finish(); return true; });
        } else { toast(e?.response ? errMsg(e) : e?.message || 'Payment could not be completed.', 'warn'); show(feature); }
      }
    } catch (e: any) { setError(e?.response ? errMsg(e) : e?.message || 'Could not start payment.'); }
    finally { setBusy(false); }
  };

  const u = info?.upgrade;
  return (
    <Sheet open={open} title="Upgrade to Premium" onClose={hide}>
      <View style={{ flexDirection: 'row', gap: 12, backgroundColor: colors.spark[100], borderRadius: 16, padding: 14 }}>
        <Icon name={feature ? 'Lock' : 'Crown'} size={22} color={colors.spark[700]} />
        <View style={{ flex: 1 }}>
          <Text variant="body" weight="bold">{feature ? `${FEATURE_LABEL[feature] || 'This feature'} is a Premium feature` : `Unlock everything in ${APP_NAME}`}</Text>
          <Text variant="small" tone="muted">Upgrade any time. You only pay the difference for this billing cycle.</Text>
        </View>
      </View>
      <View style={{ gap: 8 }}>
        {Object.entries(FEATURE_LABEL).map(([k, label]) => (
          <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Icon name="Check" size={16} color={colors.brand[700]} /><Text variant="small" style={{ flex: 1 }}>{label}</Text></View>
        ))}
      </View>
      <ErrorBanner msg={error} />
      {!info && !error && <Skeleton height={96} />}
      {u && info!.canUpgrade && (
        <View style={{ borderWidth: 1, borderColor: colors.slate[200], borderRadius: 16, padding: 14, gap: 4 }}>
          <Text variant="small" tone="muted">Upgrade price</Text>
          <Text variant="small">Premium {inr(u.premiumPricePaise)} − Basic {inr(u.basicPricePaise)} = {inr(u.perPropertyPaise)}{u.propertyCount > 1 ? ` × ${u.propertyCount} properties` : ''}</Text>
          <Text variant="h1">{inr(u.totalPaise)}</Text>
          <Text variant="tiny" tone="muted">Your plan switches to Premium as soon as the payment is confirmed. From the next invoice you are billed at the Premium price.</Text>
        </View>
      )}
      {info && !info.canUpgrade && <Text variant="small" tone="muted">Only your organization owner can upgrade the plan. Ask them to upgrade to Premium.</Text>}
      {info?.canUpgrade && u && <Button icon="Crown" title={busy ? 'Opening secure payment…' : `Upgrade now · ${inr(u.totalPaise)}`} loading={busy} onPress={() => void pay()} />}
      <Button variant="ghost" title="Not now" onPress={hide} />
    </Sheet>
  );
}
