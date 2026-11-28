import React, { useState } from 'react';
import { platformApi, platformErr, startPlatformSession } from '../../api/platform';
import { AuthFrame, AuthTitle, LinkText } from '../../components/AuthFrame';
import { Button, ErrorBanner, Field } from '../../components/ui';

export default function PlatformAdminLogin({ navigation }: any) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    setBusy(true); setError('');
    try {
      const { data } = await platformApi.post('/platform/auth/login', { email: email.trim(), password });
      await startPlatformSession(data);
    } catch (e) { setError(platformErr(e, 'Unable to sign in.')); } finally { setBusy(false); }
  };
  return (
    <AuthFrame hero={false}>
      <AuthTitle title="Platform admin" sub="Sign in with the configured GenIgnite account." />
      <ErrorBanner msg={error} />
      <Field label="Configured admin email" keyboardType="email-address" autoCapitalize="none" value={email} onChangeText={setEmail} />
      <Field label="Password" secure autoCapitalize="none" value={password} onChangeText={setPassword} onSubmitEditing={() => void submit()} />
      <LinkText center={false} label="Forgot password?" onPress={() => navigation.navigate('PlatformAdminForgotPassword')} />
      <Button title={busy ? 'Signing in…' : 'Sign in as Super Admin'} loading={busy} disabled={!email || !password} onPress={() => void submit()} />
      <LinkText label="Organization sign in" onPress={() => navigation.navigate('Login')} />
    </AuthFrame>
  );
}
