import React, { useState } from 'react';
import { AuthFrame, AuthTitle } from '../../components/AuthFrame';
import { Button, ErrorBanner } from '../../components/ui';
import { bootstrap } from '../../boot';
import { logout } from '../../api/client';
import { platformLogout } from '../../api/platform';
import { useAuth } from '../../store/auth';
import { APP_NAME } from '../../brand';

/** Shown when a saved login exists but the server can't be reached at launch. The login is kept, not discarded. */
export default function OfflineScreen() {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const retry = async () => {
    setBusy(true); setErr('');
    try { useAuth.setState({ ready: false }); await bootstrap(); }
    catch { setErr('Still can’t reach the server.'); useAuth.getState().setReady('offline'); }
    finally { setBusy(false); }
  };
  const forget = async () => { await Promise.allSettled([logout(), platformLogout()]); useAuth.getState().setReady('ok'); };
  return (
    <AuthFrame>
      <AuthTitle title={`Can’t reach ${APP_NAME}`} sub="Your session is saved. Check your internet connection, then try again." />
      <ErrorBanner msg={err} />
      <Button title="Try again" icon="RefreshCw" loading={busy} onPress={() => void retry()} />
      <Button title="Sign out and start over" variant="ghost" onPress={() => void forget()} />
    </AuthFrame>
  );
}
