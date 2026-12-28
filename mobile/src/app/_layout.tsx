import {
  PlusJakartaSans_400Regular, PlusJakartaSans_400Regular_Italic, PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold,
} from '@expo-google-fonts/plus-jakarta-sans';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { AuthProvider, useAuth } from '../lib/auth';
import { UnreadProvider } from '../lib/notifications';
import { PhoneFrame } from '../components/PhoneFrame';
import { C } from '../theme';

SplashScreen.preventAutoHideAsync();

export default function Layout() {
  return <PhoneFrame><AuthProvider><UnreadProvider><Screens /></UnreadProvider></AuthProvider></PhoneFrame>;
}

function Screens() {
  const { user, loading } = useAuth();
  const [fonts, fontError] = useFonts({
    PlusJakartaSans_400Regular, PlusJakartaSans_400Regular_Italic, PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold,
  });
  const ready = !loading && (fonts || !!fontError);
  useEffect(() => { if (ready) SplashScreen.hideAsync(); }, [ready]);
  if (!ready) return null;
  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.shell } }}>
        <Stack.Protected guard={!!user}>
          <Stack.Screen name="(tabs)" />
          {['courses/[id]', 'lessons/[id]', 'assessments/[id]', 'submissions/[id]', 'report-cards/[id]', 'receipts/[id]', 'children/[id]',
            'notifications', 'school-life', 'fees', 'grades', 'progress', 'tutor/index', 'tutor/[id]', 'profile', 'help'].map((n) => <Stack.Screen key={n} name={n} />)}
        </Stack.Protected>
        <Stack.Protected guard={!user}>
          <Stack.Screen name="login" /><Stack.Screen name="register" /><Stack.Screen name="server" />
        </Stack.Protected>
      </Stack>
    </>
  );
}
