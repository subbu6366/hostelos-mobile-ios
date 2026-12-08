import { create } from 'zustand';
import { api } from '../api/client';

export type AppNotification = { _id: string; title: string; body: string; href?: string; readAt?: string; createdAt: string };
interface NotifState {
  items: AppNotification[]; unread: number; error: string;
  load: () => Promise<void>;
  markRead: (id: string) => Promise<void>;
  markAll: () => Promise<void>;
  remove: (id: string) => Promise<void>;
  removeAll: () => Promise<void>;
  reset: () => void;
}
const errText = (e: any, fallback: string) => e?.response?.data?.error || fallback;

export const useNotifications = create<NotifState>((set) => ({
  items: [], unread: 0, error: '',
  load: async () => {
    try {
      const { data } = await api.get('/notifications');
      set({ items: data.items, unread: data.unreadCount, error: '' });
    } catch (e) { set({ error: errText(e, 'Notifications could not be loaded.') }); }
  },
  markRead: async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`, {});
      set((s) => {
        const target = s.items.find((n) => n._id === id);
        return { items: s.items.map((n) => (n._id === id ? { ...n, readAt: n.readAt || new Date().toISOString() } : n)), unread: target && !target.readAt ? Math.max(0, s.unread - 1) : s.unread };
      });
    } catch (e) { set({ error: errText(e, 'Notification could not be opened.') }); }
  },
  markAll: async () => {
    try {
      await api.post('/notifications/read-all', {});
      set((s) => ({ items: s.items.map((n) => ({ ...n, readAt: n.readAt || new Date().toISOString() })), unread: 0 }));
    } catch (e) { set({ error: errText(e, 'Notifications could not be marked as read.') }); }
  },
  remove: async (id) => {
    try {
      await api.delete(`/notifications/${id}`);
      set((s) => {
        const target = s.items.find((n) => n._id === id);
        return { items: s.items.filter((n) => n._id !== id), unread: target && !target.readAt ? Math.max(0, s.unread - 1) : s.unread, error: '' };
      });
    } catch (e) { set({ error: errText(e, 'Notification could not be deleted.') }); }
  },
  removeAll: async () => {
    try {
      await api.delete('/notifications');
      set({ items: [], unread: 0, error: '' });
    } catch (e) { set({ error: errText(e, 'Notifications could not be deleted.') }); }
  },
  reset: () => set({ items: [], unread: 0, error: '' }),
}));
