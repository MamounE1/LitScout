import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User as FirebaseUser,
} from 'firebase/auth';
import { FirebaseError } from 'firebase/app';
import { auth } from '../lib/firebase';

export interface User {
  id: string;
  name: string;
  email: string;
  created_at: string;
}

interface AuthContextValue {
  user: User | null;
  login: (email: string, password: string) => Promise<User>;
  register: (name: string, email: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
  loading: boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function toUser(fbUser: FirebaseUser, nameOverride?: string): User {
  return {
    id: fbUser.uid,
    name: nameOverride ?? fbUser.displayName ?? fbUser.email?.split('@')[0] ?? 'Reader',
    email: fbUser.email ?? '',
    created_at: fbUser.metadata.creationTime ?? new Date().toISOString(),
  };
}

const ERROR_MESSAGES: Record<string, string> = {
  'auth/invalid-credential': 'Incorrect email or password',
  'auth/invalid-email': 'Please enter a valid email address',
  'auth/user-disabled': 'This account has been disabled',
  'auth/email-already-in-use': 'An account with this email already exists',
  'auth/weak-password': 'Password must be at least 6 characters',
  'auth/too-many-requests': 'Too many attempts. Please try again later',
  'auth/network-request-failed': 'Network error. Check your connection',
};

function toError(err: unknown, fallback: string): Error {
  if (err instanceof FirebaseError) {
    return new Error(ERROR_MESSAGES[err.code] ?? fallback);
  }
  return err instanceof Error ? err : new Error(fallback);
}

function requireAuth() {
  if (!auth) throw new Error('Accounts are not available right now');
  return auth;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(Boolean(auth));

  useEffect(() => {
    if (!auth) return;
    return onAuthStateChanged(auth, (fbUser) => {
      // Keep a name set by register() if the profile update hasn't propagated yet.
      setUser((prev) => (fbUser ? toUser(fbUser, prev?.id === fbUser.uid ? prev.name : undefined) : null));
      setLoading(false);
    });
  }, []);

  async function login(email: string, password: string): Promise<User> {
    try {
      const { user: fbUser } = await signInWithEmailAndPassword(requireAuth(), email, password);
      const u = toUser(fbUser);
      setUser(u);
      return u;
    } catch (err) {
      throw toError(err, 'Login failed');
    }
  }

  async function register(name: string, email: string, password: string): Promise<User> {
    try {
      const { user: fbUser } = await createUserWithEmailAndPassword(requireAuth(), email, password);
      await updateProfile(fbUser, { displayName: name });
      const u = toUser(fbUser, name);
      setUser(u);
      return u;
    } catch (err) {
      throw toError(err, 'Registration failed');
    }
  }

  async function logout() {
    if (auth) await signOut(auth);
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, login, register, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
