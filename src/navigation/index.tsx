import React, { useEffect } from 'react';
import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import * as Linking from 'expo-linking';
import { Icon } from '../components/ui';
import { usePolling } from '../hooks/usePolling';
import { useAuth } from '../store/auth';
import { useNotifications } from '../store/notifications';
import { usePlatformAdmin } from '../store/platformAdmin';
import { colors, fonts } from '../theme';
import { navFor } from './nav';
import { navigationRef } from './ref';

import Login from '../screens/auth/Login';
import VerifyEmail from '../screens/auth/VerifyEmail';
import AcceptInvite from '../screens/auth/AcceptInvite';
import ForgotPassword from '../screens/auth/ForgotPassword';
import Onboarding from '../screens/auth/Onboarding';
import PlatformAdminLogin from '../screens/auth/PlatformAdminLogin';
import PlatformAdminForgotPassword from '../screens/auth/PlatformAdminForgotPassword';
import ServerSettings from '../screens/auth/ServerSettings';
import OfflineScreen from '../screens/auth/OfflineScreen';

import Dashboard from '../screens/staff/Dashboard';
import Menu from '../screens/staff/Menu';
import BedMatrix from '../screens/staff/BedMatrix';
import Enquiries from '../screens/staff/Enquiries';
import Admissions from '../screens/staff/Admissions';
import Billing from '../screens/staff/Billing';
import Checkout from '../screens/staff/Checkout';
import Approvals from '../screens/staff/Approvals';
import Scanner from '../screens/staff/Scanner';
import Complaints from '../screens/staff/Complaints';
import AIAssistant from '../screens/staff/AIAssistant';
import Properties from '../screens/owner/Properties';
import PlatformBilling from '../screens/owner/PlatformBilling';
import AgreementSettings from '../screens/owner/AgreementSettings';
import Team from '../screens/owner/Team';
import Audit from '../screens/shared/Audit';
import Account from '../screens/shared/Account';
import ResidentHome from '../screens/resident/Home';
import QrPass from '../screens/resident/QrPass';
import Requests from '../screens/resident/Requests';
import PlatformAdminDashboard from '../screens/platform/PlatformAdminDashboard';

const Stack = createNativeStackNavigator();
const Tabs = createBottomTabNavigator();

const MODULES: Record<string, React.ComponentType<any>> = {
  Beds: BedMatrix, Enquiries, Admissions, Billing, Checkout, Approvals, Scanner, Complaints, AI: AIAssistant,
  Properties, PlatformBilling, Agreements: AgreementSettings, Team, Audit,
};

const theme = { ...DefaultTheme, colors: { ...DefaultTheme.colors, background: colors.slate[50], primary: colors.brand[700], card: colors.white, border: colors.slate[200], text: colors.slate[900] } };

const tabOptions = (icons: Record<string, string>) => ({ route }: any) => ({
  headerShown: false,
  tabBarActiveTintColor: colors.brand[800],
  tabBarInactiveTintColor: colors.slate[400],
  tabBarStyle: { backgroundColor: colors.white, borderTopColor: colors.slate[200] },
  tabBarLabelStyle: { fontFamily: fonts.medium, fontSize: 11 },
  tabBarIcon: ({ color }: { color: string }) => <Icon name={icons[route.name]} size={22} color={color} />,
});

function StaffTabs() {
  return (
    <Tabs.Navigator screenOptions={tabOptions({ Home: 'LayoutDashboard', Menu: 'LayoutGrid', Account: 'UserRound' })}>
      <Tabs.Screen name="Home" component={Dashboard} />
      <Tabs.Screen name="Menu" component={Menu} />
      <Tabs.Screen name="Account" component={Account} />
    </Tabs.Navigator>
  );
}
function ResidentTabs() {
  return (
    <Tabs.Navigator screenOptions={tabOptions({ Home: 'House', Pass: 'QrCode', Requests: 'MessageSquarePlus', Account: 'UserRound' })}>
      <Tabs.Screen name="Home" component={ResidentHome} />
      <Tabs.Screen name="Pass" component={QrPass} options={{ title: 'QR pass' }} />
      <Tabs.Screen name="Requests" component={Requests} />
      <Tabs.Screen name="Account" component={Account} />
    </Tabs.Navigator>
  );
}

const authScreens = (
  <>
    <Stack.Screen name="Login" component={Login} />
    <Stack.Screen name="VerifyEmail" component={VerifyEmail} />
    <Stack.Screen name="AcceptInvite" component={AcceptInvite} />
    <Stack.Screen name="ForgotPassword" component={ForgotPassword} />
    <Stack.Screen name="Onboarding" component={Onboarding} />
    <Stack.Screen name="PlatformAdminLogin" component={PlatformAdminLogin} />
    <Stack.Screen name="PlatformAdminForgotPassword" component={PlatformAdminForgotPassword} />
    <Stack.Screen name="ServerSettings" component={ServerSettings} />
  </>
);

const linking = { prefixes: ['hostelos://', Linking.createURL('/')], config: { screens: { AcceptInvite: 'accept-invite' } } };

/** Bell badge + list stay fresh while the app is open (same 30s cadence as the website). */
function NotificationsPoller() {
  const userId = useAuth((s) => s.user?.id);
  useEffect(() => { useNotifications.getState().reset(); void useNotifications.getState().load(); }, [userId]);
  usePolling(() => { void useNotifications.getState().load(); }, 30000, !!userId);
  return null;
}

export default function RootNavigator() {
  const { ready, bootStatus, user } = useAuth();
  const platformToken = usePlatformAdmin((s) => s.accessToken);
  if (!ready) return null;
  if (bootStatus === 'offline' && !user && !platformToken) return <OfflineScreen />;

  const staffRole = user && user.role !== 'RESIDENT' ? user.role : undefined;
  return (
    <NavigationContainer ref={navigationRef} theme={theme} linking={linking}>
      {user && <NotificationsPoller />}
      <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
        {user ? (
          user.role === 'RESIDENT' ? (
            <>
              <Stack.Screen name="ResidentTabs" component={ResidentTabs} />
              <Stack.Screen name="ServerSettings" component={ServerSettings} />
            </>
          ) : (
            <>
              <Stack.Screen name="StaffTabs" component={StaffTabs} />
              {navFor(staffRole).map((n) => <Stack.Screen key={n.screen} name={n.screen} component={MODULES[n.screen]} />)}
              <Stack.Screen name="ServerSettings" component={ServerSettings} />
            </>
          )
        ) : platformToken ? (
          <Stack.Screen name="PlatformAdmin" component={PlatformAdminDashboard} />
        ) : authScreens}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
