export const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', 'T', 'J', 'Q', 'K', 'A'] as const;
export type RankChar = (typeof RANKS)[number];

export const SUITS = ['c', 'd', 'h', 's'] as const;
export type Suit = (typeof SUITS)[number];

export type Card = `${RankChar}${Suit}`;

export const RANK_VALUES: Record<RankChar, number> = {
  '2': 2,
  '3': 3,
  '4': 4,
  '5': 5,
  '6': 6,
  '7': 7,
  '8': 8,
  '9': 9,
  T: 10,
  J: 11,
  Q: 12,
  K: 13,
  A: 14,
};

export function rankOf(card: Card): number {
  return RANK_VALUES[card.charAt(0) as RankChar];
}

export function suitOf(card: Card): Suit {
  return card.charAt(1) as Suit;
}

export function createDeck(): Card[] {
  const deck: Card[] = [];
  for (const rank of RANKS) {
    for (const suit of SUITS) {
      deck.push(`${rank}${suit}` as Card);
    }
  }
  return deck;
}

export type Rng = () => number;

export function shuffle<T>(items: readonly T[], rng: Rng = Math.random): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const current = result[i] as T;
    const target = result[j] as T;
    result[i] = target;
    result[j] = current;
  }
  return result;
}

export function shuffledDeck(rng: Rng = Math.random): Card[] {
  return shuffle(createDeck(), rng);
}
