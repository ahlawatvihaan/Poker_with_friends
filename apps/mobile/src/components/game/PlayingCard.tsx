import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts, radius } from '@/theme';

const SUIT_SYMBOL: Record<string, string> = { c: '♣', d: '♦', h: '♥', s: '♠' };
const RANK_LABEL: Record<string, string> = { T: '10' };

export type PlayingCardSize = 'sm' | 'md' | 'lg';

function cardRank(card: string): string {
  return RANK_LABEL[card.charAt(0)] ?? card.charAt(0);
}

function cardSuit(card: string): string {
  return SUIT_SYMBOL[card.charAt(1)] ?? card.charAt(1);
}

function isRedCard(card: string): boolean {
  return card.charAt(1) === 'h' || card.charAt(1) === 'd';
}

export function PlayingCard({
  card,
  faceDown = false,
  size = 'md',
  dimmed = false,
}: {
  card?: string | null;
  faceDown?: boolean;
  size?: PlayingCardSize;
  dimmed?: boolean;
}) {
  if (faceDown) {
    return (
      <View style={[styles.card, styles.cardBack, sizeStyles[size], dimmed && styles.dimmed]}>
        <View style={[styles.backInner, backInnerStyles[size]]}>
          <Text style={[styles.backMark, backMarkStyles[size]]}>♠</Text>
        </View>
      </View>
    );
  }

  if (!card) {
    return (
      <View
        style={[styles.card, styles.cardEmpty, sizeStyles[size], dimmed && styles.dimmed]}
      />
    );
  }

  const red = isRedCard(card);

  return (
    <View style={[styles.card, sizeStyles[size], dimmed && styles.dimmed]}>
      <View style={styles.faceInner}>
        <Text
          style={[
            styles.rank,
            red && styles.red,
            rankStyles[size],
          ]}
        >
          {cardRank(card)}
        </Text>
        <Text
          style={[
            styles.suit,
            red && styles.red,
            suitStyles[size],
          ]}
        >
          {cardSuit(card)}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 2,
  },
  faceInner: {
    flex: 1,
    width: '100%',
    borderRadius: radius.xs,
    borderWidth: 1,
    borderColor: 'rgba(120, 85, 45, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBack: {
    backgroundColor: colors.feltDark,
    borderColor: colors.accent,
    padding: 3,
  },
  cardEmpty: {
    backgroundColor: 'transparent',
    borderStyle: 'dashed',
    borderColor: colors.border,
  },
  backInner: {
    flex: 1,
    width: '100%',
    borderRadius: radius.xs,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backMark: {
    color: colors.accent,
    fontFamily: fonts.heading,
  },
  rank: {
    color: colors.black,
    fontFamily: fonts.heading,
    lineHeight: 18,
  },
  suit: {
    color: colors.black,
    lineHeight: 16,
    marginTop: -2,
  },
  red: {
    color: colors.cardRed,
  },
  dimmed: {
    opacity: 0.45,
  },
  sm: {
    width: 30,
    height: 42,
    borderRadius: radius.xs,
  },
  md: {
    width: 44,
    height: 60,
    borderRadius: radius.sm,
  },
  lg: {
    width: 54,
    height: 74,
    borderRadius: radius.sm,
  },
  backInnerSm: {
    borderRadius: 4,
  },
  backInnerMd: {
    borderRadius: radius.xs,
  },
  backInnerLg: {
    borderRadius: radius.xs,
  },
  smRank: {
    fontSize: 12,
    lineHeight: 14,
  },
  mdRank: {
    fontSize: 18,
    lineHeight: 21,
  },
  lgRank: {
    fontSize: 23,
    lineHeight: 27,
  },
  smSuit: {
    fontSize: 12,
    lineHeight: 13,
  },
  mdSuit: {
    fontSize: 17,
    lineHeight: 18,
  },
  lgSuit: {
    fontSize: 22,
    lineHeight: 23,
  },
  backMarkSm: {
    fontSize: 12,
  },
  backMarkMd: {
    fontSize: 18,
  },
  backMarkLg: {
    fontSize: 23,
  },
});

const sizeStyles = {
  sm: styles.sm,
  md: styles.md,
  lg: styles.lg,
} as const;

const rankStyles = {
  sm: styles.smRank,
  md: styles.mdRank,
  lg: styles.lgRank,
} as const;

const suitStyles = {
  sm: styles.smSuit,
  md: styles.mdSuit,
  lg: styles.lgSuit,
} as const;

const backInnerStyles = {
  sm: styles.backInnerSm,
  md: styles.backInnerMd,
  lg: styles.backInnerLg,
} as const;

const backMarkStyles = {
  sm: styles.backMarkSm,
  md: styles.backMarkMd,
  lg: styles.backMarkLg,
} as const;
