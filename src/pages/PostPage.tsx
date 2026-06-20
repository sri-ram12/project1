import { useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, Clock, Trash2, MessageCircle, Send, Lock } from 'lucide-react';
import { supabase, type Post, type Comment } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import { useRouter } from '../lib/router';
import { formatDate, readingTime } from '../lib/format';
import { Avatar, EmptyState, ErrorState, LoadingScreen, Spinner } from '../components/ui';

export function PostPage({ slug }: { slug: string }) {
  const { user } = useAuth();
  const { navigate } = useRouter();
  const [post, setPost] = useState<Post | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [body, setBody] = useState('');
  const [posting, setPosting] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('posts')
      .select('*, profiles!posts_author_id_profiles_fkey(id, display_name, email, avatar_url)')
      .eq('slug', slug)
      .maybeSingle();
    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }
    setPost((data as Post) ?? null);
    setLoading(false);

    if (data) {
      const { data: cmts } = await supabase
        .from('comments')
        .select('*, profiles!comments_author_id_profiles_fkey(id, display_name, email, avatar_url)')
        .eq('post_id', data.id)
        .order('created_at', { ascending: true });
      setComments((cmts ?? []) as Comment[]);
    }
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [slug]);

  const submitComment = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !post || !body.trim()) return;
    setPosting(true);
    const { data, error } = await supabase
      .from('comments')
      .insert({ post_id: post.id, author_id: user.id, body: body.trim() })
      .select('*, profiles!comments_author_id_profiles_fkey(id, display_name, email, avatar_url)')
      .single();
    setPosting(false);
    if (error) return;
    setComments((c) => [...c, data as Comment]);
    setBody('');
  };

  const deleteComment = async (id: number) => {
    setDeletingId(id);
    const { error } = await supabase.from('comments').delete().eq('id', id);
    setDeletingId(null);
    if (error) return;
    setComments((c) => c.filter((x) => x.id !== id));
  };

  if (loading) return <LoadingScreen label="Loading story…" />;
  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!post) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20">
        <EmptyState title="Story not found" description="This post may have been removed or never existed." action={<button onClick={() => navigate({ name: 'home' })} className="btn-primary">Back home</button>} />
      </div>
    );
  }

  const isAuthor = user?.id === post.author_id;
  const authorName = post.profiles?.display_name || post.profiles?.email?.split('@')[0] || 'Anonymous';

  return (
    <article className="pb-8">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 pt-6">
        <button onClick={() => navigate({ name: 'home' })} className="inline-flex items-center gap-2 text-sm text-stone-500 hover:text-stone-900 transition-colors mb-8">
          <ArrowLeft className="h-4 w-4" /> Back
        </button>
      </div>

      <header className="mx-auto max-w-2xl px-4 sm:px-6 animate-fade-in-up">
        <div className="flex items-center gap-3 mb-5">
          <Avatar name={post.profiles?.display_name ?? null} email={post.profiles?.email ?? null} size="md" />
          <div className="text-sm">
            <p className="font-medium text-stone-800">{authorName}</p>
            <p className="text-stone-500 flex items-center gap-2">
              {formatDate(post.created_at)}
              <span className="text-stone-300">·</span>
              <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {readingTime(post.content)} min</span>
            </p>
          </div>
        </div>

        <h1 className="font-display text-3xl sm:text-5xl font-semibold leading-[1.1] text-stone-900">{post.title}</h1>
        {post.excerpt && <p className="mt-4 text-lg text-stone-600 leading-relaxed">{post.excerpt}</p>}

        {isAuthor && (
          <div className="mt-5 flex items-center gap-2">
            <button onClick={() => navigate({ name: 'editor-edit', id: post.id })} className="btn-secondary !py-2">Edit</button>
            {!post.published && <span className="badge bg-amber-50 text-amber-700"><Lock className="h-3 w-3 mr-1" /> Draft</span>}
          </div>
        )}
      </header>

      {post.cover_url && (
        <div className="mx-auto max-w-3xl px-4 sm:px-6 mt-8">
          <div className="aspect-[16/9] overflow-hidden rounded-2xl bg-stone-100">
            <img src={post.cover_url} alt={post.title} className="h-full w-full object-cover" />
          </div>
        </div>
      )}

      <div className="mx-auto max-w-2xl px-4 sm:px-6 mt-8">
        <div className="prose-blog">
          {post.content.split('\n').map((para, i) =>
            para.trim() ? <p key={i}>{para}</p> : <br key={i} />,
          )}
        </div>
      </div>

      <section className="mx-auto max-w-2xl px-4 sm:px-6 mt-14">
        <div className="border-t border-stone-200 pt-8">
          <div className="flex items-center gap-2 mb-6">
            <MessageCircle className="h-5 w-5 text-stone-400" />
            <h2 className="font-display text-lg font-semibold text-stone-900">
              Comments <span className="text-stone-400 font-normal">({comments.length})</span>
            </h2>
          </div>

          {user ? (
            <form onSubmit={submitComment} className="mb-8">
              <div className="flex gap-3">
                <Avatar name={null} email={user.email ?? null} size="md" />
                <div className="flex-1">
                  <textarea
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    rows={3}
                    placeholder="Share your thoughts…"
                    className="input resize-none"
                  />
                  <div className="mt-2 flex justify-end">
                    <button type="submit" disabled={posting || !body.trim()} className="btn-primary !py-2 px-4">
                      {posting ? <Spinner className="h-4 w-4" /> : <Send className="h-4 w-4" />}
                      Comment
                    </button>
                  </div>
                </div>
              </div>
            </form>
          ) : (
            <div className="mb-8 rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 text-sm text-stone-600 flex items-center justify-between gap-3">
              <span>Sign in to join the conversation.</span>
              <button onClick={() => navigate({ name: 'login' })} className="btn-secondary !py-1.5 !px-3">Sign in</button>
            </div>
          )}

          <ul className="space-y-5">
            {comments.map((c) => {
              const name = c.profiles?.display_name || c.profiles?.email?.split('@')[0] || 'Anonymous';
              const canDelete = user && (user.id === c.author_id || user.id === post.author_id);
              return (
                <li key={c.id} className="flex gap-3 animate-fade-in">
                  <Avatar name={c.profiles?.display_name ?? null} email={c.profiles?.email ?? null} size="md" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm font-medium text-stone-800">{name}</span>
                      <span className="text-xs text-stone-400">{formatDate(c.created_at)}</span>
                    </div>
                    <p className="text-sm text-stone-700 leading-relaxed whitespace-pre-line">{c.body}</p>
                  </div>
                  {canDelete && (
                    <button
                      onClick={() => deleteComment(c.id)}
                      disabled={deletingId === c.id}
                      className="shrink-0 grid place-items-center h-7 w-7 rounded-lg text-stone-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                      aria-label="Delete comment"
                    >
                      {deletingId === c.id ? <Spinner className="h-3.5 w-3.5" /> : <Trash2 className="h-3.5 w-3.5" />}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
          {!user && comments.length === 0 && (
            <p className="text-sm text-stone-400 text-center py-6">No comments yet.</p>
          )}
        </div>
      </section>
    </article>
  );
}

