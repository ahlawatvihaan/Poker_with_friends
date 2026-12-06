import { useEffect } from 'react';
import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PrimaryButton, SecondaryButton } from '@/components/ui';
import { useRoomStore } from '@/store/room';
import { colors, radius, spacing } from '@/theme';

export default function HomeScreen() {
  const router = useRouter();
  const connected = useRoomStore((state) => state.connected);
  const pin = useRoomStore((state) => state.pin);
  const status = useRoomStore((state) => state.status);

  useEffect(() => {
    if (!pin) return;
    if (status === 'in_game') {
      router.replace({ pathname: '/table/[pin]', params: { pin } });
    } else {
      router.replace({ pathname: '/lobby/[pin]', params: { pin } });
    }
  }, [pin, status, router]);

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.hero}>
        <View style={styles.logo}>
          <Text style={styles.logoText}>PWF</Text>
        </View>
        <Text style={styles.title}>Poker With Friends</Text>
        <Text style={styles.tagline}>
          Private tables, PIN invites, and play-money chips only.
        </Text>
        {!connected ? <Text style={styles.connection}>Connecting to server...</Text> : null}
      </View>

      <View style={styles.actions}>
        <PrimaryButton label="Create Room" onPress={() => router.push('/create')} />
        <SecondaryButton label="Join with PIN" onPress={() => router.push('/join')} />
      </View>

      <Text style={styles.footer}>No real-money gambling. Chips have no cash value.</Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
    padding: spacing.lg,
    justifyContent: 'space-between',
  },
  hero: {
    marginTop: 72,
    alignItems: 'center',
    gap: spacing.md,
  },
  logo: {
    width: 88,
    height: 88,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceAlt,
    borderWidth: 2,
    borderColor: colors.accent,
  },
  logoText: {
    color: colors.accent,
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: 2,
  },
  title: {
    color: colors.text,
    fontSize: 30,
    fontWeight: '800',
    textAlign: 'center',
  },
  tagline: {
    color: colors.muted,
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    maxWidth: 320,
  },
  connection: {
    color: colors.accent,
    fontSize: 12,
  },
  actions: {
    gap: spacing.md,
  },
  footer: {
    color: colors.muted,
    fontSize: 12,
    textAlign: 'center',
  },
});
