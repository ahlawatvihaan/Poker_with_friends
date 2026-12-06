import { shuffledDeck, type Card, type Rng } from './card';
import { describeHand, evaluateHand, type EvaluatedHand } from './hand';

export type PlayerAction = 'fold' | 'check' | 'call' | 'raise' | 'all_in';
export type Street = 'preflop' | 'flop' | 'turn' | 'river' | 'complete';

export interface SeatInput {
  id: string;
  seat: number;
  stack: number;
}

export interface HandPlayer {
  id: string;
  seat: number;
  stack: number;
  hole: Card[];
  folded: boolean;
  allIn: boolean;
  bet: number;
  totalCommitted: number;
  hasActed: boolean;
  lastAction: string | null;
}

export interface HandOptions {
  handNumber: number;
  dealerSeat: number;
  smallBlind: number;
  bigBlind: number;
  rng?: Rng;
  deck?: Card[];
}

export interface HandWinner {
  playerId: string;
  amount: number;
  handLabel?: string;
  holeCards?: Card[];
  bestCards?: Card[];
}

export interface ShowdownEntry {
  playerId: string;
  holeCards: Card[];
  handLabel: string;
  score: number;
  bestCards: Card[];
}

export interface HandPot {
  amount: number;
  eligible: string[];
  winners: string[];
}

export interface HandResult {
  handNumber: number;
  community: Card[];
  winners: HandWinner[];
  showdown: ShowdownEntry[];
  pots: HandPot[];
  wonByFold: boolean;
}

export interface HandState {
  handNumber: number;
  dealerSeat: number;
  smallBlind: number;
  bigBlind: number;
  deck: Card[];
  community: Card[];
  players: HandPlayer[];
  street: Street;
  currentBet: number;
  minRaiseTo: number;
  toActId: string | null;
  lastAggressorId: string | null;
  result: HandResult | null;
}

export interface LegalActions {
  canFold: boolean;
  canCheck: boolean;
  canCall: boolean;
  callAmount: number;
  canRaise: boolean;
  minRaiseTo: number;
  maxRaiseTo: number;
  canAllIn: boolean;
}

export class HandError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = 'HandError';
    this.code = code;
  }
}

function bySeat(players: HandPlayer[]): HandPlayer[] {
  return [...players].sort((a, b) => a.seat - b.seat);
}

function nextSeat<T extends { seat: number }>(
  sorted: T[],
  fromSeat: number,
  predicate: (player: T) => boolean,
): T | null {
  const after = sorted.find((player) => player.seat > fromSeat && predicate(player));
  if (after) return after;
  return sorted.find((player) => predicate(player)) ?? null;
}

function seatOrderFrom(players: HandPlayer[], dealerSeat: number): HandPlayer[] {
  const sorted = bySeat(players);
  const index = sorted.findIndex((player) => player.seat > dealerSeat);
  return index === -1 ? sorted : [...sorted.slice(index), ...sorted.slice(0, index)];
}

function drawCard(state: HandState): Card {
  const card = state.deck.pop();
  if (!card) throw new HandError('deck_exhausted', 'The deck ran out of cards.');
  return card;
}

function burn(state: HandState): void {
  drawCard(state);
}

function dealCommunity(state: HandState, count: number): void {
  for (let i = 0; i < count; i += 1) {
    state.community.push(drawCard(state));
  }
}

function postBlind(state: HandState, player: HandPlayer, amount: number, label: string): void {
  const pay = Math.min(player.stack, amount);
  player.stack -= pay;
  player.bet += pay;
  player.totalCommitted += pay;
  if (player.stack === 0) player.allIn = true;
  player.lastAction = label;
}

function nextActionable(state: HandState, fromSeat: number): HandPlayer | null {
  return nextSeat(
    bySeat(state.players),
    fromSeat,
    (player) => !player.folded && !player.allIn && player.stack > 0,
  );
}

function bettingComplete(state: HandState): boolean {
  const live = state.players.filter((player) => !player.folded);
  if (live.length <= 1) return true;

  const canAct = live.filter((player) => !player.allIn && player.stack > 0);
  if (canAct.length === 0) return true;

  if (canAct.length === 1) {
    return canAct[0]!.bet === state.currentBet;
  }

  return false;
}

function roundComplete(state: HandState): boolean {
  const contenders = state.players.filter((player) => !player.folded && !player.allIn);
  if (contenders.length === 0) return true;
  return contenders.every((player) => player.hasActed && player.bet === state.currentBet);
}

