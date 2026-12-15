import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Image, NativeScrollEvent, NativeSyntheticEvent, ScrollView, View, useWindowDimensions } from 'react-native';
import { colors } from '../theme';
import { Text } from './ui';

export type BannerImage = { id: string; url: string };

/**
 * Home hero (owner/staff dashboard and the student home): the owner's pictures slide as a swipeable carousel.
 * Runs edge to edge (no gap at the left/right of the screen) and has no dark shading over the picture.
 * Auto-plays every few seconds (paused while the finger is on it), dots at the bottom, hostel name over the picture.
 * `bleed` is the horizontal padding of the surrounding screen that the carousel cancels out (Screen uses 16).
 */
export function BannerCarousel({ images, name, sub = 'Your hostel', bleed = 16 }: { images: BannerImage[]; name: string; sub?: string; bleed?: number }) {
  const { width: screenW } = useWindowDimensions();
  const w = Math.round(screenW);
  const [i, setI] = useState(0);
  const [dragging, setDragging] = useState(false);
  const ref = useRef<ScrollView>(null);
  const n = images.length;
  const h = Math.min(340, Math.round((w * 9) / 16));

  const goTo = useCallback((to: number, animated = true) => { if (!w || !n) return; const k = ((to % n) + n) % n; setI(k); ref.current?.scrollTo({ x: k * w, animated }); }, [w, n]);
  useEffect(() => { if (i >= n) setI(0); }, [n, i]);
  useEffect(() => {
    if (n < 2 || dragging || !w) return;
    const t = setInterval(() => goTo(i + 1), 4500);
    return () => clearInterval(t);
  }, [n, dragging, w, i, goTo]);
  const settle = (e: NativeSyntheticEvent<NativeScrollEvent>) => { setDragging(false); if (w) setI(Math.round(e.nativeEvent.contentOffset.x / w)); };

  return (
    <View style={{ width: w, height: h, marginHorizontal: -bleed, overflow: 'hidden', backgroundColor: colors.brand[300] }} accessibilityLabel={`${name} pictures`}>
      {n > 0 && w > 0 ? (
        <ScrollView ref={ref} horizontal pagingEnabled showsHorizontalScrollIndicator={false} onScrollBeginDrag={() => setDragging(true)} onMomentumScrollEnd={settle} onScrollEndDrag={(e) => { if (!e.nativeEvent.velocity?.x) settle(e); }} scrollEventThrottle={16}>
          {images.map((im, k) => <Image key={im.id} source={{ uri: im.url }} accessibilityLabel={`${name} picture ${k + 1} of ${n}`} resizeMode="cover" style={{ width: w, height: h }} />)}
        </ScrollView>
      ) : (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><Text variant="display" style={{ color: 'rgba(255,255,255,0.65)', fontSize: 64, lineHeight: 72, textAlign: 'center', includeFontPadding: false }}>{(name || 'H')[0]}</Text></View>
      )}
      <View pointerEvents="none" style={{ position: 'absolute', left: bleed, right: bleed, bottom: 12, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <Text variant="h2" numberOfLines={1} style={{ color: colors.white, textShadowColor: 'rgba(0,0,0,0.55)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 4 }}>{name}</Text>
          <Text variant="tiny" style={{ color: 'rgba(255,255,255,0.95)', textShadowColor: 'rgba(0,0,0,0.55)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 4 }}>{sub}</Text>
        </View>
        {n > 1 && (
          <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center', paddingBottom: 4 }}>
            {images.map((im, k) => <View key={im.id} style={{ height: 7, width: k === i ? 20 : 7, borderRadius: 4, backgroundColor: k === i ? colors.white : 'rgba(255,255,255,0.55)' }} />)}
          </View>
        )}
      </View>
    </View>
  );
}
