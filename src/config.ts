import Constants from 'expo-constants';
import { checkedServer } from './serverAddress';

/**
 * What differs from site to site lives in app.json alone: the app's name and icon there, and under "extra" the
 * shop's name and the server's address. A release build only talks to an https server.
 */
const extra = (Constants.expoConfig?.extra ?? {}) as { shopName?: string; serverUrl?: string };

export const shopName = extra.shopName ?? '쇼핑몰';
export const serverUrl = checkedServer(extra.serverUrl ?? '', __DEV__);
