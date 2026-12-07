import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const SESSION_KEY = 'poker.sessionToken';

function webStorage(): Storage | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  return window.localStorage;
}

export async function loadSessionToken(): Promise<string | null> {
  const storage = webStorage();
  if (storage) return storage.getItem(SESSION_KEY);

  try {
    return await SecureStore.getItemAsync(SESSION_KEY);
  } catch {
    return null;
  }
}

export async function saveSessionToken(token: string): Promise<void> {
  const storage = webStorage();
  if (storage) {
    storage.setItem(SESSION_KEY, token);
    return;
  }

  try {
    await SecureStore.setItemAsync(SESSION_KEY, token);
  } catch {
    // Session persistence is best-effort; the in-memory token still works.
  }
}

export async function clearSessionToken(): Promise<void> {
  const storage = webStorage();
  if (storage) {
    storage.removeItem(SESSION_KEY);
    return;
  }

  try {
    await SecureStore.deleteItemAsync(SESSION_KEY);
  } catch {
    // Nothing to do if the value is already gone.
  }
}
