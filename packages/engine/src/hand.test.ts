import { describe, expect, it } from 'vitest';
import type { Card } from './card';
import { evaluateHand } from './hand';

const cards = (...values: string[]): Card[] => values as Card[];

describe('hand evaluation', () => {
  it('detects a royal flush', () => {
    const hand = evaluateHand(cards('As', 'Ks', 'Qs', 'Js', 'Ts'));
    expect(hand.category).toBe('straight-flush');
    expect(hand.ranks[0]).toBe(14);
  });

  it('detects the wheel as a five-high straight', () => {
    const hand = evaluateHand(cards('As', '2d', '3c', '4h', '5s'));
    expect(hand.category).toBe('straight');
    expect(hand.ranks[0]).toBe(5);
  });

  it('ranks all categories in order', () => {
    const hands = [
      evaluateHand(cards('Ac', 'Jd', '9h', '5s', '2c')),
      evaluateHand(cards('Tc', 'Td', '9h', '5s', '2c')),
      evaluateHand(cards('Jc', 'Jd', '4h', '4s', '9c')),
      evaluateHand(cards('Qc', 'Qd', 'Qh', '9s', '2c')),
      evaluateHand(cards('9c', '8d', '7h', '6s', '5c')),
      evaluateHand(cards('Ah', 'Jh', '9h', '5h', '2h')),
      evaluateHand(cards('Kh', 'Kd', 'Kc', '2s', '2d')),
      evaluateHand(cards('Ah', 'Ad', 'Ac', 'As', 'Kd')),
      evaluateHand(cards('As', 'Ks', 'Qs', 'Js', 'Ts')),
    ];

    for (let i = 1; i < hands.length; i += 1) {
      expect(hands[i]!.score).toBeGreaterThan(hands[i - 1]!.score);
    }
  });

  it('uses kickers to break ties', () => {
    const aceKing = evaluateHand(cards('Ah', 'Ad', 'Kc', '7s', '2d'));
    const aceQueen = evaluateHand(cards('Ah', 'Ad', 'Qc', '7s', '2d'));
    expect(aceKing.score).toBeGreaterThan(aceQueen.score);
  });

  it('finds the best five of seven cards', () => {
    const hand = evaluateHand(cards('Ah', 'Kh', 'Qh', 'Jh', '2h', 'Td', '3c'));
    expect(hand.category).toBe('flush');
  });

  it('finds a straight flush among seven cards', () => {
    const hand = evaluateHand(cards('9h', '8h', '7h', '6h', '5h', 'Ad', 'Kc'));
    expect(hand.category).toBe('straight-flush');
    expect(hand.ranks[0]).toBe(9);
  });

  it('treats equal ranks as a tie', () => {
    const first = evaluateHand(cards('Ah', 'Ad', 'Kc', '7s', '2d'));
    const second = evaluateHand(cards('As', 'Ac', 'Kd', '7h', '2s'));
    expect(first.score).toBe(second.score);
  });
});
