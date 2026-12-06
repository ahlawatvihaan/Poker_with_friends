import { describe, expect, it } from 'vitest';
import { createDeck, type Card } from './card';
import {
  HandError,
  applyAction,
  createHand,
  foldPlayer,
  getLegalActions,
  getPot,
  type HandState,
  type SeatInput,
} from './table';

function deckWithDrawOrder(top: Card[]): Card[] {
  const rest = createDeck().filter((card) => !top.includes(card));
  return [...rest, ...[...top].reverse()];
}

function seats(...stacks: number[]): SeatInput[] {
  return stacks.map((stack, index) => ({
    id: String.fromCharCode(97 + index),
    seat: index,
    stack,
  }));
}

function player(hand: HandState, id: string) {
  return hand.players.find((entry) => entry.id === id)!;
}

function totalStacks(hand: HandState): number {
  return hand.players.reduce((total, entry) => total + entry.stack, 0);
}

describe('createHand', () => {
  it('posts heads-up blinds and starts action with the dealer', () => {
    const hand = createHand(seats(100, 100), {
      handNumber: 1,
      dealerSeat: 0,
      smallBlind: 5,
      bigBlind: 10,
      deck: deckWithDrawOrder([]),
    });

    expect(player(hand, 'a').bet).toBe(5);
    expect(player(hand, 'b').bet).toBe(10);
    expect(hand.currentBet).toBe(10);
    expect(hand.minRaiseTo).toBe(20);
    expect(hand.toActId).toBe('a');
    expect(hand.street).toBe('preflop');
  });

  it('posts blinds and action in the right seats for three players', () => {
    const hand = createHand(seats(100, 100, 100), {
      handNumber: 1,
      dealerSeat: 0,
      smallBlind: 5,
      bigBlind: 10,
      deck: deckWithDrawOrder([]),
    });

    expect(player(hand, 'b').bet).toBe(5);
    expect(player(hand, 'c').bet).toBe(10);
    expect(hand.toActId).toBe('a');
  });
});

