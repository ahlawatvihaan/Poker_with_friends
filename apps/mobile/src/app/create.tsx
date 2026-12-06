import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Field, PrimaryButton } from '@/components/ui';
import { useRoomStore } from '@/store/room';
import { colors, spacing } from '@/theme';

export default function CreateRoomScreen() {
  const router = useRouter();
  const createRoom = useRoomStore((state) => state.createRoom);
  const clearError = useRoomStore((state) => state.clearError);
  const pending = useRoomStore((state) => state.pending);
  const error = useRoomStore((state) => state.error);

  const [name, setName] = useState('');
  const [startingStack, setStartingStack] = useState('1000');
  const [bigBlind, setBigBlind] = useState('10');
  const [maxPlayers, setMaxPlayers] = useState('6');
  const [allowRebuys, setAllowRebuys] = useState(true);

  useEffect(() => {
    clearError();
  }, [clearError]);

  const handleCreate = async () => {
    const trimmed = name.trim();
    if (!trimmed || pending) return;

    const big = Math.max(2, Number(bigBlind) || 10);
    const pin = await createRoom(trimmed, {
      startingStack: Math.max(100, Number(startingStack) || 1000),
      bigBlind: big,
      smallBlind: Math.max(1, Math.round(big / 2)),
      maxPlayers: Math.min(9, Math.max(2, Number(maxPlayers) || 6)),
      allowRebuys,
    });

    if (pin) {
      router.replace({ pathname: '/lobby/[pin]', params: { pin } });
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.heading}>Set up your table</Text>
        <Text style={styles.sub}>
          You will be the host. Share the PIN once the room is created.
        </Text>

        <Field
          label="Your name"
          value={name}
          onChangeText={setName}
          placeholder="e.g. Ace"
          maxLength={20}
          autoCapitalize="words"
        />
        <Field
          label="Starting stack"
          value={startingStack}
          onChangeText={setStartingStack}
          keyboardType="number-pad"
        />
        <Field
          label="Big blind"
          value={bigBlind}
          onChangeText={setBigBlind}
          keyboardType="number-pad"
        />
        <Field
          label="Max players (2-9)"
          value={maxPlayers}
          onChangeText={setMaxPlayers}
          keyboardType="number-pad"
        />

        <View style={styles.toggleRow}>
          <View style={styles.toggleText}>
            <Text style={styles.toggleLabel}>Allow rebuys</Text>
            <Text style={styles.toggleHint}>
              Busted players can buy back in for the starting stack.
            </Text>
          </View>
          <Switch
            value={allowRebuys}
            onValueChange={setAllowRebuys}
            trackColor={{ false: colors.border, true: colors.accent }}
          />
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <PrimaryButton
          label={pending ? 'Creating...' : 'Create room'}
          onPress={handleCreate}
          disabled={!name.trim() || pending}
        />
      </ScrollView>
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
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    backgroundColor: colors.surfaceAlt,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  toggleText: {
    flex: 1,
    gap: 2,
  },
  toggleLabel: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  toggleHint: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 17,
  },
  error: {
    color: colors.danger,
    fontSize: 14,
    marginBottom: spacing.md,
  },
});
