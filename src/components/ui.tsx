import React, { ReactNode, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, Alert, Animated, Easing, Modal, Platform, Pressable, ScrollView, StyleProp,
  StyleSheet, Text as RNText, TextInput, TextInputProps, TextProps, TextStyle, useWindowDimensions, View, ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Icons from 'lucide-react-native';
import { colors, fonts, radius, shadow } from '../theme';
import { useUI } from '../store/ui';
import { FormScroll, KeyboardAware, useKeyboardOverlap, useScrollIntoView } from './KeyboardAware';

/* ───────────── Icon (lucide, same icon set as the website) ───────────── */
export function Icon({ name, size = 18, color = colors.slate[600], strokeWidth = 2 }: { name: string; size?: number; color?: string; strokeWidth?: number }) {
  const C: any = (Icons as any)[name] || (Icons as any).Circle;
  return <C size={size} color={color} strokeWidth={strokeWidth} />;
}

/* ───────────── Typography ───────────── */
type Variant = 'display' | 'h1' | 'h2' | 'h3' | 'body' | 'small' | 'tiny' | 'label' | 'mono';
type Tone = 'default' | 'muted' | 'brand' | 'spark' | 'white' | 'brandLight' | 'sparkDark';
const SIZES: Record<Variant, { fontSize: number; lineHeight: number; font: keyof typeof fonts }> = {
  display: { fontSize: 40, lineHeight: 44, font: 'display' },
  h1: { fontSize: 26, lineHeight: 30, font: 'display' },
  h2: { fontSize: 21, lineHeight: 26, font: 'displayMd' },
  h3: { fontSize: 17, lineHeight: 22, font: 'displaySm' },
  body: { fontSize: 15, lineHeight: 21, font: 'body' },
  small: { fontSize: 13, lineHeight: 18, font: 'body' },
  tiny: { fontSize: 11, lineHeight: 15, font: 'medium' },
  label: { fontSize: 13, lineHeight: 18, font: 'medium' },
  mono: { fontSize: 12, lineHeight: 17, font: 'body' },
};
const TONES: Record<Tone, string> = {
  default: colors.slate[900], muted: colors.slate[500], brand: colors.brand[700], spark: colors.spark[600],
  white: colors.white, brandLight: colors.brand[200], sparkDark: colors.danger[800], // 'sparkDark' is the error/attention text colour: red
};
export function Text({ variant = 'body', tone = 'default', weight, style, children, ...rest }: TextProps & { variant?: Variant; tone?: Tone; weight?: 'medium' | 'semibold' | 'bold' }) {
  const v = SIZES[variant];
  const isHeading =
    variant === 'display' ||
    variant === 'h1' ||
    variant === 'h2' ||
    variant === 'h3';
  const family = isHeading ? fonts[v.font] : weight ? fonts[weight] : fonts[v.font];
  const base: TextStyle = { fontSize: v.fontSize, lineHeight: v.lineHeight, color: TONES[tone], fontFamily: family };
  if (variant === 'display') base.letterSpacing = -1.2; else if (variant === 'h1') base.letterSpacing = -0.7; else if (variant === 'h2') base.letterSpacing = -0.4; else if (variant === 'h3') base.letterSpacing = -0.2;
  if (variant === 'mono') base.fontFamily = Platform.OS === 'ios' ? 'Menlo' : 'monospace';
  if (!family && (variant === 'display' || variant === 'h1')) base.fontWeight = '700';
  else if (!family && (variant === 'h2' || variant === 'h3')) base.fontWeight = '600';
  return <RNText {...rest} style={[base, style]}>{children}</RNText>;
}

export const Row = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 8 }, style]}>{children}</View>;

