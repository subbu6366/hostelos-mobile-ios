import React, { ReactNode, useState } from 'react';
import { ActivityIndicator, Image, ImageSourcePropType, Modal, Pressable, StyleProp, useWindowDimensions, View, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius } from '../theme';
import { Icon, Text } from './ui';

type Src = ImageSourcePropType; // { uri, headers? } | require()

/** Reads the picture's real aspect ratio once it loads (clamped so a very tall scan or panorama can't break the layout). */
function useAspect(initial = 4 / 3) {
  const [ar, setAr] = useState(initial);
  const onLoad = (e: any) => {
    const s = e?.nativeEvent?.source;
    if (s?.width && s?.height) setAr(Math.min(2.4, Math.max(0.55, s.width / s.height)));
  };
  return { ar, onLoad };
}

/**
 * Preview dialog. The picture panel is 50% of the screen width (min 220, max 90%) on phones, tablets and desktop-size
 * windows alike. Tap outside, the close button or the Android back button to dismiss.
 */
export function ImagePreviewModal({ open, onClose, source, alt = 'Preview', aspect = 4 / 3 }: { open: boolean; onClose: () => void; source?: Src | null; alt?: string; aspect?: number }) {
  const { width: W, height: H } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const w = Math.min(W * 0.9, Math.max(220, W * 0.5));
  const { ar, onLoad } = useAspect(aspect);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(true);
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent supportedOrientations={['portrait', 'landscape']}>
      <Pressable accessibilityLabel="Close preview" onPress={onClose} style={{ flex: 1, backgroundColor: 'rgba(15,23,42,0.85)', alignItems: 'center', justifyContent: 'center', paddingTop: insets.top + 12, paddingBottom: insets.bottom + 12, paddingHorizontal: 12 }}>
        <Pressable onPress={() => undefined} accessible={false} style={{ width: w }}>
          <View style={{ width: '100%', aspectRatio: ar, maxHeight: H * 0.8, borderRadius: radius.lg, backgroundColor: colors.white, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
            {source && !failed
              ? <Image accessibilityLabel={alt} source={source} resizeMode="contain" onLoad={onLoad} onLoadEnd={() => setLoading(false)} onError={() => { setFailed(true); setLoading(false); }} style={{ width: '100%', height: '100%' }} />
              : <Text variant="small" tone="muted" style={{ textAlign: 'center', padding: 8 }}>Could not load the image.</Text>}
            {loading && source && !failed && <View style={{ position: 'absolute' }}><ActivityIndicator color={colors.slate[400]} /></View>}
          </View>
          <Pressable onPress={onClose} hitSlop={10} accessibilityLabel="Close" style={{ position: 'absolute', right: -8, top: -8, width: 34, height: 34, borderRadius: 17, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="X" size={18} color={colors.slate[900]} />
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

/**
 * Reusable image card: the picture fills 100% of the parent's width (height follows the real aspect ratio), an optional
 * caption sits underneath, and tapping the picture opens the 50% preview modal.
 */
export function ImageCard({ source, alt, caption, meta, onDelete, fit = 'cover', framed = true, maxHeight = 320, style }: {
  source?: Src | null; alt: string; caption?: ReactNode; meta?: string; onDelete?: () => void;
  fit?: 'cover' | 'contain'; framed?: boolean; maxHeight?: number; style?: StyleProp<ViewStyle>;
}) {
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(true);
  const { ar, onLoad } = useAspect();
  const frame: ViewStyle = framed ? { borderWidth: 1, borderColor: colors.slate[200], borderRadius: radius.lg, backgroundColor: colors.white, overflow: 'hidden' } : { borderRadius: radius.lg, overflow: 'hidden' };
  return (
    <View style={[{ width: '100%' }, frame, style]}>
      <Pressable onPress={() => source && !failed && setOpen(true)} accessibilityRole="imagebutton" accessibilityLabel={`Preview ${alt}`} style={{ width: '100%', aspectRatio: 16 / 7, maxHeight, backgroundColor: fit === 'contain' ? colors.slate[50] : colors.slate[100], alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
        {source && !failed
          ? <Image source={source} accessibilityLabel={alt} resizeMode={fit} onLoad={onLoad} onLoadEnd={() => setLoading(false)} onError={() => { setFailed(true); setLoading(false); }} style={{ width: '100%', height: '100%' }} />
          : <Text variant="small" tone="muted" style={{ textAlign: 'center', padding: 8 }}>Could not load</Text>}
        {loading && source && !failed && <View style={{ position: 'absolute' }}><ActivityIndicator color={colors.slate[400]} /></View>}
      </Pressable>
      {(!!caption || !!meta) && (
        <View style={{ paddingHorizontal: 12, paddingVertical: 10 }}>
          {typeof caption === 'string' ? <Text variant="body" weight="semibold" numberOfLines={1}>{caption}</Text> : caption}
          {!!meta && <Text variant="tiny" tone="muted" numberOfLines={1}>{meta}</Text>}
        </View>
      )}
      {onDelete && <Pressable onPress={onDelete} hitSlop={8} accessibilityLabel={`Delete ${alt}`} style={{ position: 'absolute', right: 8, top: 8, width: 32, height: 32, borderRadius: 16, backgroundColor: colors.danger[700], alignItems: 'center', justifyContent: 'center' }}><Icon name="Trash2" size={16} color="#fff" /></Pressable>}
      <ImagePreviewModal open={open} onClose={() => setOpen(false)} source={source} alt={alt} aspect={ar} />
    </View>
  );
}
