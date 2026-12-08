import React, { useState } from 'react';
import { View } from 'react-native';
import { api, errMsg } from '../../api/client';
import { Screen } from '../../components/Screen';
import { ResidentProfileView } from '../../components/ResidentProfileView';
import { Button, Card, Field, LoadError, SkeletonList, Text } from '../../components/ui';
import { useFetch } from '../../hooks/useFetch';
import { useUI } from '../../store/ui';

/**
 * Student profile (opened from Account). Read-only: changes are requested from the organization admin, who edits them by hand.
 * The app bar's back arrow returns to Account.
 */
export default function ResidentProfile() {
  const toast = useUI((s) => s.toast);
  const { data, loading, error, refreshing, reload } = useFetch<any>('/me/profile');
  const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false); const [sent, setSent] = useState(false);
  const send = async () => {
    if (msg.trim().length < 5) return toast('Tell the admin what you want changed.', 'warn');
    setBusy(true);
    try { await api.post('/me/profile-change-request', { message: msg.trim() }); setMsg(''); setSent(true); toast('Request sent to your hostel admin'); }
    catch (e) { toast(errMsg(e), 'warn'); } finally { setBusy(false); }
  };
  return (
    <Screen bar="resident" title="My profile" onRefresh={reload} refreshing={refreshing}>
      {loading && !data ? <SkeletonList count={2} height={140} />
        : error && !data ? <LoadError msg={error} onRetry={reload} />
        : data && (
          <>
            <Card><ResidentProfileView p={data} /></Card>
            <Card style={{ gap: 10 }}>
              <Text variant="h3">Need to change something?</Text>
              <Text variant="small" tone="muted">You can’t edit these details yourself. Tell your hostel admin what to change and they will update it for you.</Text>
              <Field multiline lines={4} maxLength={400} placeholder="e.g. Please update my phone number to 98765 43210" value={msg} onChangeText={(v) => { setMsg(v); setSent(false); }} />
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text variant="tiny" tone="muted">{msg.length}/400</Text>{sent && <Text variant="tiny" tone="brand" weight="bold">Request sent</Text>}</View>
              <Button icon="Send" title="Request change" loading={busy} onPress={() => void send()} />
            </Card>
          </>
        )}
    </Screen>
  );
}