/* ───────────── Buttons ───────────── */
type BtnVariant = 'primary' | 'spark' | 'ghost' | 'danger';
export function Button({ title, onPress, variant = 'primary', size = 'md', icon, loading, disabled, full, style }: {
  title: string; onPress?: () => void; variant?: BtnVariant; size?: 'md' | 'sm'; icon?: string; loading?: boolean; disabled?: boolean; full?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const isDisabled = disabled || loading;
  const palette = {
    primary: { bg: colors.brand[600], fg: colors.white, border: colors.brand[600] },
    spark: { bg: colors.spark[700], fg: colors.white, border: colors.spark[700] },
    ghost: { bg: colors.white, fg: colors.brand[800], border: colors.slate[200] },
    danger: { bg: colors.white, fg: colors.danger[800], border: colors.danger[300] },
  }[variant];
  const sm = size === 'sm';
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: sm ? radius.sm + 2 : radius.md, borderWidth: 1, borderColor: palette.border, backgroundColor: palette.bg, paddingHorizontal: sm ? 12 : 18, paddingVertical: sm ? 8 : 13, opacity: isDisabled ? 0.5 : pressed ? 0.88 : 1, transform: [{ scale: pressed ? 0.975 : 1 }] },
        variant === 'primary' && shadow.card,
        full && { alignSelf: 'stretch' },
        style,
      ]}
    >
      {loading ? <ActivityIndicator size="small" color={palette.fg} /> : icon ? <Icon name={icon} size={sm ? 14 : 17} color={palette.fg} /> : null}
      <Text variant={sm ? 'tiny' : 'label'} weight="bold" style={{ color: palette.fg, fontSize: sm ? 12 : 14 }}>{title}</Text>
    </Pressable>
  );
}

/* ───────────── Surfaces ───────────── */
export function Card({ children, style, onPress, disabled }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; disabled?: boolean }) {
  const base: ViewStyle = { backgroundColor: colors.white, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.slate[200], ...shadow.card };
  if (onPress) {
    return <Pressable onPress={onPress} disabled={disabled} style={({ pressed }) => [base, { padding: 16, opacity: pressed ? 0.92 : 1, transform: [{ scale: pressed ? 0.99 : 1 }] }, style]}>{children}</Pressable>;
  }
  return <View style={[base, { padding: 16 }, style]}>{children}</View>;
}

export function Badge({ label, tone = 'mute' }: { label: string; tone?: 'brand' | 'spark' | 'mute' }) {
  const p = { brand: [colors.brand[100], colors.brand[800]], spark: [colors.spark[100], colors.spark[800]], mute: [colors.slate[100], colors.slate[600]] }[tone];
  return (
    <View style={{ alignSelf: 'flex-start', backgroundColor: p[0], borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 }}>
      <Text variant="tiny" weight="bold" style={{ color: p[1], fontSize: 12 }}>{label}</Text>
    </View>
  );
}
export const statusBadge = (s: string) => {
  const good = ['PAID', 'ACTIVE', 'RESOLVED', 'APPROVED', 'CAPTURED', 'CONFIRMED', 'RECORDED', 'OUT'];
  const warn = ['OPEN', 'PENDING', 'ISSUED', 'PARTIAL', 'HOLD', 'PENDING_CHECKIN', 'NEW', 'HIGH', 'IN_PROGRESS'];
  return <Badge label={String(s).replace(/_/g, ' ').toLowerCase()} tone={good.includes(s) ? 'brand' : warn.includes(s) ? 'spark' : 'mute'} />;
};

export function Avatar({ name, size = 36 }: { name?: string; size?: number }) {
  // The line box equals the circle and font padding is off, so the initial sits in the exact middle on Android and iOS
  // (a line height smaller than the font size used to clip and push the letter off-centre).
  const fs = Math.round(size * 0.46);
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: colors.brand[400], alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
      <RNText
        allowFontScaling={false}
        style={{ fontFamily: fonts.displaySm, fontWeight: fonts.displaySm ? undefined : '700', fontSize: fs, lineHeight: size, height: size, width: size, textAlign: 'center', textAlignVertical: 'center', includeFontPadding: false, color: colors.slate[900] }}
      >
        {name?.trim()?.[0]?.toUpperCase() || '?'}
      </RNText>
    </View>
  );
}

