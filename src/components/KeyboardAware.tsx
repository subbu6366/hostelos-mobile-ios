import React, { ReactNode, createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Keyboard, KeyboardEvent, LayoutChangeEvent, Platform, ScrollView, StyleProp, View, ViewStyle } from 'react-native';

/**
 * Keeps whatever is typed visible above the on-screen keyboard — on Android (incl. edge-to-edge, where the
 * window no longer resizes) and iOS, for plain screens AND for modal bottom sheets.
 *
 * It measures how much of THIS view the keyboard actually covers and pads the bottom by exactly that much,
 * so it is correct whether or not the OS already resized the window (no double offset).
 */
export function KeyboardAware({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const ref = useRef<View>(null);
  const kbTop = useRef<number | null>(null); // screen Y of the keyboard's top edge, null when hidden
  const [overlap, setOverlap] = useState(0);

  const recalc = useCallback(() => {
    if (kbTop.current == null) { setOverlap(0); return; }
    ref.current?.measureInWindow((_x, y, _w, h) => {
      if (kbTop.current == null) return;
      setOverlap(Math.max(0, Math.round(y + h - (kbTop.current as number))));
    });
  }, []);

  useEffect(() => {
    const ios = Platform.OS === 'ios';
    const onShow = (e: KeyboardEvent) => {
      kbTop.current = e.endCoordinates.screenY; recalc();
      setTimeout(recalc, 350); // re-measure once a sliding Modal / the OS resize has settled
    };
    const onHide = () => { kbTop.current = null; setOverlap(0); };
    const subs = [
      Keyboard.addListener(ios ? 'keyboardWillChangeFrame' : 'keyboardDidShow', (e) => (e.endCoordinates.height > 0 ? onShow(e) : onHide())),
      Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', onHide),
    ];
    // The keyboard may already be open when this view mounts (e.g. a sheet with autoFocus).
    try { const m = Keyboard.isVisible() ? Keyboard.metrics() : undefined; if (m && m.height > 0) { kbTop.current = m.screenY; recalc(); setTimeout(recalc, 350); } } catch { /* older RN */ }
    return () => subs.forEach((s) => s.remove());
  }, [recalc]);

  // If the OS resizes the window after the keyboard opens, re-measure so we never pad twice.
  const onLayout = (_e: LayoutChangeEvent) => { if (kbTop.current != null) recalc(); };

  return (
    <KeyboardOverlapContext.Provider value={overlap}>
      <View ref={ref} collapsable={false} onLayout={onLayout} style={[{ flex: 1 }, style, { paddingBottom: overlap }]}>
        {children}
      </View>
    </KeyboardOverlapContext.Provider>
  );
}

/** Current keyboard overlap (px) of the nearest <KeyboardAware>; 0 when the keyboard is hidden. */
const KeyboardOverlapContext = createContext(0);
export const useKeyboardOverlap = () => useContext(KeyboardOverlapContext);

/** A ScrollView that scrolls the focused input into view (Field calls scrollIntoView on focus). */
const ScrollCtx = createContext<{ scrollIntoView: (target: View | null) => void } | null>(null);
export const useScrollIntoView = () => useContext(ScrollCtx)?.scrollIntoView;

export const FormScroll = React.forwardRef<ScrollView, React.ComponentProps<typeof ScrollView>>(function FormScroll(props, fwd) {
  const inner = useRef<ScrollView>(null);
  const y = useRef(0);
  const scrollIntoView = useCallback((target: View | null) => {
    if (!target) return;
    setTimeout(() => {
      try {
        const host: any = inner.current;
        const content = host?.getInnerViewRef?.() ?? host?.getInnerViewNode?.();
        if (!content) return;
        (target as any).measureLayout(content, (_x: number, ty: number) => {
          host.scrollTo({ y: Math.max(0, ty - 96), animated: true });
        }, () => {});
      } catch { /* best effort */ }
    }, 280); // wait for the keyboard animation
  }, []);
  return (
    <ScrollCtx.Provider value={{ scrollIntoView }}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
        onScroll={(e) => { y.current = e.nativeEvent.contentOffset.y; props.onScroll?.(e); }}
        scrollEventThrottle={16}
        {...props}
        ref={(r) => { (inner as any).current = r; if (typeof fwd === 'function') fwd(r); else if (fwd) (fwd as any).current = r; }}
      />
    </ScrollCtx.Provider>
  );
});
