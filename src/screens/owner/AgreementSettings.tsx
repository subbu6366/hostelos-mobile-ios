import React, { useEffect, useState } from 'react';
import { api, errMsg } from '../../api/client';
import { Screen } from '../../components/Screen';
import { Button, Card, ErrorBanner, Field, Skeleton, Text } from '../../components/ui';
import { useFetch } from '../../hooks/useFetch';
import { useUI } from '../../store/ui';

type Template = { title: string; body: string; version: number };
const PLACEHOLDERS = '{{residentName}}, {{organizationName}}, {{propertyName}}, {{roomNumber}}, {{bedLabel}}, {{floor}}, {{monthlyRent}}, {{securityDeposit}}, {{admissionDate}}';

export default function AgreementSettings() {
  const toast = useUI((s) => s.toast);
  const { data, loading, refreshing, reload } = useFetch<Template>('/org/agreement-template');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  useEffect(() => { if (data) { setTitle(data.title); setBody(data.body); } }, [data]);

  const save = async () => {
    setSaving(true); setError('');
    try { await api.put('/org/agreement-template', { title, body }); toast('Agreement template saved'); reload(); }
    catch (e) { setError(errMsg(e)); } finally { setSaving(false); }
  };
  return (
    <Screen title="Agreements" sub="Manage the template used for new resident admissions. Existing signed snapshots remain unchanged." onRefresh={reload} refreshing={refreshing}>
      {loading ? <Skeleton height={260} /> : (
        <Card style={{ gap: 14 }}>
          <ErrorBanner msg={error} />
          <Text variant="small" tone="muted">Template version {data?.version || 0}. Available placeholders: <Text variant="mono" tone="muted">{PLACEHOLDERS}</Text></Text>
          <Field label="Agreement title" maxLength={120} value={title} onChangeText={setTitle} />
          <Field label="Agreement text" multiline maxLength={12000} value={body} onChangeText={setBody} lines={14} />
          <Button title={saving ? 'Saving…' : 'Save template'} loading={saving} disabled={!title || body.length < 20} onPress={() => void save()} />
        </Card>
      )}
    </Screen>
  );
}
