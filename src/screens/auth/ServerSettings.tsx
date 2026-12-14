import React, { useState } from 'react';
import axios from 'axios';
import { AuthFrame, AuthTitle, LinkText } from '../../components/AuthFrame';
import { Button, ErrorBanner, Field, InfoBanner, Text } from '../../components/ui';
import { defaultOrigin, getOrigin, normalizeOrigin, resetServerUrl, saveServerUrl } from '../../config';
import { APP_NAME } from '../../brand';

/** Lets you point the app at your PC (USB `adb reverse`, Wi-Fi LAN IP) or production without rebuilding. */
export default function ServerSettings({ navigation }: any) {
  const [url, setUrl] = useState(getOrigin());
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const test = async (value: string) => {
    const origin = normalizeOrigin(value);
    const { data } = await axios.get(`${origin}/health`, { timeout: 8000 });
    if (!data?.ok) throw new Error('Unexpected response');
    return origin;
  };
  const onTest = async () => {
    setBusy(true); setErr(''); setMsg('');
    try { await test(url); setMsg(`Connected. The ${APP_NAME} API is reachable.`); }
    catch { setErr('Could not reach the server. Check the address, that the backend is running, and that your phone can reach it (see README: USB / Wi-Fi).'); }
    finally { setBusy(false); }
  };
  const onSave = async () => {
    setBusy(true); setErr(''); setMsg('');
    try { await test(url); await saveServerUrl(url); setUrl(getOrigin()); setMsg('Saved.'); }
    catch { setErr('Could not reach that address, so it was not saved.'); }
    finally { setBusy(false); }
  };
  const onReset = async () => { await resetServerUrl(); setUrl(defaultOrigin()); setMsg('Reset to the default address.'); setErr(''); };

  return (
    <AuthFrame hero={false}>
      <AuthTitle title="Server settings" sub={`Where the app finds your ${APP_NAME} backend.`} />
      <ErrorBanner msg={err} />
      <InfoBanner msg={msg} />
      <Field label="Server address" value={url} onChangeText={setUrl} autoCapitalize="none" autoCorrect={false} keyboardType="url" placeholder="http://localhost:5000" />
      <Text variant="tiny" tone="muted">USB + adb reverse: http://localhost:5000 · Android emulator: http://10.0.2.2:5000 · Same Wi-Fi: http://YOUR-PC-IP:5000 · Production: https://api.yourdomain.com</Text>
      <Button title="Test connection" variant="ghost" loading={busy} onPress={() => void onTest()} />
      <Button title="Save" loading={busy} onPress={() => void onSave()} />
      <Button title="Reset to default" variant="ghost" onPress={() => void onReset()} />
      <LinkText label="Back" onPress={() => navigation.goBack()} />
    </AuthFrame>
  );
}
