import { create } from 'zustand';
import { platformApi, platformErr, platformLogout } from '../api/platform';

export type Summary = { organizations: number; properties: number; verifiedRequests: number; dueInvoices: number; duePaise: number; capturedPayments: number; capturedPaise: number };
export type Req = { _id: string; ownerName: string; ownerEmail: string; organizationName: string; propertyName: string; city?: string; address?: string; amountPaise: number; status: string; createdAt: string };
export type Property = { _id: string; name: string; city?: string; address?: string; status: string };
export type Org = { _id: string; name: string; owner: { name: string; email: string } | null; propertyCount: number; activePropertyCount: number; razorpayLinked: boolean; status: string };
export type RazorpayBinding = { linked: boolean; mode?: "TEST" | "LIVE" | null; keyId: string | null; accountId: string | null; accountName: string | null; webhookConfigured: boolean; linkedAt: string | null; webhookUrl: string };
export type OrgDetail = { _id: string; name: string; status: string; createdAt: string; owner: { name: string; email: string; phone?: string } | null; properties: Property[]; propertyCount: number; razorpay: RazorpayBinding };
export type Invoice = { _id: string; number: string; organizationName: string; propertyName: string; periodKey: string; amountPaise: number; paidPaise: number; status: string; dueDate: string; manualPayments: { _id: string; amountPaise: number; reference?: string }[] };
export type Payment = { _id: string; amountPaise: number; method: string; status: string; reference?: string; razorpay_payment_id?: string; receivedAt?: string; createdAt: string; organizationName?: string; propertyName?: string; ownerEmail?: string };
export type Note = { _id: string; title: string; body: string; category: string; href?: string; readAt?: string; createdAt: string };
export type Draft = { name?: string; city?: string; address?: string; amount?: string; reference?: string };


const monthNow = () => new Date().toISOString().slice(0, 7);

/** Shared super-admin data: loaded once, polled by the tab navigator, used by every super-admin screen. */
interface S {
  summary: Summary | null; requests: Req[]; propertyRequests: Req[]; organizations: Org[]; invoices: Invoice[]; payments: Payment[]; notes: Note[]; unread: number;
  prices: { basicPricePaise: number; premiumPricePaise: number } | null; error: string; busy: boolean; loaded: boolean; drafts: Record<string, Draft>;
  setDraft: (key: string, v: Draft) => void; setError: (m: string) => void; reset: () => void;
  load: (settings?: boolean) => Promise<void>; run: (fn: () => Promise<any>, fallback: string, reloadSettings?: boolean) => Promise<void>;
  savePlanPrice: (key: 'basicPricePaise' | 'premiumPricePaise', paise: number) => Promise<void>; provision: (id: string) => Promise<void>; provisionProperty: (id: string) => Promise<void>;
  recordPayment: (inv: Invoice) => Promise<void>; markPaid: (inv: Invoice, reference: string) => Promise<void>; doReverse: (inv: Invoice, paymentId: string, reason: string) => Promise<void>;
  doArchive: (p: Property, restore: boolean) => Promise<void>; generate: () => Promise<void>;
  readNote: (n: Note) => Promise<void>; readAll: () => Promise<void>; deleteNote: (n: Note) => Promise<void>; deleteAllNotes: () => Promise<void>; signOut: () => Promise<void>;
}
const empty = { summary: null, requests: [], propertyRequests: [], organizations: [], invoices: [], payments: [], notes: [], unread: 0, prices: null, error: '', busy: false, loaded: false, drafts: {} };