function resetStreet(state: HandState): void {
  for (const player of state.players) {
    player.bet = 0;
    player.hasActed = false;
    player.lastAction = null;
  }
  state.currentBet = 0;
  state.minRaiseTo = state.bigBlind;
  state.lastAggressorId = null;
}

function resetOthers(state: HandState, actorId: string): void {
  for (const player of state.players) {
    if (player.id !== actorId && !player.folded && !player.allIn) {
      player.hasActed = false;
    }
  }
}

function buildPots(state: HandState): HandPot[] {
  const levels = [
    ...new Set(state.players.map((player) => player.totalCommitted).filter((amount) => amount > 0)),
  ].sort((a, b) => a - b);

  const pots: HandPot[] = [];
  let previous = 0;

  for (const level of levels) {
    let amount = 0;
    for (const player of state.players) {
      amount += Math.max(0, Math.min(player.totalCommitted, level) - previous);
    }

    const eligible = state.players
      .filter((player) => !player.folded && player.totalCommitted >= level)
      .map((player) => player.id);

    if (amount > 0 && eligible.length > 0) {
      pots.push({ amount, eligible, winners: [] });
    }

    previous = level;
  }

  return pots;
}

function awardFold(state: HandState, winner: HandPlayer): void {
  const amount = state.players.reduce((total, player) => total + player.totalCommitted, 0);
  winner.stack += amount;

  state.result = {
    handNumber: state.handNumber,
    community: [...state.community],
    winners: [{ playerId: winner.id, amount }],
    showdown: [],
    pots: [{ amount, eligible: [winner.id], winners: [winner.id] }],
    wonByFold: true,
  };
  state.street = 'complete';
  state.toActId = null;
  state.currentBet = 0;
}

function showdown(state: HandState): void {
  const live = state.players.filter((player) => !player.folded);
  const evaluated = new Map<string, EvaluatedHand>();

  for (const player of live) {
    evaluated.set(player.id, evaluateHand([...player.hole, ...state.community]));
  }

  const pots = buildPots(state);
  const awards = new Map<string, number>();
  const potResults: HandPot[] = [];
  const orderedPlayers = seatOrderFrom(state.players, state.dealerSeat);

  for (const pot of pots) {
    const eligiblePlayers = live.filter((player) => pot.eligible.includes(player.id));
    if (eligiblePlayers.length === 0) {
      throw new HandError('empty_pot', 'A pot had no eligible players.');
    }

    let bestScore = -1;
    for (const player of eligiblePlayers) {
      bestScore = Math.max(bestScore, evaluated.get(player.id)!.score);
    }

    const winnerIds = eligiblePlayers
      .filter((player) => evaluated.get(player.id)!.score === bestScore)
      .map((player) => player.id);
    const orderedWinners = orderedPlayers.filter((player) => winnerIds.includes(player.id));

    const base = Math.floor(pot.amount / orderedWinners.length);
    const remainder = pot.amount % orderedWinners.length;

    orderedWinners.forEach((player, index) => {
      const amount = base + (index < remainder ? 1 : 0);
      awards.set(player.id, (awards.get(player.id) ?? 0) + amount);
    });

    potResults.push({ ...pot, winners: orderedWinners.map((player) => player.id) });
  }

  for (const player of state.players) {
    const amount = awards.get(player.id) ?? 0;
    if (amount > 0) player.stack += amount;
  }

  state.result = {
    handNumber: state.handNumber,
    community: [...state.community],
    winners: [...awards.entries()].map(([playerId, amount]) => {
      const player = state.players.find((entry) => entry.id === playerId)!;
      const hand = evaluated.get(playerId);
      return {
        playerId,
        amount,
        handLabel: hand ? describeHand(hand) : undefined,
        holeCards: [...player.hole],
        bestCards: hand?.cards,
      };
    }),
    showdown: live.map((player) => {
      const hand = evaluated.get(player.id)!;
      return {
        playerId: player.id,
        holeCards: [...player.hole],
        handLabel: describeHand(hand),
        score: hand.score,
        bestCards: hand.cards,
      };
    }),
    pots: potResults,
    wonByFold: false,
  };
  state.street = 'complete';
  state.toActId = null;
  state.currentBet = 0;
}

function runOutAndShowdown(state: HandState): void {
  if (state.street === 'complete') return;

  while (state.community.length < 5) {
    burn(state);
    if (state.community.length === 0) {
      dealCommunity(state, 3);
    } else {
      dealCommunity(state, 1);
    }
  }

  showdown(state);
}

