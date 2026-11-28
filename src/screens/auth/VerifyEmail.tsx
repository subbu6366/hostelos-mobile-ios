import React, { useState } from 'react';
import { api, errMsg } from '../../api/client';
import { AuthFrame, AuthTitle, LinkText } from '../../components/AuthFrame';
import { Button, ErrorBanner, Field } from '../../components/ui';
import { useUI } from '../../store/ui';

export default function VerifyEmail({ navigation, route }: any) {
  const toast = useUI((s) => s.toast);
  const [email, setEmail] = useState<string>(route.params?.email || '');
  const [otp, setOtp] = useState('');
  const [err, setErr] = useState('');
  const submit = async () => {
    setErr('');
    try { await api.post('/auth/verify-email', { email: email.trim(), otp }); toast('Email verified. Sign in to continue.'); navigation.navigate('Login'); }
    catch (ex) { setErr(errMsg(ex)); }
  };
  const resend = async () => { await api.post('/auth/resend-otp', { email: email.trim() }).catch(() => {}); toast('A new code is on its way'); };
  return (
    <AuthFrame hero={false}>
      <AuthTitle title="Check your inbox" sub="We sent a 6-digit code to verify your email. It expires in 10 minutes." />
      <ErrorBanner msg={err} />
      <Field label="Email" keyboardType="email-address" autoCapitalize="none" value={email} onChangeText={setEmail} />
      <Field label="Verification code" keyboardType="number-pad" maxLength={6} value={otp} onChangeText={(t) => setOtp(t.replace(/\D/g, ''))} />
      <Button title="Verify email" disabled={otp.length !== 6 || !email} onPress={() => void submit()} />
      <LinkText label="Send a new code" onPress={() => void resend()} />
      <LinkText label="Back to sign in" onPress={() => navigation.navigate('Login')} />
    </AuthFrame>
  );
}
