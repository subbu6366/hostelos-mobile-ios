import { create } from 'zustand';
// One Upgrade sheet for the whole app. show('ai_assistant') = opened by a locked feature; show() = opened by an Upgrade button.
interface UpgradeState { open: boolean; feature?: string; show: (feature?: string) => void; hide: () => void }
export const useUpgrade = create<UpgradeState>((set) => ({
  open: false, feature: undefined,
  show: (feature) => set({ open: true, feature }),
  hide: () => set({ open: false, feature: undefined }),
}));