export function IconTile({ icon, tone = 'brand', size = 44 }: { icon: string; tone?: 'brand' | 'spark'; size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: tone === 'spark' ? colors.spark[100] : colors.brand[100] }}>
      <Icon name={icon} size={size * 0.45} color={tone === 'spark' ? colors.spark[700] : colors.brand[700]} />
    </View>
  );
}

export function Skeleton({ height = 48, style }: { height?: number; style?: StyleProp<ViewStyle> }) {
  const o = useRef(new Animated.Value(0.5)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(o, { toValue: 1, duration: 700, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      Animated.timing(o, { toValue: 0.5, duration: 700, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [o]);
  return <Animated.View style={[{ height, borderRadius: radius.md, backgroundColor: colors.slate[200], opacity: o }, style]} />;
}
export const SkeletonList = ({ count = 4, height = 72 }: { count?: number; height?: number }) => (
  <View style={{ gap: 10 }}>{Array.from({ length: count }).map((_, i) => <Skeleton key={i} height={height} />)}</View>
);

export function ErrorBanner({ msg }: { msg?: string }) {
  if (!msg) return null;
  return (
    <View accessibilityRole="alert" style={{ backgroundColor: colors.danger[100], borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 10 }}>
      <Text variant="small" weight="medium" tone="sparkDark">{msg}</Text>
    </View>
  );
}
export function InfoBanner({ msg }: { msg?: string }) {
  if (!msg) return null;
  return (
    <View style={{ backgroundColor: colors.brand[50], borderRadius: radius.md, padding: 12 }}>
      <Text variant="small" style={{ color: colors.brand[800] }}>{msg}</Text>
    </View>
  );
}
export function Empty({ text = 'Nothing here yet.' }: { text?: string }) {
  return (
    <Card style={{ alignItems: 'center', paddingVertical: 36 }}>
      <Text variant="small" tone="muted" style={{ textAlign: 'center' }}>{text}</Text>
    </Card>
  );
}
export function LoadError({ msg, onRetry }: { msg: string; onRetry?: () => void }) {
  return (
    <Card style={{ gap: 12, alignItems: 'center' }}>
      <ErrorBanner msg={msg} />
      {onRetry && <Button title="Try again" variant="ghost" onPress={onRetry} />}
    </Card>
  );
}

export function PageHeader({ title, sub, action }: { title: string; sub?: string; action?: ReactNode }) {
  return (
    <View style={{ marginBottom: 16, gap: 10 }}>
      <View>
        <Text variant="h1">{title}</Text>
        {!!sub && <Text variant="small" tone="muted" style={{ marginTop: 4 }}>{sub}</Text>}
      </View>
      {action ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{action}</View> : null}
    </View>
  );
}

export interface Metric { label: string; value: ReactNode; hint?: string; icon?: string; tone?: 'brand' | 'spark' }
export function MetricCards({ items }: { items: Metric[] }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
      {items.map((m) => (
        <Card key={m.label} style={{ width: '47.5%', flexGrow: 1, padding: 14 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <Text variant="small" tone="muted" style={{ flex: 1 }}>{m.label}</Text>
            {m.icon ? <IconTile icon={m.icon} tone={m.tone} size={34} /> : null}
          </View>
          <Text variant="h1" style={{ marginTop: 8 }}>{m.value}</Text>
          {!!m.hint && <Text variant="tiny" tone="muted" style={{ marginTop: 2 }}>{m.hint}</Text>}
        </Card>
      ))}
    </View>
  );
}

/* ───────────── Form controls ───────────── */
export function Field({ label, hint, error, secure, style, lines, ...rest }: TextInputProps & { label?: string; hint?: string; error?: string; secure?: boolean; lines?: number }) {
  const [show, setShow] = useState(false);
  const [focus, setFocus] = useState(false);
  const wrap = useRef<View>(null);
  const scrollIntoView = useScrollIntoView();
  return (
    <View ref={wrap} collapsable={false} style={[{ gap: 6 }, style]}>
      {!!label && <Text variant="label" style={{ color: colors.slate[700] }}>{label}</Text>}
      <View style={{ justifyContent: 'center' }}>
        <TextInput
          placeholderTextColor={colors.slate[400]}
          {...rest}
          secureTextEntry={secure && !show}
          onFocus={(e) => { setFocus(true); scrollIntoView?.(wrap.current); rest.onFocus?.(e); }}
          onBlur={(e) => { setFocus(false); rest.onBlur?.(e); }}
          style={[{
            backgroundColor: colors.white, borderRadius: radius.md, borderWidth: focus ? 2 : 1, borderColor: focus ? colors.brand[600] : colors.slate[200],
            paddingHorizontal: 14, paddingVertical: rest.multiline ? 12 : 12, paddingRight: secure ? 44 : 14, fontSize: 15, color: colors.slate[900], fontFamily: fonts.body,
            opacity: rest.editable === false ? 0.6 : 1, minHeight: rest.multiline ? (lines ? lines * 21 + 24 : 110) : undefined, textAlignVertical: rest.multiline ? 'top' : 'center',
          }]}
        />
        {secure && (
          <Pressable onPress={() => setShow((s) => !s)} hitSlop={10} style={{ position: 'absolute', right: 14 }} accessibilityLabel="Toggle password visibility">
            <Icon name={show ? 'EyeOff' : 'Eye'} size={18} color={colors.slate[400]} />
          </Pressable>
        )}
      </View>
      {!!hint && <Text variant="tiny" tone="muted">{hint}</Text>}
      {!!error && <Text variant="tiny" tone="sparkDark">{error}</Text>}
    </View>
  );
}

export function Segmented<T extends string>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <View style={{ flexDirection: 'row', backgroundColor: colors.slate[100], borderRadius: radius.lg, padding: 4, alignSelf: 'flex-start' }}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable key={o.value} onPress={() => onChange(o.value)} style={{ paddingHorizontal: 16, paddingVertical: 9, borderRadius: radius.md, backgroundColor: on ? colors.white : 'transparent', ...(on ? shadow.card : {}) }}>
            <Text variant="label" weight="bold" style={{ color: on ? colors.brand[800] : colors.slate[500], fontSize: 13 }}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Horizontal pill tabs for longer lists (platform admin) */
export function PillTabs<T extends string>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 2 }}>
      {options.map((o) => <Button key={o.value} size="sm" title={o.label} variant={o.value === value ? 'primary' : 'ghost'} onPress={() => onChange(o.value)} />)}
    </ScrollView>
  );
}

export function Select({ label, value, options, onChange, placeholder = 'Select…', disabled, hint }: {
  label?: string; value: string; options: { value: string; label: string }[]; onChange: (v: string) => void; placeholder?: string; disabled?: boolean; hint?: string;
}) {
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.value === value);
  return (
    <View style={{ gap: 6 }}>
      {!!label && <Text variant="label" style={{ color: colors.slate[700] }}>{label}</Text>}
      <Pressable disabled={disabled} onPress={() => setOpen(true)} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.white, borderRadius: radius.md, borderWidth: 1, borderColor: colors.slate[200], paddingHorizontal: 14, paddingVertical: 13, opacity: disabled ? 0.6 : 1 }}>
        <Text variant="body" tone={current ? 'default' : 'muted'} numberOfLines={1} style={{ flex: 1 }}>{current?.label || placeholder}</Text>
        <Icon name="ChevronDown" size={18} color={colors.slate[400]} />
      </Pressable>
      {!!hint && <Text variant="tiny" tone="muted">{hint}</Text>}
      <Sheet open={open} title={label || 'Choose'} onClose={() => setOpen(false)}>
        <View style={{ gap: 6 }}>
          {!options.length && <Text variant="small" tone="muted">No options available.</Text>}
          {options.map((o) => {
            const on = o.value === value;
            return (
              <Pressable key={o.value} onPress={() => { onChange(o.value); setOpen(false); }} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14, borderRadius: radius.md, backgroundColor: on ? colors.brand[50] : colors.slate[50], borderWidth: 1, borderColor: on ? colors.brand[300] : 'transparent' }}>
                <Text variant="body" weight={on ? 'bold' : undefined} style={{ flex: 1 }}>{o.label}</Text>
                {on && <Icon name="Check" size={18} color={colors.brand[700]} />}
              </Pressable>
            );
          })}
        </View>
      </Sheet>
    </View>
  );
}

