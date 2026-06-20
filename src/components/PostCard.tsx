import { Clock } from 'lucide-react';
import type { Post } from '../lib/supabase';
import { useRouter } from '../lib/router';
import { formatDate, readingTime } from '../lib/format';
import { Avatar } from './ui';

export function PostCard({ post }: { post: Post }) {
  const { navigate } = useRouter();
  const authorName = post.profiles?.display_name || post.profiles?.email?.split('@')[0] || 'Anonymous';

  return (
    <article
      onClick={() => navigate({ name: 'post', slug: post.slug })}
      className="group cursor-pointer animate-fade-in-up"
    >
      {post.cover_url && (
        <div className="aspect-[16/9] overflow-hidden rounded-2xl bg-stone-100 mb-5">
          <img src={post.cover_url} alt={post.title} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
        </div>
      )}
      <div className="flex items-center gap-3 mb-3">
        <Avatar name={post.profiles?.display_name ?? null} email={post.profiles?.email ?? null} size="sm" />
        <div className="flex items-center gap-2 text-sm text-stone-500">
          <span className="font-medium text-stone-700">{authorName}</span>
          <span className="text-stone-300">·</span>
          <span>{formatDate(post.created_at)}</span>
        </div>
      </div>
      <h2 className="font-display text-2xl sm:text-3xl font-semibold text-stone-900 leading-tight group-hover:text-stone-700 transition-colors">
        {post.title}
      </h2>
      {post.excerpt && <p className="mt-2 text-stone-600 leading-relaxed line-clamp-2">{post.excerpt}</p>}
      <div className="mt-4 flex items-center gap-1.5 text-xs text-stone-400">
        <Clock className="h-3.5 w-3.5" />
        {readingTime(post.content)} min read
      </div>
    </article>
  );
}


