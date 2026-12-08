import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Button,
  CenteredPage,
  ConnectionPill,
  Divider,
  EmptyState,
  Field,
  Screen,
  Sheet,
} from '@/components/ui';
import { PlayerSeat, TableStage } from '@/components/game';
import { confirmAction } from '@/lib/confirm';
import type { PlayerAction } from '@poker/protocol';
import { useRoomStore } from '@/store/room';
import {
  colors,
  fonts,
  radius,
  shadows,
  spacing,
  type,
} from '@/theme';

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function HeaderAction({
  label,
  onPress,
  danger = false,
}: {
  label: string;
  onPress: () => void;
  danger?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      onPress={onPress}
      style={({ pressed }) => [styles.headerAction, pressed && styles.pressed]}
    >
      <Text style={[styles.headerActionText, danger && styles.dangerText]}>
        {label}
      </Text>
    </Pressable>
  );
}

function TableAction({
  label,
  onPress,
  disabled = false,
  tone = 'red',
  compact = false,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  tone?: 'red' | 'neutral' | 'gold';
  compact?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.tableAction,
        compact && styles.tableActionCompact,
        tone === 'neutral' && styles.tableActionNeutral,
        tone === 'gold' && styles.tableActionGold,
        pressed && !disabled && styles.pressed,
        disabled && styles.tableActionDisabled,
      ]}
    >
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        style={[
          styles.tableActionText,
          tone === 'neutral' && styles.tableActionTextNeutral,
          tone === 'gold' && styles.tableActionTextGold,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export default function TableScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const compact = height < 360;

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
  const [detailsOpen, setDetailsOpen] = useState(false);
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

  const turnLabel = secondsLeft !== null ? ` · ${secondsLeft}s` : '';
  const hint = !table
    ? 'Waiting for the table...'
    : me?.folded
      ? 'You folded. Waiting for the hand to finish.'
      : me?.allIn
        ? "You're all in. Waiting for the board."
        : isMyTurn
          ? `Your turn${turnLabel}`
          : current
            ? `${current.name} to act${turnLabel}`
            : showResult
              ? 'Hand complete.'
              : 'Waiting for the next hand...';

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

  const panelWidth = clamp(width * 0.44, 280, 390);

  return (
    <Screen edges={[]} style={styles.root}>
      <TableStage table={table} secondsLeft={secondsLeft} />

      <View
        pointerEvents="box-none"
        style={[
          styles.header,
          {
            paddingTop: insets.top + 6,
            paddingLeft: Math.max(insets.left, spacing.md),
            paddingRight: Math.max(insets.right, spacing.md),
          },
        ]}
      >
        <View style={styles.headerText}>
          <Text style={styles.headerLabel}>ROOM {pin ?? table.pin}</Text>
          <Text style={styles.headerTitle}>
            Hand #{table.handNumber} · {table.street.toUpperCase()}
          </Text>
        </View>
        <View style={styles.headerActions}>
          <ConnectionPill connected={connected} />
          <HeaderAction label="Seats" onPress={() => setDetailsOpen(true)} />
          <HeaderAction label="Chat" onPress={() => setChatOpen(true)} />
          <HeaderAction label="Leave" onPress={handleLeave} danger />
        </View>
      </View>

      {error ? <Text style={[styles.error, { top: insets.top + 54 }]}>{error}</Text> : null}

      {showResult ? (
        <View pointerEvents="box-none" style={styles.resultOverlay}>
          <View
            style={[
              styles.resultPanel,
              { width: Math.min(430, Math.max(320, width * 0.5)) },
            ]}
            accessibilityViewIsModal
          >
            <Text style={styles.resultEyebrow}>HAND COMPLETE</Text>
            <Text style={styles.resultTitle}>
              {table.result?.wonByFold ? 'Hand won' : 'Showdown'}
            </Text>
            <Text style={styles.resultSubtitle}>
              {table.result?.wonByFold
                ? 'Everyone else folded.'
                : 'The best five-card hand takes the pot.'}
            </Text>
            <View style={styles.resultWinners}>
              {table.result?.winners.map((winner) => {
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
                      <Text style={styles.winnerHand}>{winner.handLabel}</Text>
                    ) : null}
                  </View>
                );
              })}
            </View>
            {readyPlayers >= 2 ? (
              <Text style={styles.resultHint}>
                Ready for the next hand. Dealing in a moment.
              </Text>
            ) : isHost ? (
              <>
                <Text style={styles.resultHint}>
                  Waiting for players with chips. Restart to reset stacks.
                </Text>
                <Button label="Restart game" onPress={restartGame} fullWidth />
              </>
            ) : (
              <Text style={styles.resultHint}>
                Waiting for players with chips. The host can restart.
              </Text>
            )}
          </View>
        </View>
      ) : (
        <View
          style={[
            styles.actionBar,
            compact && styles.actionBarCompact,
            {
              paddingLeft: Math.max(insets.left, spacing.md),
              paddingRight: Math.max(insets.right, spacing.md),
              paddingBottom: Math.max(insets.bottom, 6) + (compact ? 4 : 6),
            },
          ]}
        >
          <Text
            accessibilityLiveRegion="polite"
            style={[styles.actionHint, compact && styles.actionHintCompact]}
          >
            {hint}
          </Text>

          {canRebuy ? (
            <View style={styles.rebuyRow}>
              <Text style={styles.rebuyText}>
                {settings.allowRebuys
                  ? 'You are out of chips.'
                  : 'You are out of chips. Rebuys are disabled.'}
              </Text>
              {settings.allowRebuys ? (
                <Button
                  label={`Rebuy ${settings.startingStack.toLocaleString()}`}
                  onPress={rebuy}
                  size="sm"
                />
              ) : null}
            </View>
          ) : (
            <View style={styles.actionRow}>
              <TableAction
                label="Fold"
                onPress={() => act('fold')}
                disabled={!isMyTurn}
                compact={compact}
              />
              <TableAction
                label={canCheck ? 'Check' : `Call ${callAmount.toLocaleString()}`}
                onPress={() => act(canCheck ? 'check' : 'call')}
                disabled={!isMyTurn}
                tone="neutral"
                compact={compact}
              />
              <TableAction
                label="Raise"
                onPress={openRaise}
                disabled={!isMyTurn || !canRaise}
                tone="neutral"
                compact={compact}
              />
              <TableAction
                label="All in"
                onPress={() => act('all_in')}
                disabled={!isMyTurn || !me || me.stack === 0}
                tone="gold"
                compact={compact}
              />
            </View>
          )}
        </View>
      )}

      {detailsOpen ? (
        <>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close table details"
            onPress={() => setDetailsOpen(false)}
            style={styles.detailsScrim}
          />
          <View
            accessibilityViewIsModal
            style={[
              styles.detailsPanel,
              {
                width: panelWidth,
                paddingTop: insets.top + 12,
                paddingBottom: insets.bottom + 12,
                paddingRight: Math.max(insets.right, spacing.md),
              },
            ]}
          >
            <View style={styles.detailsHeader}>
              <View>
                <Text style={styles.detailsEyebrow}>TABLE DETAILS</Text>
                <Text style={styles.detailsTitle}>Room {pin ?? table.pin}</Text>
              </View>
              <HeaderAction
                label="Close"
                onPress={() => setDetailsOpen(false)}
              />
            </View>

            <ScrollView
              style={styles.detailsScroll}
              contentContainerStyle={styles.detailsContent}
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.detailGrid}>
                <View style={styles.detailCell}>
                  <Text style={styles.detailLabel}>HAND</Text>
                  <Text style={styles.detailValue}>#{table.handNumber}</Text>
                </View>
                <View style={styles.detailCell}>
                  <Text style={styles.detailLabel}>STREET</Text>
                  <Text style={styles.detailValue}>{table.street}</Text>
                </View>
                <View style={styles.detailCell}>
                  <Text style={styles.detailLabel}>BLINDS</Text>
                  <Text style={styles.detailValue}>
                    {table.smallBlind}/{table.bigBlind}
                  </Text>
                </View>
                <View style={styles.detailCell}>
                  <Text style={styles.detailLabel}>POT</Text>
                  <Text style={styles.detailValue}>{table.pot.toLocaleString()}</Text>
                </View>
              </View>

              <Text style={styles.detailSection}>SEATS</Text>
              <View style={styles.playerList}>
                {table.players.map((player, index) => (
                  <View key={player.id}>
                    <PlayerSeat player={player} table={table} />
                    {index < table.players.length - 1 ? <Divider /> : null}
                  </View>
                ))}
              </View>

              {table.result ? (
                <>
                  <Text style={styles.detailSection}>RESULT</Text>
                  {table.result.winners.map((winner) => {
                    const winnerPlayer = table.players.find(
                      (player) => player.id === winner.playerId,
                    );
                    return (
                      <View key={winner.playerId} style={styles.detailResultRow}>
                        <Text style={styles.detailResultName}>
                          {winnerPlayer?.name ?? 'Player'}
                        </Text>
                        <Text style={styles.detailResultAmount}>
                          +{winner.amount.toLocaleString()}
                        </Text>
                        {winner.handLabel ? (
                          <Text style={styles.detailResultHand}>
                            {winner.handLabel}
                          </Text>
                        ) : null}
                      </View>
                    );
                  })}
                </>
              ) : null}

              <Button
                label="Leave table"
                onPress={handleLeave}
                variant="danger"
                fullWidth
                style={styles.detailsLeave}
              />
            </ScrollView>
          </View>
        </>
      ) : null}

      <Sheet
        visible={raiseOpen}
        onClose={() => setRaiseOpen(false)}
        title="Raise to"
        subtitle={`Min ${minRaiseTo.toLocaleString()} · Max ${maxRaiseTo.toLocaleString()}`}
        style={compact ? styles.sheetCompact : undefined}
        bodyStyle={compact ? styles.sheetBodyCompact : undefined}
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
  root: {
    flex: 1,
    backgroundColor: '#050305',
  },
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingBottom: 6,
    backgroundColor: 'rgba(6, 4, 7, 0.74)',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(198, 161, 91, 0.28)',
  },
  headerText: {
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
  headerAction: {
    minHeight: 34,
    justifyContent: 'center',
    paddingHorizontal: spacing.xs,
  },
  headerActionText: {
    ...type.small,
    color: colors.accent,
    fontFamily: fonts.headingMedium,
  },
  dangerText: {
    color: colors.danger,
  },
  pressed: {
    opacity: 0.72,
  },
  error: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    zIndex: 25,
    ...type.small,
    color: colors.danger,
    textAlign: 'center',
  },
  actionBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 20,
    gap: 4,
    paddingTop: 5,
    backgroundColor: 'rgba(5, 3, 6, 0.9)',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(198, 161, 91, 0.34)',
  },
  actionBarCompact: {
    gap: 3,
    paddingTop: 3,
  },
  actionHint: {
    ...type.small,
    color: colors.textDim,
    textAlign: 'center',
    fontSize: 12,
    lineHeight: 16,
  },
  actionHintCompact: {
    fontSize: 11,
    lineHeight: 14,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 6,
  },
  tableAction: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#8B2631',
    borderRadius: 3,
    backgroundColor: '#3B0D14',
    paddingHorizontal: 4,
  },
  tableActionCompact: {
    minHeight: 44,
  },
  tableActionNeutral: {
    backgroundColor: '#171214',
    borderColor: '#6B5638',
  },
  tableActionGold: {
    backgroundColor: '#2A1E10',
    borderColor: colors.accent,
  },
  tableActionDisabled: {
    opacity: 0.4,
    backgroundColor: '#120D0F',
    borderColor: '#33281F',
  },
  tableActionText: {
    fontFamily: fonts.label,
    fontSize: 11,
    lineHeight: 15,
    letterSpacing: 0.7,
    textTransform: 'uppercase',
    color: '#F3D9C8',
    textAlign: 'center',
  },
  tableActionTextNeutral: {
    color: '#EADCC5',
  },
  tableActionTextGold: {
    color: colors.accentStrong,
  },
  rebuyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  rebuyText: {
    flex: 1,
    ...type.small,
    color: colors.textDim,
  },
  resultOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 18,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  resultPanel: {
    gap: spacing.sm,
    padding: spacing.lg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: 'rgba(12, 8, 11, 0.95)',
    ...shadows.floating,
  },
  resultEyebrow: {
    ...type.label,
    color: colors.accent,
    textAlign: 'center',
  },
  resultTitle: {
    ...type.h1,
    color: colors.text,
    textAlign: 'center',
  },
  resultSubtitle: {
    ...type.small,
    color: colors.muted,
    textAlign: 'center',
  },
  resultWinners: {
    gap: spacing.xs,
    marginVertical: spacing.xs,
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
    color: colors.accentStrong,
  },
  winnerHand: {
    ...type.caption,
    color: colors.muted,
  },
  resultHint: {
    ...type.small,
    color: colors.muted,
    textAlign: 'center',
  },
  detailsScrim: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 28,
    backgroundColor: 'rgba(3, 2, 4, 0.58)',
  },
  detailsPanel: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    zIndex: 29,
    paddingLeft: spacing.md,
    backgroundColor: colors.backgroundAlt,
    borderLeftWidth: 1,
    borderLeftColor: colors.borderStrong,
    ...shadows.floating,
  },
  detailsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingBottom: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  detailsEyebrow: {
    ...type.label,
    color: colors.accent,
  },
  detailsTitle: {
    ...type.h3,
    color: colors.text,
  },
  detailsScroll: {
    flex: 1,
  },
  detailsContent: {
    gap: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
  },
  detailGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  detailCell: {
    minWidth: 70,
    gap: 1,
  },
  detailLabel: {
    ...type.label,
    color: colors.muted,
  },
  detailValue: {
    ...type.bodyStrong,
    color: colors.text,
    textTransform: 'capitalize',
  },
  detailSection: {
    ...type.label,
    color: colors.accent,
  },
  playerList: {
    gap: spacing.xs,
  },
  detailResultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  detailResultName: {
    ...type.bodyStrong,
    color: colors.text,
    flex: 1,
  },
  detailResultAmount: {
    ...type.bodyStrong,
    color: colors.accentStrong,
  },
  detailResultHand: {
    ...type.caption,
    color: colors.muted,
  },
  detailsLeave: {
    marginTop: spacing.sm,
  },
  sheetCompact: {
    paddingTop: spacing.xs,
    paddingBottom: spacing.md,
    gap: spacing.sm,
  },
  sheetBodyCompact: {
    gap: spacing.sm,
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
    height: '78%',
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
