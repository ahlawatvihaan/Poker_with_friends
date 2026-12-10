import { randomInt, randomUUID } from 'node:crypto';
import Fastify from 'fastify';
import { Server, type Socket } from 'socket.io';
import {
  CLIENT_EVENT,
  ClientEventSchema,
  RoomSettingsSchema,
  SERVER_EVENT,
  type ClientEvent,
  type Player,
  type RoomSettings,
  type RoomState,
  type TableState,
} from '@poker/protocol';
import {
  HandError,
  applyAction,
  createHand,
  foldPlayer,
  getCallAmount,
  getPot,
  nextDealerSeat,
  type HandState,
  type PlayerAction,
} from '@poker/engine';
import { displayNameError } from './moderation.js';
import { createRateLimiter } from './rate-limit.js';

const PORT = Number(process.env.PORT ?? 3001);
const HOST = process.env.HOST ?? '0.0.0.0';
const NEXT_HAND_DELAY_MS = 6000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';
const CORS_ORIGIN = (process.env.CORS_ORIGIN ?? '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

// Abuse limits for a single instance. These are deliberately generous enough
// for normal play and repeated testing from one IP.
const CREATE_ROOM_LIMIT = 20;
const CREATE_ROOM_WINDOW_MS = 10 * 60_000;
const JOIN_FAILURE_LIMIT = 10;
const JOIN_FAILURE_WINDOW_MS = 10 * 60_000;
const JOIN_BLOCK_MS = 10 * 60_000;
const REPORT_LIMIT = 5;
const REPORT_WINDOW_MS = 10 * 60_000;

const roomCreateLimiter = createRateLimiter({
  limit: CREATE_ROOM_LIMIT,
  windowMs: CREATE_ROOM_WINDOW_MS,
});
const joinFailureLimiter = createRateLimiter({
  limit: JOIN_FAILURE_LIMIT,
  windowMs: JOIN_FAILURE_WINDOW_MS,
  blockMs: JOIN_BLOCK_MS,
});
const reportLimiter = createRateLimiter({
  limit: REPORT_LIMIT,
  windowMs: REPORT_WINDOW_MS,
});

function clientAddress(socket: Socket): string {
  const forwarded = socket.handshake.headers['x-forwarded-for'];
  const header = Array.isArray(forwarded) ? forwarded[0] : forwarded;
  const first = header?.split(',')[0]?.trim();
  return first || socket.handshake.address || 'unknown';
}

type StoredPlayer = Player & {
  socketId: string | null;
  token: string;
  left: boolean;
};

interface Room {
  pin: string;
  hostId: string;
  status: RoomState['status'];
  settings: RoomSettings;
  players: StoredPlayer[];
  game: HandState | null;
  handNumber: number;
  dealerSeat: number;
  turnTimer: NodeJS.Timeout | null;
  nextHandTimer: NodeJS.Timeout | null;
  turnEndsAt: number | null;
}

interface Session {
  pin: string;
  playerId: string;
}

const rooms = new Map<string, Room>();
const sessions = new Map<string, Session>();

const app = Fastify({ logger: true });

const cryptoRng = (): number => randomInt(0, 0x1_0000_0000) / 0x1_0000_0000;

app.get('/health', async () => ({
  ok: true,
  service: 'poker-server',
  rooms: rooms.size,
  time: Date.now(),
}));

const io = new Server(app.server, {
  // Native clients do not enforce CORS. Set CORS_ORIGIN when serving the web build
  // from a different origin; an empty value blocks browser cross-origin access in production.
  cors: {
    origin: CORS_ORIGIN.length > 0 ? CORS_ORIGIN : !IS_PRODUCTION,
  },
});

function generatePin(): string {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    const pin = randomInt(0, 1_000_000).toString().padStart(6, '0');
    if (!rooms.has(pin)) return pin;
  }
  throw new Error('Could not allocate a room PIN');
}

