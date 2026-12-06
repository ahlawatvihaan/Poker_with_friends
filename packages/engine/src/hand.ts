import { type Card, rankOf, suitOf } from './card';

export const HAND_CATEGORIES = [
  'high-card',
  'pair',
  'two-pair',
  'trips',
  'straight',
  'flush',
  'full-house',
  'quads',
  'straight-flush',
] as const;

export type HandCategory = (typeof HAND_CATEGORIES)[number];

const CATEGORY_RANK: Record<HandCategory, number> = {
  'high-card': 0,
  pair: 1,
  'two-pair': 2,
  trips: 3,
  straight: 4,
  flush: 5,
  'full-house': 6,
  quads: 7,
  'straight-flush': 8,
};

const SCORE_BASE = 15;

export interface EvaluatedHand {
  category: HandCategory;
  ranks: number[];
  score: number;
  cards: Card[];
}

interface CategoryResult {
  category: HandCategory;
  ranks: number[];
}

function straightHigh(uniqueDesc: number[]): number | null {
  if (uniqueDesc.length !== 5) return null;

  if (uniqueDesc[0]! - uniqueDesc[4]! === 4) {
    return uniqueDesc[0]!;
  }

  const isWheel =
    uniqueDesc[0] === 14 &&
    uniqueDesc[1] === 5 &&
    uniqueDesc[2] === 4 &&
    uniqueDesc[3] === 3 &&
    uniqueDesc[4] === 2;

  return isWheel ? 5 : null;
}

function evaluateFive(cards: Card[]): CategoryResult {
  const values = cards.map(rankOf).sort((a, b) => b - a);
  const suits = cards.map(suitOf);
  const isFlush = suits.every((suit) => suit === suits[0]);

  const counts = new Map<number, number>();
  for (const value of values) {
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }

  const groups = [...counts.entries()]
    .map(([rank, count]) => ({ rank, count }))
    .sort((a, b) => b.count - a.count || b.rank - a.rank);

  const uniqueDesc = [...new Set(values)];
  const high = straightHigh(uniqueDesc);

  if (high !== null && isFlush) {
    return { category: 'straight-flush', ranks: [high] };
  }

  if (groups[0]!.count === 4) {
    return { category: 'quads', ranks: [groups[0]!.rank, groups[1]!.rank] };
  }

  if (groups[0]!.count === 3 && groups[1]!.count === 2) {
    return { category: 'full-house', ranks: [groups[0]!.rank, groups[1]!.rank] };
  }

  if (isFlush) {
    return { category: 'flush', ranks: values };
  }

  if (high !== null) {
    return { category: 'straight', ranks: [high] };
  }

  if (groups[0]!.count === 3) {
    const kickers = groups.slice(1).map((group) => group.rank);
    return { category: 'trips', ranks: [groups[0]!.rank, ...kickers] };
  }

  if (groups[0]!.count === 2 && groups[1]!.count === 2) {
    const kickers = groups.slice(2).map((group) => group.rank);
    return {
      category: 'two-pair',
      ranks: [groups[0]!.rank, groups[1]!.rank, ...kickers],
    };
  }

  if (groups[0]!.count === 2) {
    const kickers = groups.slice(1).map((group) => group.rank);
    return { category: 'pair', ranks: [groups[0]!.rank, ...kickers] };
  }

  return { category: 'high-card', ranks: values };
}

export function scoreOf(category: HandCategory, ranks: number[]): number {
  const padded = [...ranks];
  while (padded.length < 5) padded.push(0);

  let score = CATEGORY_RANK[category];
  for (let i = 0; i < 5; i += 1) {
    score = score * SCORE_BASE + padded[i]!;
  }
  return score;
}

function combinations<T>(items: readonly T[], choose: number): T[][] {
  const result: T[][] = [];
  const current: T[] = [];

  const walk = (start: number): void => {
    if (current.length === choose) {
      result.push([...current]);
      return;
    }

    const remaining = choose - current.length;
    for (let i = start; i <= items.length - remaining; i += 1) {
      current.push(items[i] as T);
      walk(i + 1);
      current.pop();
    }
  };

  walk(0);
  return result;
}

export function evaluateHand(cards: Card[]): EvaluatedHand {
  if (cards.length < 5 || cards.length > 7) {
    throw new Error('evaluateHand expects 5 to 7 cards');
  }

  let best: (CategoryResult & { cards: Card[] }) | null = null;
  let bestScore = -1;

  for (const combo of combinations(cards, 5)) {
    const result = evaluateFive(combo);
    const score = scoreOf(result.category, result.ranks);
    if (score > bestScore) {
      bestScore = score;
      best = { ...result, cards: combo };
    }
  }

  if (!best) {
    throw new Error('No five-card combination found');
  }

  return {
    category: best.category,
    ranks: best.ranks,
    score: bestScore,
    cards: best.cards,
  };
}

export function compareHands(a: EvaluatedHand, b: EvaluatedHand): number {
  return a.score - b.score;
}

const CATEGORY_LABELS: Record<HandCategory, string> = {
  'high-card': 'High Card',
  pair: 'Pair',
  'two-pair': 'Two Pair',
  trips: 'Three of a Kind',
  straight: 'Straight',
  flush: 'Flush',
  'full-house': 'Full House',
  quads: 'Four of a Kind',
  'straight-flush': 'Straight Flush',
};

export function describeHand(hand: EvaluatedHand): string {
  return CATEGORY_LABELS[hand.category];
}
