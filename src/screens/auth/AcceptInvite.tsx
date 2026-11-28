import React, { useEffect, useState } from 'react';
import * as Clipboard from 'expo-clipboard';
import { api, issueMsg } from '../../api/client';
import { AuthFrame, AuthTitle, LinkText } from '../../components/AuthFrame';
import { Button, ErrorBanner, Field } from '../../components/ui';

// Accepts the deep link hostelos://accept-invite?token=… or a pasted invite code / full invite URL.
const extractToken = (raw: string) => {
  const m = /token=([a-f0-9]{64})/i.exec(raw) || /\b([a-f0-9]{64})\b/i.exec(raw);
  return m ? m[1] : raw.trim();
};

export default function AcceptInvite({ navigation, route }: any) {
  const [token, setToken] = useState<string>(route.params?.token || '');
  const [f, setF] = useState({ name: '', password: '' });
  const [err, setErr] = useState('');
  useEffect(() => { if (route.params?.token) setToken(route.params.token); }, [route.params?.token]);

  const paste = async () => { const t = await Clipboard.getStringAsync(); if (t) setToken(extractToken(t)); };
  const submit = async () => {
    setErr('');
    try {
      const { data } = await api.post('/auth/accept-invite', { token: extractToken(token), ...f });
      navigation.navigate('VerifyEmail', { email: data.email });
    } catch (ex) { setErr(issueMsg(ex)); }
  };
  return (
    <AuthFrame hero={false}>
      <AuthTitle title="Join your team" sub="Create your login. Your owner has already chosen what you can access." />
      <ErrorBanner msg={err} />
      <Field label="Invite code" value={token} onChangeText={(t) => setToken(extractToken(t))} autoCapitalize="none" autoCorrect={false} placeholder="Paste the code from your invite email" />
      <Button title="Paste from clipboard" variant="ghost" size="sm" icon="ClipboardPaste" onPress={() => void paste()} style={{ alignSelf: 'flex-start' }} />
      <Field label="Your name" value={f.name} onChangeText={(t) => setF({ ...f, name: t })} />
      <Field label="Password" secure autoCapitalize="none" value={f.password} onChangeText={(t) => setF({ ...f, password: t })} hint="10+ characters with upper, lower, number and symbol." />
      <Button title="Accept invitation" disabled={token.length !== 64 || !f.name || !f.password} onPress={() => void submit()} />
      <LinkText label="Back to sign in" onPress={() => navigation.navigate('Login')} />
    </AuthFrame>
  );
}
