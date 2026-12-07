import { StyleSheet, Text, View } from 'react-native';
import { Avatar, Badge } from '@/components/ui';
import { PlayingCard } from './PlayingCard';
import type { TablePlayer, TableState } from '@poker/protocol';
import { colors, fonts, radius, spacing, type } from '@/theme';

export function PlayerSeat({
  player,
  table,
}: {
  player: TablePlayer;
  table: TableState;
}) {
  const isTurn = table.toActId === player.id;
  const isSelf = player.id === table.selfId;
  const isDealer = player.seat === table.dealerSeat;
  const showCards = player.holeCards?.length
    ? player.holeCards
    : player.inHand && !player.folded
      ? [null, null]
      : [];

  return (
    <View
      accessibilityLabel={`${player.name}, ${player.stack} chips${
        isTurn ? ', their turn' : ''
      }`}
      style={[
        styles.seat,
        isTurn && styles.seatActive,
        player.folded && styles.seatFolded,
      ]}
    >
      <Avatar
        name={player.name}
        size="md"
        tone={isSelf ? 'accent' : 'neutral'}
      />
      <View style={styles.body}>
        <View style={styles.nameRow}>
          <Text style={styles.name} numberOfLines={1}>
            {player.name}
          </Text>
          {isSelf ? <Badge label="You" tone="accent" /> : null}
          {player.isHost ? <Badge label="Host" tone="neutral" /> : null}
          {isDealer ? <Badge label="D" tone="accent" /> : null}
          {player.allIn ? <Badge label="All in" tone="danger" /> : null}
          {!player.connected ? <Badge label="Offline" tone="danger" /> : null}
        </View>
        <View style={styles.metaRow}>
          <Text style={styles.stack}>{player.stack.toLocaleString()}</Text>
          {player.bet > 0 ? (
            <Text style={styles.meta}>Bet {player.bet.toLocaleString()}</Text>
          ) : null}
          {player.lastAction ? (
            <Text style={styles.action}>{player.lastAction}</Text>
          ) : null}
        </View>
      </View>
      <View style={styles.cards}>
        {showCards.map((card, index) =>
          card ? (
            <PlayingCard key={`${card}-${index}`} card={card} size="sm" />
          ) : (
            <PlayingCard key={`down-${index}`} faceDown size="sm" />
          ),
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  seat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: 'transparent',
    borderBottomColor: colors.border,
  },
  seatActive: {
    borderColor: colors.accent,
    backgroundColor: colors.accentSoft,
  },
  seatFolded: {
    opacity: 0.45,
  },
  body: {
    flex: 1,
    gap: spacing.xxs,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  name: {
    ...type.bodyStrong,
    color: colors.text,
    flexShrink: 1,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  stack: {
    ...type.small,
    color: colors.accent,
    fontFamily: fonts.heading,
  },
  meta: {
    ...type.caption,
    color: colors.muted,
  },
  action: {
    ...type.caption,
    color: colors.textDim,
    fontStyle: 'italic',
  },
  cards: {
    flexDirection: 'row',
    gap: spacing.xxs,
  },
});
