import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase, type Profile, type Role } from './supabase';

interface AuthState {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  role: Role | null;
  loading: boolean;
}

interface AuthContextValue extends AuthState {
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUp: (email: string, password: string, name?: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

async function ensureProfile(user: User): Promise<Profile> {
  const cols = 'id, email, role, full_name, display_name, bio, avatar_url';
  const { data: existing } = await supabase
    .from('profiles')
    .select(cols)
    .eq('id', user.id)
    .maybeSingle();

  if (existing) return existing as Profile;

  const name = (user.user_metadata?.full_name as string) ?? (user.user_metadata?.name as string) ?? '';
  const row = {
    id: user.id,
    email: user.email ?? '',
    role: 'user' as Role,
    full_name: name || null,
    display_name: name || user.email?.split('@')[0] || null,
  };
  const { data, error } = await supabase
    .from('profiles')
    .insert(row)
    .select(cols)
    .maybeSingle();

  if (error || !data) {
    const { data: retry } = await supabase
      .from('profiles')
      .select(cols)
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
            setState({ session, user: session.user, profile, role: profile.role, loading: false });
          } catch {
            setState({ session, user: session.user, profile: null, role: null, loading: false });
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
            setState({ session, user: session.user, profile, role: profile.role, loading: false });
          } catch {
            setState({ session, user: session.user, profile: null, role: null, loading: false });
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
    async signUp(email, password, name) {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: name ?? '' } },
      });
      if (error) return { error: error.message };
      if (data.user) {
        try { await ensureProfile(data.user); } catch { /* recreated on session */ }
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
