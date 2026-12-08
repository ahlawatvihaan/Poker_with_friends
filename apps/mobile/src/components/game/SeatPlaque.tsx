import { StyleSheet, Text, View } from 'react-native';
import { Avatar } from '@/components/ui';
import type { TablePlayer, TableState } from '@poker/protocol';
import { colors, fonts, radius } from '@/theme';

export function SeatPlaque({
  player,
  table,
  scale = 1,
  secondsLeft,
  dense = false,
}: {
  player: TablePlayer;
  table: TableState;
  scale?: number;
  secondsLeft?: number | null;
  dense?: boolean;
}) {
  const isTurn = table.toActId === player.id && table.street !== 'complete';
  const isSelf = player.id === table.selfId;
  const isDealer = player.seat === table.dealerSeat;
  const folded = player.folded && player.inHand;
  const width = Math.round(
    isSelf
      ? dense
        ? Math.max(120, 126 * scale)
        : Math.max(104, 110 * scale)
      : Math.max(80, 88 * scale),
  );

  const status = isTurn
    ? secondsLeft != null
      ? `${secondsLeft}s`
      : 'turn'
    : player.allIn
      ? 'all in'
      : player.lastAction?.toLowerCase() ?? null;

  return (
    <View
      accessible
      accessibilityLabel={`${player.name}${isSelf ? ' (you)' : ''}, ${player.stack} chips${
        player.bet > 0 ? `, bet ${player.bet}` : ''
      }${isTurn ? ', their turn' : ''}${player.folded ? ', folded' : ''}`}
      style={[
        styles.plaque,
        {
          width,
          paddingVertical: dense ? 2 : Math.max(3, 3 * scale),
          paddingHorizontal: dense ? 6 : Math.max(4, 5 * scale),
          gap: dense ? 4 : Math.max(3, 4 * scale),
          borderColor: isTurn ? colors.accentStrong : colors.plaqueBorder,
        },
        isTurn && styles.active,
        folded && styles.folded,
      ]}
    >
      <Avatar
        name={player.name}
        size="xs"
        tone={isSelf ? 'accent' : 'neutral'}
      />
      <View style={styles.copy}>
        <View style={dense ? styles.denseRow : styles.nameRow}>
          <Text
            numberOfLines={1}
            style={[
              styles.name,
              { fontSize: Math.max(10, 11 * scale) },
            ]}
          >
            {player.name}
          </Text>
          {isSelf && !dense ? <Text style={styles.you}>you</Text> : null}
          {!player.connected ? <View style={styles.offline} /> : null}
          {dense ? (
            <>
              <Text
                style={[styles.denseDot, { fontSize: Math.max(9, 10 * scale) }]}
              >
                ·
              </Text>
              <Text
                numberOfLines={1}
                style={[styles.stack, { fontSize: Math.max(10, 11 * scale) }]}
              >
                {player.stack.toLocaleString()}
              </Text>
              {player.bet > 0 ? (
                <Text
                  numberOfLines={1}
                  style={[styles.bet, { fontSize: Math.max(9, 10 * scale) }]}
                >
                  · {player.bet.toLocaleString()}
                </Text>
              ) : null}
            </>
          ) : null}
        </View>
        {!dense ? (
          <View style={styles.metaRow}>
            <Text
              numberOfLines={1}
              style={[styles.stack, { fontSize: Math.max(10, 12 * scale) }]}
            >
              {player.stack.toLocaleString()}
            </Text>
            {player.bet > 0 ? (
              <Text
                numberOfLines={1}
                style={[styles.bet, { fontSize: Math.max(9, 10 * scale) }]}
              >
                {player.bet.toLocaleString()}
              </Text>
            ) : status ? (
              <Text
                numberOfLines={1}
                style={[
                  styles.status,
                  isTurn && styles.statusTurn,
                  { fontSize: Math.max(9, 10 * scale) },
                ]}
              >
                {status}
              </Text>
            ) : null}
          </View>
        ) : null}
      </View>
      {isDealer ? (
        <View style={[styles.dealer, { width: 16 * scale, height: 16 * scale }]}>
          <Text style={[styles.dealerText, { fontSize: Math.max(8, 9 * scale) }]}>
            D
          </Text>
        </View>
      ) : null}
      {isTurn ? (
        <View style={styles.turnDot}>
          <View style={styles.turnDotInner} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  plaque: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.sm,
    borderWidth: 1,
    backgroundColor: colors.plaque,
    shadowColor: colors.black,
    shadowOpacity: 0.55,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 5,
  },
  active: {
    backgroundColor: 'rgba(48, 30, 16, 0.92)',
    shadowColor: colors.accent,
    shadowOpacity: 0.45,
    shadowRadius: 10,
  },
  folded: {
    opacity: 0.42,
  },
  copy: {
    flex: 1,
    gap: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  denseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  denseDot: {
    fontFamily: fonts.body,
    color: colors.muted,
  },
  name: {
    flexShrink: 1,
    fontFamily: fonts.headingMedium,
    color: colors.text,
  },
  you: {
    fontFamily: fonts.label,
    fontSize: 8,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: colors.accent,
  },
  offline: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.danger,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  stack: {
    fontFamily: fonts.heading,
    color: colors.accentStrong,
  },
  bet: {
    flexShrink: 1,
    fontFamily: fonts.bodyMedium,
    color: colors.textDim,
  },
  status: {
    flexShrink: 1,
    fontFamily: fonts.bodyMedium,
    color: colors.muted,
    fontStyle: 'italic',
  },
  statusTurn: {
    color: colors.success,
    fontStyle: 'normal',
  },
  dealer: {
    position: 'absolute',
    top: -6,
    right: -6,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.accentText,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dealerText: {
    fontFamily: fonts.label,
    color: colors.accentText,
  },
  turnDot: {
    position: 'absolute',
    top: -5,
    left: -5,
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.accentStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  turnDotInner: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.accentStrong,
  },
});
