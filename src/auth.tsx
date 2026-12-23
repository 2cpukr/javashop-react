import { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { me, Member, onSignedOut, signIn as apiSignIn, signOut as apiSignOut } from './api/client';

type Auth = {
  member: Member | null;
  ready: boolean;
  signIn: (username: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<Auth>({ member: null, ready: false, signIn: async () => {}, signOut: async () => {} });

/** The signed-in member (javaboard's app sign-in), read once when the app starts. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [member, setMember] = useState<Member | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    onSignedOut(() => setMember(null));
    me().then(setMember).catch(() => setMember(null)).finally(() => setReady(true));
  }, []);
  const value: Auth = {
    member,
    ready,
    signIn: async (username, password) => setMember(await apiSignIn(username, password, deviceName())),
    signOut: async () => {
      await apiSignOut().catch(() => {});
      setMember(null);
    },
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

function deviceName(): string {
  return `쇼핑몰 앱 (${Platform.OS === 'ios' ? 'iOS' : Platform.OS === 'android' ? 'Android' : '웹'})`;
}
