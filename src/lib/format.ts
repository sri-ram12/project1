import { supabase } from './supabase';

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export async function uniqueSlug(base: string, ignoreId?: number): Promise<string> {
  const slug = slugify(base) || `post-${Date.now()}`;
  let candidate = slug;
  let n = 1;
  while (true) {
    let query = supabase.from('posts').select('id').eq('slug', candidate);
    if (ignoreId) query = query.neq('id', ignoreId);
    const { data } = await query.maybeSingle();
    if (!data) return candidate;
    n += 1;
    candidate = `${slug}-${n}`;
  }
}

const READING_WPM = 200;

export function readingTime(content: string): number {
  const words = content.trim().split(/\s+/).length;
  return Math.max(1, Math.round(words / READING_WPM));
}

export function excerptFrom(content: string, max = 160): string {
  const plain = content.replace(/[#*`>\-_~]/g, ' ').replace(/\s+/g, ' ').trim();
  return plain.length > max ? plain.slice(0, max).trimEnd() + '…' : plain;
}

export function formatDate(value: string): string {
  try {
    return new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'short', day: 'numeric' }).format(new Date(value));
  } catch {
    return value;
  }
}

export function formatDateTime(value: string): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
    }).format(new Date(value));
  } catch {
    return value;
  }
}