function publicPlayer(player: StoredPlayer): Player {
  return {
    id: player.id,
    name: player.name,
    seat: player.seat,
    stack: player.stack,
    isHost: player.isHost,
    connected: player.connected,
  };
}

function toRoomState(room: Room): RoomState {
  return {
    pin: room.pin,
    hostId: room.hostId,
    status: room.status,
    settings: room.settings,
    players: room.players.map(publicPlayer),
  };
}

function sendError(socket: Socket, code: string, message: string): void {
  socket.emit(SERVER_EVENT, { type: 'error', code, message });
}

function broadcastRoom(room: Room): void {
  const state = toRoomState(room);
  for (const player of room.players) {
    if (!player.socketId) continue;
    io.to(player.socketId).emit(SERVER_EVENT, {
      type: 'room_state',
      room: state,
      selfId: player.id,
      sessionToken: player.token,
    });
  }
}

function buildTableState(room: Room, viewerId: string): TableState {
  const game = room.game;
  if (!game) throw new Error('No active hand');

  const revealed = new Set(game.result?.showdown.map((entry) => entry.playerId) ?? []);

  const players = [...room.players]
    .sort((a, b) => a.seat - b.seat)
    .map((player) => {
      const handPlayer = game.players.find((entry) => entry.id === player.id);
      const showHole = Boolean(handPlayer) && (player.id === viewerId || revealed.has(player.id));

      return {
        id: player.id,
        name: player.name,
        seat: player.seat,
        stack: handPlayer ? handPlayer.stack : player.stack,
        bet: handPlayer?.bet ?? 0,
        totalCommitted: handPlayer?.totalCommitted ?? 0,
        folded: handPlayer?.folded ?? false,
        allIn: handPlayer?.allIn ?? false,
        inHand: Boolean(handPlayer),
        connected: player.connected,
        isHost: player.id === room.hostId,
        holeCards: handPlayer && showHole ? [...handPlayer.hole] : null,
        lastAction: handPlayer?.lastAction ?? null,
      };
    });

  return {
    pin: room.pin,
    selfId: viewerId,
    handNumber: game.handNumber,
    street: game.street,
    dealerSeat: game.dealerSeat,
    smallBlind: game.smallBlind,
    bigBlind: game.bigBlind,
    communityCards: [...game.community],
    pot: getPot(game),
    currentBet: game.currentBet,
    minRaiseTo: game.minRaiseTo,
    toActId: game.toActId,
    turnEndsAt: game.toActId ? room.turnEndsAt : null,
    players,
    result: game.result,
  };
}

function broadcastTable(room: Room): void {
  if (!room.game) return;

  for (const player of room.players) {
    if (!player.socketId) continue;
    io.to(player.socketId).emit(SERVER_EVENT, {
      type: 'table_state',
      table: buildTableState(room, player.id),
    });
  }
}

function clearTurnTimer(room: Room): void {
  if (room.turnTimer) {
    clearTimeout(room.turnTimer);
    room.turnTimer = null;
  }
  room.turnEndsAt = null;
}

function clearNextHandTimer(room: Room): void {
  if (room.nextHandTimer) {
    clearTimeout(room.nextHandTimer);
    room.nextHandTimer = null;
  }
}

function clearTimers(room: Room): void {
  clearTurnTimer(room);
  clearNextHandTimer(room);
}

function ensureHost(room: Room): void {
  const current = room.players.find((player) => player.id === room.hostId);
  if (current && !current.left && current.connected) return;

  const next =
    room.players.find((player) => !player.left && player.connected) ??
    room.players.find((player) => !player.left);

  if (!next) return;

  room.hostId = next.id;
  for (const player of room.players) {
    player.isHost = player.id === next.id;
  }
}

