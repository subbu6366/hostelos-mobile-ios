import React, { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { BricolageGrotesque_700Bold, BricolageGrotesque_800ExtraBold } from '@expo-google-fonts/bricolage-grotesque';
import { DMSans_400Regular, DMSans_500Medium, DMSans_600SemiBold, DMSans_700Bold } from '@expo-google-fonts/dm-sans';
import RootNavigator from './src/navigation';
import { RazorpayHost } from './src/payments/razorpay';
import { bootstrap } from './src/boot';
import { useAuth } from './src/store/auth';
import { fallbackToSystemFonts } from './src/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function App() {
  const [fontsLoaded, fontError] = useFonts({ BricolageGrotesque_700Bold, BricolageGrotesque_800ExtraBold, DMSans_400Regular, DMSans_500Medium, DMSans_600SemiBold, DMSans_700Bold });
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
    </SafeAreaProvider>
  );
}
