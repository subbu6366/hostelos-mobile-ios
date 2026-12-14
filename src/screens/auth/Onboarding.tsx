import React, { useRef, useState } from 'react';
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
const CANCELLED_NOTICE = 'Payment cancelled. No onboarding request was submitted to the platform team.';
const PENDING_NOTICE = 'We are still confirming your payment with Razorpay. If money was deducted your request is confirmed automatically; otherwise nothing was submitted.';

// One key per checkout attempt: a double tap, a network retry or "continue payment" replays the same order on the server.
const newKey = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}${Math.random().toString(36).slice(2, 12)}`;

export default function Onboarding({ navigation }: any) {
  const [form, setForm] = useState({ organizationName: '', ownerName: '', ownerEmail: '', phone: '', propertyName: '', address: '', city: '', password: '', confirmPassword: '' });
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [plans, setPlans] = useState<Plan[] | null>(null); // set => plan comparison is open
  const [notice, setNotice] = useState('');
  const attempt = useRef<{ plan: Plan['id']; key: string } | null>(null);
  const paying = useRef(false); // synchronous guard against a double tap
  const set = (k: keyof typeof form) => (t: string) => setForm({ ...form, [k]: t });

  const submit = async () => {
    setError(''); setMessage(''); setNotice('');
    const problem = checkPassword(form.password);
    if (problem) { setError(problem); return; }
    if (form.password !== form.confirmPassword) { setError('The two passwords do not match.'); return; }
    setBusy(true);
    try {
      const { data } = await platformApi.get('/platform/public/plans'); // live DB prices
      setPlans(data.plans);
    } catch (e: any) { setError(e?.response ? issueMsg(e) : e?.message || issueMsg(e)); } finally { setBusy(false); }
  };

  const paid = (text?: string) => { attempt.current = null; setError(''); setNotice(''); setPlans(null); setMessage(text || CONFIRMATION); };

  // Checkout was closed (X / Back / "Yes, exit"). The server confirms a payment that went through, keeps one that is
  // still being confirmed, and otherwise removes the unpaid request so nothing reaches the Super Admin.
  const settleClosedCheckout = async (orderId: string) => {
    try {
      const { data } = await platformApi.post('/platform/public/onboarding/cancel', { razorpay_order_id: orderId });
      if (data.verified) { paid(data.message); return; }
      if (data.cancelled) { attempt.current = null; setPlans(null); setNotice(CANCELLED_NOTICE); return; }
      const confirmed = await syncAfterCheckout(async () => {
        const { data: sync } = await platformApi.post('/platform/public/payments/sync', { razorpay_order_id: orderId });
        if (sync.verified) { paid(); return true; }
        return !!sync.cancelled;
      });
      if (!confirmed) { setPlans(null); setNotice(PENDING_NOTICE); }
    } catch {
      setPlans(null);
      setNotice('We could not reach the server to close this payment. If you were not charged nothing was submitted, and the unfinished request is discarded automatically.');
    }
  };

  const pay = async (plan: Plan['id']) => {
    if (paying.current) return;
    paying.current = true;
    setError(''); setNotice('');
    setBusy(true);
    let orderId = '';
    try {
      if (attempt.current?.plan !== plan) attempt.current = { plan, key: newKey() };
      const { confirmPassword: _confirm, ...fields } = form;
      const { data: order } = await platformApi.post('/platform/public/onboarding', { ...fields, plan, phone: form.phone || undefined, address: form.address || undefined, city: form.city || undefined }, { headers: { 'Idempotency-Key': attempt.current.key } });
      orderId = order.orderId;
      const payment = await openCheckout({ key: order.keyId, order_id: order.orderId, amount: order.amountPaise, currency: order.currency, description: `First month platform subscription (${plan === 'PREMIUM' ? 'Premium' : 'Basic'})`, prefill: { name: order.ownerName, email: order.ownerEmail } });
      try {
        const { data } = await platformApi.post('/platform/public/payments/verify', payment);
        paid(data.message);
      } catch (ve: any) {
        setError(ve?.response?.data?.error || 'Payment was received but could not yet be verified. Contact the platform team with your Razorpay payment ID.');
      }
    } catch (e: any) {
      if (e instanceof CheckoutDismissed) { if (orderId) await settleClosedCheckout(orderId); }
      else setError(e?.response ? issueMsg(e) : e?.message || issueMsg(e));
    } finally { paying.current = false; setBusy(false); }
  };

  const ready = form.organizationName && form.ownerName && form.ownerEmail && form.propertyName && form.password && form.confirmPassword;
  return (
    <AuthFrame hero={false}>
      <AuthTitle title="Request organization onboarding" sub="Submit your organization and first property details. Choose your password here; once the platform team approves your request you can sign in with it." />
      <ErrorBanner msg={error} />
      {!!notice && <InfoBanner msg={notice} />}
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