function scheduleTurn(room: Room): void {
  clearTurnTimer(room);

  const game = room.game;
  if (!game || !game.toActId || game.street === 'complete') return;

  const actorId = game.toActId;
  const handNumber = game.handNumber;
  const delay = room.settings.turnSeconds * 1000;
  room.turnEndsAt = Date.now() + delay;

  room.turnTimer = setTimeout(() => {
    room.turnTimer = null;

    const current = room.game;
    if (!current || current.handNumber !== handNumber || current.toActId !== actorId) return;

    const actor = current.players.find((player) => player.id === actorId);
    if (!actor || actor.folded || actor.allIn) return;

    const callAmount = getCallAmount(current, actorId);
    const action: PlayerAction = callAmount > 0 ? 'fold' : 'check';

    try {
      applyAction(current, actorId, action);
    } catch (error) {
      app.log.warn({ err: error, pin: room.pin }, 'auto action failed');
    }

    afterAction(room);
  }, delay);
}

function removeLeavingPlayers(room: Room): void {
  const leaving = room.players.filter((player) => player.left);
  if (leaving.length === 0) return;

  for (const player of leaving) {
    sessions.delete(player.token);
  }

  room.players = room.players.filter((player) => !player.left);

  if (room.players.length === 0) {
    clearTimers(room);
    rooms.delete(room.pin);
    return;
  }

  ensureHost(room);
}

function scheduleNextHand(room: Room): void {
  clearNextHandTimer(room);
  room.nextHandTimer = setTimeout(() => {
    room.nextHandTimer = null;
    if (rooms.get(room.pin) !== room) return;
    if (room.status !== 'in_game') return;

    const active = room.players.filter(
      (player) => player.connected && player.stack > 0 && !player.left,
    );
    if (active.length < 2) {
      app.log.info({ pin: room.pin }, 'waiting for enough players for next hand');
      return;
    }

    const dealer = nextDealerSeat(active, room.dealerSeat) ?? active[0]!.seat;

    try {
      startHand(room, dealer);
    } catch (error) {
      app.log.error({ err: error, pin: room.pin }, 'could not start next hand');
    }
  }, NEXT_HAND_DELAY_MS);
}

function finishHand(room: Room): void {
  const game = room.game;
  if (!game || !game.result) return;

  clearTurnTimer(room);

  for (const player of room.players) {
    const handPlayer = game.players.find((entry) => entry.id === player.id);
    if (handPlayer) player.stack = handPlayer.stack;
  }

  removeLeavingPlayers(room);
  if (rooms.get(room.pin) !== room) return;

  ensureHost(room);
  broadcastTable(room);
  scheduleNextHand(room);
}

function startHand(room: Room, dealerSeat?: number): void {
  clearTimers(room);

  const active = room.players
    .filter((player) => player.connected && player.stack > 0 && !player.left)
    .sort((a, b) => a.seat - b.seat);

  if (active.length < 2) {
    throw new HandError('not_enough_players', 'At least two connected players with chips are needed.');
  }

  const preferred = dealerSeat ?? room.dealerSeat;
  const dealer = active.some((player) => player.seat === preferred)
    ? preferred
    : active[0]!.seat;

  room.dealerSeat = dealer;
  room.handNumber += 1;
  room.turnEndsAt = null;
  room.game = createHand(
    active.map((player) => ({ id: player.id, seat: player.seat, stack: player.stack })),
    {
      handNumber: room.handNumber,
      dealerSeat: dealer,
      smallBlind: room.settings.smallBlind,
      bigBlind: room.settings.bigBlind,
      rng: cryptoRng,
    },
  );

  if (room.game.street === 'complete') {
    finishHand(room);
    return;
  }

  scheduleTurn(room);
  broadcastTable(room);
  app.log.info({ pin: room.pin, hand: room.handNumber }, 'hand started');
}

function afterAction(room: Room): void {
  const game = room.game;
  if (!game) return;

  if (game.street === 'complete') {
    finishHand(room);
    return;
  }

  scheduleTurn(room);
  broadcastTable(room);
}

