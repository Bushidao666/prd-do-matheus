import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider } from '@/contexts/AuthContext';

export default function RootLayout() {
  return (
    <AuthProvider>
      <StatusBar style="auto" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="reward/[id]" />
        <Stack.Screen name="redeem/confirm" />
        <Stack.Screen name="redeem/success" />
        <Stack.Screen name="profile/edit" />
        <Stack.Screen name="profile/change-password" />
      </Stack>
    </AuthProvider>
  );
}
