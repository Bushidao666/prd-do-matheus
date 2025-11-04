import { useEffect } from 'react';
import { useRouter, useSegments } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { Loading } from '@/components/Loading';

export default function Index() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const segments = useSegments();

  useEffect(() => {
    if (loading) return;

    const inAuthGroup = segments[0] === '(auth)';

    if (!user && !inAuthGroup) {
      // User not authenticated, redirect to login
      router.replace('/(auth)/login');
    } else if (user && inAuthGroup) {
      // User authenticated but in auth screens, redirect to home
      router.replace('/(tabs)/home');
    } else if (user && segments.length === 0) {
      // User authenticated and at root, redirect to home
      router.replace('/(tabs)/home');
    } else if (!user && segments.length === 0) {
      // User not authenticated and at root, redirect to login
      router.replace('/(auth)/login');
    }
  }, [user, loading, segments]);

  return <Loading />;
}
