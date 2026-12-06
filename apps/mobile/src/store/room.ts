import { create } from 'zustand';
import {
  DEFAULT_ROOM_SETTINGS,
  type Player,
  type PlayerAction,
  type RoomSettings,
  type RoomStatus,
  type ServerEvent,
  type TableState,
} from '@poker/protocol';
import { sendEvent } from '@/lib/socket';
import { clearSessionToken, saveSessionToken } from '@/lib/session';

export interface ChatMessage {
  id: string;
  playerId: string;
  playerName: string;
  text: string;
  sentAt: number;
}

type ResolveCreate = (pin: string | null) => void;
type ResolveJoin = (ok: boolean) => void;

let resolveCreate: ResolveCreate | null = null;
let resolveJoin: ResolveJoin | null = null;

function settlePending(pin: string | null, joined: boolean): void {
  if (resolveCreate) {
    resolveCreate(pin);
    resolveCreate = null;
  }
  if (resolveJoin) {
    resolveJoin(joined);
    resolveJoin = null;
  }
}

interface RoomStore {
  connected: boolean;
  pending: boolean;
  error: string | null;
  errorCode: string | null;
  pin: string | null;
  selfId: string | null;
  sessionToken: string | null;
  isHost: boolean;
  status: RoomStatus;
  settings: RoomSettings;
  players: Player[];
  chat: ChatMessage[];
  table: TableState | null;
  createRoom: (name: string, settings?: Partial<RoomSettings>) => Promise<string | null>;
  joinRoom: (pin: string, name: string) => Promise<boolean>;
  leaveRoom: () => void;
  kickPlayer: (targetId: string) => void;
  startGame: () => void;
  restartGame: () => void;
  rebuy: () => void;
  playerAction: (action: PlayerAction, amount?: number) => void;
  resumeSession: () => void;
  sendChat: (text: string) => void;
  clearError: () => void;
  setConnected: (connected: boolean) => void;
  setSessionToken: (token: string | null) => void;
  handleServerEvent: (event: ServerEvent) => void;
}

const initialState = {
  connected: false,
  pending: false,
  error: null as string | null,
  errorCode: null as string | null,
  pin: null as string | null,
  selfId: null as string | null,
  sessionToken: null as string | null,
  isHost: false,
  status: 'lobby' as RoomStatus,
  settings: DEFAULT_ROOM_SETTINGS,
  players: [] as Player[],
  chat: [] as ChatMessage[],
  table: null as TableState | null,
};

export const useRoomStore = create<RoomStore>((set, get) => ({
  ...initialState,
  createRoom: (name, settings) => {
    set({ pending: true, error: null, errorCode: null });
    return new Promise<string | null>((resolve) => {
      resolveCreate = resolve;
      sendEvent({ type: 'create_room', name, settings });
    });
  },
  joinRoom: (pin, name) => {
    set({ pending: true, error: null, errorCode: null });
    return new Promise<boolean>((resolve) => {
      resolveJoin = resolve;
      sendEvent({ type: 'join_room', pin, name });
    });
  },
  leaveRoom: () => {
    if (get().pin) sendEvent({ type: 'leave_room' });
    settlePending(null, false);
    void clearSessionToken();
    set({ ...initialState });
  },
  kickPlayer: (targetId) => {
    sendEvent({ type: 'kick_player', targetId });
  },
  startGame: () => {
    sendEvent({ type: 'start_game' });
  },
  restartGame: () => {
    sendEvent({ type: 'restart_game' });
  },
  rebuy: () => {
    sendEvent({ type: 'rebuy' });
  },
  playerAction: (action, amount) => {
    sendEvent({ type: 'player_action', action, amount });
  },
  resumeSession: () => {
    const token = get().sessionToken;
    if (token) sendEvent({ type: 'resume_session', token });
  },
  sendChat: (text) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    sendEvent({ type: 'chat_send', text: trimmed });
  },
  clearError: () => set({ error: null, errorCode: null }),
  setConnected: (connected) => set({ connected }),
  setSessionToken: (token) => set({ sessionToken: token }),
  handleServerEvent: (event) => {
    switch (event.type) {
      case 'room_state': {
        const alreadyInRoom = get().pin === event.room.pin;
        set({
          pin: event.room.pin,
          selfId: event.selfId,
          sessionToken: event.sessionToken,
          isHost: event.room.hostId === event.selfId,
          status: event.room.status,
          settings: event.room.settings,
          players: event.room.players,
          pending: false,
          error: null,
          errorCode: null,
          chat: alreadyInRoom ? get().chat : [],
          table: event.room.status === 'in_game' ? get().table : null,
        });
        void saveSessionToken(event.sessionToken);
        settlePending(event.room.pin, true);
        break;
      }
      case 'table_state': {
        const self = event.table.players.find((player) => player.id === event.table.selfId);
        set({
          pin: event.table.pin,
          selfId: event.table.selfId,
          status: 'in_game',
          isHost: self?.isHost ?? get().isHost,
          table: event.table,
          pending: false,
          error: null,
          errorCode: null,
        });
        break;
      }
      case 'chat_message': {
        const message: ChatMessage = {
          id: `${event.sentAt}-${event.playerId}`,
          playerId: event.playerId,
          playerName: event.playerName,
          text: event.text,
          sentAt: event.sentAt,
        };
        set({ chat: [...get().chat, message].slice(-100) });
        break;
      }
      case 'error': {
        settlePending(null, false);
        const sessionLost = event.code === 'session_not_found' || event.code === 'kicked';
        set({
          pending: false,
          error: event.message,
          errorCode: event.code,
          ...(sessionLost
            ? {
                sessionToken: null,
                pin: null,
                selfId: null,
                isHost: false,
                players: [],
                table: null,
              }
            : {}),
        });
        if (sessionLost) void clearSessionToken();
        break;
      }
    }
  },
}));
