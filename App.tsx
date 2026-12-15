import React, { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Sora_600SemiBold, Sora_700Bold, Sora_800ExtraBold } from '@expo-google-fonts/sora';
import { PlusJakartaSans_400Regular, PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold } from '@expo-google-fonts/plus-jakarta-sans';
import RootNavigator from './src/navigation';
import { RazorpayHost } from './src/payments/razorpay';
import { ConfirmHost } from './src/components/ui';
import { bootstrap } from './src/boot';
import { useAuth } from './src/store/auth';
import { fallbackToSystemFonts } from './src/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function App() {
  const [fontsLoaded, fontError] = useFonts({ PlusJakartaSans_400Regular, PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold });
  const ready = useAuth((s) => s.ready);
  if (fontError) fallbackToSystemFonts();

  useEffect(() => { void bootstrap(); }, []);
  const fontsDone = fontsLoaded || !!fontError;
  useEffect(() => { if (fontsDone && ready) SplashScreen.hideAsync().catch(() => {}); }, [fontsDone, ready]);

  if (!fontsDone) return null;
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <RootNavigator />
      <RazorpayHost />
      <ConfirmHost />
    </SafeAreaProvider>
  );
}
