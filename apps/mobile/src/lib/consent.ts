import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const CONSENT_KEY = 'poker.termsAccepted.v1';

function webStorage(): Storage | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  return window.localStorage;
}

export async function loadConsent(): Promise<boolean> {
  const storage = webStorage();
  if (storage) return storage.getItem(CONSENT_KEY) === 'true';

  try {
    return (await SecureStore.getItemAsync(CONSENT_KEY)) === 'true';
  } catch {
    return false;
  }
}

export async function saveConsent(): Promise<void> {
  const storage = webStorage();
  if (storage) {
    storage.setItem(CONSENT_KEY, 'true');
    return;
  }

  try {
    await SecureStore.setItemAsync(CONSENT_KEY, 'true');
  } catch {
    // Consent still applies for this session if persistence is unavailable.
  }
}
