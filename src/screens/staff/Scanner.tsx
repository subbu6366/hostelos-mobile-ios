import React, { useRef, useState } from 'react';
import * as Haptics from 'expo-haptics';
import { View } from 'react-native';
import { api, errMsg } from '../../api/client';
import { QrScanner } from '../../components/QrScanner';
import { Screen } from '../../components/Screen';
import { Button, Card, Icon, Segmented, Text } from '../../components/ui';
import { colors } from '../../theme';
import { fmtTime } from '../../utils/currency';

export default function Scanner() {
  const [on, setOn] = useState(false);
  const [dir, setDir] = useState<'IN' | 'OUT'>('IN');
  const [log, setLog] = useState<{ ok: boolean; text: string; at: Date }[]>([]);
  const busy = useRef(false);
  const seen = useRef<Set<string>>(new Set()); // a pass is single-use: never submit the same QR twice in one camera session
  const toggle = () => { if (!on) seen.current.clear(); setOn(!on); };
  const onScan = async (token: string) => {
    if (busy.current || seen.current.has(token)) return;
    busy.current = true; seen.current.add(token);
    try {
      const { data } = await api.post('/ops/scan', { token, direction: dir });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setLog((l) => [{ ok: true, text: `${data.name} · ${data.kind === 'VISITOR' ? 'visitor' : 'resident'} ${data.direction === 'IN' ? 'in' : 'out'}`, at: new Date() }, ...l].slice(0, 12));
    } catch (ex: any) {
      if (!ex?.response) seen.current.delete(token); // network failure: allow a retry of the same pass
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      setLog((l) => [{ ok: false, text: ex?.response?.data?.error || errMsg(ex), at: new Date() }, ...l].slice(0, 12));
    } finally {
      setTimeout(() => { busy.current = false; }, 1500); // short cool-down before the next student's pass
    }
  };
  return (
    <Screen title="Gate scanner" sub="Use the phone camera to scan resident and visitor passes.">
      <QrScanner active={on} onScan={(t) => void onScan(t)} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
        <Button icon="ScanLine" variant={on ? 'ghost' : 'primary'} title={on ? 'Stop camera' : 'Start camera'} onPress={toggle} />
        <Segmented options={[{ value: 'IN', label: 'Entering' }, { value: 'OUT', label: 'Leaving' }]} value={dir} onChange={setDir} />
      </View>
      <Card style={{ gap: 10 }}>
        <Text variant="h3">Recent scans</Text>
        {!log.length ? <Text variant="small" tone="muted" style={{ textAlign: 'center', paddingVertical: 24 }}>Scans will show up here.</Text> : log.map((l, i) => (
          <View key={i} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10, padding: 12, borderRadius: 14, backgroundColor: l.ok ? colors.brand[50] : colors.danger[100] }}>
            <Icon name={l.ok ? 'CircleCheck' : 'CircleAlert'} size={18} color={l.ok ? colors.brand[800] : colors.danger[800]} />
            <View style={{ flex: 1 }}>
              <Text variant="small" weight="semibold" style={{ color: l.ok ? colors.brand[900] : colors.danger[900] }}>{l.text}</Text>
              <Text variant="tiny" tone="muted">{fmtTime(l.at)}</Text>
            </View>
          </View>
        ))}
      </Card>
    </Screen>
  );
}
