import React from 'react';
import { Pressable, View } from 'react-native';
import { colors } from '../theme';
import { fmtDate } from '../utils/currency';
import { useAuth } from '../store/auth';
import { AppNotification, useNotifications } from '../store/notifications';
import { navigationRef } from '../navigation/ref';
import { Button, Sheet, Text } from './ui';

// Notification links are stored as website paths; map them to app screens.
const STAFF: Record<string, [string, object?]> = {
  '/app/billing': ['Billing'], '/app/admissions': ['Admissions'], '/app/complaints': ['Complaints'], '/app/approvals': ['Approvals'],
  '/app/owner/platform-billing': ['PlatformBilling'], '/app/owner/properties': ['Properties'],
};
const RESIDENT: Record<string, [string, object?]> = {
  '/me': ['ResidentTabs', { screen: 'Home' }], '/me/pass': ['ResidentTabs', { screen: 'Pass' }], '/me/requests': ['ResidentTabs', { screen: 'Requests' }],
};

export function NotificationsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { items, unread, error, markRead, markAll } = useNotifications();
  const role = useAuth((s) => s.user?.role);

  const openItem = async (n: AppNotification) => {
    if (!n.readAt) await markRead(n._id);
    onClose();
    const target = (role === 'RESIDENT' ? RESIDENT : STAFF)[n.href || ''];
    if (target && navigationRef.isReady()) setTimeout(() => navigationRef.navigate(target[0] as never, target[1] as never), 250);
  };

  return (
    <Sheet open={open} title="Notifications" onClose={onClose}>
      {unread > 0 && <Button size="sm" variant="ghost" title="Mark all read" onPress={() => void markAll()} style={{ alignSelf: 'flex-start' }} />}
      {!!error && <Text variant="small" tone="sparkDark">{error}</Text>}
      {items.map((n) => (
        <Pressable key={n._id} onPress={() => void openItem(n)} style={{ padding: 14, borderRadius: 14, backgroundColor: n.readAt ? colors.slate[50] : colors.brand[50], gap: 3 }}>
          <Text variant="body" weight="bold">{n.title}</Text>
          <Text variant="small" tone="muted">{n.body}</Text>
          <Text variant="tiny" tone="muted">{fmtDate(n.createdAt)}</Text>
        </Pressable>
      ))}
      {!items.length && !error && <View style={{ padding: 20 }}><Text variant="small" tone="muted" style={{ textAlign: 'center' }}>You’re all caught up.</Text></View>}
    </Sheet>
  );
}