/* ───────────── Bottom sheet (replaces the web modal) ───────────── */
export function Sheet({ open, title, onClose, children }: { open: boolean; title: string; onClose: () => void; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAware style={{ justifyContent: 'flex-end' }}>
        <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(8,17,48,0.55)' }]} onPress={onClose} accessibilityLabel="Close" />
        <SheetBody title={title} onClose={onClose} maxH={height - insets.top - 12} bottomInset={insets.bottom}>{children}</SheetBody>
        <Toaster />
      </KeyboardAware>
    </Modal>
  );
}

/** Sheet content. Its max height shrinks while the keyboard is open so the form stays scrollable above it. */
function SheetBody({ title, onClose, maxH, bottomInset, children }: { title: string; onClose: () => void; maxH: number; bottomInset: number; children: ReactNode }) {
  const kb = useKeyboardOverlap();
  return (
    <View style={{ backgroundColor: colors.white, borderTopLeftRadius: radius.xl + 4, borderTopRightRadius: radius.xl + 4, maxHeight: Math.min(maxH * 0.9, maxH - kb), paddingTop: 18, paddingHorizontal: 20 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
        <Text variant="h2" style={{ flex: 1, paddingRight: 12 }} numberOfLines={2}>{title}</Text>
        <Pressable onPress={onClose} hitSlop={10} accessibilityLabel="Close dialog" style={{ padding: 6, borderRadius: 10, backgroundColor: colors.slate[100] }}>
          <Icon name="X" size={18} color={colors.slate[600]} />
        </Pressable>
      </View>
      <FormScroll showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: (kb > 0 ? 16 : Math.max(bottomInset, 12) + 12), gap: 14 }}>
        {children}
      </FormScroll>
    </View>
  );
}

