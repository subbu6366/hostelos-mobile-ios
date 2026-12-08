import React, { useState } from 'react';
import { View } from 'react-native';
import { api, errMsg, startSession } from '../../api/client';
import { AuthFrame, AuthTitle, LinkText } from '../../components/AuthFrame';
import { Button, Card, ErrorBanner, Field, Text } from '../../components/ui';
import { CheckoutDismissed, openCheckout } from '../../payments/razorpay';
import { syncAfterCheckout } from '../../payments/sync';
import { inr2 } from '../../utils/currency';
import { fmtDate } from '../../utils/currency';
import { colors } from '../../theme';

type RecoveryInvoice = { _id: string; number: string; propertyName: string; amountPaise: number; paidPaise: number; dueDate: string };
type BillingRecovery = { token: string; invoices: RecoveryInvoice[] };
const recoveryHeaders = (token: string) => ({ 'X-Billing-Recovery-Token': token });

export default function Login({ navigation }: any) {
  const [f, setF] = useState({ email: '', password: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [recovery, setRecovery] = useState<BillingRecovery | null>(null);

  const finishLogin = async (data: any) => {
    if (!data?.restored || !data.accessToken || !data.user) return false;
    await startSession(data); // navigation switches automatically once the session exists
    return true;
  };

  const readRecoveryStatus = async (token: string) => {
    const { data } = await api.get('/auth/billing/recovery/status', { headers: recoveryHeaders(token) });
    if (await finishLogin(data)) return true;
    setRecovery((c) => (c ? { ...c, invoices: data.invoices || [] } : c));
    setErr(data.message || 'Payment is still being confirmed.');
    return false;
  };
  const pollRecoveryStatus = async (token: string) => {
    for (let i = 0; i < 10; i += 1) {
      await new Promise<void>((r) => setTimeout(r, 2000));
      if (await readRecoveryStatus(token)) return true;
    }
    return false;
  };

  const submit = async () => {
    setBusy(true); setErr('');
    try {
      const { data } = await api.post('/auth/login', { email: f.email.trim(), password: f.password });
      await startSession(data);
    } catch (ex: any) {
      const data = ex?.response?.data;
      if (data?.code === 'EMAIL_UNVERIFIED') { navigation.navigate('VerifyEmail', { email: f.email.trim() }); }
      else if (data?.code === 'ORGANIZATION_BILLING_SUSPENDED' && data.recoveryToken) {
        setRecovery({ token: data.recoveryToken, invoices: data.invoices || [] });
        setErr(data.error || 'Pay the overdue platform invoices to restore organization access.');
      } else setErr(errMsg(ex));
    } finally { setBusy(false); }
  };

  const payInvoice = async (invoice: RecoveryInvoice) => {
    if (!recovery) return;
    setBusy(true); setErr('');
    try {
      const { data: order } = await api.post(`/auth/billing/recovery/invoices/${invoice._id}/order`, {}, { headers: recoveryHeaders(recovery.token) });
      const response = await openCheckout({ key: order.keyId, order_id: order.orderId, amount: order.amountPaise, currency: order.currency, description: `Platform invoice ${invoice.number}`, prefill: { name: order.ownerName, email: order.ownerEmail } });
      const { data: result } = await api.post('/auth/billing/recovery/payments/verify', response, { headers: recoveryHeaders(recovery.token) });
      if (await finishLogin(result)) return;
      if (result.invoices) setRecovery((c) => (c ? { ...c, invoices: result.invoices } : c));
      if (result.verified === false) {
        setErr(result.message || 'Payment is awaiting confirmation.');
        if (!(await pollRecoveryStatus(recovery.token))) setErr('Payment is being confirmed. Use “Check payment status” in a moment.');
      } else setErr(result.message || 'Payment received. Pay any remaining overdue invoices to restore access.');
    } catch (e: any) {
      if (e instanceof CheckoutDismissed) {
        void syncAfterCheckout(async () => { // payment may have gone through even though checkout was dismissed
          const { data } = await api.get('/auth/billing/recovery/status', { headers: recoveryHeaders(recovery.token) });
          if (await finishLogin(data)) return true;
          setRecovery((c) => (c ? { ...c, invoices: data.invoices || [] } : c));
          return false;
        });
      } else setErr(e?.response ? errMsg(e) : e?.message || errMsg(e));
    } finally { setBusy(false); }
  };

  const checkStatus = async () => {
    if (!recovery) return;
    setBusy(true); setErr('');
    try { await readRecoveryStatus(recovery.token); } catch (e) { setErr(errMsg(e)); } finally { setBusy(false); }
  };

  if (recovery) {
    return (
      <AuthFrame hero={false}>
        <AuthTitle title="Organization suspended" sub="Pay all platform invoices at least 15 days overdue to restore access for your organization." />
        <ErrorBanner msg={err} />
        <View style={{ gap: 12 }}>
          {recovery.invoices.map((inv) => {
            const balance = inv.amountPaise - inv.paidPaise;
            return (
              <Card key={inv._id} style={{ gap: 10 }}>
                <View>
                  <Text variant="body" weight="bold">{inv.number} · {inv.propertyName}</Text>
                  <Text variant="small" tone="muted">Due {fmtDate(inv.dueDate)} · {inr2(balance)} outstanding</Text>
                </View>
                <Button icon="CreditCard" title={busy ? 'Processing…' : `Pay ${inr2(balance)} with Razorpay`} disabled={busy || balance <= 0} onPress={() => void payInvoice(inv)} />
              </Card>
            );
          })}
          {!recovery.invoices.length && <Text variant="small" tone="muted">Checking payment confirmation…</Text>}
        </View>
        <Button title="Check payment status" variant="ghost" disabled={busy} onPress={() => void checkStatus()} />
        <Button title="Back to sign in" variant="ghost" disabled={busy} onPress={() => { setRecovery(null); setErr(''); }} />
      </AuthFrame>
    );
  }

  return (
    <AuthFrame>
      <AuthTitle title="Welcome back" sub="Sign in to your hostel workspace." />
      <ErrorBanner msg={err} />
      <Field label="Email" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" textContentType="emailAddress" value={f.email} onChangeText={(t) => setF({ ...f, email: t })} />
      <Field label="Password" secure autoCapitalize="none" autoComplete="current-password" textContentType="password" value={f.password} onChangeText={(t) => setF({ ...f, password: t })} onSubmitEditing={() => void submit()} returnKeyType="go" />
      <LinkText center={false} label="Forgot password?" onPress={() => navigation.navigate('ForgotPassword')} />
      <Button title={busy ? 'Signing in…' : 'Sign in'} icon="ArrowRight" loading={busy} disabled={!f.email || !f.password} onPress={() => void submit()} />
      <View style={{ gap: 14, marginTop: 4 }}>
        <Text variant="small" tone="muted" style={{ textAlign: 'center' }}>Running a hostel?</Text>
        <LinkText label="Request onboarding" onPress={() => navigation.navigate('Onboarding')} />
        <LinkText label="Have an invite code? Join your team" onPress={() => navigation.navigate('AcceptInvite')} />
        <Text variant="tiny" style={{ textAlign: 'center', color: colors.slate[400] }} onPress={() => navigation.navigate('PlatformAdminLogin')}>Platform admin</Text>
      </View>
    </AuthFrame>
  );
}
