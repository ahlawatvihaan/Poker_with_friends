import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Card, PrimaryButton, SecondaryButton } from '@/components/ui';
import { useRoomStore } from '@/store/room';
import { colors, radius, spacing } from '@/theme';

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

  useEffect(() => {
    if (status === 'in_game' && roomPin) {
      router.replace(`/table/${roomPin}`);
    }
  }, [status, roomPin, router]);

  const handleShare = () => {
    if (!roomPin) return;
    void Share.share({
      message: `Join my poker room on Poker With Friends. PIN: ${roomPin}`,
    });
  };

  const handleLeave = () => {
    leaveRoom();
    router.replace('/');
  };

  const handleKick = (targetId: string, name: string) => {
    Alert.alert('Remove player', `Remove ${name} from the room?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => kickPlayer(targetId) },
    ]);
  };

  const handleSend = () => {
    const text = draft.trim();
    if (!text) return;
    sendChat(text);
    setDraft('');
  };

  if (errorCode === 'kicked') {
    return (
      <SafeAreaView style={styles.safe} edges={['bottom']}>
        <View style={styles.standalone}>
          <Card>
            <Text style={styles.emptyTitle}>Removed from room</Text>
            <Text style={styles.emptyText}>The host removed you from this table.</Text>
            <View style={styles.kickedAction}>
              <PrimaryButton
                label="Back to home"
                onPress={() => {
                  leaveRoom();
                  router.replace('/');
                }}
              />
            </View>
          </Card>
        </View>
      </SafeAreaView>
    );
  }

  if (!roomPin) {
    return (
      <SafeAreaView style={styles.safe} edges={['bottom']}>
        <View style={styles.standalone}>
          <Card>
            <Text style={styles.emptyTitle}>Room unavailable</Text>
            <Text style={styles.emptyText}>Create or join a room to see the lobby.</Text>
          </Card>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.pinCard}>
          <Text style={styles.pinLabel}>ROOM PIN</Text>
          <Text style={styles.pin}>{roomPin}</Text>
          <Text style={styles.pinHint}>Share this PIN with your friends</Text>
        </View>

        {!connected ? <Text style={styles.connection}>Connecting to server...</Text> : null}
        {error ? <Text style={styles.error}>{error}</Text> : null}

        <Card style={styles.playersCard}>
          <Text style={styles.sectionTitle}>
            Players ({players.length}/{settings.maxPlayers})
          </Text>
          {players.map((player) => (
            <View key={player.id} style={styles.playerRow}>
              <Text style={styles.playerName}>{player.name}</Text>
              {player.isHost ? <Text style={styles.hostBadge}>HOST</Text> : null}
              {player.id === selfId ? <Text style={styles.youBadge}>YOU</Text> : null}
              <Text style={styles.stack}>{player.stack}</Text>
              {isHost && player.id !== selfId ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => handleKick(player.id, player.name)}
                >
                  <Text style={styles.remove}>Remove</Text>
                </Pressable>
              ) : null}
            </View>
          ))}
          <Text style={styles.blinds}>
            Blinds {settings.smallBlind} / {settings.bigBlind}
          </Text>
        </Card>

        <Card style={styles.chatCard}>
          <Text style={styles.sectionTitle}>Table chat</Text>
          {chat.length === 0 ? (
            <Text style={styles.chatEmpty}>Say hello to the table.</Text>
          ) : (
            chat.slice(-6).map((message) => (
              <View key={message.id} style={styles.chatRow}>
                <Text style={styles.chatName}>{message.playerName}</Text>
                <Text style={styles.chatText}>{message.text}</Text>
              </View>
            ))
          )}
          <View style={styles.chatInputRow}>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder="Message..."
              placeholderTextColor={colors.muted}
              maxLength={200}
              style={styles.chatInput}
              onSubmitEditing={handleSend}
              returnKeyType="send"
            />
            <Pressable accessibilityRole="button" onPress={handleSend} style={styles.sendButton}>
              <Text style={styles.sendLabel}>Send</Text>
            </Pressable>
          </View>
        </Card>

        {status === 'in_game' ? <Text style={styles.status}>Dealing you in...</Text> : null}

        <View style={styles.actions}>
          {status === 'lobby' ? (
            <PrimaryButton
              label={isHost ? 'Start game' : 'Waiting for host...'}
              onPress={startGame}
              disabled={!isHost || players.length < 2}
            />
          ) : null}
          <SecondaryButton label="Share PIN" onPress={handleShare} />
          <SecondaryButton label="Leave room" onPress={handleLeave} />
        </View>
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
    paddingBottom: spacing.xl,
    gap: spacing.md,
  },
  standalone: {
    flex: 1,
    padding: spacing.lg,
    justifyContent: 'center',
  },
  pinCard: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.accent,
    paddingVertical: spacing.lg,
    alignItems: 'center',
  },
  pinLabel: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 2,
  },
  pin: {
    color: colors.accent,
    fontSize: 44,
    fontWeight: '800',
    letterSpacing: 8,
    marginVertical: spacing.xs,
  },
  pinHint: {
    color: colors.muted,
    fontSize: 13,
  },
  connection: {
    color: colors.accent,
    fontSize: 13,
  },
  error: {
    color: colors.danger,
    fontSize: 13,
  },
  playersCard: {
    gap: spacing.sm,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  playerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  playerName: {
    flex: 1,
    color: colors.text,
    fontSize: 16,
    fontWeight: '600',
  },
  hostBadge: {
    color: colors.accent,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  youBadge: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  stack: {
    color: colors.accent,
    fontSize: 15,
    fontWeight: '700',
    minWidth: 56,
    textAlign: 'right',
  },
  remove: {
    color: colors.danger,
    fontSize: 12,
    fontWeight: '700',
  },
  blinds: {
    color: colors.muted,
    fontSize: 13,
    marginTop: spacing.xs,
  },
  chatCard: {
    gap: spacing.sm,
  },
  chatEmpty: {
    color: colors.muted,
    fontSize: 13,
  },
  chatRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  chatName: {
    color: colors.accent,
    fontSize: 13,
    fontWeight: '700',
  },
  chatText: {
    color: colors.text,
    fontSize: 14,
    flexShrink: 1,
  },
  chatInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  chatInput: {
    flex: 1,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.text,
    fontSize: 15,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
  },
  sendButton: {
    backgroundColor: colors.accent,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 11,
  },
  sendLabel: {
    color: colors.accentText,
    fontSize: 14,
    fontWeight: '700',
  },
  status: {
    color: colors.success,
    fontSize: 13,
  },
  actions: {
    marginTop: spacing.xs,
    gap: spacing.sm,
  },
  kickedAction: {
    marginTop: spacing.md,
  },
  emptyTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  emptyText: {
    color: colors.muted,
    fontSize: 14,
  },
});
