import { useState } from 'react';
import { api, errMsg } from '../api/client';
import { useUI } from '../store/ui';
import { CheckoutDismissed, openCheckout } from './razorpay';

// Server computes the amount and creates the order; the app only opens checkout, then asks the server to verify.
export function useResidentPay(onPaid: () => void) {
  const [busy, setBusy] = useState(false);
  const toast = useUI((s) => s.toast);
  const pay = async (invoiceIds: string[]) => {
    setBusy(true);
    try {
      const { data: o } = await api.post('/me/pay/order', { invoice_ids: invoiceIds });
      const resp = await openCheckout({ key: o.keyId, order_id: o.orderId, amount: o.amountPaise, currency: 'INR', name: 'HostelOS', description: 'Hostel fees', prefill: { name: o.name, email: o.email } });
      try { await api.post('/me/pay/verify', resp); toast('Payment received. Receipt on its way.'); onPaid(); }
      catch (e) { toast(errMsg(e), 'warn'); }
    } catch (e: any) {
      if (!(e instanceof CheckoutDismissed)) toast(e?.response ? errMsg(e) : e?.message || errMsg(e), 'warn');
    } finally { setBusy(false); }
  };
  return { pay, busy };
}
