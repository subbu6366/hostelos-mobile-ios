import * as SecureStore from 'expo-secure-store';

// Refresh tokens live in the iOS Keychain / Android Keystore (never AsyncStorage).
const RT = 'hostelos.rt';
const PRT = 'hostelos.prt';

const safeGet = async (k: string) => { try { return await SecureStore.getItemAsync(k); } catch { return null; } };
const safeSet = async (k: string, v: string) => { try { await SecureStore.setItemAsync(k, v); } catch { /* keychain unavailable */ } };
const safeDel = async (k: string) => { try { await SecureStore.deleteItemAsync(k); } catch { /* ignore */ } };

export const tokenStore = {
  getRefresh: () => safeGet(RT),
  setRefresh: (v: string) => safeSet(RT, v),
  clearRefresh: () => safeDel(RT),
  getPlatformRefresh: () => safeGet(PRT),
  setPlatformRefresh: (v: string) => safeSet(PRT, v),
  clearPlatformRefresh: () => safeDel(PRT),
};
