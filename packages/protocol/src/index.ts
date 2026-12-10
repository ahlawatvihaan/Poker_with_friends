import { z } from 'zod';

export const PIN_LENGTH = 6;
export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 9;

export const PIN_REGEX = /^\d{6}$/;

export const CLIENT_EVENT = 'client_event';
export const SERVER_EVENT = 'server_event';

export const RoomSettingsSchema = z.object({
  startingStack: z.number().int().min(100).max(1_000_000).default(1000),
  smallBlind: z.number().int().min(1).max(50_000).default(5),
  bigBlind: z.number().int().min(2).max(100_000).default(10),
  maxPlayers: z.number().int().min(MIN_PLAYERS).max(MAX_PLAYERS).default(6),
  turnSeconds: z.number().int().min(10).max(120).default(30),
  allowRebuys: z.boolean().default(true),
});

export type RoomSettings = z.infer<typeof RoomSettingsSchema>;

export const DEFAULT_ROOM_SETTINGS: RoomSettings = RoomSettingsSchema.parse({});

export const PlayerSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(20),
  seat: z.number().int().min(0).max(MAX_PLAYERS - 1),
  stack: z.number().int().nonnegative(),
  isHost: z.boolean(),
  connected: z.boolean(),
});

export type Player = z.infer<typeof PlayerSchema>;

export const RoomStatusSchema = z.enum(['lobby', 'in_game', 'closed']);
export type RoomStatus = z.infer<typeof RoomStatusSchema>;

export const RoomStateSchema = z.object({
  pin: z.string().regex(PIN_REGEX),
  hostId: z.string().min(1),
  status: RoomStatusSchema,
  settings: RoomSettingsSchema,
  players: z.array(PlayerSchema),
});

export type RoomState = z.infer<typeof RoomStateSchema>;

export const CARD_REGEX = /^[2-9TJQKA][cdhs]$/;
export const CardSchema = z.string().regex(CARD_REGEX);
export type TableCard = z.infer<typeof CardSchema>;

export const PLAYER_ACTIONS = ['fold', 'check', 'call', 'raise', 'all_in'] as const;
export const PlayerActionSchema = z.enum(PLAYER_ACTIONS);
export type PlayerAction = z.infer<typeof PlayerActionSchema>;

export const STREETS = ['preflop', 'flop', 'turn', 'river', 'complete'] as const;
export const StreetSchema = z.enum(STREETS);
export type Street = z.infer<typeof StreetSchema>;

export const TablePlayerSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(20),
  seat: z.number().int().min(0).max(MAX_PLAYERS - 1),
  stack: z.number().int().nonnegative(),
  bet: z.number().int().nonnegative(),
  totalCommitted: z.number().int().nonnegative(),
  folded: z.boolean(),
  allIn: z.boolean(),
  inHand: z.boolean(),
  connected: z.boolean(),
  isHost: z.boolean(),
  holeCards: z.array(CardSchema).nullable(),
  lastAction: z.string().nullable(),
});

export type TablePlayer = z.infer<typeof TablePlayerSchema>;

export const HandWinnerSchema = z.object({
  playerId: z.string().min(1),
  amount: z.number().int().nonnegative(),
  handLabel: z.string().optional(),
  holeCards: z.array(CardSchema).optional(),
  bestCards: z.array(CardSchema).optional(),
});

export const ShowdownEntrySchema = z.object({
  playerId: z.string().min(1),
  holeCards: z.array(CardSchema),
  handLabel: z.string(),
  score: z.number(),
  bestCards: z.array(CardSchema),
});

export const HandPotSchema = z.object({
  amount: z.number().int().nonnegative(),
  eligible: z.array(z.string()),
  winners: z.array(z.string()),
});

export const HandResultSchema = z.object({
  handNumber: z.number().int().nonnegative(),
  community: z.array(CardSchema),
  winners: z.array(HandWinnerSchema),
  showdown: z.array(ShowdownEntrySchema),
  pots: z.array(HandPotSchema),
  wonByFold: z.boolean(),
});

export type HandResult = z.infer<typeof HandResultSchema>;

export const TableStateSchema = z.object({
  pin: z.string().regex(PIN_REGEX),
  selfId: z.string().min(1),
  handNumber: z.number().int().nonnegative(),
  street: StreetSchema,
  dealerSeat: z.number().int().min(0).max(MAX_PLAYERS - 1),
  smallBlind: z.number().int().positive(),
  bigBlind: z.number().int().positive(),
  communityCards: z.array(CardSchema),
  pot: z.number().int().nonnegative(),
  currentBet: z.number().int().nonnegative(),
  minRaiseTo: z.number().int().nonnegative(),
  toActId: z.string().nullable(),
  turnEndsAt: z.number().int().nullable(),
  players: z.array(TablePlayerSchema),
  result: HandResultSchema.nullable(),
});

export type TableState = z.infer<typeof TableStateSchema>;

const displayName = z.string().trim().min(1).max(20);

export const CreateRoomSchema = z.object({
  type: z.literal('create_room'),
  name: displayName,
  settings: RoomSettingsSchema.partial().optional(),
});

export const JoinRoomSchema = z.object({
  type: z.literal('join_room'),
  pin: z.string().regex(PIN_REGEX),
  name: displayName,
});

export const LeaveRoomSchema = z.object({
  type: z.literal('leave_room'),
});

export const KickPlayerSchema = z.object({
  type: z.literal('kick_player'),
  targetId: z.string().min(1),
});

export const StartGameSchema = z.object({
  type: z.literal('start_game'),
});

export const PlayerActionEventSchema = z.object({
  type: z.literal('player_action'),
  action: PlayerActionSchema,
  amount: z.number().int().positive().max(100_000_000).optional(),
});

export const RestartGameSchema = z.object({
  type: z.literal('restart_game'),
});

export const RebuySchema = z.object({
  type: z.literal('rebuy'),
});

export const ResumeSessionSchema = z.object({
  type: z.literal('resume_session'),
  token: z.string().min(1),
});

export const ReportReasonSchema = z.enum(['name', 'behavior', 'other']);

export type ReportReason = z.infer<typeof ReportReasonSchema>;

export const ReportPlayerSchema = z.object({
  type: z.literal('report_player'),
  targetId: z.string().min(1),
  reason: ReportReasonSchema,
});

export const ClientEventSchema = z.discriminatedUnion('type', [
  CreateRoomSchema,
  JoinRoomSchema,
  LeaveRoomSchema,
  KickPlayerSchema,
  StartGameSchema,
  PlayerActionEventSchema,
  RestartGameSchema,
  RebuySchema,
  ResumeSessionSchema,
  ReportPlayerSchema,
]);

export type ClientEvent = z.infer<typeof ClientEventSchema>;

export const ErrorEventSchema = z.object({
  type: z.literal('error'),
  code: z.string().min(1),
  message: z.string().min(1),
});

export const RoomStateEventSchema = z.object({
  type: z.literal('room_state'),
  room: RoomStateSchema,
  selfId: z.string().min(1),
  sessionToken: z.string().min(1),
});

export const TableStateEventSchema = z.object({
  type: z.literal('table_state'),
  table: TableStateSchema,
});

export const ReportReceivedEventSchema = z.object({
  type: z.literal('report_received'),
  reportId: z.string().min(1),
  message: z.string().min(1),
});

export const ServerEventSchema = z.discriminatedUnion('type', [
  ErrorEventSchema,
  RoomStateEventSchema,
  TableStateEventSchema,
  ReportReceivedEventSchema,
]);

export type ServerEvent = z.infer<typeof ServerEventSchema>;
