-- Supabase Database Schema for Avocat MDP Premium

-- 1. Firm Settings (Singleton table)
CREATE TABLE firm_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  short_name text,
  phone text,
  phone_href text,
  email text,
  address text,
  location_detail text,
  bar text,
  appointments text,
  maps_url text,
  reviews_url text,
  social_facebook text,
  social_instagram text,
  social_linkedin text,
  updated_at timestamp with time zone DEFAULT now()
);

-- 2. Expertises
CREATE TABLE expertises (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  number text,
  title text NOT NULL,
  short_title text,
  eyebrow text,
  intro text,
  description text,
  image_url text,
  alt text,
  icon text,
  situations text[],
  services text[],
  documents text[],
  faq jsonb, -- Array of { question, answer }
  related_guides text[],
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

-- 3. Topics
CREATE TABLE topics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  expertise_slug text REFERENCES expertises(slug) ON DELETE CASCADE,
  title text NOT NULL,
  short_title text,
  eyebrow text,
  summary text,
  intro text[],
  image_url text,
  concerns text[],
  approach jsonb, -- Array of { title, text }
  documents text[],
  faq jsonb, -- Array of { question, answer }
  related_slugs text[],
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

-- 4. Guides
CREATE TABLE guides (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  category text,
  title text NOT NULL,
  excerpt text,
  read_time text,
  image_url text,
  alt text,
  paragraphs text[],
  checklist text[],
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

-- 5. Testimonials
CREATE TABLE testimonials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  quote text NOT NULL,
  name text NOT NULL,
  context text,
  created_at timestamp with time zone DEFAULT now()
);

-- 6. Messages (Contact form submissions)
CREATE TABLE messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_name text NOT NULL,
  sender_email text NOT NULL,
  sender_phone text,
  subject text,
  body text NOT NULL,
  status text DEFAULT 'unread', -- 'unread', 'read', 'archived'
  created_at timestamp with time zone DEFAULT now()
);

-- 7. Consultations (Appointments)
CREATE TABLE consultations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_name text NOT NULL,
  client_email text,
  client_phone text NOT NULL,
  date date NOT NULL,
  time time NOT NULL,
  status text DEFAULT 'pending', -- 'pending', 'confirmed', 'completed', 'cancelled'
  notes text,
  created_at timestamp with time zone DEFAULT now()
);

-- RLS (Row Level Security) Policies
-- (For a real production setup, we would restrict INSERT/UPDATE/DELETE to authenticated users)

ALTER TABLE firm_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public can view firm settings" ON firm_settings FOR SELECT USING (true);
CREATE POLICY "Authenticated users can update firm settings" ON firm_settings FOR UPDATE USING (auth.role() = 'authenticated');

ALTER TABLE expertises ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public can view expertises" ON expertises FOR SELECT USING (true);
CREATE POLICY "Authenticated users can manage expertises" ON expertises FOR ALL USING (auth.role() = 'authenticated');

ALTER TABLE topics ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public can view topics" ON topics FOR SELECT USING (true);
CREATE POLICY "Authenticated users can manage topics" ON topics FOR ALL USING (auth.role() = 'authenticated');

ALTER TABLE guides ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public can view guides" ON guides FOR SELECT USING (true);
CREATE POLICY "Authenticated users can manage guides" ON guides FOR ALL USING (auth.role() = 'authenticated');

ALTER TABLE testimonials ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public can view testimonials" ON testimonials FOR SELECT USING (true);
CREATE POLICY "Authenticated users can manage testimonials" ON testimonials FOR ALL USING (auth.role() = 'authenticated');

ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public can insert messages" ON messages FOR INSERT USING (true);
CREATE POLICY "Authenticated users can manage messages" ON messages FOR ALL USING (auth.role() = 'authenticated');

ALTER TABLE consultations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public can insert consultations" ON consultations FOR INSERT USING (true);
CREATE POLICY "Authenticated users can manage consultations" ON consultations FOR ALL USING (auth.role() = 'authenticated');
