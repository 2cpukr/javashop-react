import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

/** The app sign-in's tokens: the only thing the app keeps on the phone (in its secure store). */
export type Tokens = { accessToken: string; refreshToken: string };

const KEY = 'javashop.tokens';
let memory: Tokens | null = null;

// The web preview has no secure store: tokens stay in memory until the page is closed.
const stored = Platform.OS !== 'web';

export async function loadTokens(): Promise<Tokens | null> {
  if (memory || !stored) {
    return memory;
  }
  const saved = await SecureStore.getItemAsync(KEY);
  memory = saved ? (JSON.parse(saved) as Tokens) : null;
  return memory;
}

export async function saveTokens(tokens: Tokens | null): Promise<void> {
  memory = tokens;
  if (!stored) {
    return;
  }
  if (tokens) {
    await SecureStore.setItemAsync(KEY, JSON.stringify(tokens));
  } else {
    await SecureStore.deleteItemAsync(KEY);
  }
}
