import { describe, expect, it } from 'vitest';
import { createDeck, shuffle, type Rng } from './card';

function mulberry32(seed: number): Rng {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('deck', () => {
  it('has 52 unique cards', () => {
    const deck = createDeck();
    expect(deck).toHaveLength(52);
    expect(new Set(deck).size).toBe(52);
  });

  it('shuffles deterministically with a seeded RNG', () => {
    const first = shuffle(createDeck(), mulberry32(42));
    const second = shuffle(createDeck(), mulberry32(42));
    expect(second).toEqual(first);
  });

  it('preserves the cards when shuffled', () => {
    const deck = createDeck();
    const shuffled = shuffle(deck, mulberry32(7));
    expect([...shuffled].sort()).toEqual([...deck].sort());
  });
});
