import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button, Card, CardHeader, ConsentField, Field, Page } from '@/components/ui';
import { loadConsent, saveConsent } from '@/lib/consent';
import { useRoomStore } from '@/store/room';
import { colors, fonts, spacing, type } from '@/theme';

export default function JoinRoomScreen() {
  const router = useRouter();
  const joinRoom = useRoomStore((state) => state.joinRoom);
  const clearError = useRoomStore((state) => state.clearError);
  const pending = useRoomStore((state) => state.pending);
  const error = useRoomStore((state) => state.error);

  const [pin, setPin] = useState('');
  const [name, setName] = useState('');
  const [accepted, setAccepted] = useState(false);

  useEffect(() => {
    clearError();
  }, [clearError]);

  useEffect(() => {
    let active = true;
    void loadConsent().then((value) => {
      if (active) setAccepted(value);
    });
    return () => {
      active = false;
    };
  }, []);

  const canJoin =
    pin.length === 6 && name.trim().length > 0 && !pending && accepted;

  const handleJoin = async () => {
    if (!canJoin) return;
    void saveConsent();

    const joined = await joinRoom(pin, name.trim());
    if (joined) {
      router.replace({ pathname: '/lobby/[pin]', params: { pin } });
    }
  };

  return (
    <Page edges={['bottom']}>
      <View style={styles.intro}>
        <Text style={styles.eyebrow}>YOU HAVE A PIN</Text>
        <Text style={styles.title}>Join the table</Text>
        <Text style={styles.lede}>
          Enter the six-digit code from your host and pick a name.
        </Text>
      </View>

      <Card>
        <CardHeader
          title="Room details"
          subtitle="The PIN is six digits. Ask the host if you only have five."
        />
        <Field
          label="Room PIN"
          value={pin}
          onChangeText={(value) => setPin(value.replace(/\D/g, '').slice(0, 6))}
          placeholder="000000"
          keyboardType="number-pad"
          maxLength={6}
          inputStyle={styles.pinInput}
        />
        <Field
          label="Display name"
          value={name}
          onChangeText={setName}
          placeholder="e.g. Queen"
          maxLength={20}
          autoCapitalize="words"
          hint="This is the name everyone will see."
        />
      </Card>

      <Card variant="muted">
        <Text style={styles.noteTitle}>First time here?</Text>
        <Text style={styles.noteText}>
          You do not need an account. Your host creates the room, then you join
          with the PIN.
        </Text>
      </Card>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <ConsentField checked={accepted} onChange={setAccepted} />

      <Button
        label={pending ? 'Joining table...' : 'Join table'}
        onPress={handleJoin}
        disabled={!canJoin}
        size="lg"
        fullWidth
      />
    </Page>
  );
}

const styles = StyleSheet.create({
  intro: {
    gap: spacing.xs,
  },
  eyebrow: {
    ...type.label,
    color: colors.accent,
  },
  title: {
    ...type.h1,
    color: colors.text,
  },
  lede: {
    ...type.body,
    color: colors.muted,
  },
  pinInput: {
    fontFamily: fonts.heading,
    fontSize: 30,
    lineHeight: 40,
    letterSpacing: 8,
    textAlign: 'center',
  },
  noteTitle: {
    ...type.bodyStrong,
    color: colors.text,
  },
  noteText: {
    ...type.small,
    color: colors.muted,
  },
  error: {
    ...type.small,
    color: colors.danger,
    textAlign: 'center',
  },
});
