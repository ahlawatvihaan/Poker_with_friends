import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { startRoomSync } from '@/lib/room-sync';
import { colors } from '@/theme';

export default function RootLayout() {
  useEffect(() => startRoomSync(), []);

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.text,
          headerTitleStyle: { fontWeight: '600' },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="create" options={{ title: 'Create Room' }} />
        <Stack.Screen name="join" options={{ title: 'Join Room' }} />
        <Stack.Screen name="lobby/[pin]" options={{ title: 'Lobby' }} />
        <Stack.Screen name="table/[pin]" options={{ headerShown: false }} />
      </Stack>
    </SafeAreaProvider>
  );
}
