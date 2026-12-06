import Constants from 'expo-constants';
import { io, type Socket } from 'socket.io-client';
import {
  CLIENT_EVENT,
  SERVER_EVENT,
  ServerEventSchema,
  type ClientEvent,
  type ServerEvent,
} from '@poker/protocol';

declare const process: { env: { EXPO_PUBLIC_SERVER_URL?: string } };

const SERVER_PORT = 3001;

function resolveServerUrl(): string {
  const explicit = process.env.EXPO_PUBLIC_SERVER_URL;
  if (explicit) return explicit;

  const hostUri = Constants.expoConfig?.hostUri;
  const host = hostUri?.split(':')[0];
  if (host) return `http://${host}:${SERVER_PORT}`;

  return `http://localhost:${SERVER_PORT}`;
}

export const SERVER_URL = resolveServerUrl();

export const socket: Socket = io(SERVER_URL, {
  autoConnect: false,
  reconnection: true,
  reconnectionAttempts: Infinity,
});

export function sendEvent(event: ClientEvent): void {
  socket.emit(CLIENT_EVENT, event);
}

export function subscribeToServerEvents(handler: (event: ServerEvent) => void): () => void {
  const listener = (raw: unknown) => {
    const parsed = ServerEventSchema.safeParse(raw);
    if (parsed.success) handler(parsed.data);
  };

  socket.on(SERVER_EVENT, listener);
  return () => {
    socket.off(SERVER_EVENT, listener);
  };
}
