import React from 'react';
import { View } from 'react-native';
import { api, errMsg, logout } from '../../api/client';
import { Screen } from '../../components/Screen';
import { Avatar, Button, Card, Empty, Icon, SkeletonList, Text } from '../../components/ui';
import { useFetch } from '../../hooks/useFetch';
import { useAuth } from '../../store/auth';
import { useNotifications } from '../../store/notifications';
import { useUI } from '../../store/ui';
import { colors } from '../../theme';
import { fmtDateTime } from '../../utils/currency';
import { ROLE_LABEL } from '../../utils/rbac';

export default function Account({ navigation }: any) {
  const user = useAuth((s) => s.user)!;
  const toast = useUI((s) => s.toast);
  const { data, loading, refreshing, reload } = useFetch<any>('/auth/sessions');
  const end = async (id: string) => { try { await api.delete(`/auth/sessions/${id}`); reload(); } catch (e) { toast(errMsg(e), 'warn'); } };
  const signOut = async () => { useNotifications.getState().reset(); await logout(); };
  return (
    <Screen bar={user.role === 'RESIDENT' ? 'resident' : 'staff'} title="Account & sessions" onRefresh={reload} refreshing={refreshing}>
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Avatar name={user.name} size={56} />
        <View style={{ flex: 1 }}>
          <Text variant="h3">{user.name}</Text>
          <Text variant="small" tone="muted">{user.email} · {ROLE_LABEL[user.role]}</Text>
        </View>
      </Card>
      <Text variant="h3">Signed-in devices</Text>
      {loading ? <SkeletonList count={2} height={80} /> : !(data?.items || []).length ? <Empty text="No other sessions." /> : (data.items as any[]).map((r) => (
        <Card key={r._id} style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Icon name="Smartphone" size={16} color={colors.brand[700]} />
            <Text variant="small" weight="semibold" numberOfLines={1} style={{ flex: 1 }}>{r.userAgent || 'Unknown device'}</Text>
          </View>
          <Text variant="tiny" tone="muted">{r.ip} · {fmtDateTime(r.createdAt)}</Text>
          <Button size="sm" variant="ghost" icon="Trash2" title="Sign out this device" onPress={() => void end(r._id)} style={{ alignSelf: 'flex-start' }} />
        </Card>
      ))}
      <Button variant="ghost" icon="Settings" title="Server settings" onPress={() => navigation.navigate('ServerSettings')} />
      <Button variant="danger" icon="LogOut" title="Sign out" onPress={() => void signOut()} />
    </Screen>
  );
}
