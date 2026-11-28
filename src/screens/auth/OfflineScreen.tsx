import React, { useState } from 'react';
import { AuthFrame, AuthTitle } from '../../components/AuthFrame';
import { Button, ErrorBanner, Field, Text } from '../../components/ui';
import { bootstrap } from '../../boot';
import { logout } from '../../api/client';
import { platformLogout } from '../../api/platform';
import { getOrigin, saveServerUrl } from '../../config';
import { useAuth } from '../../store/auth';

/** Shown when a saved login exists but the server can't be reached at launch. The login is kept, not discarded. */
export default function OfflineScreen() {
  const [url, setUrl] = useState(getOrigin());
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const retry = async () => {
    setBusy(true); setErr('');
    try { await saveServerUrl(url); useAuth.setState({ ready: false }); await bootstrap(); }
    catch { setErr('Still can’t reach the server.'); useAuth.getState().setReady('offline'); }
    finally { setBusy(false); }
  };
  const forget = async () => { await Promise.allSettled([logout(), platformLogout()]); useAuth.getState().setReady('ok'); };
  return (
    <AuthFrame hero={false}>
      <AuthTitle title="Can’t reach HostelOS" sub="Your session is saved. Check your connection or the server address, then try again." />
      <ErrorBanner msg={err} />
      <Field label="Server address" value={url} onChangeText={setUrl} autoCapitalize="none" autoCorrect={false} keyboardType="url" />
      <Button title="Try again" icon="RefreshCw" loading={busy} onPress={() => void retry()} />
      <Button title="Sign out and start over" variant="ghost" onPress={() => void forget()} />
      <Text variant="tiny" tone="muted">USB debugging? Run: adb reverse tcp:5000 tcp:5000 and use http://localhost:5000</Text>
    </AuthFrame>
  );
}
