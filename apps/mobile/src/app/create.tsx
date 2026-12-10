import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import {
  Button,
  Card,
  CardHeader,
  ConsentField,
  Divider,
  Field,
  Page,
  Stat,
} from '@/components/ui';
import { loadConsent, saveConsent } from '@/lib/consent';
import { useRoomStore } from '@/store/room';
import { colors, radius, spacing, type } from '@/theme';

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

  const stack = Math.max(100, Number(startingStack) || 1000);
  const big = Math.max(2, Number(bigBlind) || 10);
  const seats = Math.min(9, Math.max(2, Number(maxPlayers) || 6));

  const handleCreate = async () => {
    const trimmed = name.trim();
    if (!trimmed || pending || !accepted) return;
    void saveConsent();

    const pin = await createRoom(trimmed, {
      startingStack: stack,
      bigBlind: big,
      smallBlind: Math.max(1, Math.round(big / 2)),
      maxPlayers: seats,
      allowRebuys,
    });

    if (pin) {
      router.replace({ pathname: '/lobby/[pin]', params: { pin } });
    }
  };

  return (
    <Page edges={['bottom']}>
      <View style={styles.intro}>
        <Text style={styles.eyebrow}>NEW TABLE</Text>
        <Text style={styles.title}>Set the stakes</Text>
        <Text style={styles.lede}>
          You will be the host. Share the PIN once the room is live.
        </Text>
      </View>

      <Card>
        <CardHeader
          title="Your seat"
          subtitle="This name is shown to everyone at the table."
        />
        <Field
          label="Display name"
          value={name}
          onChangeText={setName}
          placeholder="e.g. Ace"
          maxLength={20}
          autoCapitalize="words"
          hint="Up to 20 characters. Keep it friendly."
        />
        <Divider />
        <CardHeader
          title="Table rules"
          subtitle="Blinds and stack are locked when the first hand starts."
        />
        <Field
          label="Starting stack"
          value={startingStack}
          onChangeText={setStartingStack}
          keyboardType="number-pad"
          hint="Every player starts with this many chips."
        />
        <View style={styles.grid}>
          <Field
            label="Big blind"
            value={bigBlind}
            onChangeText={setBigBlind}
            keyboardType="number-pad"
            containerStyle={styles.gridItem}
            hint={`Small blind ${Math.max(1, Math.round(big / 2))}`}
          />
          <Field
            label="Seats"
            value={maxPlayers}
            onChangeText={setMaxPlayers}
            keyboardType="number-pad"
            containerStyle={styles.gridItem}
            hint="2 to 9 players"
          />
        </View>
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
            thumbColor={allowRebuys ? colors.accentText : colors.muted}
          />
        </View>
      </Card>

      <Card variant="accent">
        <View style={styles.summaryRow}>
          <Stat label="Blinds" value={`${Math.max(1, Math.round(big / 2))}/${big}`} />
          <Stat label="Stack" value={stack.toLocaleString()} align="center" />
          <Stat label="Seats" value={seats} align="right" />
        </View>
      </Card>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <ConsentField checked={accepted} onChange={setAccepted} />

      <Button
        label={pending ? 'Creating table...' : 'Create table'}
        onPress={handleCreate}
        disabled={!name.trim() || pending || !accepted}
        size="lg"
        fullWidth
      />
      <Text style={styles.finePrint}>
        Play money only. Chips have no cash value.
      </Text>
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
  grid: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  gridItem: {
    flex: 1,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  toggleText: {
    flex: 1,
    gap: 2,
  },
  toggleLabel: {
    ...type.bodyStrong,
    color: colors.text,
  },
  toggleHint: {
    ...type.caption,
    color: colors.muted,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  error: {
    ...type.small,
    color: colors.danger,
    textAlign: 'center',
  },
  finePrint: {
    ...type.caption,
    color: colors.muted,
    textAlign: 'center',
  },
});
