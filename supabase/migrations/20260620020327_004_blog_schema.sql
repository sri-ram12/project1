/*
# Blog Platform Schema: posts, comments

1. Overview
   A blogging platform. Auth via Supabase Auth (`auth.users`). A `profiles`
   table extends auth users with a display name and optional role. Users create,
   edit, delete their own posts and comment on any post. Comments are owned by
   the author and can be deleted by the comment author or the post author.

2. New Tables
   - posts
       * id           bigint PK
       * author_id    uuid NOT NULL DEFAULT auth.uid() FK auth.users(id) ON DELETE CASCADE
       * title        text NOT NULL
       * slug         text UNIQUE NOT NULL
       * excerpt      text
       * content      text NOT NULL
       * cover_url    text
       * published    boolean NOT NULL DEFAULT false
       * created_at   timestamptz DEFAULT now()
       * updated_at   timestamptz DEFAULT now()
   - comments
       * id           bigint PK
       * post_id      bigint NOT NULL FK posts(id) ON DELETE CASCADE
       * author_id    uuid NOT NULL DEFAULT auth.uid() FK auth.users(id) ON DELETE CASCADE
       * body         text NOT NULL
       * created_at   timestamptz DEFAULT now()

   Reuses the existing `profiles` table from the store schema if present;
   otherwise creates it here. Adds `display_name` to profiles for author names.

3. Security (RLS enabled on all new tables; 4 CRUD policies each)
   - posts: published posts are publicly readable (anon+authenticated); drafts
     are only visible to their author. Authors can insert/update/delete their
     own posts.
   - comments: anyone authenticated can read comments; any authenticated user
     can insert their own; author OR post author can delete.

4. Notes
   - slug uniqueness, a slugify helper in app code generates from title.
   - updated_at trigger on posts.
   - DEFAULT auth.uid() on author_id so inserts omit it.
*/

-- ============== PROFILES (idempotent) ==============
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  role text NOT NULL DEFAULT 'user' CHECK (role IN ('admin','user')),
  full_name text,
  display_name text,
  bio text,
  avatar_url text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Add columns idempotently if missing
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns
                 WHERE table_name='profiles' AND column_name='display_name') THEN
    ALTER TABLE profiles ADD COLUMN display_name text;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns
                 WHERE table_name='profiles' AND column_name='bio') THEN
    ALTER TABLE profiles ADD COLUMN bio text;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns
                 WHERE table_name='profiles' AND column_name='avatar_url') THEN
    ALTER TABLE profiles ADD COLUMN avatar_url text;
  END IF;
END $$;

-- Profile self-access + admin read (idempotent drops first)
DROP POLICY IF EXISTS "profiles_select_own_or_admin" ON profiles;
CREATE POLICY "profiles_select_own_or_admin" ON profiles FOR SELECT
  TO authenticated USING (
    auth.uid() = id
    OR EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role = 'admin')
  );

DROP POLICY IF EXISTS "profiles_select_public" ON profiles;
CREATE POLICY "profiles_select_public" ON profiles FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "profiles_insert_own" ON profiles;
CREATE POLICY "profiles_insert_own" ON profiles FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_update_own" ON profiles;
CREATE POLICY "profiles_update_own" ON profiles FOR UPDATE
  TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_delete_own" ON profiles;
CREATE POLICY "profiles_delete_own" ON profiles FOR DELETE
  TO authenticated USING (auth.uid() = id);

-- ============== POSTS ==============
CREATE TABLE IF NOT EXISTS posts (
  id bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  author_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  slug text UNIQUE NOT NULL,
  excerpt text,
  content text NOT NULL,
  cover_url text,
  published boolean NOT NULL DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE posts ENABLE ROW LEVEL SECURITY;

-- Public reads published posts; authors read their own drafts; admins read all.
DROP POLICY IF EXISTS "posts_select_visible" ON posts;
CREATE POLICY "posts_select_visible" ON posts FOR SELECT
  TO anon, authenticated USING (
    published = true
    OR author_id = auth.uid()
    OR EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.role = 'admin')
  );

DROP POLICY IF EXISTS "posts_insert_own" ON posts;
CREATE POLICY "posts_insert_own" ON posts FOR INSERT
  TO authenticated WITH CHECK (author_id = auth.uid());

DROP POLICY IF EXISTS "posts_update_own" ON posts;
CREATE POLICY "posts_update_own" ON posts FOR UPDATE
  TO authenticated
  USING (author_id = auth.uid())
  WITH CHECK (author_id = auth.uid());

DROP POLICY IF EXISTS "posts_delete_own" ON posts;
CREATE POLICY "posts_delete_own" ON posts FOR DELETE
  TO authenticated USING (author_id = auth.uid());

CREATE OR REPLACE FUNCTION set_updated_at() RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_posts_updated_at ON posts;
CREATE TRIGGER trg_posts_updated_at BEFORE UPDATE ON posts
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ============== COMMENTS ==============
CREATE TABLE IF NOT EXISTS comments (
  id bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  post_id bigint NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  author_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  body text NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE comments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "comments_select_all" ON comments;
CREATE POLICY "comments_select_all" ON comments FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "comments_insert_own" ON comments;
CREATE POLICY "comments_insert_own" ON comments FOR INSERT
  TO authenticated WITH CHECK (author_id = auth.uid());

-- Authors can edit their own comments; post authors cannot edit others' comments
-- (only delete them, below) to preserve comment integrity.
DROP POLICY IF EXISTS "comments_update_own" ON comments;
CREATE POLICY "comments_update_own" ON comments FOR UPDATE
  TO authenticated
  USING (author_id = auth.uid())
  WITH CHECK (author_id = auth.uid());

-- Delete: comment author OR the author of the post the comment belongs to.
DROP POLICY IF EXISTS "comments_delete_own_or_post_author" ON comments;
CREATE POLICY "comments_delete_own_or_post_author" ON comments FOR DELETE
  TO authenticated USING (
    author_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM posts po
      WHERE po.id = comments.post_id AND po.author_id = auth.uid()
    )
  );

-- ============== Indexes ==============
CREATE INDEX IF NOT EXISTS idx_posts_published ON posts(published);
CREATE INDEX IF NOT EXISTS idx_posts_author_id ON posts(author_id);
CREATE INDEX IF NOT EXISTS idx_posts_created_at ON posts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_comments_post_id ON comments(post_id);
CREATE INDEX IF NOT EXISTS idx_comments_author_id ON comments(author_id);
