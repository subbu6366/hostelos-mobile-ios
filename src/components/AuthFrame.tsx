import React, { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme';
import { Logo } from './Logo';
import { FormScroll, KeyboardAware } from './KeyboardAware';
import { Text, Toaster } from './ui';

/**
 * Mobile auth layout: logo on top, the form centred vertically in the remaining space.
 * (The website's animated bed-grid hero is intentionally not shown on mobile.)
 * Navy GenStayX header with the logo, then a rounded light sheet holding the form (max 480px wide so tablets stay tidy).
 * `hero` is accepted for backwards compatibility and ignored.
 */
export function AuthFrame({ children }: { children: ReactNode; hero?: boolean }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: colors.slate[900] }}>
      <StatusBar style="light" />
      <KeyboardAware>
        <FormScroll contentContainerStyle={{ flexGrow: 1 }}>
          <View style={{ alignItems: 'center', paddingTop: insets.top + 28, paddingBottom: 28 }}>
            <Logo light size={44} />
          </View>
          <View style={{ flexGrow: 1, backgroundColor: colors.slate[50], borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 22, paddingTop: 28, paddingBottom: 24 + insets.bottom }}>
            <View style={{ width: '100%', maxWidth: 480, alignSelf: 'center', gap: 16 }}>{children}</View>
          </View>
        </FormScroll>
      </KeyboardAware>
      <Toaster />
    </View>
  );
}

export const AuthTitle = ({ title, sub }: { title: string; sub?: string }) => (
  <View style={{ gap: 4 }}>
    <Text variant="h1" style={{ fontSize: 28, lineHeight: 32 }}>{title}</Text>
    {!!sub && <Text variant="body" tone="muted">{sub}</Text>}
  </View>
);

export const LinkText = ({ label, onPress, center = true }: { label: string; onPress: () => void; center?: boolean }) => (
  <Pressable onPress={onPress} hitSlop={8}>
    <Text variant="label" weight="bold" tone="brand" style={{ textAlign: center ? 'center' : 'right' }}>{label}</Text>
  </Pressable>
);
