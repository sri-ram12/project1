import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase env vars (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY).');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

export type Role = 'admin' | 'user';

export interface Profile {
  id: string;
  email: string;
  role: Role;
  full_name: string | null;
  display_name: string | null;
  bio: string | null;
  avatar_url: string | null;
}

export interface Post {
  id: number;
  author_id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  cover_url: string | null;
  published: boolean;
  created_at: string;
  updated_at: string;
  profiles?: Pick<Profile, 'id' | 'display_name' | 'email' | 'avatar_url'>;
}

export interface Comment {
  id: number;
  post_id: number;
  author_id: string;
  body: string;
  created_at: string;
  profiles?: Pick<Profile, 'id' | 'display_name' | 'email' | 'avatar_url'>;
}
