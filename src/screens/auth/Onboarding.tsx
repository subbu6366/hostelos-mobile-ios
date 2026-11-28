import React, { useState } from 'react';
import { View } from 'react-native';
import { issueMsg } from '../../api/client';
import { platformApi } from '../../api/platform';
import { AuthFrame, AuthTitle, LinkText } from '../../components/AuthFrame';
import { Button, ErrorBanner, Field, InfoBanner } from '../../components/ui';
import { CheckoutDismissed, openCheckout } from '../../payments/razorpay';

export default function Onboarding({ navigation }: any) {
  const [form, setForm] = useState({ organizationName: '', ownerName: '', ownerEmail: '', phone: '', propertyName: '', address: '', city: '' });
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof form) => (t: string) => setForm({ ...form, [k]: t });

  const submit = async () => {
    setBusy(true); setError(''); setMessage('');
    try {
      const { data: order } = await platformApi.post('/platform/public/onboarding', { ...form, phone: form.phone || undefined, address: form.address || undefined, city: form.city || undefined });
      const payment = await openCheckout({ key: order.keyId, order_id: order.orderId, amount: order.amountPaise, currency: order.currency, description: 'First month platform subscription', prefill: { name: order.ownerName, email: order.ownerEmail } });
      try {
        const { data } = await platformApi.post('/platform/public/payments/verify', payment);
        setMessage(data.message);
      } catch (ve: any) {
        setError(ve?.response?.data?.error || 'Payment was received but could not yet be verified. Contact the platform team with your Razorpay payment ID.');
      }
    } catch (e: any) {
      if (!(e instanceof CheckoutDismissed)) setError(e?.response ? issueMsg(e) : e?.message || issueMsg(e));
    } finally { setBusy(false); }
  };

  const ready = form.organizationName && form.ownerName && form.ownerEmail && form.propertyName;
  return (
    <AuthFrame hero={false}>
      <AuthTitle title="Request organization onboarding" sub="Submit your organization and first property details. After payment verification, the platform team will create your workspace." />
      <ErrorBanner msg={error} />
      {!!message && <InfoBanner msg={`${message} You’ll receive an email when your workspace is provisioned.`} />}
      {!message && (
        <View style={{ gap: 14 }}>
          <Field label="Organization name" value={form.organizationName} onChangeText={set('organizationName')} />
          <Field label="Owner name" value={form.ownerName} onChangeText={set('ownerName')} />
          <Field label="Owner phone" keyboardType="phone-pad" value={form.phone} onChangeText={set('phone')} />
          <Field label="Owner email" keyboardType="email-address" autoCapitalize="none" value={form.ownerEmail} onChangeText={set('ownerEmail')} />
          <Field label="First property name" value={form.propertyName} onChangeText={set('propertyName')} />
          <Field label="City" value={form.city} onChangeText={set('city')} />
          <Field label="Address" value={form.address} onChangeText={set('address')} />
          <Button title={busy ? 'Opening secure payment…' : 'Submit and pay with Razorpay'} loading={busy} disabled={!ready} onPress={() => void submit()} />
        </View>
      )}
      <LinkText label="Back to sign in" onPress={() => navigation.navigate('Login')} />
    </AuthFrame>
  );
}
