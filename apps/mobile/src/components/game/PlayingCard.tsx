import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts, radius } from '@/theme';

const SUIT_SYMBOL: Record<string, string> = { c: '♣', d: '♦', h: '♥', s: '♠' };
const SUIT_NAME: Record<string, string> = {
  c: 'clubs',
  d: 'diamonds',
  h: 'hearts',
  s: 'spades',
};
const RANK_LABEL: Record<string, string> = {
  A: 'ace',
  K: 'king',
  Q: 'queen',
  J: 'jack',
  T: 'ten',
  2: 'two',
  3: 'three',
  4: 'four',
  5: 'five',
  6: 'six',
  7: 'seven',
  8: 'eight',
  9: 'nine',
};

export type PlayingCardSize = 'xxs' | 'xs' | 'sm' | 'md' | 'lg' | 'xl';

function cardRank(card: string): string {
  return card.charAt(0) === 'T' ? '10' : card.charAt(0);
}

function cardSuit(card: string): string {
  return SUIT_SYMBOL[card.charAt(1)] ?? card.charAt(1);
}

function isRedCard(card: string): boolean {
  return card.charAt(1) === 'h' || card.charAt(1) === 'd';
}

function cardLabel(card: string): string {
  return `${RANK_LABEL[card.charAt(0)] ?? card.charAt(0)} of ${
    SUIT_NAME[card.charAt(1)] ?? 'cards'
  }`;
}

const CARD_BACK = require('../../../assets/table/card-back.png');

export function PlayingCard({
  card,
  faceDown = false,
  size = 'md',
  dimmed = false,
  rotate = 0,
}: {
  card?: string | null;
  faceDown?: boolean;
  size?: PlayingCardSize;
  dimmed?: boolean;
  rotate?: number;
}) {
  if (faceDown) {
    return (
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel="Face-down card"
        style={[
          styles.card,
          styles.cardBack,
          sizeStyles[size],
          rotate ? { transform: [{ rotate: `${rotate}deg` }] } : null,
          dimmed && styles.dimmed,
        ]}
      >
        <Image
          source={CARD_BACK}
          contentFit="fill"
          style={styles.backImage}
          accessible={false}
        />
      </View>
    );
  }

  if (!card) {
    return (
      <View
        style={[
          styles.card,
          styles.cardEmpty,
          sizeStyles[size],
          dimmed && styles.dimmed,
        ]}
      />
    );
  }

  const red = isRedCard(card);
  const ink = red ? styles.redInk : styles.ivoryInk;

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={cardLabel(card)}
      style={[
        styles.card,
        styles.cardFace,
        { borderColor: red ? colors.cardFaceEdgeRed : colors.cardFaceEdge },
        sizeStyles[size],
        rotate ? { transform: [{ rotate: `${rotate}deg` }] } : null,
        dimmed && styles.dimmed,
      ]}
    >
      <View pointerEvents="none" style={styles.innerLine} />
      <View style={styles.index}>
        <Text style={[styles.rank, ink, rankStyles[size]]}>{cardRank(card)}</Text>
        <Text style={[styles.suit, ink, suitStyles[size]]}>{cardSuit(card)}</Text>
      </View>
      <Text style={[styles.largeRank, ink, largeRankStyles[size]]}>
        {cardRank(card)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.cardFace,
    borderWidth: 1,
    overflow: 'hidden',
  },
  cardFace: {
    borderColor: colors.cardFaceEdge,
  },
  cardBack: {
    backgroundColor: colors.feltDark,
    borderColor: colors.cardFaceEdge,
    padding: 1,
  },
  backImage: {
    width: '100%',
    height: '100%',
    borderRadius: radius.xs,
  },
  cardEmpty: {
    backgroundColor: 'rgba(8, 6, 9, 0.34)',
    borderStyle: 'dashed',
    borderColor: 'rgba(198, 161, 91, 0.24)',
  },
  innerLine: {
    position: 'absolute',
    top: 2,
    right: 2,
    bottom: 2,
    left: 2,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 255, 255, 0.07)',
    borderRadius: 2,
  },
  index: {
    position: 'absolute',
    top: 2,
    left: 3,
    alignItems: 'center',
  },
  rank: {
    fontFamily: fonts.heading,
    includeFontPadding: false,
  },
  suit: {
    marginTop: -2,
    textAlign: 'center',
  },
  largeRank: {
    position: 'absolute',
    right: 3,
    bottom: -2,
    fontFamily: fonts.heading,
    includeFontPadding: false,
  },
  ivoryInk: {
    color: colors.cardInk,
  },
  redInk: {
    color: colors.cardRedInk,
  },
  dimmed: {
    opacity: 0.38,
  },
  xxs: {
    width: 16,
    height: 22,
    borderRadius: 1,
  },
  xs: {
    width: 23,
    height: 32,
    borderRadius: 2,
  },
  sm: {
    width: 30,
    height: 42,
    borderRadius: 2,
  },
  md: {
    width: 45,
    height: 63,
    borderRadius: 3,
  },
  lg: {
    width: 58,
    height: 81,
    borderRadius: 4,
  },
  xl: {
    width: 68,
    height: 95,
    borderRadius: 4,
  },
  xxsRank: {
    fontSize: 6,
    lineHeight: 7,
  },
  xsRank: {
    fontSize: 8,
    lineHeight: 9,
  },
  smRank: {
    fontSize: 11,
    lineHeight: 12,
  },
  mdRank: {
    fontSize: 15,
    lineHeight: 17,
  },
  lgRank: {
    fontSize: 19,
    lineHeight: 21,
  },
  xlRank: {
    fontSize: 22,
    lineHeight: 24,
  },
  xxsSuit: {
    fontSize: 6,
    lineHeight: 7,
  },
  xsSuit: {
    fontSize: 8,
    lineHeight: 9,
  },
  smSuit: {
    fontSize: 11,
    lineHeight: 12,
  },
  mdSuit: {
    fontSize: 14,
    lineHeight: 15,
  },
  lgSuit: {
    fontSize: 18,
    lineHeight: 19,
  },
  xlSuit: {
    fontSize: 21,
    lineHeight: 22,
  },
  xxsLargeRank: {
    fontSize: 9,
    lineHeight: 10,
  },
  xsLargeRank: {
    fontSize: 14,
    lineHeight: 16,
  },
  smLargeRank: {
    fontSize: 19,
    lineHeight: 21,
  },
  mdLargeRank: {
    fontSize: 28,
    lineHeight: 31,
  },
  lgLargeRank: {
    fontSize: 36,
    lineHeight: 39,
  },
  xlLargeRank: {
    fontSize: 42,
    lineHeight: 46,
  },
});

const sizeStyles = {
  xxs: styles.xxs,
  xs: styles.xs,
  sm: styles.sm,
  md: styles.md,
  lg: styles.lg,
  xl: styles.xl,
} as const;

const rankStyles = {
  xxs: styles.xxsRank,
  xs: styles.xsRank,
  sm: styles.smRank,
  md: styles.mdRank,
  lg: styles.lgRank,
  xl: styles.xlRank,
} as const;

const suitStyles = {
  xxs: styles.xxsSuit,
  xs: styles.xsSuit,
  sm: styles.smSuit,
  md: styles.mdSuit,
  lg: styles.lgSuit,
  xl: styles.xlSuit,
} as const;

const largeRankStyles = {
  xxs: styles.xxsLargeRank,
  xs: styles.xsLargeRank,
  sm: styles.smLargeRank,
  md: styles.mdLargeRank,
  lg: styles.lgLargeRank,
  xl: styles.xlLargeRank,
} as const;
