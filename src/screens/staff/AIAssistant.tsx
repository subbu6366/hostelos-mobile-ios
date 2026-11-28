import React, { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api, errMsg } from '../../api/client';
import { Screen } from '../../components/Screen';
import { Button, ConfirmSheet, Icon, Text } from '../../components/ui';
import { usePermissions } from '../../hooks/usePermissions';
import { useUI } from '../../store/ui';
import { colors, fonts, radius } from '../../theme';

interface Msg { who: 'me' | 'ai'; text: string; actions?: { summary: string; actionToken: string }[] }
const IDEAS = { all: ['How full are we?', 'Open complaints by priority', 'Pending leave requests'], fin: ['Total dues outstanding', 'Collections this month'] };

export default function AIAssistant() {
  const { can } = usePermissions();
  const toast = useUI((s) => s.toast);
  const insets = useSafeAreaInsets();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const [act, setAct] = useState<any>(null);
  const scroll = useRef<ScrollView>(null);
  useEffect(() => { setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 60); }, [msgs, busy]);

  const ask = async (text: string) => {
    if (!text.trim() || busy) return;
    setMsgs((m) => [...m, { who: 'me', text }]); setQ(''); setBusy(true);
    try { const { data } = await api.post('/ai/ask', { prompt: text }); setMsgs((m) => [...m, { who: 'ai', text: data.answer, actions: data.actions }]); }
    catch (ex) { setMsgs((m) => [...m, { who: 'ai', text: errMsg(ex) }]); }
    finally { setBusy(false); }
  };
  const confirm = async () => { try { const r = await api.post('/ai/confirm', { actionToken: act.actionToken }); toast(r.data.message); setAct(null); } catch (ex) { toast(errMsg(ex), 'warn'); } };
  const ideas = [...(can('ops', 'complaints') ? IDEAS.all : []), ...(can('billing') ? IDEAS.fin : [])];

  return (
    <Screen title="AI assistant" sub="It only sees what your role can see, and never changes anything without your confirmation." scroll={false} contentStyle={{ paddingBottom: 0 }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={Platform.OS === 'ios' ? insets.top + 56 : 0}>
        <ScrollView ref={scroll} style={{ flex: 1 }} contentContainerStyle={{ gap: 10, paddingBottom: 12, flexGrow: 1 }} keyboardShouldPersistTaps="handled">
          {!msgs.length && (
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, paddingVertical: 24 }}>
              <View style={{ width: 56, height: 56, borderRadius: 16, backgroundColor: colors.brand[700], alignItems: 'center', justifyContent: 'center' }}><Icon name="Sparkles" size={28} color={colors.spark[300]} /></View>
              <Text variant="h3">What would you like to know?</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>{ideas.map((i) => <Button key={i} size="sm" variant="ghost" title={i} onPress={() => void ask(i)} />)}</View>
            </View>
          )}
          {msgs.map((m, i) => (
            <View key={i} style={{ alignItems: m.who === 'me' ? 'flex-end' : 'flex-start' }}>
              <View style={{ maxWidth: '88%', borderRadius: 18, paddingHorizontal: 14, paddingVertical: 11, backgroundColor: m.who === 'me' ? colors.brand[700] : colors.slate[100] }}>
                <Text variant="small" style={{ color: m.who === 'me' ? colors.white : colors.slate[800] }} selectable>{m.text}</Text>
                {m.actions?.map((a) => (
                  <View key={a.actionToken} style={{ marginTop: 10, backgroundColor: colors.white, borderRadius: 14, padding: 12, borderWidth: 1.5, borderColor: colors.spark[400], gap: 6 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Icon name="ShieldCheck" size={14} color={colors.spark[700]} /><Text variant="tiny" weight="bold" tone="sparkDark">Needs your approval</Text></View>
                    <Text variant="small">{a.summary}</Text>
                    <Button size="sm" variant="spark" title="Review & confirm" onPress={() => setAct(a)} style={{ alignSelf: 'flex-start' }} />
                  </View>
                ))}
              </View>
            </View>
          ))}
          {busy && <Text variant="small" tone="muted">Thinking…</Text>}
        </ScrollView>
        <View style={{ flexDirection: 'row', gap: 8, paddingTop: 10, paddingBottom: 10 + insets.bottom, borderTopWidth: 1, borderTopColor: colors.slate[100] }}>
          <TextInput value={q} onChangeText={setQ} maxLength={500} placeholder="Ask about occupancy, dues, complaints…" placeholderTextColor={colors.slate[400]} onSubmitEditing={() => void ask(q)} returnKeyType="send" style={{ flex: 1, backgroundColor: colors.white, borderRadius: radius.md, borderWidth: 1, borderColor: colors.slate[200], paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: colors.slate[900], fontFamily: fonts.body }} />
          <Pressable onPress={() => void ask(q)} disabled={busy || !q.trim()} accessibilityLabel="Send" style={{ width: 48, borderRadius: radius.md, backgroundColor: colors.brand[700], alignItems: 'center', justifyContent: 'center', opacity: busy || !q.trim() ? 0.5 : 1 }}>
            <Icon name="Send" size={18} color={colors.white} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
      <ConfirmSheet open={!!act} title="Confirm this action" body={act?.summary || ''} confirmLabel="Yes, do it" onConfirm={() => void confirm()} onClose={() => setAct(null)} />
    </Screen>
  );
}
