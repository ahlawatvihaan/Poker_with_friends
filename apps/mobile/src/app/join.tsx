import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Field, PrimaryButton } from '@/components/ui';
import { useRoomStore } from '@/store/room';
import { colors, spacing } from '@/theme';

export default function JoinRoomScreen() {
  const router = useRouter();
  const joinRoom = useRoomStore((state) => state.joinRoom);
  const clearError = useRoomStore((state) => state.clearError);
  const pending = useRoomStore((state) => state.pending);
  const error = useRoomStore((state) => state.error);

  const [pin, setPin] = useState('');
  const [name, setName] = useState('');

  useEffect(() => {
    clearError();
  }, [clearError]);

  const canJoin = pin.length === 6 && name.trim().length > 0 && !pending;

  const handleJoin = async () => {
    if (!canJoin) return;

    const joined = await joinRoom(pin, name.trim());
    if (joined) {
      router.replace({ pathname: '/lobby/[pin]', params: { pin } });
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <View style={styles.content}>
        <Text style={styles.heading}>Join a table</Text>
        <Text style={styles.sub}>Enter the 6-digit PIN your host shared with you.</Text>

        <Field
          label="Room PIN"
          value={pin}
          onChangeText={(value) => setPin(value.replace(/\D/g, '').slice(0, 6))}
          placeholder="000000"
          keyboardType="number-pad"
          maxLength={6}
          style={styles.pinInput}
        />
        <Field
          label="Your name"
          value={name}
          onChangeText={setName}
          placeholder="e.g. Queen"
          maxLength={20}
          autoCapitalize="words"
        />

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <PrimaryButton
          label={pending ? 'Joining...' : 'Join room'}
          onPress={handleJoin}
          disabled={!canJoin}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.lg,
  },
  heading: {
    color: colors.text,
    fontSize: 24,
    fontWeight: '800',
    marginBottom: spacing.xs,
  },
  sub: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: spacing.lg,
  },
  pinInput: {
    fontSize: 28,
    letterSpacing: 8,
    textAlign: 'center',
  },
  error: {
    color: colors.danger,
    fontSize: 14,
    marginBottom: spacing.md,
  },
});
