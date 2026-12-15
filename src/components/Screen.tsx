import React, { ReactNode, useState } from 'react';
import { Pressable, RefreshControl, StyleProp, View, ViewStyle } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { colors } from '../theme';
import { useNotifications } from '../store/notifications';
import { Logo, LogoMark } from './Logo';
import { FormScroll, KeyboardAware } from './KeyboardAware';
import { NotificationsSheet } from './NotificationsSheet';
import { PropertySwitcher } from './PropertySwitcher';
import { Icon, PageHeader, Text, Toaster } from './ui';

type Bar = 'staff' | 'resident' | 'plain';

export function AppBar({ bar }: { bar: Bar }) {
  const nav = useNavigation<any>();
  const unread = useNotifications((s) => s.unread);
  const [open, setOpen] = useState(false);
  const canBack = nav.getState?.()?.type === 'stack' && nav.canGoBack(); // tab screens don't show a back arrow
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.slate[200], backgroundColor: colors.white }}>
      {canBack ? (
        <Pressable onPress={() => nav.goBack()} hitSlop={10} accessibilityLabel="Go back" style={{ padding: 6, borderRadius: 12, backgroundColor: colors.slate[100] }}>
          <Icon name="ChevronLeft" size={22} color={colors.brand[800]} />
        </Pressable>
      ) : bar === 'resident' ? <Logo size={30} /> : <LogoMark size={30} />}
      {bar === 'staff' ? <PropertySwitcher /> : <View style={{ flex: 1 }} />}
      {bar !== 'plain' && (
        <Pressable onPress={() => setOpen(true)} hitSlop={10} accessibilityLabel="Notifications" style={{ padding: 8 }}>
          <Icon name="Bell" size={22} color={colors.slate[600]} />
          {unread > 0 && (
            <View style={{ position: 'absolute', right: 2, top: 2, minWidth: 16, height: 16, borderRadius: 8, backgroundColor: colors.danger[500], alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 }}>
              <Text variant="tiny" weight="bold" style={{ color: colors.white, fontSize: 10, lineHeight: 13 }}>{unread > 9 ? '9+' : unread}</Text>
            </View>
          )}
        </Pressable>
      )}
      <NotificationsSheet open={open} onClose={() => setOpen(false)} />
    </View>
  );
}

export function Screen({ title, sub, action, children, onRefresh, refreshing, scroll = true, bar = 'staff', contentStyle }: {
  title?: string; sub?: string; action?: ReactNode; children: ReactNode; onRefresh?: () => void; refreshing?: boolean; scroll?: boolean; bar?: Bar; contentStyle?: StyleProp<ViewStyle>;
}) {
  const insets = useSafeAreaInsets();
  const header = title ? <PageHeader title={title} sub={sub} action={action} /> : null;
  return (
    <View style={{ flex: 1, backgroundColor: colors.slate[50] }}>
      <SafeAreaView edges={['top']} style={{ backgroundColor: colors.white }}>
        <AppBar bar={bar} />
      </SafeAreaView>
      <KeyboardAware>
      {scroll ? (
        <FormScroll
          refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={colors.brand[700]} colors={[colors.brand[700]]} /> : undefined}
          contentContainerStyle={[{ padding: 16, paddingBottom: 28 + insets.bottom, gap: 14 }, contentStyle]}
        >
          {header}
          {children}
        </FormScroll>
      ) : (
        <View style={[{ flex: 1, padding: 16, paddingBottom: 12 + insets.bottom }, contentStyle]}>
          {header}
          {children}
        </View>
      )}
      </KeyboardAware>
      <Toaster />
    </View>
  );
}