function getContext(socket: Socket): { room: Room | null; player: StoredPlayer | null } {
  const roomPin = socket.data?.roomPin as string | undefined;
  const playerId = socket.data?.playerId as string | undefined;
  const room = roomPin ? rooms.get(roomPin) ?? null : null;
  const player =
    room && playerId
      ? room.players.find((entry) => entry.id === playerId) ?? null
      : null;
  return { room, player };
}

function removePlayer(room: Room, player: StoredPlayer): void {
  sessions.delete(player.token);
  room.players = room.players.filter((entry) => entry.id !== player.id);

  if (player.socketId) {
    const targetSocket = io.sockets.sockets.get(player.socketId);
    if (targetSocket) {
      targetSocket.leave(room.pin);
      targetSocket.data = {};
    }
  }

  if (room.players.length === 0) {
    clearTimers(room);
    rooms.delete(room.pin);
    return;
  }

  ensureHost(room);
  broadcastRoom(room);
}

function handleCreateRoom(
  socket: Socket,
  event: Extract<ClientEvent, { type: 'create_room' }>,
): void {
  if (roomCreateLimiter.size() > 5_000) roomCreateLimiter.prune();
  const limit = roomCreateLimiter.consume(clientAddress(socket));
  if (!limit.allowed) {
    sendError(
      socket,
      'rate_limited',
      'Too many tables created. Please wait a few minutes.',
    );
    return;
  }

  const nameError = displayNameError(event.name);
  if (nameError) {
    sendError(socket, 'name_not_allowed', nameError);
    return;
  }

  const settings = RoomSettingsSchema.parse(event.settings ?? {});
  const pin = generatePin();
  const playerId = randomUUID();
  const token = randomUUID();

  const room: Room = {
    pin,
    hostId: playerId,
    status: 'lobby',
    settings,
    players: [
      {
        id: playerId,
        name: event.name,
        seat: 0,
        stack: settings.startingStack,
        isHost: true,
        connected: true,
        socketId: socket.id,
        token,
        left: false,
      },
    ],
    game: null,
    handNumber: 0,
    dealerSeat: 0,
    turnTimer: null,
    nextHandTimer: null,
    turnEndsAt: null,
  };

  rooms.set(pin, room);
  sessions.set(token, { pin, playerId });
  socket.data = { ...socket.data, roomPin: pin, playerId };
  void socket.join(pin);
  broadcastRoom(room);
  app.log.info({ pin }, 'room created');
}

function handleJoinRoom(
  socket: Socket,
  event: Extract<ClientEvent, { type: 'join_room' }>,
): void {
  const address = clientAddress(socket);

  if (joinFailureLimiter.size() > 5_000) joinFailureLimiter.prune();
  if (joinFailureLimiter.blockedFor(address) > 0) {
    sendError(
      socket,
      'rate_limited',
      'Too many join attempts. Please wait a few minutes.',
    );
    return;
  }

  const nameError = displayNameError(event.name);
  if (nameError) {
    sendError(socket, 'name_not_allowed', nameError);
    return;
  }

  const room = rooms.get(event.pin);

  if (!room) {
    if (!joinFailureLimiter.consume(address).allowed) {
      sendError(
        socket,
        'rate_limited',
        'Too many join attempts. Please wait a few minutes.',
      );
      return;
    }
    sendError(socket, 'room_not_found', 'No room with that PIN.');
    return;
  }

  joinFailureLimiter.reset(address);

  if (room.status !== 'lobby') {
    sendError(socket, 'room_locked', 'This game has already started.');
    return;
  }

  if (room.players.length >= room.settings.maxPlayers) {
    sendError(socket, 'room_full', 'This room is full.');
    return;
  }

  const nameTaken = room.players.some(
    (player) => player.name.toLowerCase() === event.name.toLowerCase(),
  );
  if (nameTaken) {
    sendError(socket, 'name_taken', 'That name is already in use.');
    return;
  }

  const takenSeats = new Set(room.players.map((player) => player.seat));
  let seat = 0;
  while (takenSeats.has(seat)) seat += 1;

  const playerId = randomUUID();
  const token = randomUUID();

  room.players.push({
    id: playerId,
    name: event.name,
    seat,
    stack: room.settings.startingStack,
    isHost: false,
    connected: true,
    socketId: socket.id,
    token,
    left: false,
  });

  sessions.set(token, { pin: room.pin, playerId });
  socket.data = { ...socket.data, roomPin: room.pin, playerId };
  void socket.join(room.pin);
  broadcastRoom(room);
}