describe('betting', () => {
  it('lets the big blind check their option and moves to the flop', () => {
    const hand = createHand(seats(100, 100), {
      handNumber: 1,
      dealerSeat: 0,
      smallBlind: 5,
      bigBlind: 10,
      deck: deckWithDrawOrder([]),
    });

    applyAction(hand, 'a', 'call');
    expect(hand.toActId).toBe('b');

    const options = getLegalActions(hand, 'b')!;
    expect(options.canCheck).toBe(true);
    expect(options.canCall).toBe(false);
    expect(options.minRaiseTo).toBe(20);

    applyAction(hand, 'b', 'check');
    expect(hand.street).toBe('flop');
    expect(hand.community).toHaveLength(3);
    expect(hand.toActId).toBe('b');
    expect(hand.currentBet).toBe(0);
    expect(player(hand, 'a').bet).toBe(0);
    expect(player(hand, 'b').bet).toBe(0);
  });

  it('enforces the minimum raise and allows a full re-raise', () => {
    const hand = createHand(seats(100, 100), {
      handNumber: 1,
      dealerSeat: 0,
      smallBlind: 5,
      bigBlind: 10,
      deck: deckWithDrawOrder([]),
    });

    applyAction(hand, 'a', 'call');
    applyAction(hand, 'b', 'raise', 30);

    expect(hand.currentBet).toBe(30);
    expect(hand.minRaiseTo).toBe(50);
    expect(hand.toActId).toBe('a');

    expect(() => applyAction(hand, 'a', 'raise', 40)).toThrowError(HandError);
    expect(() => applyAction(hand, 'a', 'raise', 40)).toThrowError(/minimum raise/i);

    applyAction(hand, 'a', 'raise', 50);
    expect(hand.currentBet).toBe(50);
    expect(hand.minRaiseTo).toBe(70);
    expect(hand.toActId).toBe('b');
  });

  it('awards the pot immediately when everyone folds', () => {
    const hand = createHand(seats(100, 100), {
      handNumber: 1,
      dealerSeat: 0,
      smallBlind: 5,
      bigBlind: 10,
      deck: deckWithDrawOrder([]),
    });

    applyAction(hand, 'a', 'fold');

    expect(hand.street).toBe('complete');
    expect(hand.toActId).toBeNull();
    expect(hand.result?.wonByFold).toBe(true);
    expect(hand.result?.showdown).toHaveLength(0);
    expect(player(hand, 'a').stack).toBe(95);
    expect(player(hand, 'b').stack).toBe(105);
    expect(totalStacks(hand)).toBe(200);
  });

  it('folds a player who leaves out of turn and keeps the actor', () => {
    const hand = createHand(seats(100, 100, 100), {
      handNumber: 1,
      dealerSeat: 0,
      smallBlind: 5,
      bigBlind: 10,
      deck: deckWithDrawOrder([]),
    });

    foldPlayer(hand, 'c');

    expect(player(hand, 'c').folded).toBe(true);
    expect(hand.toActId).toBe('a');
    expect(hand.street).toBe('preflop');

    applyAction(hand, 'a', 'fold');
    expect(hand.street).toBe('complete');
    expect(hand.result?.wonByFold).toBe(true);
    expect(totalStacks(hand)).toBe(300);
  });

  it('plays a full hand and conserves chips', () => {
    const hand = createHand(seats(100, 100), {
      handNumber: 1,
      dealerSeat: 0,
      smallBlind: 5,
      bigBlind: 10,
      deck: deckWithDrawOrder([]),
    });

    applyAction(hand, 'a', 'call');
    applyAction(hand, 'b', 'check');

    applyAction(hand, 'b', 'check');
    applyAction(hand, 'a', 'check');

    applyAction(hand, 'b', 'raise', 20);
    applyAction(hand, 'a', 'call');

    applyAction(hand, 'b', 'check');
    applyAction(hand, 'a', 'check');

    expect(hand.street).toBe('complete');
    expect(hand.result).not.toBeNull();
    expect(hand.result?.wonByFold).toBe(false);
    expect(hand.community).toHaveLength(5);
    expect(getPot(hand)).toBe(60);
    expect(totalStacks(hand)).toBe(200);
  });
});

describe('all-in and side pots', () => {
  it('splits a three-way all-in into main, side, and uncalled pots', () => {
    const hand = createHand(seats(100, 50, 20), {
      handNumber: 1,
      dealerSeat: 0,
      smallBlind: 5,
      bigBlind: 10,
      deck: deckWithDrawOrder([]),
    });

    applyAction(hand, 'a', 'all_in');
    applyAction(hand, 'b', 'all_in');
    applyAction(hand, 'c', 'all_in');

    expect(hand.street).toBe('complete');
    expect(hand.result).not.toBeNull();
    expect(hand.result?.pots.map((pot) => pot.amount)).toEqual([60, 60, 50]);
    expect(hand.result?.pots[0]?.eligible).toEqual(['a', 'b', 'c']);
    expect(hand.result?.pots[1]?.eligible).toEqual(['a', 'b']);
    expect(hand.result?.pots[2]?.eligible).toEqual(['a']);
    expect(totalStacks(hand)).toBe(170);
  });

  it('returns an uncalled all-in bet to the bettor', () => {
    const hand = createHand(seats(100, 30), {
      handNumber: 1,
      dealerSeat: 0,
      smallBlind: 5,
      bigBlind: 10,
      deck: deckWithDrawOrder([]),
    });

    applyAction(hand, 'a', 'all_in');
    applyAction(hand, 'b', 'all_in');

    expect(hand.street).toBe('complete');
    expect(hand.result?.pots.map((pot) => pot.amount)).toEqual([60, 70]);
    expect(player(hand, 'a').stack).toBeGreaterThanOrEqual(70);
    expect(totalStacks(hand)).toBe(130);
  });
});
