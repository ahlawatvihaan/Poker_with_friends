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
declare const __DEV__: boolean;

const SERVER_PORT = 3001;

function normaliseServerUrl(raw: string): string {
  const url = raw.trim().replace(/\/+$/, '');
  if (!/^https?:\/\//i.test(url)) {
    throw new Error('EXPO_PUBLIC_SERVER_URL must be an http(s) URL.');
  }
  if (!__DEV__ && !url.startsWith('https://')) {
    throw new Error('EXPO_PUBLIC_SERVER_URL must use https:// in production builds.');
  }
  return url;
}

function resolveServerUrl(): string {
  const explicit = process.env.EXPO_PUBLIC_SERVER_URL;
  if (explicit) return normaliseServerUrl(explicit);

  if (!__DEV__) {
    throw new Error(
      'EXPO_PUBLIC_SERVER_URL is required for production builds. Set it to the deployed https:// game server.',
    );
  }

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