function handleResumeSession(
  socket: Socket,
  event: Extract<ClientEvent, { type: 'resume_session' }>,
): void {
  const session = sessions.get(event.token);
  if (!session) {
    sendError(socket, 'session_not_found', 'Your session has expired.');
    return;
  }

  const room = rooms.get(session.pin);
  const player = room?.players.find((entry) => entry.id === session.playerId);

  if (!room || !player || player.left) {
    sessions.delete(event.token);
    sendError(socket, 'session_not_found', 'Your session has expired.');
    return;
  }

  if (player.socketId && player.socketId !== socket.id) {
    const previous = io.sockets.sockets.get(player.socketId);
    if (previous) {
      previous.leave(room.pin);
      previous.data = {};
    }
  }

  player.socketId = socket.id;
  player.connected = true;
  socket.data = { ...socket.data, roomPin: room.pin, playerId: player.id };
  void socket.join(room.pin);

  ensureHost(room);
  broadcastRoom(room);
  if (room.status === 'in_game' && room.game) {
    broadcastTable(room);
  }
}

function handleLeaveRoom(socket: Socket): void {
  const { room, player } = getContext(socket);
  if (!room || !player) return;

  if (room.status === 'lobby') {
    removePlayer(room, player);
    return;
  }

  player.left = true;
  player.connected = false;
  player.socketId = null;
  socket.leave(room.pin);
  socket.data = { ...socket.data, roomPin: undefined, playerId: undefined };

  const game = room.game;
  if (game && game.street !== 'complete') {
    const handPlayer = game.players.find((entry) => entry.id === player.id);
    if (handPlayer && !handPlayer.folded && !handPlayer.allIn) {
      foldPlayer(game, player.id);

      if (room.game?.street === 'complete') {
        finishHand(room);
        return;
      }

      scheduleTurn(room);
    }
  }

  removeLeavingPlayers(room);
  if (rooms.get(room.pin) !== room) return;

  ensureHost(room);
  if (room.game) {
    broadcastTable(room);
  } else {
    broadcastRoom(room);
  }
}

function handleKickPlayer(
  socket: Socket,
  event: Extract<ClientEvent, { type: 'kick_player' }>,
): void {
  const { room, player } = getContext(socket);

  if (!room || !player) {
    sendError(socket, 'not_in_room', 'You are not in a room.');
    return;
  }

  if (room.status !== 'lobby') {
    sendError(socket, 'game_in_progress', 'Players cannot be removed during a hand.');
    return;
  }

  if (room.hostId !== player.id) {
    sendError(socket, 'not_host', 'Only the host can remove players.');
    return;
  }

  if (event.targetId === player.id) {
    sendError(socket, 'cannot_kick_self', 'The host cannot remove themselves.');
    return;
  }

  const target = room.players.find((entry) => entry.id === event.targetId);
  if (!target) {
    sendError(socket, 'player_not_found', 'That player is not in this room.');
    return;
  }

  sessions.delete(target.token);
  room.players = room.players.filter((entry) => entry.id !== target.id);

  if (target.socketId) {
    const targetSocket = io.sockets.sockets.get(target.socketId);
    if (targetSocket) {
      sendError(targetSocket, 'kicked', 'The host removed you from the room.');
      targetSocket.leave(room.pin);
      targetSocket.data = {};
    }
  }

  broadcastRoom(room);
}