export const usePlatformData = create<S>((set, get) => ({
  ...(empty as any),
  setError: (error) => set({ error }),
  setDraft: (key, v) => set((s) => ({ drafts: { ...s.drafts, [key]: { ...s.drafts[key], ...v } } })),
  reset: () => set(empty as any),

  load: async (settings = true) => {
    set({ error: '' });
    try {
      const [overview, rq, prq, org, inv, pay, st, nt] = await Promise.all([
        platformApi.get('/platform/admin/summary'), platformApi.get('/platform/admin/requests'), platformApi.get('/platform/admin/property-requests'),
        platformApi.get('/platform/admin/organizations'), platformApi.get('/platform/admin/invoices'), platformApi.get('/platform/admin/payments'),
        settings ? platformApi.get('/platform/admin/settings') : Promise.resolve(null), platformApi.get('/platform/admin/notifications'),
      ]);
      set({
        summary: overview.data, requests: rq.data.items, propertyRequests: prq.data.items, organizations: org.data.items, invoices: inv.data.items, payments: pay.data.items,
        notes: nt.data.items, unread: nt.data.unreadCount, loaded: true,
        ...(st ? { prices: { basicPricePaise: st.data.basicPricePaise, premiumPricePaise: st.data.premiumPricePaise } } : {}),
      });
    } catch (e) { set({ error: platformErr(e, 'Request failed.'), loaded: true }); }
  },
  run: async (fn, fallback, reloadSettings = true) => {
    set({ busy: true, error: '' });
    try { await fn(); await get().load(reloadSettings); } catch (e) { set({ error: platformErr(e, fallback) }); } finally { set({ busy: false }); }
  },

  savePlanPrice: (key, paise) => get().run(() => platformApi.patch('/platform/admin/settings', { [key]: paise }), 'Could not update the price.'),
  provision: (id) => get().run(() => platformApi.post(`/platform/admin/requests/${id}/provision`, {}), 'Could not provision this organization.', false),
  provisionProperty: (id) => get().run(() => platformApi.post(`/platform/admin/property-requests/${id}/provision`, {}), 'Could not provision the requested property.'),
  recordPayment: (inv) => {
    const remaining = inv.amountPaise - inv.paidPaise;
    const d = { amount: (remaining / 100).toFixed(2), reference: '', ...get().drafts[inv._id] };
    return get().run(() => platformApi.post(`/platform/admin/invoices/${inv._id}/payments`, { amountPaise: Math.round(Number(d.amount) * 100), reference: d.reference }), 'Could not record the payment.');
  },
  markPaid: (inv, reference) => get().run(() => platformApi.post(`/platform/admin/invoices/${inv._id}/payments`, { amountPaise: inv.amountPaise - inv.paidPaise, reference }), 'Could not mark the invoice paid.', false),
  doReverse: (inv, paymentId, reason) => get().run(() => platformApi.post(`/platform/admin/invoices/${inv._id}/payments/${paymentId}/reverse`, { reason }), 'Could not reverse the payment.'),
  doArchive: (p, restore) => get().run(() => (restore ? platformApi.post(`/platform/admin/properties/${p._id}/restore`, {}) : platformApi.delete(`/platform/admin/properties/${p._id}`)), restore ? 'Could not restore this property.' : 'Could not archive this property.'),
  generate: () => get().run(() => platformApi.post('/platform/admin/invoices/generate', { month: monthNow() }), 'Could not generate monthly invoices.'),
  readNote: async (n) => { if (!n.readAt) { try { await platformApi.patch(`/platform/admin/notifications/${n._id}/read`, {}); await get().load(false); } catch (e) { set({ error: platformErr(e, 'Could not mark notification as read.') }); } } },
  readAll: async () => { try { await platformApi.post('/platform/admin/notifications/read-all', {}); await get().load(false); } catch (e) { set({ error: platformErr(e, 'Could not mark notifications as read.') }); } },
  deleteNote: async (n) => { try { await platformApi.delete(`/platform/admin/notifications/${n._id}`); await get().load(false); } catch (e) { set({ error: platformErr(e, 'Could not delete the notification.') }); } },
  deleteAllNotes: async () => { try { await platformApi.delete('/platform/admin/notifications'); await get().load(false); } catch (e) { set({ error: platformErr(e, 'Could not delete notifications.') }); } },
  signOut: async () => { try { await platformLogout(); get().reset(); } catch (e) { set({ error: platformErr(e, 'Could not sign out. Please try again.') }); } },
}));
