/*
# Fix posts/comments → profiles relationship for PostgREST

## Root cause
posts.author_id and comments.author_id had FKs to auth.users(id), not to
public.profiles(id). PostgREST cannot infer a join across schemas (auth.users is
not API-exposed), so `.select('*, profiles!...')` returned
"Could not find a relationship between 'posts' and 'profiles'".

## Fix
Add direct FKs from posts.author_id -> profiles.id and
comments.author_id -> profiles.id (both ON DELETE CASCADE, matching the existing
auth.users FKs). profiles.id already references auth.users(id), so data
integrity is maintained.

These constraints are added with NOT VALID then validated, to avoid a full
table rewrite. No data is dropped or changed.
*/

-- posts -> profiles
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'posts_author_id_profiles_fkey'
      AND conrelid = 'public.posts'::regclass
  ) THEN
    ALTER TABLE public.posts
      ADD CONSTRAINT posts_author_id_profiles_fkey
      FOREIGN KEY (author_id) REFERENCES public.profiles(id) ON DELETE CASCADE NOT VALID;
    ALTER TABLE public.posts VALIDATE CONSTRAINT posts_author_id_profiles_fkey;
  END IF;
END $$;

-- comments -> profiles
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'comments_author_id_profiles_fkey'
      AND conrelid = 'public.comments'::regclass
  ) THEN
    ALTER TABLE public.comments
      ADD CONSTRAINT comments_author_id_profiles_fkey
      FOREIGN KEY (author_id) REFERENCES public.profiles(id) ON DELETE CASCADE NOT VALID;
    ALTER TABLE public.comments VALIDATE CONSTRAINT comments_author_id_profiles_fkey;
  END IF;
END $$;

-- Refresh PostgREST schema cache so it picks up the new relationships.
NOTIFY pgrst, 'reload schema';
