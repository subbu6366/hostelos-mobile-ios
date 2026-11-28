import { create } from 'zustand';

interface Toast { id: number; text: string; tone: 'ok' | 'warn' }
interface UI { toasts: Toast[]; toast: (text: string, tone?: 'ok' | 'warn') => void }
export const useUI = create<UI>((set) => ({
  toasts: [],
  toast: (text, tone = 'ok') => {
    const id = Date.now() + Math.random();
    set((s) => ({ toasts: [...s.toasts.slice(-2), { id, text, tone }] }));
    setTimeout(() => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })), 3800);
  },
}));
