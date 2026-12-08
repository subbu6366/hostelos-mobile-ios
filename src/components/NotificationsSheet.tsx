import React from 'react';
import { Pressable, View } from 'react-native';
import { colors } from '../theme';
import { fmtDate } from '../utils/currency';
import { useAuth } from '../store/auth';
import { AppNotification, useNotifications } from '../store/notifications';
import { navigationRef } from '../navigation/ref';
import { Button, Icon, Sheet, Text, confirmAction } from './ui';

// Notification links are stored as website paths; map them to app screens.
const STAFF: Record<string, [string, object?]> = {
  '/app/billing': ['Billing'], '/app/admissions': ['Admissions'], '/app/complaints': ['Complaints'], '/app/approvals': ['Approvals'],
  '/app/owner/platform-billing': ['PlatformBilling'], '/app/owner/properties': ['Properties'],
};
const RESIDENT: Record<string, [string, object?]> = {
  '/me': ['ResidentTabs', { screen: 'Home' }], '/me/pass': ['ResidentTabs', { screen: 'Pass' }], '/me/requests': ['ResidentTabs', { screen: 'Requests' }],
};

export function NotificationsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { items, unread, error, markRead, markAll, remove, removeAll } = useNotifications();
  const role = useAuth((s) => s.user?.role);

  const openItem = async (n: AppNotification) => {
    if (!n.readAt) await markRead(n._id);
    onClose();
    const target = (role === 'RESIDENT' ? RESIDENT : STAFF)[n.href || ''];
    if (target && navigationRef.isReady()) setTimeout(() => navigationRef.navigate(target[0] as never, target[1] as never), 250);
  };

  const deleteAll = async () => {
    if (await confirmAction('Delete all notifications?', 'This cannot be undone.', 'Delete all')) await removeAll();
  };

  return (
    <Sheet open={open} title="Notifications" onClose={onClose}>
      {(unread > 0 || items.length > 0) && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {unread > 0 && <Button size="sm" variant="ghost" title="Mark all read" onPress={() => void markAll()} />}
          {items.length > 0 && <Button size="sm" variant="danger" icon="Trash2" title="Delete all" onPress={() => void deleteAll()} />}
        </View>
      )}
      {!!error && <Text variant="small" tone="sparkDark">{error}</Text>}
      {items.map((n) => (
        <View key={n._id} style={{ flexDirection: 'row', alignItems: 'stretch', borderRadius: 14, overflow: 'hidden', backgroundColor: n.readAt ? colors.slate[50] : colors.brand[50] }}>
          <Pressable onPress={() => void openItem(n)} style={{ flex: 1, padding: 14, gap: 3 }}>
            <Text variant="body" weight="bold">{n.title}</Text>
            <Text variant="small" tone="muted">{n.body}</Text>
            <Text variant="tiny" tone="muted">{fmtDate(n.createdAt)}</Text>
          </Pressable>
          <Pressable onPress={() => void remove(n._id)} accessibilityRole="button" accessibilityLabel={`Delete notification: ${n.title}`} hitSlop={6} style={{ width: 48, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="Trash2" size={18} color={colors.slate[400]} />
          </Pressable>
        </View>
      ))}
      {!items.length && !error && <View style={{ padding: 20 }}><Text variant="small" tone="muted" style={{ textAlign: 'center' }}>You’re all caught up.</Text></View>}
    </Sheet>
  );
}