function advanceStreet(state: HandState): void {
  if (state.street === 'preflop') {
    state.street = 'flop';
    burn(state);
    dealCommunity(state, 3);
  } else if (state.street === 'flop') {
    state.street = 'turn';
    burn(state);
    dealCommunity(state, 1);
  } else if (state.street === 'turn') {
    state.street = 'river';
    burn(state);
    dealCommunity(state, 1);
  } else {
    showdown(state);
    return;
  }

  resetStreet(state);

  const live = state.players.filter((player) => !player.folded);
  if (live.length === 1) {
    awardFold(state, live[0]!);
    return;
  }

  if (bettingComplete(state)) {
    runOutAndShowdown(state);
    return;
  }

  const first = nextActionable(state, state.dealerSeat);
  state.toActId = first?.id ?? null;
  if (!first) runOutAndShowdown(state);
}

function advance(state: HandState, actorSeat: number): void {
  const live = state.players.filter((player) => !player.folded);
  if (live.length === 1) {
    awardFold(state, live[0]!);
    return;
  }

  if (bettingComplete(state)) {
    runOutAndShowdown(state);
    return;
  }

  if (roundComplete(state)) {
    advanceStreet(state);
    return;
  }

  const next = nextActionable(state, actorSeat);
  state.toActId = next?.id ?? null;
  if (!next) runOutAndShowdown(state);
}

function commit(player: HandPlayer, amount: number): void {
  const pay = Math.max(0, Math.min(amount, player.stack));
  player.stack -= pay;
  player.bet += pay;
  player.totalCommitted += pay;
  if (player.stack === 0) player.allIn = true;
}

export function createHand(seats: SeatInput[], options: HandOptions): HandState {
  const eligible = seats.filter((seat) => seat.stack > 0);
  if (eligible.length < 2) {
    throw new HandError('not_enough_players', 'At least two players with chips are needed.');
  }

  if (!eligible.some((seat) => seat.seat === options.dealerSeat)) {
    throw new HandError('bad_dealer', 'The dealer seat is not in the hand.');
  }

  const deck = options.deck ? [...options.deck] : shuffledDeck(options.rng);
  const players: HandPlayer[] = eligible.map((seat) => ({
    id: seat.id,
    seat: seat.seat,
    stack: seat.stack,
    hole: [],
    folded: false,
    allIn: false,
    bet: 0,
    totalCommitted: 0,
    hasActed: false,
    lastAction: null,
  }));

  const state: HandState = {
    handNumber: options.handNumber,
    dealerSeat: options.dealerSeat,
    smallBlind: options.smallBlind,
    bigBlind: options.bigBlind,
    deck,
    community: [],
    players,
    street: 'preflop',
    currentBet: 0,
    minRaiseTo: options.bigBlind * 2,
    toActId: null,
    lastAggressorId: null,
    result: null,
  };

  const dealOrder = seatOrderFrom(players, state.dealerSeat);
  for (let round = 0; round < 2; round += 1) {
    for (const player of dealOrder) {
      player.hole.push(drawCard(state));
    }
  }

  const sorted = bySeat(players);
  let smallBlindPlayer: HandPlayer;
  let bigBlindPlayer: HandPlayer;

  if (sorted.length === 2) {
    smallBlindPlayer = sorted.find((player) => player.seat === state.dealerSeat)!;
    bigBlindPlayer = nextSeat(sorted, smallBlindPlayer.seat, (player) => player.id !== smallBlindPlayer.id)!;
  } else {
    smallBlindPlayer = nextSeat(sorted, state.dealerSeat, () => true)!;
    bigBlindPlayer = nextSeat(sorted, smallBlindPlayer.seat, () => true)!;
  }

  postBlind(state, smallBlindPlayer, state.smallBlind, 'Small blind');
  postBlind(state, bigBlindPlayer, state.bigBlind, 'Big blind');

  state.currentBet = Math.max(...players.map((player) => player.bet));
  state.minRaiseTo = Math.max(state.bigBlind * 2, state.currentBet + state.bigBlind);
  state.toActId = nextActionable(state, bigBlindPlayer.seat)?.id ?? null;

  if (state.toActId === null || bettingComplete(state)) {
    runOutAndShowdown(state);
  }

  return state;
}

export function getPot(state: HandState): number {
  return state.players.reduce((total, player) => total + player.totalCommitted, 0);
}

export function getCallAmount(state: HandState, playerId: string): number {
  const player = state.players.find((entry) => entry.id === playerId);
  if (!player) return 0;
  return Math.max(0, Math.min(state.currentBet - player.bet, player.stack));
}

