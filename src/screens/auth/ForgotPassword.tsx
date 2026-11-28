import React, { useState } from 'react';
import { api, issueMsg } from '../../api/client';
import { AuthFrame, AuthTitle, LinkText } from '../../components/AuthFrame';
import { Button, ErrorBanner, Field } from '../../components/ui';
import { useUI } from '../../store/ui';

export default function ForgotPassword({ navigation }: any) {
  const toast = useUI((s) => s.toast);
  const [step, setStep] = useState(1);
  const [f, setF] = useState({ email: '', otp: '', newPassword: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const next = async () => {
    setErr(''); setBusy(true);
    try {
      if (step === 1) { await api.post('/auth/forgot-password', { email: f.email.trim() }); setStep(2); }
      else { await api.post('/auth/reset-password', { ...f, email: f.email.trim() }); toast('Password updated. Sign in again.'); navigation.navigate('Login'); }
    } catch (ex) { setErr(issueMsg(ex)); } finally { setBusy(false); }
  };
  return (
    <AuthFrame hero={false}>
      <AuthTitle title={step === 1 ? 'Reset your password' : 'Choose a new password'} sub={step === 1 ? 'We’ll email you a 6-digit code.' : 'Enter the code from your email. All other devices will be signed out.'} />
      <ErrorBanner msg={err} />
      <Field label="Email" keyboardType="email-address" autoCapitalize="none" value={f.email} editable={step === 1} onChangeText={(t) => setF({ ...f, email: t })} />
      {step === 2 && (
        <>
          <Field label="Code" keyboardType="number-pad" maxLength={6} value={f.otp} onChangeText={(t) => setF({ ...f, otp: t.replace(/\D/g, '') })} />
          <Field label="New password" secure autoCapitalize="none" value={f.newPassword} onChangeText={(t) => setF({ ...f, newPassword: t })} hint="10+ characters with upper, lower, number and symbol." />
        </>
      )}
      <Button title={step === 1 ? 'Email me a code' : 'Update password'} loading={busy} disabled={!f.email} onPress={() => void next()} />
      <LinkText label="Back to sign in" onPress={() => navigation.navigate('Login')} />
    </AuthFrame>
  );
}