export function ConfirmSheet({ open, title, body, confirmLabel, onConfirm, onClose, busy, danger }: { open: boolean; title: string; body: ReactNode; confirmLabel: string; onConfirm: () => void; onClose: () => void; busy?: boolean; danger?: boolean }) {
  return (
    <Sheet open={open} title={title} onClose={onClose}>
      {typeof body === 'string' ? <Text variant="small" tone="muted">{body}</Text> : body}
      <View style={{ flexDirection: 'row', gap: 10, justifyContent: 'flex-end' }}>
        <Button title="Cancel" variant="ghost" onPress={onClose} />
        <Button title={confirmLabel} variant={danger ? 'danger' : 'primary'} loading={busy} onPress={onConfirm} />
      </View>
    </Sheet>
  );
}

/** Replacement for window.prompt (works on iOS and Android) */
export function PromptSheet({ open, title, label, placeholder, confirmLabel = 'Confirm', onSubmit, onClose }: { open: boolean; title: string; label: string; placeholder?: string; confirmLabel?: string; onSubmit: (value: string) => void; onClose: () => void }) {
  const [v, setV] = useState('');
  useEffect(() => { if (open) setV(''); }, [open]);
  return (
    <Sheet open={open} title={title} onClose={onClose}>
      <Field label={label} placeholder={placeholder} value={v} onChangeText={setV} autoFocus />
      <Button title={confirmLabel} disabled={!v.trim()} onPress={() => { onSubmit(v.trim()); onClose(); }} />
    </Sheet>
  );
}

