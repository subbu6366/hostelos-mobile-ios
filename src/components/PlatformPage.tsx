import React, { ReactNode, useState } from 'react';
import { Pressable, RefreshControl, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { usePlatformData } from '../store/platformData';
import { colors } from '../theme';
import { FormScroll, KeyboardAware } from './KeyboardAware';
import { ErrorBanner, Icon, PageHeader, Text, Toaster } from './ui';
import { APP_NAME } from '../brand';

/** Common frame for every super-admin screen: header, pull-to-refresh, keyboard-safe scrolling, shared error banner. */
export function PlatformPage({ title, sub, action, back, children }: { title: string; sub?: string; action?: ReactNode; back?: boolean; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const nav = useNavigation<any>();
  const error = usePlatformData((s) => s.error);
  const load = usePlatformData((s) => s.load);
  const unread = usePlatformData((s) => s.unread);
  const [refreshing, setRefreshing] = useState(false);
  return (
    <View style={{ flex: 1, backgroundColor: colors.slate[50] }}>
      <SafeAreaView edges={['top']} style={{ backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.slate[200] }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 12 }}>
          {back ? (
            <Pressable onPress={() => nav.goBack()} hitSlop={10} accessibilityLabel="Go back" style={{ padding: 6, borderRadius: 12, backgroundColor: colors.slate[100] }}>
              <Icon name="ChevronLeft" size={22} color={colors.brand[800]} />
            </Pressable>
          ) : null}
          <View style={{ flex: 1 }}>
            <Text variant="tiny" weight="bold" tone="brand" style={{ letterSpacing: 1.5 }}>{APP_NAME.toUpperCase()} · PLATFORM</Text>
          </View>
          <Pressable onPress={() => nav.navigate('PlatformNotifications')} hitSlop={10} accessibilityLabel={unread ? `Notifications, ${unread} unread` : 'Notifications'} style={{ padding: 8, borderRadius: 12, backgroundColor: colors.slate[100] }}>
            <Icon name="Bell" size={22} color={colors.slate[700]} />
            {unread > 0 && (
              <View style={{ position: 'absolute', right: -2, top: -2, minWidth: 18, height: 18, paddingHorizontal: 4, borderRadius: 9, backgroundColor: colors.danger[500], alignItems: 'center', justifyContent: 'center' }}>
                <Text variant="tiny" weight="bold" style={{ color: colors.white, fontSize: 10, lineHeight: 12 }}>{unread > 9 ? '9+' : unread}</Text>
              </View>
            )}
          </Pressable>
        </View>
      </SafeAreaView>
      <KeyboardAware>
        <FormScroll
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} tintColor={colors.brand[700]} colors={[colors.brand[700]]} />}
          contentContainerStyle={{ padding: 16, paddingBottom: 28 + insets.bottom, gap: 14 }}
        >
          <PageHeader title={title} sub={sub} action={action} />
          <ErrorBanner msg={error} />
          {children}
        </FormScroll>
      </KeyboardAware>
      <Toaster />
    </View>
  );
}
