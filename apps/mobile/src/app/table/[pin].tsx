import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  CenteredPage,
  ConnectionPill,
  Divider,
  EmptyState,
  Field,
  Screen,
  Sheet,
  Stat,
} from '@/components/ui';
import { PlayerSeat, PlayingCard } from '@/components/game';
import { confirmAction } from '@/lib/confirm';
import type { PlayerAction } from '@poker/protocol';
import { useRoomStore } from '@/store/room';
import { colors, fonts, radius, spacing, type } from '@/theme';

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
  const [raiseError, setRaiseError] = useState<string | null>(null);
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
    confirmAction({
      title: 'Leave table',
      message: 'Leave this game?',
      confirmLabel: 'Leave',
      destructive: true,
      onConfirm: () => {
        leaveRoom();
        router.replace('/');
      },
    });
  };

  const updateRaiseTo = (value: string) => {
    setRaiseTo(value);
    setRaiseError(null);
  };

  const openRaise = () => {
    updateRaiseTo(String(minRaiseTo));
    setRaiseOpen(true);
  };

  const setRaisePreset = (fraction: number) => {
    if (!table) return;
    const target = Math.min(
      maxRaiseTo,
      Math.max(minRaiseTo, table.currentBet + Math.floor(table.pot * fraction)),
    );
    updateRaiseTo(String(target));
  };

  const confirmRaise = () => {
    const amount = Number(raiseTo);
    if (!Number.isInteger(amount) || amount < minRaiseTo || amount > maxRaiseTo) {
      setRaiseError(`Raise between ${minRaiseTo} and ${maxRaiseTo}.`);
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
      <CenteredPage>
        <EmptyState
          title="Removed from table"
          message="The host removed you from this game."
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

  if (!table) {
    return (
      <CenteredPage>
        <EmptyState
          title={errorCode === 'session_not_found' ? 'Session expired' : 'Waiting for the table...'}
          message={
            errorCode === 'session_not_found'
              ? 'Join or create a new room to keep playing.'
              : connected
                ? 'The next hand is being dealt.'
                : 'Reconnecting to the server...'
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
        {error ? <Text style={styles.error}>{error}</Text> : null}
      </CenteredPage>
    );
  }

  return (
    <Screen edges={['top', 'bottom']}>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.headerLabel}>ROOM {pin ?? table.pin}</Text>
          <Text style={styles.headerTitle}>
            Hand #{table.handNumber} · {table.street.toUpperCase()}
          </Text>
        </View>
        <View style={styles.headerActions}>
          <ConnectionPill connected={connected} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open table chat"
            onPress={() => setChatOpen(true)}
            hitSlop={8}
            style={styles.headerLink}
          >
            <Text style={styles.headerLinkText}>Chat</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Leave table"
            onPress={handleLeave}
            hitSlop={8}
            style={styles.headerLink}
          >
            <Text style={[styles.headerLinkText, styles.leaveText]}>Leave</Text>
          </Pressable>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {error ? <Text style={styles.error}>{error}</Text> : null}

        <Card variant="felt" style={styles.boardCard}>
          <View pointerEvents="none" style={styles.boardSigil}>
            <View style={styles.boardSigilDiamond} />
          </View>
          <View style={styles.boardTop}>
            <Stat label="Pot" value={table.pot.toLocaleString()} />
            <View style={styles.boardMeta}>
              <Badge label={`Blinds ${table.smallBlind}/${table.bigBlind}`} />
              <Badge label={`Dealer seat ${table.dealerSeat + 1}`} tone="accent" />
            </View>
          </View>

          <View style={styles.communityRow}>
            {Array.from({ length: 5 }).map((_, index) => (
              <PlayingCard
                key={index}
                card={table.communityCards[index]}
                size="md"
              />
            ))}
          </View>

          {!showResult ? (
            <Text style={[styles.turnLine, isMyTurn && styles.turnLineMine]}>
              {isMyTurn
                ? `Your turn${secondsLeft !== null ? ` · ${secondsLeft}s` : ''}`
                : current
                  ? `${current.name} to act${secondsLeft !== null ? ` · ${secondsLeft}s` : ''}`
                  : 'Waiting for the next hand...'}
            </Text>
          ) : (
            <Text style={styles.turnLine}>
              {readyPlayers >= 2
                ? 'Hand complete. Next deal in a moment.'
                : 'Hand complete. Waiting for players with chips.'}
            </Text>
          )}
        </Card>

        {table.result ? (
          <Card variant="accent">
            <CardHeader
              title={table.result.wonByFold ? 'Hand won' : 'Showdown'}
              subtitle={
                table.result.wonByFold
                  ? 'Everyone else folded.'
                  : 'The best five-card hand takes the pot.'
              }
              action={<Badge label="Result" tone="accent" />}
            />
            {table.result.winners.map((winner) => {
              const winnerPlayer = table.players.find(
                (player) => player.id === winner.playerId,
              );
              return (
                <View key={winner.playerId} style={styles.winnerRow}>
                  <Text style={styles.winnerName}>
                    {winnerPlayer?.name ?? 'Player'}
                  </Text>
                  <Text style={styles.winnerAmount}>
                    +{winner.amount.toLocaleString()}
                  </Text>
                  {winner.handLabel ? (
                    <Badge label={winner.handLabel} tone="neutral" />
                  ) : null}
                </View>
              );
            })}
          </Card>
        ) : null}

        <Card>
          <CardHeader
            title="Seats"
            subtitle={`${readyPlayers} ready · ${table.players.length} seated`}
            action={<Badge label={table.street === 'complete' ? 'Break' : 'Live'} tone="success" />}
          />
          <View style={styles.playerList}>
            {table.players.map((player, index) => (
              <View key={player.id}>
                <PlayerSeat player={player} table={table} />
                {index < table.players.length - 1 ? <Divider /> : null}
              </View>
            ))}
          </View>
        </Card>

        <View style={styles.bottomSpacer} />
      </ScrollView>

      {canRebuy ? (
        <View style={styles.rebuyBar}>
          <Text style={styles.actionHint}>
            {settings.allowRebuys
              ? `You are out of chips. Rebuy for ${settings.startingStack.toLocaleString()}.`
              : 'You are out of chips. Rebuys are disabled for this table.'}
          </Text>
          {settings.allowRebuys ? (
            <Button
              label={`Rebuy ${settings.startingStack.toLocaleString()}`}
              onPress={rebuy}
              fullWidth
            />
          ) : null}
        </View>
      ) : null}

      {showResult ? (
        <View style={styles.actionBar}>
          <Text style={styles.actionHint}>
            {readyPlayers >= 2
              ? 'Hand complete. The next hand starts automatically.'
              : isHost
                ? 'Waiting for players with chips. Restart to reset stacks.'
                : 'Waiting for players with chips. The host can restart the game.'}
          </Text>
          {isHost ? (
            <Button label="Restart game" onPress={restartGame} fullWidth />
          ) : null}
        </View>
      ) : isMyTurn ? (
        <View style={styles.actionBar}>
          <View style={styles.actionRow}>
            <Button
              label="Fold"
              onPress={() => act('fold')}
              variant="danger"
              style={styles.actionButton}
            />
            <Button
              label={canCheck ? 'Check' : `Call ${callAmount.toLocaleString()}`}
              onPress={() => act(canCheck ? 'check' : 'call')}
              style={styles.actionButton}
            />
            <Button
              label="Raise"
              onPress={openRaise}
              disabled={!canRaise}
              variant="soft"
              style={styles.actionButton}
            />
          </View>
          <Button
            label={`All in (${maxRaiseTo.toLocaleString()})`}
            onPress={() => act('all_in')}
            disabled={!me || me.stack === 0}
            variant="soft"
            fullWidth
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
                  : 'Waiting for the next hand...'}
          </Text>
        </View>
      )}

      <Sheet
        visible={raiseOpen}
        onClose={() => setRaiseOpen(false)}
        title="Raise to"
        subtitle={`Min ${minRaiseTo.toLocaleString()} · Max ${maxRaiseTo.toLocaleString()}`}
      >
        <Field
          label="Amount"
          value={raiseTo}
          onChangeText={updateRaiseTo}
          error={raiseError}
          keyboardType="number-pad"
          inputStyle={styles.raiseInput}
          autoFocus
          selectTextOnFocus
        />
        <View style={styles.presetRow}>
          <Button
            label="Min"
            onPress={() => updateRaiseTo(String(minRaiseTo))}
            variant="soft"
            size="sm"
            style={styles.presetButton}
          />
          <Button
            label="½ Pot"
            onPress={() => setRaisePreset(0.5)}
            variant="soft"
            size="sm"
            style={styles.presetButton}
          />
          <Button
            label="Pot"
            onPress={() => setRaisePreset(1)}
            variant="soft"
            size="sm"
            style={styles.presetButton}
          />
          <Button
            label="All in"
            onPress={() => updateRaiseTo(String(maxRaiseTo))}
            variant="soft"
            size="sm"
            style={styles.presetButton}
          />
        </View>
        <View style={styles.modalActions}>
          <Button
            label="Cancel"
            onPress={() => setRaiseOpen(false)}
            variant="secondary"
            style={styles.modalAction}
          />
          <Button
            label={`Raise to ${raiseTo || '...'}`}
            onPress={confirmRaise}
            style={styles.modalAction}
          />
        </View>
      </Sheet>

      <Sheet
        visible={chatOpen}
        onClose={() => setChatOpen(false)}
        title="Table chat"
        subtitle="Keep it friendly."
        style={styles.chatSheet}
        bodyStyle={styles.chatBody}
      >
        <ScrollView
          style={styles.chatList}
          contentContainerStyle={styles.chatListContent}
          showsVerticalScrollIndicator={false}
        >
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
          <Button label="Send" onPress={handleSend} size="sm" disabled={!draft.trim()} />
        </View>
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    backgroundColor: colors.backgroundAlt,
  },
  headerText: {
    flex: 1,
    gap: 1,
  },
  headerLabel: {
    ...type.label,
    color: colors.accent,
  },
  headerTitle: {
    ...type.small,
    color: colors.textDim,
    fontFamily: fonts.headingMedium,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  headerLink: {
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.xs,
  },
  headerLinkText: {
    ...type.small,
    color: colors.accent,
    fontFamily: fonts.headingMedium,
  },
  leaveText: {
    color: colors.danger,
  },
  scroll: {
    flex: 1,
  },
  content: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    padding: spacing.lg,
    gap: spacing.md,
  },
  boardCard: {
    gap: spacing.md,
    overflow: 'hidden',
  },
  boardSigil: {
    position: 'absolute',
    top: 64,
    left: '50%',
    width: 158,
    height: 158,
    marginLeft: -79,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: 'rgba(198, 161, 91, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  boardSigilDiamond: {
    width: 42,
    height: 42,
    borderWidth: 1,
    borderColor: 'rgba(198, 161, 91, 0.16)',
    transform: [{ rotate: '45deg' }],
  },
  boardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  boardMeta: {
    alignItems: 'flex-end',
    gap: spacing.xs,
  },
  communityRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  turnLine: {
    ...type.small,
    color: colors.muted,
    textAlign: 'center',
  },
  turnLineMine: {
    color: colors.success,
    fontFamily: fonts.headingMedium,
  },
  error: {
    ...type.small,
    color: colors.danger,
    textAlign: 'center',
  },
  winnerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  winnerName: {
    ...type.bodyStrong,
    color: colors.text,
    flex: 1,
  },
  winnerAmount: {
    ...type.bodyStrong,
    color: colors.accent,
  },
  playerList: {
    gap: spacing.xs,
  },
  bottomSpacer: {
    height: spacing.xs,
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
  },
  actionHint: {
    ...type.small,
    color: colors.muted,
    textAlign: 'center',
  },
  raiseInput: {
    ...type.h2,
    textAlign: 'center',
  },
  presetRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  presetButton: {
    flex: 1,
  },
  modalActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  modalAction: {
    flex: 1,
  },
  chatSheet: {
    height: '72%',
  },
  chatBody: {
    flex: 1,
  },
  chatList: {
    flex: 1,
  },
  chatListContent: {
    gap: spacing.sm,
    paddingBottom: spacing.sm,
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
});