export function getLegalActions(state: HandState, playerId: string): LegalActions | null {
  const player = state.players.find((entry) => entry.id === playerId);
  if (!player || player.folded || player.allIn || state.toActId !== playerId) return null;

  const maxRaiseTo = player.bet + player.stack;
  const callAmount = getCallAmount(state, playerId);

  return {
    canFold: true,
    canCheck: player.bet === state.currentBet,
    canCall: callAmount > 0,
    callAmount,
    canRaise: maxRaiseTo > state.currentBet,
    minRaiseTo: Math.min(state.minRaiseTo, maxRaiseTo),
    maxRaiseTo,
    canAllIn: player.stack > 0,
  };
}

export function applyAction(
  state: HandState,
  playerId: string,
  action: PlayerAction,
  amount?: number,
): HandState {
  if (state.street === 'complete' || state.result) {
    throw new HandError('hand_complete', 'This hand is already complete.');
  }

  if (state.toActId !== playerId) {
    throw new HandError('not_your_turn', 'It is not your turn.');
  }

  const player = state.players.find((entry) => entry.id === playerId);
  if (!player || player.folded || player.allIn) {
    throw new HandError('cannot_act', 'This player cannot act.');
  }

  const previousBet = state.currentBet;

  switch (action) {
    case 'fold': {
      player.folded = true;
      player.lastAction = 'Fold';
      break;
    }

    case 'check': {
      if (player.bet !== state.currentBet) {
        throw new HandError('cannot_check', 'You cannot check while facing a bet.');
      }
      player.lastAction = 'Check';
      break;
    }

    case 'call': {
      const callAmount = getCallAmount(state, playerId);
      if (callAmount > 0) {
        commit(player, callAmount);
        player.lastAction = player.allIn ? 'All in' : `Call ${callAmount}`;
      } else {
        if (player.bet !== state.currentBet) {
          throw new HandError('cannot_call', 'There is nothing to call.');
        }
        player.lastAction = 'Check';
      }
      break;
    }

    case 'all_in': {
      const maxTo = player.bet + player.stack;
      commit(player, player.stack);
      player.lastAction = 'All in';

      if (maxTo > previousBet) {
        const increment = maxTo - previousBet;
        const minIncrement = state.minRaiseTo - previousBet;
        state.currentBet = maxTo;
        if (increment >= minIncrement) {
          state.minRaiseTo = maxTo + increment;
        }
        resetOthers(state, player.id);
        state.lastAggressorId = player.id;
      }
      break;
    }

    case 'raise': {
      if (amount === undefined) {
        throw new HandError('missing_amount', 'A raise needs a target amount.');
      }

      const maxTo = player.bet + player.stack;
      const target = Math.min(amount, maxTo);

      if (target <= previousBet) {
        throw new HandError('raise_too_small', 'The raise must be larger than the current bet.');
      }

      const isAllIn = target === maxTo;
      if (target < state.minRaiseTo && !isAllIn) {
        throw new HandError('raise_too_small', `The minimum raise is to ${state.minRaiseTo}.`);
      }

      const increment = target - previousBet;
      const minIncrement = state.minRaiseTo - previousBet;

      commit(player, target - player.bet);
      state.currentBet = target;

      if (increment >= minIncrement) {
        state.minRaiseTo = target + increment;
      }

      player.lastAction = `Raise to ${target}`;
      resetOthers(state, player.id);
      state.lastAggressorId = player.id;
      break;
    }

    default: {
      throw new HandError('unknown_action', 'Unknown action.');
    }
  }

  player.hasActed = true;
  advance(state, player.seat);
  return state;
}

export function foldPlayer(state: HandState, playerId: string): HandState {
  if (state.street === 'complete' || state.result) return state;

  const player = state.players.find((entry) => entry.id === playerId);
  if (!player || player.folded || player.allIn) return state;

  player.folded = true;
  player.lastAction = 'Fold';

  const live = state.players.filter((entry) => !entry.folded);
  if (live.length === 1) {
    awardFold(state, live[0]!);
    return state;
  }

  if (state.toActId === playerId) {
    advance(state, player.seat);
  }

  return state;
}

export function nextDealerSeat(
  players: { seat: number; stack: number; connected?: boolean }[],
  fromSeat: number,
): number | null {
  const eligible = players
    .filter((player) => player.stack > 0 && player.connected !== false)
    .sort((a, b) => a.seat - b.seat);

  if (eligible.length === 0) return null;
  const next = eligible.find((player) => player.seat > fromSeat);
  return (next ?? eligible[0]!).seat;
}
