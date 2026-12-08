import React, { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme';
import { Logo } from './Logo';
import { FormScroll, KeyboardAware } from './KeyboardAware';
import { Text, Toaster } from './ui';

/**
 * Mobile auth layout: logo on top, the form centred vertically in the remaining space.
 * (The website's animated bed-grid hero is intentionally not shown on mobile.)
 * `hero` is accepted for backwards compatibility and ignored.
 */
export function AuthFrame({ children }: { children: ReactNode; hero?: boolean }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: colors.slate[50] }}>
      <KeyboardAware>
        <FormScroll contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingTop: insets.top + 24, paddingBottom: 24 + insets.bottom, paddingHorizontal: 22 }}>
          <View style={{ alignItems: 'center', marginBottom: 28 }}>
            <Logo />
          </View>
          <View style={{ gap: 16 }}>{children}</View>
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
