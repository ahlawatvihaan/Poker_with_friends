import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PrimaryButton, SecondaryButton } from '@/components/ui';
import type { PlayerAction, TablePlayer, TableState } from '@poker/protocol';
import { useRoomStore } from '@/store/room';
import { colors, radius, spacing } from '@/theme';

const SUIT_SYMBOL: Record<string, string> = { c: '♣', d: '♦', h: '♥', s: '♠' };
const RANK_LABEL: Record<string, string> = { T: '10' };

function cardRank(card: string): string {
  return RANK_LABEL[card.charAt(0)] ?? card.charAt(0);
}

function cardSuit(card: string): string {
  return SUIT_SYMBOL[card.charAt(1)] ?? card.charAt(1);
}

function isRedCard(card: string): boolean {
  return card.charAt(1) === 'h' || card.charAt(1) === 'd';
}

function PlayingCard({
  card,
  faceDown = false,
  small = false,
}: {
  card?: string | null;
  faceDown?: boolean;
  small?: boolean;
}) {
  if (faceDown) {
    return (
      <View style={[styles.card, styles.cardBack, small && styles.cardSmall]}>
        <Text style={[styles.cardBackMark, small && styles.cardBackMarkSmall]}>♠</Text>
      </View>
    );
  }

  if (!card) {
    return <View style={[styles.card, styles.cardEmpty, small && styles.cardSmall]} />;
  }

  return (
    <View style={[styles.card, small && styles.cardSmall]}>
      <Text style={[styles.cardRank, isRedCard(card) && styles.cardRed, small && styles.cardRankSmall]}>
        {cardRank(card)}
      </Text>
      <Text style={[styles.cardSuit, isRedCard(card) && styles.cardRed, small && styles.cardSuitSmall]}>
        {cardSuit(card)}
      </Text>
    </View>
  );
}

function PlayerRow({ player, table }: { player: TablePlayer; table: TableState }) {
  const isTurn = table.toActId === player.id;
  const isSelf = player.id === table.selfId;
  const isDealer = player.seat === table.dealerSeat;

  return (
    <View
      style={[
        styles.playerRow,
        isTurn && styles.playerRowActive,
        player.folded && styles.playerRowFolded,
      ]}
    >
      <View style={styles.playerInfo}>
        <View style={styles.nameRow}>
          <Text style={styles.playerName}>{player.name}</Text>
          {isSelf ? <Text style={styles.badge}>YOU</Text> : null}
          {player.isHost ? <Text style={styles.badge}>HOST</Text> : null}
          {isDealer ? <Text style={styles.dealerBadge}>D</Text> : null}
          {player.allIn ? <Text style={styles.allInBadge}>ALL IN</Text> : null}
          {!player.connected ? <Text style={styles.offlineBadge}>OFFLINE</Text> : null}
        </View>
        <Text style={styles.playerMeta}>
          {player.stack} chips
          {player.bet > 0 ? ` · bet ${player.bet}` : ''}
          {player.lastAction ? ` · ${player.lastAction}` : ''}
        </Text>
      </View>
      <View style={styles.holeRow}>
        {player.holeCards ? (
          player.holeCards.map((card, index) => (
            <PlayingCard key={`${card}-${index}`} card={card} small />
          ))
        ) : player.inHand && !player.folded ? (
          <>
            <PlayingCard faceDown small />
            <PlayingCard faceDown small />
          </>
        ) : null}
      </View>
    </View>
  );
}

