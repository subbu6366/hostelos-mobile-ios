import React, { useState } from 'react';
import { View } from 'react-native';
import { issueMsg } from '../../api/client';
import { platformApi } from '../../api/platform';
import { AuthFrame, AuthTitle, LinkText } from '../../components/AuthFrame';
import { Button, ErrorBanner, Field, InfoBanner } from '../../components/ui';
import { CheckoutDismissed, openCheckout } from '../../payments/razorpay';
import { syncAfterCheckout } from '../../payments/sync';
import { checkPassword } from '../../utils/password';
import { Plan, PlanComparison } from '../../components/PlanComparison';

const CONFIRMATION = 'The Super Admin will contact you shortly to collect your credentials from your side. Stay tuned.';

export default function Onboarding({ navigation }: any) {
  const [form, setForm] = useState({ organizationName: '', ownerName: '', ownerEmail: '', phone: '', propertyName: '', address: '', city: '', password: '', confirmPassword: '' });
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [plans, setPlans] = useState<Plan[] | null>(null); // set => plan comparison is open
  const set = (k: keyof typeof form) => (t: string) => setForm({ ...form, [k]: t });

  const submit = async () => {
    setError(''); setMessage('');
    const problem = checkPassword(form.password);
    if (problem) { setError(problem); return; }
    if (form.password !== form.confirmPassword) { setError('The two passwords do not match.'); return; }
    setBusy(true);
    try {
      const { data } = await platformApi.get('/platform/public/plans'); // live DB prices
      setPlans(data.plans);
    } catch (e: any) { setError(e?.response ? issueMsg(e) : e?.message || issueMsg(e)); } finally { setBusy(false); }
  };

  const pay = async (plan: Plan['id']) => {
    setError('');
    setBusy(true);
    let orderId = '';
    try {
      const { confirmPassword: _confirm, ...fields } = form;
      const { data: order } = await platformApi.post('/platform/public/onboarding', { ...fields, plan, phone: form.phone || undefined, address: form.address || undefined, city: form.city || undefined });
      orderId = order.orderId;
      const payment = await openCheckout({ key: order.keyId, order_id: order.orderId, amount: order.amountPaise, currency: order.currency, description: 'First month platform subscription', prefill: { name: order.ownerName, email: order.ownerEmail } });
      try {
        const { data } = await platformApi.post('/platform/public/payments/verify', payment);
        setPlans(null);
        setMessage(data.message || CONFIRMATION);
      } catch (ve: any) {
        setError(ve?.response?.data?.error || 'Payment was received but could not yet be verified. Contact the platform team with your Razorpay payment ID.');
      }
    } catch (e: any) {
      if (e instanceof CheckoutDismissed) {
        if (orderId) void syncAfterCheckout(async () => {
          const { data } = await platformApi.post('/platform/public/payments/sync', { razorpay_order_id: orderId });
          if (data.verified) { setError(''); setPlans(null); setMessage(CONFIRMATION); return true; }
          return false;
        });
      } else setError(e?.response ? issueMsg(e) : e?.message || issueMsg(e));
    } finally { setBusy(false); }
  };

  const ready = form.organizationName && form.ownerName && form.ownerEmail && form.propertyName && form.password && form.confirmPassword;
  return (
    <AuthFrame hero={false}>
      <AuthTitle title="Request organization onboarding" sub="Submit your organization and first property details. Choose your password here; once the platform team approves your request you can sign in with it." />
      <ErrorBanner msg={error} />
      {!!message && <InfoBanner msg={`${message}\n\nYou can sign in once the Super Admin has verified your payment and completed your setup.`} />}
      {!message && (
        <View style={{ gap: 14 }}>
          <Field label="Organization name" value={form.organizationName} onChangeText={set('organizationName')} />
          <Field label="Owner name" value={form.ownerName} onChangeText={set('ownerName')} />
          <Field label="Owner phone" keyboardType="phone-pad" value={form.phone} onChangeText={set('phone')} />
          <Field label="Owner email" keyboardType="email-address" autoCapitalize="none" value={form.ownerEmail} onChangeText={set('ownerEmail')} />
          <Field label="Create password" secure autoCapitalize="none" value={form.password} onChangeText={set('password')} hint="10+ characters with upper, lower, number and symbol." />
          <Field label="Confirm password" secure autoCapitalize="none" value={form.confirmPassword} onChangeText={set('confirmPassword')} />
          <Field label="First property name" value={form.propertyName} onChangeText={set('propertyName')} />
          <Field label="City" value={form.city} onChangeText={set('city')} />
          <Field label="Address" value={form.address} onChangeText={set('address')} />
          <Button title={busy ? 'Loading plans…' : 'Pay — choose your plan'} loading={busy} disabled={!ready} onPress={() => void submit()} />
        </View>
      )}
      <PlanComparison open={!!plans} plans={plans || []} busy={busy} onChoose={(p) => void pay(p)} onClose={() => { if (!busy) setPlans(null); }} />
      <LinkText label="Back to sign in" onPress={() => navigation.navigate('Login')} />
    </AuthFrame>
  );
}
