import * as SecureStore from 'expo-secure-store';

const SESSION_KEY = 'poker.sessionToken';

export async function loadSessionToken(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(SESSION_KEY);
  } catch {
    return null;
  }
}

export async function saveSessionToken(token: string): Promise<void> {
  try {
    await SecureStore.setItemAsync(SESSION_KEY, token);
  } catch {
    // Session persistence is best-effort; the in-memory token still works.
  }
}

export async function clearSessionToken(): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(SESSION_KEY);
  } catch {
    // Nothing to do if the value is already gone.
  }
}
