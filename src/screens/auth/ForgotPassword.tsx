import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { api, issueMsg } from '../../api/client';
import { AuthFrame, AuthTitle, LinkText } from '../../components/AuthFrame';
import { Button, ErrorBanner, Field, InfoBanner } from '../../components/ui';
import { useUI } from '../../store/ui';
import { checkPassword } from '../../utils/password';

const RESEND_SECONDS = 30;

export default function ForgotPassword({ navigation }: any) {
  const toast = useUI((s) => s.toast);
  const [step, setStep] = useState(1);
  const [f, setF] = useState({ email: '', otp: '', newPassword: '', confirmPassword: '' });
  const [err, setErr] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const sendCode = async () => {
    await api.post('/auth/forgot-password', { email: f.email.trim() });
    setInfo(`If ${f.email.trim()} is registered, a 6-digit code has been emailed. It expires in 10 minutes. Check spam if you do not see it.`);
    setCooldown(RESEND_SECONDS);
  };

  const next = async () => {
    setErr('');
    if (step === 2) {
      const problem = checkPassword(f.newPassword);
      if (problem) { setErr(problem); return; }
      if (f.newPassword !== f.confirmPassword) { setErr('The two passwords do not match.'); return; }
    }
    setBusy(true);
    try {
      if (step === 1) { await sendCode(); setStep(2); }
      else {
        await api.post('/auth/reset-password', { email: f.email.trim(), otp: f.otp, newPassword: f.newPassword });
        toast('Password updated. Sign in with your new password.');
        navigation.navigate('Login');
      }
    } catch (ex) { setErr(issueMsg(ex)); } finally { setBusy(false); }
  };

  const resend = async () => {
    setErr(''); setBusy(true);
    try { await sendCode(); } catch (ex) { setErr(issueMsg(ex)); } finally { setBusy(false); }
  };

  return (
    <AuthFrame hero={false}>
      <AuthTitle title={step === 1 ? 'Reset your password' : 'Choose a new password'} sub={step === 1 ? 'Enter the email you registered with. We’ll send a 6-digit code to it.' : 'Enter the code from your email and pick a new password. Other devices will be signed out.'} />
      <ErrorBanner msg={err} />
      {step === 2 && !!info && <InfoBanner msg={info} />}
      <Field label="Email" keyboardType="email-address" autoCapitalize="none" value={f.email} editable={step === 1} onChangeText={(t) => setF({ ...f, email: t })} />
      {step === 2 && (
        <View style={{ gap: 14 }}>
          <Field label="6-digit code" keyboardType="number-pad" maxLength={6} value={f.otp} onChangeText={(t) => setF({ ...f, otp: t.replace(/\D/g, '') })} />
          <Field label="New password" secure autoCapitalize="none" value={f.newPassword} onChangeText={(t) => setF({ ...f, newPassword: t })} hint="10+ characters with upper, lower, number and symbol." />
          <Field label="Confirm new password" secure autoCapitalize="none" value={f.confirmPassword} onChangeText={(t) => setF({ ...f, confirmPassword: t })} />
        </View>
      )}
      <Button title={step === 1 ? 'Email me a code' : 'Update password'} loading={busy} disabled={!f.email || (step === 2 && f.otp.length !== 6)} onPress={() => void next()} />
      {step === 2 && <LinkText label={cooldown > 0 ? `Resend code in ${cooldown}s` : 'Resend code'} onPress={() => { if (!busy && cooldown <= 0) void resend(); }} />}
      <LinkText label="Back to sign in" onPress={() => navigation.navigate('Login')} />
    </AuthFrame>
  );
}