function ActionButton({
  label,
  onPress,
  disabled = false,
  tone = 'default',
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  tone?: 'default' | 'primary' | 'danger';
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.actionButton,
        tone === 'primary' && styles.actionPrimary,
        tone === 'danger' && styles.actionDanger,
        pressed && !disabled && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      <Text
        style={[
          styles.actionLabel,
          tone === 'primary' && styles.actionPrimaryLabel,
          tone === 'danger' && styles.actionDangerLabel,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export default function TableScreen() {
  const router = useRouter();

  const table = useRoomStore((state) => state.table);
  const pin = useRoomStore((state) => state.pin);
  const isHost = useRoomStore((state) => state.isHost);
  const connected = useRoomStore((state) => state.connected);
  const error = useRoomStore((state) => state.error);
  const errorCode = useRoomStore((state) => state.errorCode);
  const chat = useRoomStore((state) => state.chat);
  const settings = useRoomStore((state) => state.settings);
  const leaveRoom = useRoomStore((state) => state.leaveRoom);
  const restartGame = useRoomStore((state) => state.restartGame);
  const rebuy = useRoomStore((state) => state.rebuy);
  const playerAction = useRoomStore((state) => state.playerAction);
  const sendChat = useRoomStore((state) => state.sendChat);

  const [raiseOpen, setRaiseOpen] = useState(false);
  const [raiseTo, setRaiseTo] = useState('');
  const [chatOpen, setChatOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const me = table?.players.find((player) => player.id === table.selfId) ?? null;
  const current = table?.players.find((player) => player.id === table.toActId) ?? null;
  const isMyTurn = Boolean(
    table && me && table.toActId === me.id && table.street !== 'complete',
  );
  const callAmount =
    table && me ? Math.max(0, Math.min(table.currentBet - me.bet, me.stack)) : 0;
  const canCheck = Boolean(table && me && me.bet === table.currentBet);
  const maxRaiseTo = me ? me.bet + me.stack : 0;
  const minRaiseTo = table ? Math.min(table.minRaiseTo, maxRaiseTo) : 0;
  const canRaise = Boolean(table && me && maxRaiseTo > table.currentBet);
  const secondsLeft = table?.turnEndsAt
    ? Math.max(0, Math.ceil((table.turnEndsAt - now) / 1000))
    : null;
  const showResult = Boolean(table?.result && table.street === 'complete');
  const readyPlayers =
    table?.players.filter((player) => player.connected && player.stack > 0).length ?? 0;
  const canRebuy = Boolean(
    table && me && me.stack === 0 && (!me.inHand || table.street === 'complete'),
  );

  const act = (action: PlayerAction, amount?: number) => {
    playerAction(action, amount);
  };

  const handleLeave = () => {
    Alert.alert('Leave table', 'Leave this game?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Leave',
        style: 'destructive',
        onPress: () => {
          leaveRoom();
          router.replace('/');
        },
      },
    ]);
  };

  const openRaise = () => {
    setRaiseTo(String(minRaiseTo));
    setRaiseOpen(true);
  };

  const setRaisePreset = (fraction: number) => {
    if (!table) return;
    const target = Math.min(
      maxRaiseTo,
      Math.max(minRaiseTo, table.currentBet + Math.floor(table.pot * fraction)),
    );
    setRaiseTo(String(target));
  };

  const confirmRaise = () => {
    const amount = Number(raiseTo);
    if (!Number.isInteger(amount) || amount < minRaiseTo || amount > maxRaiseTo) {
      Alert.alert('Invalid raise', `Raise between ${minRaiseTo} and ${maxRaiseTo}.`);
      return;
    }
    playerAction('raise', amount);
    setRaiseOpen(false);
  };

  const handleSend = () => {
    const text = draft.trim();
    if (!text) return;
    sendChat(text);
    setDraft('');
  };

  if (errorCode === 'kicked') {
    return (
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={styles.standalone}>
          <Text style={styles.emptyTitle}>Removed from table</Text>
          <Text style={styles.emptyText}>The host removed you from this game.</Text>
          <View style={styles.standaloneAction}>
            <PrimaryButton
              label="Back to home"
              onPress={() => {
                leaveRoom();
                router.replace('/');
              }}
            />
          </View>
        </View>
      </SafeAreaView>
    );
  }

  if (!table) {
    return (
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={styles.standalone}>
          <Text style={styles.emptyTitle}>
            {errorCode === 'session_not_found' ? 'Session expired' : 'Waiting for the table...'}
          </Text>
          <Text style={styles.emptyText}>
            {errorCode === 'session_not_found'
              ? 'Join or create a new room to keep playing.'
              : connected
                ? 'The next hand is being dealt.'
                : 'Reconnecting to the server...'}
          </Text>
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <View style={styles.standaloneAction}>
            <PrimaryButton
              label="Back to home"
              onPress={() => {
                leaveRoom();
                router.replace('/');
              }}
            />
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerLabel}>ROOM {pin ?? table.pin}</Text>
          <Text style={styles.headerMeta}>
            Hand #{table.handNumber} · {table.street.toUpperCase()}
            {!connected ? ' · RECONNECTING' : ''}
          </Text>
        </View>
        <View style={styles.headerActions}>
          <Pressable accessibilityRole="button" onPress={() => setChatOpen(true)} style={styles.headerButton}>
            <Text style={styles.headerButtonText}>Chat</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={handleLeave} style={styles.headerButton}>
            <Text style={[styles.headerButtonText, styles.leaveText]}>Leave</Text>
          </Pressable>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.boardCard}>
          <View style={styles.boardTop}>
            <View>
              <Text style={styles.potLabel}>POT</Text>
              <Text style={styles.potValue}>{table.pot}</Text>
            </View>
            <View style={styles.blindsBlock}>
              <Text style={styles.blindsText}>
                Blinds {table.smallBlind}/{table.bigBlind}
              </Text>
              <Text style={styles.blindsText}>Dealer seat {table.dealerSeat + 1}</Text>
            </View>
          </View>
          <View style={styles.communityRow}>
            {Array.from({ length: 5 }).map((_, index) => (
              <PlayingCard key={index} card={table.communityCards[index]} />
            ))}
          </View>
          {!showResult ? (
            <Text style={[styles.turnLine, isMyTurn && styles.turnLineMine]}>
              {isMyTurn
                ? `Your turn${secondsLeft !== null ? ` · ${secondsLeft}s` : ''}`
                : current
                  ? `${current.name}'s turn${secondsLeft !== null ? ` · ${secondsLeft}s` : ''}`
                  : 'Waiting...'}
            </Text>
          ) : null}
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        {table.result ? (
          <View style={styles.resultCard}>
            <Text style={styles.resultTitle}>
              {table.result.wonByFold ? 'Hand won' : 'Showdown'}
            </Text>
            {table.result.winners.map((winner) => {
              const winnerPlayer = table.players.find((player) => player.id === winner.playerId);
              return (
                <Text key={winner.playerId} style={styles.resultLine}>
                  {winnerPlayer?.name ?? 'Player'} wins {winner.amount}
                  {winner.handLabel ? ` · ${winner.handLabel}` : ''}
                </Text>
              );
            })}
            {table.result.wonByFold ? (
              <Text style={styles.resultSub}>Everyone else folded.</Text>
            ) : null}
          </View>
        ) : null}

        <View style={styles.playersCard}>
          <Text style={styles.sectionTitle}>Players</Text>
          {table.players.map((player) => (
            <PlayerRow key={player.id} player={player} table={table} />
          ))}
        </View>
      </ScrollView>

      {canRebuy ? (
        <View style={styles.rebuyBar}>
          <Text style={styles.actionHint}>
            {settings.allowRebuys
              ? `You are out of chips. Rebuy for ${settings.startingStack}.`
              : 'You are out of chips. Rebuys are disabled for this table.'}
          </Text>
          {settings.allowRebuys ? (
            <ActionButton
              label={`Rebuy ${settings.startingStack}`}
              onPress={rebuy}
              tone="primary"
            />
          ) : null}
        </View>
      ) : null}

      {showResult ? (
        <View style={styles.actionBar}>
          <Text style={styles.actionHint}>
            {readyPlayers >= 2
              ? 'Hand complete. The next hand starts automatically.'
              : 'Waiting for another player with chips. Restart to reset stacks.'}
          </Text>
          {isHost ? (
            <ActionButton label="Restart game (reset stacks)" onPress={restartGame} tone="primary" />
          ) : null}
        </View>
      ) : isMyTurn ? (
        <View style={styles.actionBar}>
          <View style={styles.actionRow}>
            <ActionButton label="Fold" onPress={() => act('fold')} tone="danger" />
            <ActionButton
              label={canCheck ? 'Check' : `Call ${callAmount}`}
              onPress={() => act(canCheck ? 'check' : 'call')}
              tone="primary"
            />
            <ActionButton label="Raise" onPress={openRaise} disabled={!canRaise} />
          </View>
          <ActionButton
            label={`All in (${maxRaiseTo})`}
            onPress={() => act('all_in')}
            disabled={!me || me.stack === 0}
          />
        </View>
      ) : (
        <View style={styles.actionBar}>
          <Text style={styles.actionHint}>
            {me?.folded
              ? 'You folded. Waiting for the hand to finish.'
              : me?.allIn
                ? "You're all in. Waiting for the board."
                : current
                  ? `Waiting for ${current.name}...`
                  : 'Waiting...'}
          </Text>
        </View>
      )}

      <Modal
        visible={raiseOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setRaiseOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Raise to</Text>
            <Text style={styles.modalHint}>
              Min {minRaiseTo} · Max {maxRaiseTo}
            </Text>
            <TextInput
              value={raiseTo}
              onChangeText={setRaiseTo}
              keyboardType="number-pad"
              style={styles.raiseInput}
              autoFocus
              selectTextOnFocus
            />
            <View style={styles.presetRow}>
              <ActionButton label="Min" onPress={() => setRaiseTo(String(minRaiseTo))} />
              <ActionButton label="½ Pot" onPress={() => setRaisePreset(0.5)} />
              <ActionButton label="Pot" onPress={() => setRaisePreset(1)} />
              <ActionButton label="All in" onPress={() => setRaiseTo(String(maxRaiseTo))} />
            </View>
            <View style={styles.modalActions}>
              <View style={styles.modalAction}>
                <SecondaryButton label="Cancel" onPress={() => setRaiseOpen(false)} />
              </View>
              <View style={styles.modalAction}>
                <PrimaryButton label={`Raise to ${raiseTo || '...'}`} onPress={confirmRaise} />
              </View>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={chatOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setChatOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, styles.chatModal]}>
            <View style={styles.chatHeader}>
              <Text style={styles.modalTitle}>Table chat</Text>
              <Pressable accessibilityRole="button" onPress={() => setChatOpen(false)}>
                <Text style={styles.closeText}>Close</Text>
              </Pressable>
            </View>
            <ScrollView style={styles.chatList} contentContainerStyle={styles.chatListContent}>
              {chat.length === 0 ? (
                <Text style={styles.chatEmpty}>Say hello to the table.</Text>
              ) : (
                chat.map((message) => (
                  <View key={message.id} style={styles.chatRow}>
                    <Text style={styles.chatName}>{message.playerName}</Text>
                    <Text style={styles.chatText}>{message.text}</Text>
                  </View>
                ))
              )}
            </ScrollView>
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
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  headerLabel: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 2,
  },
  headerMeta: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 2,
  },
  headerActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  headerButton: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  headerButtonText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '700',
  },
  leaveText: {
    color: colors.danger,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: spacing.xl,
  },
  boardCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.md,
  },
  boardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  potLabel: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 2,
  },
  potValue: {
    color: colors.accent,
    fontSize: 30,
    fontWeight: '800',
  },
  blindsBlock: {
    alignItems: 'flex-end',
    gap: 2,
  },
  blindsText: {
    color: colors.muted,
    fontSize: 12,
  },
  communityRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    justifyContent: 'center',
  },
  card: {
    width: 42,
    height: 58,
    borderRadius: 7,
    backgroundColor: '#F4F7F2',
    borderWidth: 1,
    borderColor: '#D0D7CE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardSmall: {
    width: 30,
    height: 42,
    borderRadius: 5,
  },
  cardEmpty: {
    backgroundColor: 'transparent',
    borderStyle: 'dashed',
    borderColor: colors.border,
  },
  cardBack: {
    backgroundColor: colors.surfaceAlt,
    borderColor: colors.accent,
  },
  cardBackMark: {
    color: colors.accent,
    fontSize: 20,
    fontWeight: '800',
  },
  cardBackMarkSmall: {
    fontSize: 14,
  },
  cardRank: {
    color: '#111111',
    fontSize: 18,
    fontWeight: '800',
  },
  cardRankSmall: {
    fontSize: 13,
  },
  cardSuit: {
    color: '#111111',
    fontSize: 16,
    marginTop: -2,
  },
  cardSuitSmall: {
    fontSize: 12,
    marginTop: -1,
  },
  cardRed: {
    color: '#C0392B',
  },
  turnLine: {
    color: colors.muted,
    fontSize: 13,
    textAlign: 'center',
  },
  turnLineMine: {
    color: colors.success,
    fontWeight: '700',
  },
  error: {
    color: colors.danger,
    fontSize: 13,
  },
  resultCard: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.accent,
    padding: spacing.md,
    gap: spacing.xs,
  },
  resultTitle: {
    color: colors.accent,
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  resultLine: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '600',
  },
  resultSub: {
    color: colors.muted,
    fontSize: 12,
  },
  playersCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.xs,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  playerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: 'transparent',
    borderBottomColor: colors.border,
  },
  playerRowActive: {
    borderColor: colors.accent,
    backgroundColor: colors.surfaceAlt,
  },
  playerRowFolded: {
    opacity: 0.5,
  },
  playerInfo: {
    flex: 1,
    gap: 2,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  playerName: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  badge: {
    color: colors.muted,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1,
  },
  dealerBadge: {
    color: colors.accentText,
    backgroundColor: colors.accent,
    borderRadius: 8,
    overflow: 'hidden',
    paddingHorizontal: 5,
    fontSize: 9,
    fontWeight: '800',
  },
  allInBadge: {
    color: colors.accent,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1,
  },
  offlineBadge: {
    color: colors.danger,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1,
  },
  playerMeta: {
    color: colors.muted,
    fontSize: 12,
  },
  holeRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  rebuyBar: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.accent,
    backgroundColor: colors.surfaceAlt,
    padding: spacing.md,
    gap: spacing.sm,
  },
  actionBar: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
    padding: spacing.md,
    gap: spacing.sm,
  },
  actionRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  actionButton: {
    flex: 1,
    minHeight: 48,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
  actionPrimary: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  actionDanger: {
    borderColor: colors.danger,
  },
  actionLabel: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
  },
  actionPrimaryLabel: {
    color: colors.accentText,
  },
  actionDangerLabel: {
    color: colors.danger,
  },
  actionHint: {
    color: colors.muted,
    fontSize: 13,
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.8,
  },
  disabled: {
    opacity: 0.35,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.md,
  },
  modalTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '800',
  },
  modalHint: {
    color: colors.muted,
    fontSize: 12,
  },
  raiseInput: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.text,
    fontSize: 22,
    fontWeight: '700',
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    textAlign: 'center',
  },
  presetRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  modalActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  modalAction: {
    flex: 1,
  },
  chatModal: {
    height: '70%',
  },
  chatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  closeText: {
    color: colors.accent,
    fontSize: 13,
    fontWeight: '700',
  },
  chatList: {
    flex: 1,
  },
  chatListContent: {
    gap: spacing.sm,
    paddingBottom: spacing.sm,
  },
  chatEmpty: {
    color: colors.muted,
    fontSize: 13,
  },
  chatRow: {
    flexDirection: 'row',
    gap: spacing.sm,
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
  standalone: {
    flex: 1,
    padding: spacing.lg,
    justifyContent: 'center',
    gap: spacing.sm,
  },
  standaloneAction: {
    marginTop: spacing.md,
  },
  emptyTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '700',
  },
  emptyText: {
    color: colors.muted,
    fontSize: 14,
  },
});
