import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import { BricolageGrotesque_400Regular, BricolageGrotesque_600SemiBold, BricolageGrotesque_800ExtraBold } from '@expo-google-fonts/bricolage-grotesque';
import { GochiHand_400Regular } from '@expo-google-fonts/gochi-hand';
import { SpaceMono_400Regular, SpaceMono_700Bold } from '@expo-google-fonts/space-mono';
import { DMSerifDisplay_400Regular } from '@expo-google-fonts/dm-serif-display';
import { paper } from '@memory-bank/core';
import { AuthProvider, useAuth } from '@/lib/auth';
import { isConfigured } from '@/lib/supabase';
import { Loading, Screen, T } from '@/components/ui';
import { SignIn } from '@/components/SignIn';

function Gate() {
  const { session, loading } = useAuth();
  if (!isConfigured)
    return (
      <Screen>
        <T v="hand">almost there!</T>
        <T v="h1">Connect your Supabase project</T>
        <T>
          Copy apps/mobile/.env.example to apps/mobile/.env, fill in your Supabase URL and publishable key, then restart with npx expo start --clear.
        </T>
      </Screen>
    );
  if (loading) return <Loading />;
  if (!session) return <SignIn />;
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: paper.ground } }} />;
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    BricolageGrotesque_400Regular,
    BricolageGrotesque_600SemiBold,
    BricolageGrotesque_800ExtraBold,
    GochiHand_400Regular,
    SpaceMono_400Regular,
    SpaceMono_700Bold,
    DMSerifDisplay_400Regular,
  });

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <View style={{ flex: 1, backgroundColor: paper.ground }}>
        {fontsLoaded ? (
          <AuthProvider>
            <Gate />
          </AuthProvider>
        ) : null}
      </View>
    </SafeAreaProvider>
  );
}
