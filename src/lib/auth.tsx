import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase, type Profile, type Role } from './supabase';

// Emails in this list are granted the admin role on first profile creation.
const ADMIN_EMAILS: string[] = ['admin@store.local'];

interface AuthState {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  role: Role | null;
  loading: boolean;
}

interface AuthContextValue extends AuthState {
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUp: (email: string, password: string, fullName?: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

async function ensureProfile(user: User): Promise<Profile> {
  const { data: existing } = await supabase
    .from('profiles')
    .select('id, email, role, full_name')
    .eq('id', user.id)
    .maybeSingle();

  if (existing) return existing as Profile;

  const role: Role = ADMIN_EMAILS.includes(user.email ?? '') ? 'admin' : 'user';
  const row = {
    id: user.id,
    email: user.email ?? '',
    role,
    full_name: (user.user_metadata?.full_name as string) ?? null,
  };
  const { data, error } = await supabase
    .from('profiles')
    .insert(row)
    .select('id, email, role, full_name')
    .maybeSingle();

  if (error || !data) {
    // Race: another concurrent insert may have won. Re-read.
    const { data: retry } = await supabase
      .from('profiles')
      .select('id, email, role, full_name')
      .eq('id', user.id)
      .maybeSingle();
    if (retry) return retry as Profile;
    throw new Error(error?.message ?? 'Could not create profile');
  }
  return data as Profile;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AuthState>({
    session: null,
    user: null,
    profile: null,
    role: null,
    loading: true,
  });

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      const session = data.session;
      if (session?.user) {
        (async () => {
          try {
            const profile = await ensureProfile(session.user);
            setState({
              session,
              user: session.user,
              profile,
              role: profile.role,
              loading: false,
            });
          } catch {
            setState({
              session,
              user: session.user,
              profile: null,
              role: null,
              loading: false,
            });
          }
        })();
      } else {
        setState({ session: null, user: null, profile: null, role: null, loading: false });
      }
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      (async () => {
        if (session?.user) {
          try {
            const profile = await ensureProfile(session.user);
            setState({
              session,
              user: session.user,
              profile,
              role: profile.role,
              loading: false,
            });
          } catch {
            setState({
              session,
              user: session.user,
              profile: null,
              role: null,
              loading: false,
            });
          }
        } else {
          setState({ session: null, user: null, profile: null, role: null, loading: false });
        }
      })();
    });

    return () => sub.subscription.unsubscribe();
  }, []);

  const value = useMemo<AuthContextValue>(() => ({
    ...state,
    async signIn(email, password) {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      return { error: error ? error.message : null };
    },
    async signUp(email, password, fullName) {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: fullName ?? '' } },
      });
      if (error) return { error: error.message };
      if (data.user) {
        try {
          await ensureProfile(data.user);
        } catch {
          // Profile will be recreated on next session load.
        }
      }
      return { error: null };
    },
    async signOut() {
      await supabase.auth.signOut();
    },
    async refreshProfile() {
      if (!state.user) return;
      const profile = await ensureProfile(state.user);
      setState((s) => ({ ...s, profile, role: profile.role }));
    },
  }), [state]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