function handleStartGame(socket: Socket): void {
  const { room, player } = getContext(socket);

  if (!room || !player) {
    sendError(socket, 'not_in_room', 'You are not in a room.');
    return;
  }

  if (room.hostId !== player.id) {
    sendError(socket, 'not_host', 'Only the host can start the game.');
    return;
  }

  if (room.status !== 'lobby') {
    sendError(socket, 'already_started', 'The game has already started.');
    return;
  }

  const active = room.players
    .filter((entry) => entry.connected && entry.stack > 0 && !entry.left)
    .sort((a, b) => a.seat - b.seat);

  if (active.length < 2) {
    sendError(socket, 'not_enough_players', 'At least two players are needed.');
    return;
  }

  room.status = 'in_game';
  room.handNumber = 0;
  room.game = null;
  room.dealerSeat = active[0]!.seat;
  clearTimers(room);
  broadcastRoom(room);

  try {
    startHand(room, room.dealerSeat);
  } catch (error) {
    room.status = 'lobby';
    broadcastRoom(room);
    const message =
      error instanceof HandError ? error.message : 'Could not start the game.';
    sendError(socket, 'start_failed', message);
  }
}

function handleRestartGame(socket: Socket): void {
  const { room, player } = getContext(socket);

  if (!room || !player) {
    sendError(socket, 'not_in_room', 'You are not in a room.');
    return;
  }

  if (room.hostId !== player.id) {
    sendError(socket, 'not_host', 'Only the host can restart the game.');
    return;
  }

  if (room.status !== 'in_game') {
    sendError(socket, 'not_in_game', 'The game is not running.');
    return;
  }

  if (room.game && room.game.street !== 'complete') {
    sendError(socket, 'hand_in_progress', 'Finish the current hand first.');
    return;
  }

  clearTimers(room);
  room.game = null;
  room.handNumber = 0;

  for (const entry of room.players) {
    if (!entry.left) entry.stack = room.settings.startingStack;
  }

  const active = room.players
    .filter((entry) => entry.connected && entry.stack > 0 && !entry.left)
    .sort((a, b) => a.seat - b.seat);

  if (active.length < 2) {
    sendError(socket, 'not_enough_players', 'At least two players are needed.');
    return;
  }

  room.dealerSeat = active[0]!.seat;
  broadcastRoom(room);

  try {
    startHand(room, room.dealerSeat);
  } catch (error) {
    const message =
      error instanceof HandError ? error.message : 'Could not restart the game.';
    sendError(socket, 'restart_failed', message);
  }
}

function handleRebuy(socket: Socket): void {
  const { room, player } = getContext(socket);

  if (!room || !player) {
    sendError(socket, 'not_in_room', 'You are not in a room.');
    return;
  }

  if (room.status !== 'in_game') {
    sendError(socket, 'not_in_game', 'The game is not running.');
    return;
  }

  if (!room.settings.allowRebuys) {
    sendError(socket, 'rebuys_disabled', 'Rebuys are disabled for this table.');
    return;
  }

  if (player.stack > 0) {
    sendError(socket, 'not_busted', 'You still have chips.');
    return;
  }

  const handPlayer = room.game?.players.find((entry) => entry.id === player.id);
  if (room.game && room.game.street !== 'complete' && handPlayer && !handPlayer.folded) {
    sendError(socket, 'hand_in_progress', 'Wait until the hand ends to rebuy.');
    return;
  }

  player.stack = room.settings.startingStack;
  if (handPlayer) handPlayer.stack = player.stack;

  broadcastRoom(room);
  if (room.game) broadcastTable(room);
  if (room.game && room.game.street === 'complete' && !room.nextHandTimer) {
    scheduleNextHand(room);
  }
}

