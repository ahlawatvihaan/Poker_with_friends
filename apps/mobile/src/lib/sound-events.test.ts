import type { HandResult, TablePlayer, TableState } from '@poker/protocol';
import { describe, expect, it } from 'vitest';
import { deriveSoundCues } from './sound-events';

function player(
  overrides: Partial<TablePlayer> & { id: string; seat: number },
): TablePlayer {
  return {
    name: overrides.id,
    stack: 1000,
    bet: 0,
    totalCommitted: 0,
    folded: false,
    allIn: false,
    inHand: true,
    connected: true,
    isHost: false,
    holeCards: null,
    lastAction: null,
    ...overrides,
  };
}

function table(overrides: Partial<TableState> = {}): TableState {
  return {
    pin: '123456',
    selfId: 'me',
    handNumber: 1,
    street: 'preflop',
    dealerSeat: 0,
    smallBlind: 5,
    bigBlind: 10,
    communityCards: [],
    pot: 0,
    currentBet: 0,
    minRaiseTo: 10,
    toActId: null,
    turnEndsAt: null,
    players: [],
    result: null,
    ...overrides,
  };
}

const result = (winnerId: string): HandResult => ({
  handNumber: 1,
  community: [],
  winners: [{ playerId: winnerId, amount: 30 }],
  showdown: [],
  pots: [],
  wonByFold: true,
});

describe('deriveSoundCues', () => {
  it('stays silent for the first snapshot', () => {
    expect(deriveSoundCues(null, table())).toEqual([]);
  });

  it('stays silent when nothing changed', () => {
    const state = table();
    expect(deriveSoundCues(state, state)).toEqual([]);
  });

  it('shuffles for a new hand', () => {
    expect(
      deriveSoundCues(table({ handNumber: 1 }), table({ handNumber: 2 })),
    ).toEqual(['shuffle']);
  });

  it('deals one sound per new community card', () => {
    expect(
      deriveSoundCues(
        table({ communityCards: [] }),
        table({ street: 'flop', communityCards: ['As', 'Kd', 'Qh'] }),
      ),
    ).toEqual(['deal', 'deal', 'deal']);
    expect(
      deriveSoundCues(
        table({ street: 'flop', communityCards: ['As', 'Kd', 'Qh'] }),
        table({ street: 'turn', communityCards: ['As', 'Kd', 'Qh', '2c'] }),
      ),
    ).toEqual(['deal']);
  });

  it('plays a knock for a check and nothing for a repeated state', () => {
    const before = table({
      players: [player({ id: 'me', seat: 0 })],
      toActId: 'me',
    });
    const after = table({
      players: [player({ id: 'me', seat: 0, lastAction: 'Check' })],
      toActId: 'other',
    });
    expect(deriveSoundCues(before, after)).toEqual(['check']);
    expect(deriveSoundCues(after, after)).toEqual([]);
  });

  it('plays chips for a call and a raise without doubling up', () => {
    const before = table({ players: [player({ id: 'me', seat: 0 })] });

    const called = table({
      players: [player({ id: 'me', seat: 0, bet: 10, lastAction: 'Call 10' })],
      currentBet: 10,
    });
    expect(deriveSoundCues(before, called)).toEqual(['chip']);

    const raised = table({
      players: [
        player({ id: 'me', seat: 0, bet: 40, lastAction: 'Raise to 40' }),
      ],
      currentBet: 40,
    });
    expect(deriveSoundCues(before, raised)).toEqual(['chip']);
  });

  it('plays the all-in cue when a player shoves', () => {
    const before = table({ players: [player({ id: 'me', seat: 0 })] });
    const after = table({
      players: [
        player({
          id: 'me',
          seat: 0,
          bet: 1000,
          stack: 0,
          allIn: true,
          lastAction: 'All in',
        }),
      ],
      currentBet: 1000,
    });
    expect(deriveSoundCues(before, after)).toEqual(['allin']);
  });

  it('plays a fold sound', () => {
    const before = table({
      players: [player({ id: 'me', seat: 0, bet: 10 })],
    });
    const after = table({
      players: [
        player({ id: 'me', seat: 0, bet: 10, folded: true, lastAction: 'Fold' }),
      ],
    });
    expect(deriveSoundCues(before, after)).toEqual(['fold']);
  });

  it('plays chips for posted blinds', () => {
    const before = table({ players: [player({ id: 'me', seat: 0 })] });
    const after = table({
      players: [
        player({ id: 'me', seat: 0, bet: 10, lastAction: 'Big blind' }),
      ],
      currentBet: 10,
    });
    expect(deriveSoundCues(before, after)).toEqual(['chip']);
  });

  it('stacks a chip sound onto a new hand when blinds post', () => {
    const before = table({
      handNumber: 1,
      players: [player({ id: 'me', seat: 0 })],
    });
    const after = table({
      handNumber: 2,
      players: [
        player({ id: 'me', seat: 0, bet: 10, lastAction: 'Big blind' }),
      ],
      currentBet: 10,
    });
    expect(deriveSoundCues(before, after)).toEqual(['shuffle', 'chip']);
  });

  it('plays the win sting only when you win', () => {
    const before = table();
    expect(
      deriveSoundCues(before, table({ street: 'complete', result: result('me') })),
    ).toEqual(['win']);
    expect(
      deriveSoundCues(
        before,
        table({ street: 'complete', result: result('other') }),
      ),
    ).toEqual(['lose']);
  });

  it('plays chips when a busted player rebuys', () => {
    const before = table({
      street: 'complete',
      result: result('other'),
      players: [player({ id: 'me', seat: 0, stack: 0, folded: true })],
    });
    const after = table({
      street: 'complete',
      result: result('other'),
      players: [player({ id: 'me', seat: 0, stack: 1000, folded: true })],
    });
    expect(deriveSoundCues(before, after)).toEqual(['chip']);
  });

  it('chimes when the turn passes to you', () => {
    expect(
      deriveSoundCues(
        table({ toActId: 'other' }),
        table({ toActId: 'me' }),
      ),
    ).toEqual(['turn']);
  });
});
