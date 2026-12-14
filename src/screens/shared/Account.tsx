import React from 'react';
import { Image, Pressable, View } from 'react-native';
import { api, errMsg, logout } from '../../api/client';
import { Screen } from '../../components/Screen';
import { Avatar, Button, Card, Empty, Icon, SkeletonList, Text } from '../../components/ui';
import { useFetch } from '../../hooks/useFetch';
import { useAuth } from '../../store/auth';
import { useNotifications } from '../../store/notifications';
import { useUI } from '../../store/ui';
import { colors } from '../../theme';
import { fmtDateTime } from '../../utils/currency';
import * as ImagePicker from 'expo-image-picker';
import { uploadFile } from '../../api/upload';
import { useBranding } from '../../hooks/useBranding';

function HostelBranding() {
  const brand = useBranding(); const toast = useUI((s) => s.toast); const [busy, setBusy] = React.useState(false);
  const left = Math.max(0, brand.maxImages - brand.images.length);
  const add = async () => {
    if (!left) return toast(`You already have ${brand.maxImages} pictures. Remove one to add another.`, 'warn');
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, selectionLimit: left, quality: 0.8 });
    if (res.canceled || !res.assets?.length) return;
    setBusy(true);
    let ok = 0; let reason = '';
    for (const a of res.assets.slice(0, left)) {
      try { await uploadFile('/org/banners', { uri: a.uri, name: a.fileName || `hostel-${Date.now()}-${ok}.jpg`, type: a.mimeType || 'image/jpeg' }, {}, target().headers); ok += 1; }
      catch (e) { reason ||= errMsg(e); }
    }
    setBusy(false);
    if (ok) toast(ok === 1 ? 'Picture added to your dashboard' : `${ok} pictures added to your dashboard`);
    if (reason) toast(reason, 'warn');
    brand.reload();
  };
  const target = () => ({ headers: { 'x-property-id': brand.propertyId } }); // the property whose pictures are on screen
  const remove = async (id: string) => { setBusy(true); try { await api.delete(`/org/banners/${encodeURIComponent(id)}`, target()); toast('Picture removed'); brand.reload(); } catch (e) { toast(errMsg(e), 'warn'); } finally { setBusy(false); } };
  const removeAll = async () => { setBusy(true); try { await api.delete('/org/banners', target()); toast('All pictures removed'); brand.reload(); } catch (e) { toast(errMsg(e), 'warn'); } finally { setBusy(false); } };
  return (
    <Card style={{ gap: 12 }}>
      <Text variant="h3">Hostel branding</Text>
      <Text variant="small" tone="muted">Add one or more pictures. They slide as a carousel on this property’s dashboard. Switch property at the top to manage another one’s pictures.</Text>
      {brand.images.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {brand.images.map((im, k) => (
            <View key={im.id} style={{ width: '48%', flexGrow: 1, aspectRatio: 16 / 10, borderRadius: 14, overflow: 'hidden', backgroundColor: colors.slate[100], borderWidth: 1, borderColor: colors.slate[200] }}>
              <Image source={{ uri: im.url }} accessibilityLabel={`Dashboard picture ${k + 1}`} resizeMode="cover" style={{ width: '100%', height: '100%' }} />
              <Pressable disabled={busy} onPress={() => void remove(im.id)} hitSlop={8} accessibilityLabel={`Remove picture ${k + 1}`} style={{ position: 'absolute', right: 6, top: 6, width: 30, height: 30, borderRadius: 15, backgroundColor: colors.danger[700], alignItems: 'center', justifyContent: 'center', opacity: busy ? 0.6 : 1 }}><Icon name="Trash2" size={15} color="#fff" /></Pressable>
              <View style={{ position: 'absolute', left: 6, bottom: 6, borderRadius: 10, backgroundColor: 'rgba(15,23,42,0.7)', paddingHorizontal: 8, paddingVertical: 2 }}><Text variant="tiny" weight="bold" style={{ color: '#fff' }}>{k + 1}</Text></View>
            </View>
          ))}
        </View>
      ) : <View style={{ alignItems: 'center' }}><Avatar name={brand.name || 'H'} size={72} /></View>}
      <View style={{ gap: 8 }}>
        <Text variant="h3" numberOfLines={1}>{brand.name || 'Your hostel'}</Text>
        <Text variant="tiny" tone="muted">{brand.images.length} of {brand.maxImages} pictures</Text>
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          <Button size="sm" icon="ImagePlus" title={brand.images.length ? 'Add more pictures' : 'Add pictures'} loading={busy} disabled={!left || !brand.propertyId} onPress={() => void add()} />
          {brand.images.length > 1 && <Button size="sm" variant="ghost" icon="Trash2" title="Remove all" disabled={busy} onPress={() => void removeAll()} />}
        </View>
      </View>
    </Card>
  );
}
import { ROLE_LABEL } from '../../utils/rbac';
import { UpgradeBanner } from '../../components/UpgradeBanner';

export default function Account({ navigation }: any) {
  const user = useAuth((s) => s.user)!;
  const toast = useUI((s) => s.toast);
  const { data, loading, refreshing, reload } = useFetch<any>('/auth/sessions');
  const end = async (id: string) => { try { await api.delete(`/auth/sessions/${id}`); reload(); } catch (e) { toast(errMsg(e), 'warn'); } };
  const signOut = async () => { useNotifications.getState().reset(); await logout(); };
  return (
    <Screen bar={user.role === 'RESIDENT' ? 'resident' : 'staff'} title="Account & sessions" onRefresh={reload} refreshing={refreshing}>
      <UpgradeBanner />
      {user.role === 'OWNER' && <HostelBranding />}
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }} onPress={user.role === 'RESIDENT' ? () => navigation.navigate('ResidentProfile') : undefined}>
        <Avatar name={user.name} size={56} />
        <View style={{ flex: 1 }}>
          <Text variant="h3">{user.name}</Text>
          <Text variant="small" tone="muted">{user.email} · {ROLE_LABEL[user.role]}</Text>
          {user.role === 'RESIDENT' && <Text variant="tiny" tone="brand" weight="bold" style={{ marginTop: 2 }}>View your profile</Text>}
        </View>
        {user.role === 'RESIDENT' && <Icon name="ChevronRight" size={20} color={colors.slate[400]} />}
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
      <Button variant="danger" icon="LogOut" title="Sign out" onPress={() => void signOut()} />
    </Screen>
  );
}