function handlePlayerAction(
  socket: Socket,
  event: Extract<ClientEvent, { type: 'player_action' }>,
): void {
  const { room, player } = getContext(socket);

  if (!room || !player) {
    sendError(socket, 'not_in_room', 'You are not in a room.');
    return;
  }

  if (room.status !== 'in_game' || !room.game) {
    sendError(socket, 'not_in_game', 'There is no active hand.');
    return;
  }

  try {
    applyAction(room.game, player.id, event.action, event.amount);
  } catch (error) {
    if (error instanceof HandError) {
      sendError(socket, error.code, error.message);
    } else {
      app.log.error({ err: error, pin: room.pin }, 'action failed');
      sendError(socket, 'action_failed', 'Could not apply that action.');
    }
    return;
  }

  afterAction(room);
}

function handleReportPlayer(
  socket: Socket,
  event: Extract<ClientEvent, { type: 'report_player' }>,
): void {
  const { room, player } = getContext(socket);

  if (!room || !player) {
    sendError(socket, 'not_in_room', 'You are not in a room.');
    return;
  }

  const target = room.players.find((entry) => entry.id === event.targetId);
  if (!target || target.id === player.id) {
    sendError(socket, 'invalid_target', 'Choose another player to report.');
    return;
  }

  if (reportLimiter.size() > 5_000) reportLimiter.prune();
  if (!reportLimiter.consume(player.id).allowed) {
    sendError(
      socket,
      'rate_limited',
      'Too many reports. Please wait a few minutes.',
    );
    return;
  }

  const reportId = randomUUID();
  app.log.warn(
    {
      reportId,
      pin: room.pin,
      reporterId: player.id,
      reporterName: player.name,
      targetId: target.id,
      targetName: target.name,
      reason: event.reason,
    },
    'player report',
  );

  socket.emit(SERVER_EVENT, {
    type: 'report_received',
    reportId,
    message: 'Report received. We review reports and may remove players.',
  });
}

function handleEvent(socket: Socket, event: ClientEvent): void {
  switch (event.type) {
    case 'create_room':
      handleCreateRoom(socket, event);
      break;
    case 'join_room':
      handleJoinRoom(socket, event);
      break;
    case 'resume_session':
      handleResumeSession(socket, event);
      break;
    case 'leave_room':
      handleLeaveRoom(socket);
      break;
    case 'kick_player':
      handleKickPlayer(socket, event);
      break;
    case 'start_game':
      handleStartGame(socket);
      break;
    case 'restart_game':
      handleRestartGame(socket);
      break;
    case 'rebuy':
      handleRebuy(socket);
      break;
    case 'player_action':
      handlePlayerAction(socket, event);
      break;
    case 'report_player':
      handleReportPlayer(socket, event);
      break;
    default:
      sendError(socket, 'unknown_event', 'Unknown event.');
  }
}

function handleDisconnect(socket: Socket): void {
  const { room, player } = getContext(socket);
  if (!room || !player) return;

  if (room.status === 'lobby') {
    removePlayer(room, player);
    return;
  }

  player.connected = false;
  player.socketId = null;
  ensureHost(room);
  broadcastTable(room);
}

io.on('connection', (socket) => {
  socket.on(CLIENT_EVENT, (raw: unknown) => {
    const parsed = ClientEventSchema.safeParse(raw);
    if (!parsed.success) {
      sendError(socket, 'bad_request', parsed.error.issues[0]?.message ?? 'Invalid event.');
      return;
    }
    handleEvent(socket, parsed.data);
  });

  socket.on('disconnect', () => handleDisconnect(socket));
});

async function start(): Promise<void> {
  try {
    await app.listen({ port: PORT, host: HOST });
    app.log.info(`poker server listening on http://${HOST}:${PORT}`);
  } catch (error) {
    app.log.error(error);
    process.exit(1);
  }
}

async function shutdown(signal: string): Promise<void> {
  app.log.info({ signal }, 'shutting down');
  try {
    await app.close();
    process.exit(0);
  } catch (error) {
    app.log.error(error);
    process.exit(1);
  }
}

process.once('SIGINT', () => {
  void shutdown('SIGINT');
});
process.once('SIGTERM', () => {
  void shutdown('SIGTERM');
});

void start();
