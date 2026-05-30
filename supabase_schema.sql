-- 1. Create Enums if they do not exist
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role') THEN
    CREATE TYPE user_role AS ENUM ('admin', 'editor', 'author');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'article_status') THEN
    CREATE TYPE article_status AS ENUM ('draft', 'published', 'archived');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'comment_status') THEN
    CREATE TYPE comment_status AS ENUM ('pending', 'approved', 'rejected', 'spam');
  END IF;
END $$;

-- 2. Create Tables
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
  full_name TEXT,
  avatar_url TEXT,
  bio TEXT,
  role user_role DEFAULT 'author' NOT NULL,
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.categories (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.tags (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL
);

CREATE TABLE IF NOT EXISTS public.articles (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  excerpt TEXT,
  content TEXT, -- HTML from TipTap
  thumbnail_url TEXT,
  status article_status DEFAULT 'draft' NOT NULL,
  author_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  meta_title TEXT,
  meta_description TEXT,
  og_image_url TEXT,
  view_count INT DEFAULT 0 NOT NULL,
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.article_tags (
  article_id UUID REFERENCES public.articles(id) ON DELETE CASCADE,
  tag_id UUID REFERENCES public.tags(id) ON DELETE CASCADE,
  PRIMARY KEY (article_id, tag_id)
);

CREATE TABLE IF NOT EXISTS public.comments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  article_id UUID REFERENCES public.articles(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  content TEXT NOT NULL,
  status comment_status DEFAULT 'pending' NOT NULL,
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.article_views (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  article_id UUID REFERENCES public.articles(id) ON DELETE CASCADE NOT NULL,
  viewer_ip TEXT,
  viewed_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Site configuration (global settings)
CREATE TABLE IF NOT EXISTS public.site_settings (
  id INT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  site_name TEXT DEFAULT 'ARNews' NOT NULL,
  tagline TEXT DEFAULT 'Aktual, Tajam, Terpercaya' NOT NULL,
  logo_url TEXT,
  auto_moderate_comments BOOLEAN DEFAULT FALSE NOT NULL,
  meta_title TEXT,
  meta_description TEXT,
  og_image_url TEXT,
  updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);
INSERT INTO public.site_settings (id) VALUES (1) ON CONFLICT DO NOTHING;

-- 3. Sync auth.users with public.profiles via Trigger
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  default_role user_role := 'author';
BEGIN
  -- First user registered is admin, subsequent ones are authors
  IF NOT EXISTS (SELECT 1 FROM public.profiles) THEN
    default_role := 'admin';
  END IF;

  INSERT INTO public.profiles (id, full_name, avatar_url, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', 'User'),
    NEW.raw_user_meta_data->>'avatar_url',
    default_role
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop trigger if exists, then create
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- 4. RPC to increment views
CREATE OR REPLACE FUNCTION increment_article_view(article_uuid UUID)
RETURNS VOID AS $$
BEGIN
  UPDATE public.articles
  SET view_count = view_count + 1
  WHERE id = article_uuid;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 5. Search Vector & GIN Index for Full Text Search
ALTER TABLE public.articles ADD COLUMN IF NOT EXISTS search_vector TSVECTOR 
GENERATED ALWAYS AS (
  to_tsvector('simple', title || ' ' || COALESCE(excerpt, '') || ' ' || COALESCE(content, ''))
) STORED;

CREATE INDEX IF NOT EXISTS articles_search_idx ON public.articles USING GIN(search_vector);

-- 6. RPC function for advanced searching
CREATE OR REPLACE FUNCTION search_articles(
  query_text TEXT,
  category_slug_filter TEXT DEFAULT NULL,
  author_id_filter UUID DEFAULT NULL,
  date_from TIMESTAMPTZ DEFAULT NULL,
  date_to TIMESTAMPTZ DEFAULT NULL,
  limit_val INT DEFAULT 12,
  offset_val INT DEFAULT 0
)
RETURNS TABLE (
  id UUID,
  title TEXT,
  slug TEXT,
  excerpt TEXT,
  thumbnail_url TEXT,
  status TEXT,
  view_count INT,
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ,
  author_id UUID,
  author_name TEXT,
  author_avatar TEXT,
  category_id UUID,
  category_name TEXT,
  category_slug TEXT
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    a.id,
    a.title,
    a.slug,
    a.excerpt,
    a.thumbnail_url,
    a.status::TEXT,
    a.view_count,
    a.published_at,
    a.created_at,
    p.id as author_id,
    p.full_name as author_name,
    p.avatar_url as author_avatar,
    c.id as category_id,
    c.name as category_name,
    c.slug as category_slug
  FROM public.articles a
  LEFT JOIN public.profiles p ON a.author_id = p.id
  LEFT JOIN public.categories c ON a.category_id = c.id
  WHERE 
    -- Search filter
    (query_text IS NULL OR query_text = '' OR a.search_vector @@ websearch_to_tsquery('simple', query_text))
    -- Category filter
    AND (category_slug_filter IS NULL OR c.slug = category_slug_filter)
    -- Author filter
    AND (author_id_filter IS NULL OR a.author_id = author_id_filter)
    -- Date filters
    AND (date_from IS NULL OR a.published_at >= date_from)
    AND (date_to IS NULL OR a.published_at <= date_to)
  ORDER BY 
    CASE WHEN query_text IS NOT NULL AND query_text != '' 
      THEN ts_rank(a.search_vector, websearch_to_tsquery('simple', query_text)) 
      ELSE 0 
    END DESC,
    a.published_at DESC NULLS LAST
  LIMIT limit_val
  OFFSET offset_val;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 7. Enable Row Level Security (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.article_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.article_views ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

-- Profiles: Anyone can read profiles; owners and admins can update
DROP POLICY IF EXISTS "Profiles are viewable by everyone" ON public.profiles;
CREATE POLICY "Profiles are viewable by everyone" ON public.profiles FOR SELECT USING (true);

DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
CREATE POLICY "Users can update their own profile" ON public.profiles FOR UPDATE 
  USING (auth.uid() = id) 
  WITH CHECK (auth.uid() = id);

-- Categories: Read for anyone; CRUD for admin/editor
DROP POLICY IF EXISTS "Categories are viewable by everyone" ON public.categories;
CREATE POLICY "Categories are viewable by everyone" ON public.categories FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admins/Editors can manage categories" ON public.categories;
CREATE POLICY "Admins/Editors can manage categories" ON public.categories FOR ALL
  USING (EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE profiles.id = auth.uid() AND profiles.role IN ('admin', 'editor')
  ));

-- Tags: Read for anyone; CRUD for admin/editor
DROP POLICY IF EXISTS "Tags are viewable by everyone" ON public.tags;
CREATE POLICY "Tags are viewable by everyone" ON public.tags FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admins/Editors can manage tags" ON public.tags;
CREATE POLICY "Admins/Editors can manage tags" ON public.tags FOR ALL
  USING (EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE profiles.id = auth.uid() AND profiles.role IN ('admin', 'editor')
  ));

-- Articles: Read for published (and past date); full manage for Admin; Author/Editor for their scope
DROP POLICY IF EXISTS "Anyone can read published articles" ON public.articles;
CREATE POLICY "Anyone can read published articles" ON public.articles FOR SELECT 
  USING (status = 'published' AND (published_at IS NULL OR published_at <= now()));

DROP POLICY IF EXISTS "Authors and Editors can view drafts/archived" ON public.articles;
CREATE POLICY "Authors and Editors can view drafts/archived" ON public.articles FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE profiles.id = auth.uid() AND profiles.role IN ('admin', 'editor')
    ) OR author_id = auth.uid()
  );

DROP POLICY IF EXISTS "Users can insert their own articles" ON public.articles;
CREATE POLICY "Users can insert their own articles" ON public.articles FOR INSERT 
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE profiles.id = auth.uid() AND profiles.role IN ('admin', 'editor', 'author')
    ) AND author_id = auth.uid()
  );

DROP POLICY IF EXISTS "Users can update their own articles or editors/admins can update any" ON public.articles;
CREATE POLICY "Users can update their own articles or editors/admins can update any" ON public.articles FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE profiles.id = auth.uid() AND profiles.role IN ('admin', 'editor')
    ) OR author_id = auth.uid()
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE profiles.id = auth.uid() AND profiles.role IN ('admin', 'editor')
    ) OR author_id = auth.uid()
  );

