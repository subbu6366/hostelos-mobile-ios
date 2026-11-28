import React, { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme';
import { Logo } from './Logo';
import { LiveBedGrid } from './LiveBedGrid';
import { Icon, Text, Toaster } from './ui';

/** Mobile version of the website's AuthLayout: brand hero on top, form below. */
export function AuthFrame({ children, hero = true, onServer }: { children: ReactNode; hero?: boolean; onServer?: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: colors.slate[50] }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1 }}>
          <View style={{ backgroundColor: colors.brand[800], paddingTop: insets.top + 18, paddingHorizontal: 22, paddingBottom: 22, overflow: 'hidden' }}>
            <View style={{ position: 'absolute', right: -60, top: -60, width: 200, height: 200, borderRadius: 100, backgroundColor: 'rgba(79,70,229,0.55)' }} />
            <View style={{ position: 'absolute', left: -50, bottom: -70, width: 170, height: 170, borderRadius: 85, backgroundColor: 'rgba(245,158,11,0.28)' }} />
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Logo light />
              {onServer && (
                <Pressable onPress={onServer} hitSlop={10} accessibilityLabel="Server settings" style={{ padding: 8, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.14)' }}>
                  <Icon name="Settings" size={18} color={colors.white} />
                </Pressable>
              )}
            </View>
            {hero && (
              <View style={{ marginTop: 18, gap: 14 }}>
                <Text variant="h1" tone="white" style={{ fontSize: 24, lineHeight: 28 }}>Every bed accounted for. Every rupee reconciled.</Text>
                <LiveBedGrid />
              </View>
            )}
          </View>
          <View style={{ padding: 22, gap: 16, paddingBottom: 32 + insets.bottom }}>{children}</View>
        </ScrollView>
      </KeyboardAvoidingView>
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
