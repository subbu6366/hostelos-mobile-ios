import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { api, errMsg } from '../../api/client';
import { Screen } from '../../components/Screen';
import { QrCode } from '../../components/QrCode';
import { Button, Icon, Skeleton, Text } from '../../components/ui';
import { usePolling } from '../../hooks/usePolling';
import { colors, shadow } from '../../theme';
import { fmtTime } from '../../utils/currency';

type Used = { direction: 'IN' | 'OUT'; at?: string };

/** Gate pass. The QR is single-use: once the warden scans it the QR is replaced by a going-out / entering message until the student taps Refresh. */
export default function QrPass() {
  const [token, setToken] = useState('');
  const [err, setErr] = useState('');
  const [left, setLeft] = useState(0);
  const [used, setUsed] = useState<Used | null>(null);
  const [busy, setBusy] = useState(false);
  const live = useRef(true);
  useEffect(() => () => { live.current = false; }, []);

  const load = useCallback(async () => {
    setBusy(true);
    try {
      const { data } = await api.get('/me/qr');
      if (!live.current) return;
      setUsed(null); setToken(data.token); setLeft(data.ttlSeconds); setErr('');
    } catch (ex) { if (live.current) setErr(errMsg(ex)); }
    finally { if (live.current) setBusy(false); }
  }, []);

  // On open: if the last pass was already scanned show that message (don't silently mint a new QR); otherwise issue one.
  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get('/me/qr/status');
        if (data?.used) { if (live.current) setUsed({ direction: data.direction, at: data.at }); return; }
      } catch { /* fall through to a fresh pass */ }
      void load();
    })();
  }, [load]);

  // Countdown + auto-refresh while the QR is showing
  useEffect(() => {
    if (!token || used) return;
    const t = setInterval(() => setLeft((s) => { if (s <= 1) { void load(); return 0; } return s - 1; }), 1000);
    return () => clearInterval(t);
  }, [token, used, load]);

  // Ask the server whether the gate has read this pass
  usePolling(async () => {
    try {
      const { data } = await api.get('/me/qr/status');
      if (live.current && data?.used) setUsed({ direction: data.direction, at: data.at });
    } catch { /* offline: keep showing the QR */ }
  }, 2000, !!token && !used);

  const out = used?.direction === 'OUT';
  return (
    <Screen bar="resident" title="Gate pass" sub={used ? 'Your pass was read at the gate.' : 'Show this to the warden. It can be scanned only once and refreshes by itself so screenshots won’t work.'}>
      <View style={{ alignItems: 'center', gap: 20 }}>
        <View style={[{ width: '100%', maxWidth: 320, minHeight: 330, padding: 26, borderRadius: 28, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.slate[200], alignItems: 'center', justifyContent: 'center', gap: 16 }, shadow.lift]}>
          {used ? (
            <View accessibilityLiveRegion="polite" style={{ alignItems: 'center', gap: 12, paddingVertical: 8 }}>
              <View style={{ width: 84, height: 84, borderRadius: 42, backgroundColor: out ? colors.spark[100] : colors.brand[100], alignItems: 'center', justifyContent: 'center' }}>
                <Icon name={out ? 'LogOut' : 'LogIn'} size={38} color={out ? colors.spark[700] : colors.brand[700]} />
              </View>
              <Text variant="h2" style={{ textAlign: 'center' }}>{out ? 'You’re going out' : 'Welcome back'}</Text>
              <Text variant="small" tone="muted" style={{ textAlign: 'center' }}>
                {out ? 'Your exit was recorded' : 'Your entry was recorded'}{used.at ? ` at ${fmtTime(used.at)}` : ''}.{'\n'}{out ? 'Have a safe trip!' : 'Glad to have you home.'}
              </Text>
              <Text variant="tiny" tone="muted" style={{ textAlign: 'center' }}>This pass is now used. Tap Refresh to get a new QR.</Text>
            </View>
          ) : (
            <>
              {err ? <Text variant="small" weight="semibold" tone="sparkDark" style={{ textAlign: 'center' }}>{err}</Text> : token ? <QrCode value={token} size={240} /> : <Skeleton height={240} style={{ width: 240 }} />}
              <View style={{ alignSelf: 'stretch', height: 6, borderRadius: 3, backgroundColor: colors.slate[100], overflow: 'hidden' }}>
                <View style={{ height: 6, borderRadius: 3, backgroundColor: colors.spark[500], width: `${Math.max(0, Math.min(100, (left / 120) * 100))}%` }} />
              </View>
            </>
          )}
        </View>
        <Button title={used ? 'Refresh to get a new QR' : 'Refresh now'} icon="RefreshCw" variant={used ? 'primary' : 'ghost'} loading={busy} onPress={() => void load()} />
      </View>
    </Screen>
  );
}
