import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardHeader,
  CenteredPage,
  ConnectionPill,
  Divider,
  EmptyState,
  Screen,
  Stat,
} from '@/components/ui';
import { confirmAction } from '@/lib/confirm';
import { useRoomStore } from '@/store/room';
import { colors, fonts, radius, spacing, type } from '@/theme';

export default function LobbyScreen() {
  const router = useRouter();

  const roomPin = useRoomStore((state) => state.pin);
  const players = useRoomStore((state) => state.players);
  const selfId = useRoomStore((state) => state.selfId);
  const isHost = useRoomStore((state) => state.isHost);
  const status = useRoomStore((state) => state.status);
  const connected = useRoomStore((state) => state.connected);
  const error = useRoomStore((state) => state.error);
  const errorCode = useRoomStore((state) => state.errorCode);
  const settings = useRoomStore((state) => state.settings);
  const chat = useRoomStore((state) => state.chat);
  const leaveRoom = useRoomStore((state) => state.leaveRoom);
  const kickPlayer = useRoomStore((state) => state.kickPlayer);
  const startGame = useRoomStore((state) => state.startGame);
  const sendChat = useRoomStore((state) => state.sendChat);

  const [draft, setDraft] = useState('');
  const [shareNote, setShareNote] = useState<string | null>(null);

  useEffect(() => {
    if (status === 'in_game' && roomPin) {
      router.replace(`/table/${roomPin}`);
    }
  }, [status, roomPin, router]);

  const handleShare = async () => {
    if (!roomPin) return;
    const message = `Join my poker room on Poker With Friends. PIN: ${roomPin}`;

    try {
      if (Platform.OS === 'web') {
        if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(message);
          setShareNote('PIN copied to clipboard.');
          return;
        }
        setShareNote(`Share this PIN: ${roomPin}`);
        return;
      }
      await Share.share({ message });
    } catch {
      try {
        if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(message);
          setShareNote('PIN copied to clipboard.');
          return;
        }
      } catch {
        // Fall through to the manual message.
      }
      setShareNote('Could not share the PIN. Copy it manually.');
    }
  };

  const handleLeave = () => {
    leaveRoom();
    router.replace('/');
  };

  const handleKick = (targetId: string, name: string) => {
    confirmAction({
      title: 'Remove player',
      message: `Remove ${name} from the room?`,
      confirmLabel: 'Remove',
      destructive: true,
      onConfirm: () => kickPlayer(targetId),
    });
  };

  const handleSend = () => {
    const text = draft.trim();
    if (!text) return;
    sendChat(text);
    setDraft('');
  };

  if (errorCode === 'kicked') {
    return (
      <CenteredPage>
        <EmptyState
          title="Removed from room"
          message="The host removed you from this table."
          action={
            <Button
              label="Back to home"
              onPress={() => {
                leaveRoom();
                router.replace('/');
              }}
              fullWidth
            />
          }
        />
      </CenteredPage>
    );
  }

  if (!roomPin) {
    return (
      <CenteredPage>
        <EmptyState
          title={errorCode === 'session_not_found' ? 'Session expired' : 'Room unavailable'}
          message={
            errorCode === 'session_not_found'
              ? 'Create or join a new table to keep playing.'
              : 'Create or join a room to see the lobby.'
          }
          action={
            <Button
              label="Back to home"
              onPress={() => {
                leaveRoom();
                router.replace('/');
              }}
              fullWidth
            />
          }
        />
      </CenteredPage>
    );
  }

  const emptySeats = Math.max(0, settings.maxPlayers - players.length);

  return (
    <Screen edges={['top', 'bottom']}>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.headerLabel}>LOBBY</Text>
          <Text style={styles.headerTitle}>Room {roomPin}</Text>
        </View>
        <View style={styles.headerActions}>
          <ConnectionPill connected={connected} />
          <Button label="Leave" onPress={handleLeave} variant="ghost" size="sm" />
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Card variant="accent" style={styles.pinCard}>
          <Text style={styles.pinLabel}>SHARE THIS PIN</Text>
          <View style={styles.pinRow}>
            {roomPin.split('').map((digit, index) => (
              <View key={`${digit}-${index}`} style={styles.pinDigit}>
                <Text style={styles.pinDigitText}>{digit}</Text>
              </View>
            ))}
          </View>
          <Text style={styles.pinHint}>Friends join by entering this six-digit code.</Text>
          <Button label="Share PIN" onPress={handleShare} variant="soft" size="sm" />
          {shareNote ? <Text style={styles.shareNote}>{shareNote}</Text> : null}
        </Card>

        <View style={styles.statsCard}>
          <Stat
            label="Blinds"
            value={`${settings.smallBlind}/${settings.bigBlind}`}
          />
          <Stat label="Stack" value={settings.startingStack.toLocaleString()} align="center" />
          <Stat label="Seats" value={`${players.length}/${settings.maxPlayers}`} align="right" />
        </View>

        {!connected ? (
          <Text style={styles.notice}>Reconnecting to the table...</Text>
        ) : null}
        {error ? <Text style={styles.error}>{error}</Text> : null}

        <Card>
          <CardHeader
            title={`Players (${players.length}/${settings.maxPlayers})`}
            subtitle={
              emptySeats > 0
                ? `${emptySeats} seat${emptySeats === 1 ? '' : 's'} still open`
                : 'Table is full'
            }
            action={<Badge label={isHost ? 'Host' : 'Guest'} tone={isHost ? 'accent' : 'neutral'} />}
          />
          <View style={styles.playerList}>
            {players.map((player) => (
              <View key={player.id}>
                <View style={styles.playerRow}>
                  <Avatar
                    name={player.name}
                    size="md"
                    tone={player.id === selfId ? 'accent' : 'neutral'}
                  />
                  <View style={styles.playerBody}>
                    <View style={styles.playerNameRow}>
                      <Text style={styles.playerName}>{player.name}</Text>
                      {player.isHost ? <Badge label="Host" tone="accent" /> : null}
                      {player.id === selfId ? <Badge label="You" tone="neutral" /> : null}
                    </View>
                    <Text style={styles.playerMeta}>
                      {player.connected ? 'Ready to play' : 'Reconnecting'}
                    </Text>
                  </View>
                  <Text style={styles.stack}>{player.stack.toLocaleString()}</Text>
                  {isHost && player.id !== selfId ? (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Remove ${player.name}`}
                      onPress={() => handleKick(player.id, player.name)}
                      hitSlop={8}
                      style={styles.removeButton}
                    >
                      <Text style={styles.remove}>Remove</Text>
                    </Pressable>
                  ) : null}
                </View>
                <Divider />
              </View>
            ))}
            {emptySeats > 0 ? (
              <Text style={styles.emptySeats}>
                Waiting for {emptySeats} more {emptySeats === 1 ? 'player' : 'players'}.
              </Text>
            ) : null}
          </View>
        </Card>

        <Card>
          <CardHeader
            title="Table chat"
            subtitle="Say hello before the first deal."
          />
          <View style={styles.chatList}>
            {chat.length === 0 ? (
              <Text style={styles.chatEmpty}>No messages yet.</Text>
            ) : (
              chat.slice(-5).map((message) => (
                <View key={message.id} style={styles.chatRow}>
                  <Text style={styles.chatName}>{message.playerName}</Text>
                  <Text style={styles.chatText}>{message.text}</Text>
                </View>
              ))
            )}
          </View>
          <View style={styles.chatInputRow}>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder="Message the table..."
              placeholderTextColor={colors.muted}
              maxLength={200}
              style={styles.chatInput}
              onSubmitEditing={handleSend}
              returnKeyType="send"
            />
            <Button label="Send" onPress={handleSend} size="sm" disabled={!draft.trim()} />
          </View>
        </Card>

        {status === 'in_game' ? (
          <Text style={styles.notice}>Dealing you in...</Text>
        ) : null}

        <View style={styles.actions}>
          {status === 'lobby' ? (
            <Button
              label={isHost ? 'Start game' : 'Waiting for host...'}
              onPress={startGame}
              disabled={!isHost || players.length < 2}
              size="lg"
              fullWidth
            />
          ) : null}
          <Button label="Share PIN" onPress={handleShare} variant="soft" fullWidth />
          <Button label="Leave room" onPress={handleLeave} variant="ghost" fullWidth />
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    backgroundColor: colors.backgroundAlt,
  },
  headerText: {
    gap: 1,
  },
  headerLabel: {
    ...type.label,
    color: colors.accent,
  },
  headerTitle: {
    ...type.h3,
    color: colors.text,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  content: {
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    padding: spacing.lg,
    paddingBottom: spacing.xl,
    gap: spacing.md,
  },
  pinCard: {
    alignItems: 'center',
  },
  pinLabel: {
    ...type.label,
    color: colors.muted,
  },
  pinRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  pinDigit: {
    width: 42,
    height: 52,
    borderRadius: radius.sm,
    backgroundColor: 'rgba(12, 9, 13, 0.62)',
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pinDigitText: {
    ...type.h2,
    color: colors.accent,
  },
  pinHint: {
    ...type.small,
    color: colors.muted,
    textAlign: 'center',
  },
  shareNote: {
    ...type.caption,
    color: colors.accent,
    textAlign: 'center',
  },
  statsCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceAlt,
  },
  notice: {
    ...type.small,
    color: colors.accent,
    textAlign: 'center',
  },
  error: {
    ...type.small,
    color: colors.danger,
    textAlign: 'center',
  },
  playerList: {
    gap: spacing.sm,
  },
  playerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
  },
  playerBody: {
    flex: 1,
    gap: 1,
  },
  playerNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  playerName: {
    ...type.bodyStrong,
    color: colors.text,
  },
  playerMeta: {
    ...type.caption,
    color: colors.muted,
  },
  stack: {
    ...type.small,
    color: colors.accent,
    fontFamily: fonts.heading,
  },
  removeButton: {
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.xs,
  },
  remove: {
    ...type.caption,
    color: colors.danger,
    fontFamily: fonts.headingMedium,
  },
  emptySeats: {
    ...type.caption,
    color: colors.muted,
    textAlign: 'center',
    paddingTop: spacing.sm,
  },
  chatList: {
    gap: spacing.sm,
  },
  chatEmpty: {
    ...type.small,
    color: colors.muted,
  },
  chatRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  chatName: {
    ...type.small,
    color: colors.accent,
    fontFamily: fonts.headingMedium,
  },
  chatText: {
    ...type.small,
    color: colors.text,
    flexShrink: 1,
  },
  chatInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  chatInput: {
    flex: 1,
    minHeight: 46,
    backgroundColor: colors.backgroundAlt,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.text,
    fontFamily: fonts.body,
    fontSize: 16,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  actions: {
    gap: spacing.sm,
  },
});