/** Replacement for window.confirm. iOS uses the native alert; Android uses ConfirmHost (same look as the iOS alert). */
export const confirmAction = (title: string, message: string, confirmText = 'Confirm') =>
  new Promise<boolean>((resolve) => {
    if (Platform.OS === 'ios') {
      Alert.alert(title, message, [
        { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
        { text: confirmText, style: 'destructive', onPress: () => resolve(true) },
      ], { cancelable: true, onDismiss: () => resolve(false) });
      return;
    }
    useUI.getState().openDialog({ title, message, confirmText, resolve });
  });

/** Android confirm dialog styled like the iOS alert: centred card, title + message, two full-width buttons split by hairlines. Mounted once in App.tsx. */
export function ConfirmHost() {
  const dialog = useUI((s) => s.dialog);
  const close = useUI((s) => s.closeDialog);
  const { width } = useWindowDimensions();
  if (Platform.OS === 'ios') return null;
  const w = Math.min(width - 56, 320);
  const line = colors.slate[200];
  return (
    <Modal visible={!!dialog} transparent animationType="fade" onRequestClose={() => close(false)} statusBarTranslucent>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(8,17,48,0.5)', padding: 28 }}>
        <Pressable style={StyleSheet.absoluteFill} onPress={() => close(false)} accessibilityLabel="Dismiss" />
        <View accessibilityViewIsModal style={{ width: w, backgroundColor: colors.white, borderRadius: 18, overflow: 'hidden' }}>
          <View style={{ paddingHorizontal: 20, paddingTop: 22, paddingBottom: 20, gap: 6, alignItems: 'center' }}>
            <Text variant="h3" style={{ textAlign: 'center' }}>{dialog?.title}</Text>
            <Text variant="small" tone="muted" style={{ textAlign: 'center' }}>{dialog?.message}</Text>
          </View>
          <View style={{ flexDirection: 'row', borderTopWidth: 1, borderTopColor: line }}>
            <Pressable onPress={() => close(false)} android_ripple={{ color: colors.slate[100] }} accessibilityRole="button" style={{ flex: 1, paddingVertical: 14, alignItems: 'center', borderRightWidth: 1, borderRightColor: line }}>
              <Text variant="body" weight="semibold" style={{ color: colors.brand[700] }}>Cancel</Text>
            </Pressable>
            <Pressable onPress={() => close(true)} android_ripple={{ color: colors.danger[100] }} accessibilityRole="button" style={{ flex: 1, paddingVertical: 14, alignItems: 'center' }}>
              <Text variant="body" weight="bold" style={{ color: colors.danger[700] }}>{dialog?.confirmText}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

/* ───────────── Toasts ───────────── */
export function Toaster() {
  const toasts = useUI((s) => s.toasts);
  const insets = useSafeAreaInsets();
  if (!toasts.length) return null;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 16, right: 16, top: insets.top + 8, gap: 8, zIndex: 999 }}>
      {toasts.map((t) => (
        <View key={t.id} style={{ backgroundColor: t.tone === 'warn' ? colors.danger[100] : colors.slate[800], borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 12, ...shadow.lift }}>
          <Text variant="small" weight="semibold" style={{ color: t.tone === 'warn' ? colors.danger[900] : colors.white }}>{t.text}</Text>
        </View>
      ))}
    </View>
  );
}

/* ───────────── Misc ───────────── */
export const Divider = () => <View style={{ height: 1, backgroundColor: colors.slate[100] }} />;
export const KV = ({ k, v }: { k: string; v: ReactNode }) => (
  <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
    <Text variant="small" tone="muted">{k}</Text>
    <Text variant="small" weight="semibold" style={{ flexShrink: 1, textAlign: 'right' }}>{v}</Text>
  </View>
);
