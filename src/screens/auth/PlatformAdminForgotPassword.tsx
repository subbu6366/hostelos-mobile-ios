import React, { useState } from 'react';
import { platformApi, platformErr } from '../../api/platform';
import { AuthFrame, AuthTitle, LinkText } from '../../components/AuthFrame';
import { Button, ErrorBanner, Field, InfoBanner } from '../../components/ui';
import { useUI } from '../../store/ui';

export default function PlatformAdminForgotPassword({ navigation }: any) {
  const toast = useUI((s) => s.toast);
  const [step, setStep] = useState(1);
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    setBusy(true); setError(''); setMessage('');
    try {
      if (step === 1) { const { data } = await platformApi.post('/platform/auth/forgot-password', {}); setMessage(data.message); setStep(2); }
      else { await platformApi.post('/platform/auth/reset-password', { otp, newPassword }); toast('Password updated. Sign in again.'); navigation.navigate('PlatformAdminLogin'); }
    } catch (e) { setError(platformErr(e, 'Unable to process the password reset.')); } finally { setBusy(false); }
  };
  return (
    <AuthFrame hero={false}>
      <AuthTitle title={step === 1 ? 'Reset platform password' : 'Choose a new password'} sub="A one-time code is sent only to the Super Admin email configured in the backend environment." />
      <ErrorBanner msg={error} />
      <InfoBanner msg={message} />
      {step === 2 && (
        <>
          <Field label="6-digit email code" keyboardType="number-pad" maxLength={6} value={otp} onChangeText={(t) => setOtp(t.replace(/\D/g, ''))} />
          <Field label="New password" secure autoCapitalize="none" value={newPassword} onChangeText={setNewPassword} hint="10+ characters with upper, lower, number and symbol." />
        </>
      )}
      <Button title={step === 1 ? 'Send reset code' : 'Update password'} loading={busy} onPress={() => void submit()} />
      <LinkText label="Back to platform admin sign in" onPress={() => navigation.navigate('PlatformAdminLogin')} />
    </AuthFrame>
  );
}
