import { create } from 'zustand';

interface Toast { id: number; text: string; tone: 'ok' | 'warn' }
interface Dialog { title: string; message: string; confirmText: string; resolve: (ok: boolean) => void }
interface UI {
  toasts: Toast[]; toast: (text: string, tone?: 'ok' | 'warn') => void;
  dialog: Dialog | null; openDialog: (d: Dialog) => void; closeDialog: (ok: boolean) => void;
}
export const useUI = create<UI>((set, get) => ({
  toasts: [],
  dialog: null,
  openDialog: (d) => { get().dialog?.resolve(false); set({ dialog: d }); },
  closeDialog: (ok) => { const d = get().dialog; set({ dialog: null }); d?.resolve(ok); },
  toast: (text, tone = 'ok') => {
    const id = Date.now() + Math.random();
    set((s) => ({ toasts: [...s.toasts.slice(-2), { id, text, tone }] }));
    setTimeout(() => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })), 3800);
  },
}));
