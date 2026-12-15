import React, { useMemo, useRef } from 'react';
import { ActivityIndicator, Linking, Modal, Platform, Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView, WebViewMessageEvent } from 'react-native-webview';
import { create } from 'zustand';
import { colors } from '../theme';
import { Icon, Text } from '../components/ui';
import { APP_NAME } from '../brand';

/**
 * Razorpay Standard Checkout inside a WebView.
 *  - Same server contract as the website: the server creates the order (amount computed server-side),
 *    the app only opens checkout and then asks the server to verify the signature.
 *  - Runs in Expo Go and in any dev/release build with no extra native module.
 *  - To use the official native SDK later (best UPI-intent experience), replace only `openCheckout` below.
 */
export type CheckoutOrder = {
  key: string; order_id: string; amount: number; currency?: string; name?: string; description?: string;
  prefill?: { name?: string; email?: string; contact?: string };
};
export type CheckoutResult = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
export class CheckoutDismissed extends Error { constructor() { super('Payment cancelled'); this.name = 'CheckoutDismissed'; } }

type PendingState = { order: CheckoutOrder | null; resolve?: (r: CheckoutResult) => void; reject?: (e: Error) => void };
const usePending = create<PendingState>(() => ({ order: null }));

export function openCheckout(order: CheckoutOrder): Promise<CheckoutResult> {
  return new Promise((resolve, reject) => {
    // only one checkout at a time
    usePending.getState().reject?.(new CheckoutDismissed());
    usePending.setState({ order, resolve, reject });
  });
}
const close = () => usePending.setState({ order: null, resolve: undefined, reject: undefined });

const buildHtml = (order: CheckoutOrder) => {
  const options = {
    key: order.key, order_id: order.order_id, amount: order.amount, currency: order.currency || 'INR',
    name: order.name || APP_NAME, description: order.description || '', prefill: order.prefill || {},
    theme: { color: '#228fea' },
  };
  const json = JSON.stringify(options).replace(/</g, '\\u003c');
  return `<!doctype html><html><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/>
<style>html,body{margin:0;height:100%;background:#f5f8fe;font-family:-apple-system,Roboto,sans-serif;color:#2d3860}.w{display:flex;height:100%;align-items:center;justify-content:center}</style></head>
<body><div class="w">Opening secure payment…</div>
<script>function post(m){window.ReactNativeWebView.postMessage(JSON.stringify(m));}</script>
<script src="https://checkout.razorpay.com/v1/checkout.js" onerror="post({type:'error',message:'Razorpay Checkout did not load. Check your connection.'})"></script>
<script>
var options = ${json};
options.handler = function (r) { post({ type: 'success', payload: r }); };
options.modal = { ondismiss: function () { post({ type: 'dismiss' }); }, escape: false, backdropclose: false, confirm_close: true };
window.addEventListener('load', function () {
  try {
    if (!window.Razorpay) { post({ type: 'error', message: 'Razorpay Checkout did not load. Check your connection.' }); return; }
    var rz = new Razorpay(options);
    rz.on('payment.failed', function () { /* the customer can retry inside checkout */ });
    rz.open();
  } catch (e) { post({ type: 'error', message: String(e) }); }
});
</script></body></html>`;
};

export function RazorpayHost() {
  const order = usePending((s) => s.order);
  const html = useMemo(() => (order ? buildHtml(order) : ''), [order]);
  const done = useRef(false);

  const finish = (fn: (p: PendingState) => void) => {
    if (done.current) return;
    done.current = true;
    const p = usePending.getState();
    close();
    fn(p);
  };
  React.useEffect(() => { if (order) done.current = false; }, [order]);

  const onMessage = (e: WebViewMessageEvent) => {
    let m: any;
    try { m = JSON.parse(e.nativeEvent.data); } catch { return; }
    if (m.type === 'success') finish((p) => p.resolve?.(m.payload));
    else if (m.type === 'dismiss') finish((p) => p.reject?.(new CheckoutDismissed()));
    else if (m.type === 'error') finish((p) => p.reject?.(new Error(m.message || 'Payment could not start.')));
  };

  return (
    <Modal visible={!!order} animationType="slide" onRequestClose={() => finish((p) => p.reject?.(new CheckoutDismissed()))}>
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.white }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.slate[200] }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Icon name="ShieldCheck" size={18} color={colors.brand[700]} />
            <Text variant="label" weight="bold">Secure payment · Razorpay</Text>
          </View>
          <Pressable onPress={() => finish((p) => p.reject?.(new CheckoutDismissed()))} hitSlop={10} accessibilityLabel="Cancel payment" style={{ padding: 6, borderRadius: 10, backgroundColor: colors.slate[100] }}>
            <Icon name="X" size={18} color={colors.slate[600]} />
          </Pressable>
        </View>
        {order ? (
          <WebView
            key={order.order_id}
            originWhitelist={['*']}
            source={{ html, baseUrl: 'https://hostelos.app' }}
            onMessage={onMessage}
            javaScriptEnabled
            domStorageEnabled
            thirdPartyCookiesEnabled
            setSupportMultipleWindows={false}
            startInLoadingState
            renderLoading={() => <View style={{ ...({ position: 'absolute', inset: 0 } as any), alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={colors.brand[700]} /></View>}
            onShouldStartLoadWithRequest={(req) => {
              const url = req.url || '';
              if (/^(https?:|about:|data:|blob:)/i.test(url)) return true;
              // UPI / banking apps (upi://, phonepe://, tez://, intent://…) open outside the WebView
              Linking.openURL(url).catch(() => {});
              return false;
            }}
            style={{ flex: 1 }}
            {...(Platform.OS === 'android' ? { mixedContentMode: 'compatibility' as const } : {})}
          />
        ) : null}
      </SafeAreaView>
    </Modal>
  );
}
