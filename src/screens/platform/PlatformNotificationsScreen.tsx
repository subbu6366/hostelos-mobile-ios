import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { PlatformPage } from '../../components/PlatformPage';
import { Badge, Button, Card, ConfirmSheet, Empty, Field, Icon, PromptSheet, Segmented, Text, confirmAction } from '../../components/ui';
import { usePlatformData } from '../../store/platformData';
import { colors } from '../../theme';
import { fmtDate, inr2 } from '../../utils/currency';

export default function PlatformNotificationsScreen({ navigation }: any) {
  const { notes, unread, readNote, readAll, deleteNote, deleteAllNotes } = usePlatformData();
  const deleteAll = async () => {
    if (await confirmAction('Delete all notifications?', 'This cannot be undone.', 'Delete all')) await deleteAllNotes();
  };

  const empty = (text: string) => <Text variant="small" tone="muted" style={{ padding: 8 }}>{text}</Text>;
  return (
    <PlatformPage title="Notifications" sub="Billing, onboarding and property events." back>
      <Card style={{ gap: 10 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View style={{ flex: 1 }}><Text variant="h3">Platform notifications</Text><Text variant="small" tone="muted">Billing, onboarding and property events.</Text></View>
        </View>
        {(unread > 0 || notes.length > 0) && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {unread > 0 && <Button size="sm" variant="ghost" title="Mark all read" onPress={() => void readAll()} />}
            {notes.length > 0 && <Button size="sm" variant="danger" icon="Trash2" title="Delete all" onPress={() => void deleteAll()} />}
          </View>
        )}
        {notes.map((n) => (
          <View key={n._id} style={{ flexDirection: 'row', alignItems: 'stretch', borderRadius: 14, overflow: 'hidden', backgroundColor: n.readAt ? colors.slate[50] : colors.brand[50] }}>
            <Pressable onPress={() => void readNote(n)} style={{ flex: 1, padding: 12, gap: 3 }}>
              <Text variant="body" weight="bold">{n.title}</Text>
              <Text variant="small" tone="muted">{n.body}</Text>
              <Text variant="tiny" tone="muted">{fmtDate(n.createdAt)}</Text>
            </Pressable>
            <Pressable onPress={() => void deleteNote(n)} accessibilityRole="button" accessibilityLabel={`Delete notification: ${n.title}`} hitSlop={6} style={{ width: 48, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="Trash2" size={18} color={colors.slate[400]} />
            </Pressable>
          </View>
        ))}
        {!notes.length && empty('No platform notifications yet.')}
      </Card>
    </PlatformPage>
  );
}
