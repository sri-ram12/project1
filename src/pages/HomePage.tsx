import { useEffect, useState } from 'react';
import { PenLine, Search } from 'lucide-react';
import { supabase, type Post } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import { useRouter } from '../lib/router';
import { PostCard } from '../components/PostCard';
import { EmptyState, ErrorState, LoadingScreen } from '../components/ui';

export function HomePage() {
  const { user } = useAuth();
  const { navigate } = useRouter();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('posts')
      .select('*, profiles!posts_author_id_profiles_fkey(id, display_name, email, avatar_url)')
      .eq('published', true)
      .order('created_at', { ascending: false });
    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }
    setPosts((data ?? []) as Post[]);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const filtered = posts.filter((p) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return p.title.toLowerCase().includes(q) || (p.excerpt ?? '').toLowerCase().includes(q);
  });

  return (
    <div>
      <section className="border-b border-stone-200 bg-gradient-to-b from-stone-100 to-stone-50">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 py-14 sm:py-20 animate-fade-in-up">
          <span className="badge bg-white text-stone-600 border border-stone-200 shadow-sm">A quiet corner of the internet</span>
          <h1 className="mt-4 font-display text-4xl sm:text-5xl font-semibold tracking-tight text-stone-900">
            Stories, essays, and ideas worth your time.
          </h1>
          <p className="mt-4 text-lg text-stone-600 max-w-xl">
            Inkwell is a small blogging platform for thoughtful writing. Read, write, and join the conversation.
          </p>
          {!user && (
            <div className="mt-7 flex gap-2.5">
              <button onClick={() => navigate({ name: 'signup' })} className="btn-primary h-11 px-5">Start writing</button>
              <button onClick={() => navigate({ name: 'login' })} className="btn-secondary h-11 px-5">Sign in</button>
            </div>
          )}
        </div>
      </section>

      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-10">
        <div className="flex items-center justify-between gap-4 mb-8">
          <h2 className="font-display text-xl font-semibold text-stone-900">Latest</h2>
          <div className="relative w-full max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search stories…" className="input pl-9 !py-2" />
          </div>
        </div>

        {loading ? (
          <LoadingScreen label="Loading stories…" />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<PenLine className="h-6 w-6" />}
            title={query ? 'No matches' : 'No stories yet'}
            description={query ? `Nothing matches "${query}".` : 'Be the first to publish something.'}
            action={user ? <button onClick={() => navigate({ name: 'editor' })} className="btn-primary">Write a post</button> : undefined}
          />
        ) : (
          <div className="space-y-10">
            {filtered.map((p) => <PostCard key={p.id} post={p} />)}
          </div>
        )}
      </div>
    </div>
  );
}