DROP POLICY IF EXISTS "Users can delete their own articles or editors/admins can delete any" ON public.articles;
CREATE POLICY "Users can delete their own articles or editors/admins can delete any" ON public.articles FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE profiles.id = auth.uid() AND profiles.role IN ('admin', 'editor')
    ) OR author_id = auth.uid()
  );

-- Junction: article_tags
DROP POLICY IF EXISTS "Anyone can view article tags" ON public.article_tags;
CREATE POLICY "Anyone can view article tags" ON public.article_tags FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admins/Editors/Authors can manage article tags" ON public.article_tags;
CREATE POLICY "Admins/Editors/Authors can manage article tags" ON public.article_tags FOR ALL
  USING (EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE profiles.id = auth.uid() AND profiles.role IN ('admin', 'editor', 'author')
  ));

-- Comments: Approved can be read by anyone. All can be read by Admin/Editor. Authors can read comments on their articles.
DROP POLICY IF EXISTS "Anyone can view approved comments" ON public.comments;
CREATE POLICY "Anyone can view approved comments" ON public.comments FOR SELECT 
  USING (status = 'approved');

DROP POLICY IF EXISTS "Staff or article owners can view all comments" ON public.comments;
CREATE POLICY "Staff or article owners can view all comments" ON public.comments FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE profiles.id = auth.uid() AND profiles.role IN ('admin', 'editor')
    ) OR EXISTS (
      SELECT 1 FROM public.articles 
      WHERE articles.id = comments.article_id AND articles.author_id = auth.uid()
    ) OR user_id = auth.uid()
  );

DROP POLICY IF EXISTS "Authenticated users can comment" ON public.comments;
CREATE POLICY "Authenticated users can comment" ON public.comments FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins/Editors can update comments" ON public.comments;
CREATE POLICY "Admins/Editors can update comments" ON public.comments FOR UPDATE
  USING (EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE profiles.id = auth.uid() AND profiles.role IN ('admin', 'editor')
  ));

DROP POLICY IF EXISTS "Admins/Editors can delete comments" ON public.comments;
CREATE POLICY "Admins/Editors can delete comments" ON public.comments FOR DELETE
  USING (EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE profiles.id = auth.uid() AND profiles.role IN ('admin', 'editor')
  ));

-- Article Views
DROP POLICY IF EXISTS "Anyone can record views" ON public.article_views;
CREATE POLICY "Anyone can record views" ON public.article_views FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Admins/Editors can select views" ON public.article_views;
CREATE POLICY "Admins/Editors can select views" ON public.article_views FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE profiles.id = auth.uid() AND profiles.role IN ('admin', 'editor')
  ));

-- Site Settings
DROP POLICY IF EXISTS "Anyone can view site settings" ON public.site_settings;
CREATE POLICY "Anyone can view site settings" ON public.site_settings FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admins/Editors can update site settings" ON public.site_settings;
CREATE POLICY "Admins/Editors can update site settings" ON public.site_settings FOR UPDATE
  USING (EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE profiles.id = auth.uid() AND profiles.role IN ('admin', 'editor')
  ));
