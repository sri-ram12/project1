import { useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, Save, Globe, Lock, Trash2 } from 'lucide-react';
import { supabase, type Post } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import { useRouter } from '../lib/router';
import { uniqueSlug, excerptFrom } from '../lib/format';
import { Spinner, ErrorState, LoadingScreen } from '../components/ui';

interface Props {
  editId?: number;
}

export function EditorPage({ editId }: Props) {
  const { user } = useAuth();
  const { navigate } = useRouter();
  const isEdit = !!editId;

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [coverUrl, setCoverUrl] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [published, setPublished] = useState(false);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [existingSlug, setExistingSlug] = useState<string | null>(null);

  useEffect(() => {
    if (!editId) return;
    let active = true;
    (async () => {
      const { data, error } = await supabase
        .from('posts')
        .select('*')
        .eq('id', editId)
        .maybeSingle();
      if (!active) return;
      if (error) { setError(error.message); setLoading(false); return; }
      if (!data) { setError('Post not found.'); setLoading(false); return; }
      const p = data as Post;
      if (user && p.author_id !== user.id) { setError('You can only edit your own posts.'); setLoading(false); return; }
      setTitle(p.title);
      setContent(p.content);
      setCoverUrl(p.cover_url ?? '');
      setExcerpt(p.excerpt ?? '');
      setPublished(p.published);
      setExistingSlug(p.slug);
      setLoading(false);
    })();
    return () => { active = false; };
  }, [editId, user?.id]);

  const save = async (e: FormEvent, publish?: boolean) => {
    e.preventDefault();
    if (!user) return;
    setError(null);
    if (!title.trim()) { setError('A title is required.'); return; }
    if (!content.trim()) { setError('Your post needs some content.'); return; }

    setSaving(true);
    const wantPublish = publish ?? published;
    const finalExcerpt = excerpt.trim() || excerptFrom(content);

    const slug = isEdit
      ? existingSlug ?? await uniqueSlug(title, editId)
      : await uniqueSlug(title);

    const payload = {
      author_id: user.id,
      title: title.trim(),
      slug,
      excerpt: finalExcerpt,
      content: content.trim(),
      cover_url: coverUrl.trim() || null,
      published: wantPublish,
    };

    const result = isEdit
      ? await supabase.from('posts').update(payload).eq('id', editId).select().single()
      : await supabase.from('posts').insert(payload).select().single();

    setSaving(false);
    if (result.error) { setError(result.error.message); return; }
    const saved = result.data as Post;
    navigate({ name: 'post', slug: saved.slug });
  };

  const remove = async () => {
    if (!editId) return;
    setSaving(true);
    const { error } = await supabase.from('posts').delete().eq('id', editId);
    setSaving(false);
    if (error) { setError(error.message); return; }
    navigate({ name: 'my-posts' });
  };

  if (loading) return <LoadingScreen label="Loading editor…" />;
  if (!user) {
    return <div className="mx-auto max-w-2xl px-4 py-20"><ErrorState message="Sign in to write a post." /></div>;
  }
  if (error && isEdit && !title) {
    return <div className="mx-auto max-w-2xl px-4 py-20"><ErrorState message={error} /></div>;
  }

  return (
    <div className="mx-auto max-w-2xl px-4 sm:px-6 py-8">
      <button onClick={() => navigate(isEdit && existingSlug ? { name: 'post', slug: existingSlug } : { name: 'home' })} className="inline-flex items-center gap-2 text-sm text-stone-500 hover:text-stone-900 transition-colors mb-6">
        <ArrowLeft className="h-4 w-4" /> {isEdit ? (existingSlug ?? 'Back') : 'Cancel'}
      </button>

      <h1 className="font-display text-2xl sm:text-3xl font-semibold text-stone-900 mb-6">
        {isEdit ? 'Edit story' : 'Write a story'}
      </h1>

      <form onSubmit={(e) => save(e, false)} className="space-y-5">
        <div>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Title"
            className="w-full bg-transparent text-3xl sm:text-4xl font-display font-semibold text-stone-900 placeholder:text-stone-300 focus:outline-none border-0 px-0"
          />
        </div>

        <input
          value={coverUrl}
          onChange={(e) => setCoverUrl(e.target.value)}
          placeholder="Cover image URL (optional)"
          className="input"
        />

        <div>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Tell your story…"
            rows={18}
            className="w-full bg-transparent text-lg text-stone-800 leading-relaxed placeholder:text-stone-300 focus:outline-none border-0 px-0 resize-none font-sans"
          />
        </div>

        <details className="group">
          <summary className="cursor-pointer text-sm font-medium text-stone-600 hover:text-stone-900 list-none flex items-center gap-1">
            <span className="transition-transform group-open:rotate-90">›</span> Excerpt (optional)
          </summary>
          <textarea
            value={excerpt}
            onChange={(e) => setExcerpt(e.target.value)}
            rows={2}
            placeholder="A short summary shown on the story card."
            className="input mt-2 resize-none"
          />
        </details>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button type="submit" disabled={saving} className="btn-secondary">
            {saving ? <Spinner className="h-4 w-4" /> : <Save className="h-4 w-4" />}
            Save {published ? 'changes' : 'draft'}
          </button>
          <button type="button" onClick={(e) => save(e, true)} disabled={saving} className="btn-primary">
            <Globe className="h-4 w-4" />
            {published ? 'Update & keep published' : 'Publish'}
          </button>
          <span className="text-xs text-stone-400 flex items-center gap-1">
            <Lock className="h-3 w-3" /> Status: {published ? 'Published' : 'Draft'}
          </span>
          {isEdit && (
            <button type="button" onClick={remove} disabled={saving} className="btn-ghost !text-red-600 hover:!bg-red-50 ml-auto">
              <Trash2 className="h-4 w-4" /> Delete
            </button>
          )}
        </div>

        {error && <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2.5">{error}</p>}
      </form>
    </div>
  );
}
