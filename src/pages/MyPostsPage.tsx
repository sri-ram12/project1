import { useEffect, useState } from 'react';
import { PenLine, FileText, Globe, Lock, Pencil, Trash2 } from 'lucide-react';
import { supabase, type Post } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import { useRouter } from '../lib/router';
import { formatDate } from '../lib/format';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState, ErrorState, LoadingScreen } from '../components/ui';

export function MyPostsPage() {
  const { user } = useAuth();
  const { navigate } = useRouter();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<Post | null>(null);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    if (!user) { setLoading(false); return; }
    setLoading(true);
    const { data, error } = await supabase
      .from('posts')
      .select('*')
      .eq('author_id', user.id)
      .order('created_at', { ascending: false });
    if (error) { setError(error.message); setLoading(false); return; }
    setPosts((data ?? []) as Post[]);
    setLoading(false);
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [user?.id]);

  const confirmDelete = async () => {
    if (!deleting) return;
    setBusy(true);
    const { error } = await supabase.from('posts').delete().eq('id', deleting.id);
    setBusy(false);
    if (error) { setError(error.message); return; }
    setDeleting(null);
    load();
  };

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20">
        <EmptyState icon={<FileText className="h-6 w-6" />} title="Sign in to manage your posts" description="Your drafts and published stories will appear here." action={<button onClick={() => navigate({ name: 'login' })} className="btn-primary">Sign in</button>} />
      </div>
    );
  }

  if (loading) return <LoadingScreen label="Loading your posts…" />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-stone-900">My posts</h1>
          <p className="text-sm text-stone-500 mt-1">{posts.length} {posts.length === 1 ? 'story' : 'stories'}</p>
        </div>
        <button onClick={() => navigate({ name: 'editor' })} className="btn-primary !py-2 !px-4">
          <PenLine className="h-4 w-4" /> Write
        </button>
      </div>

      {posts.length === 0 ? (
        <EmptyState icon={<PenLine className="h-6 w-6" />} title="No posts yet" description="Write your first story — it only takes a few minutes." action={<button onClick={() => navigate({ name: 'editor' })} className="btn-primary">Write a post</button>} />
      ) : (
        <ul className="divide-y divide-stone-200 border-y border-stone-200">
          {posts.map((p) => (
            <li key={p.id} className="py-4 flex items-center gap-4 group animate-fade-in-up">
              <div className="flex-1 min-w-0">
                <button onClick={() => navigate({ name: 'post', slug: p.slug })} className="font-display text-lg font-semibold text-stone-900 hover:text-stone-700 transition-colors line-clamp-1 text-left">
                  {p.title || 'Untitled'}
                </button>
                {p.excerpt && <p className="text-sm text-stone-500 line-clamp-1 mt-0.5">{p.excerpt}</p>}
                <div className="mt-1.5 flex items-center gap-2 text-xs text-stone-400">
                  <span className={`badge ${p.published ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                    {p.published ? <><Globe className="h-3 w-3 mr-1" />Published</> : <><Lock className="h-3 w-3 mr-1" />Draft</>}
                  </span>
                  <span>{formatDate(p.created_at)}</span>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                <button onClick={() => navigate({ name: 'editor-edit', id: p.id })} className="grid place-items-center h-8 w-8 rounded-lg text-stone-500 hover:bg-stone-100 hover:text-stone-900" aria-label="Edit">
                  <Pencil className="h-4 w-4" />
                </button>
                <button onClick={() => setDeleting(p)} className="grid place-items-center h-8 w-8 rounded-lg text-stone-500 hover:bg-red-50 hover:text-red-600" aria-label="Delete">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={!!deleting}
        title="Delete post"
        message={`Delete "${deleting?.title ?? ''}"? This also removes its comments and cannot be undone.`}
        confirmLabel="Delete"
        busy={busy}
        onConfirm={confirmDelete}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}
