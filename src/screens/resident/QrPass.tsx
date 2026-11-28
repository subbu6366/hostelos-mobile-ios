import React, { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { api, errMsg } from '../../api/client';
import { Screen } from '../../components/Screen';
import { QrCode } from '../../components/QrCode';
import { Button, Skeleton, Text } from '../../components/ui';
import { colors, shadow } from '../../theme';

export default function QrPass() {
  const [token, setToken] = useState('');
  const [err, setErr] = useState('');
  const [left, setLeft] = useState(0);
  const load = useCallback(async () => {
    try { const { data } = await api.get('/me/qr'); setToken(data.token); setLeft(data.ttlSeconds); setErr(''); } catch (ex) { setErr(errMsg(ex)); }
  }, []);
  useEffect(() => { void load(); }, []);
  useEffect(() => {
    if (!token) return;
    const t = setInterval(() => setLeft((s) => { if (s <= 1) { void load(); return 0; } return s - 1; }), 1000);
    return () => clearInterval(t);
  }, [token]);
  return (
    <Screen bar="resident" title="Gate pass" sub="Show this to the warden. It refreshes by itself so screenshots won’t work.">
      <View style={{ alignItems: 'center', gap: 20 }}>
        <View style={[{ width: 300, padding: 26, borderRadius: 28, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.slate[200], alignItems: 'center', gap: 16 }, shadow.lift]}>
          {err ? <Text variant="small" weight="semibold" tone="sparkDark">{err}</Text> : token ? <QrCode value={token} size={240} /> : <Skeleton height={240} style={{ width: 240 }} />}
          <View style={{ alignSelf: 'stretch', height: 6, borderRadius: 3, backgroundColor: colors.slate[100], overflow: 'hidden' }}>
            <View style={{ height: 6, borderRadius: 3, backgroundColor: colors.spark[500], width: `${Math.min(100, (left / 120) * 100)}%` }} />
          </View>
        </View>
        <Button title="Refresh now" icon="RefreshCw" variant="ghost" onPress={() => void load()} />
      </View>
    </Screen>
  );
}
