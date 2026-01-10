-- Create tables in Supabase
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  phone TEXT,
  name TEXT,
  email TEXT,
  age INTEGER,
  gender TEXT,
  role TEXT NOT NULL DEFAULT 'user',
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE TABLE IF NOT EXISTS addresses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  full TEXT NOT NULL,
  latitude TEXT,
  longitude TEXT,
  is_default BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE TABLE IF NOT EXISTS nurses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  experience TEXT NOT NULL,
  specializations TEXT[] NOT NULL,
  rating TEXT NOT NULL DEFAULT '4.5',
  reviews INTEGER NOT NULL DEFAULT 0,
  verified BOOLEAN DEFAULT false,
  available BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE TABLE IF NOT EXISTS bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  nurse_id UUID REFERENCES nurses(id) ON DELETE SET NULL,
  address_id UUID REFERENCES addresses(id) ON DELETE SET NULL,
  service_type TEXT NOT NULL,
  service_name TEXT NOT NULL,
  scheduled_date TIMESTAMPTZ NOT NULL,
  scheduled_time TEXT NOT NULL,
  duration TEXT NOT NULL,
  base_price INTEGER NOT NULL,
  addons TEXT[] DEFAULT '{}',
  total_price INTEGER NOT NULL,
  prescription_url TEXT,
  patient_notes TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  rating INTEGER,
  feedback TEXT,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Enable Row Level Security
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE nurses ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;

-- RLS Policies for profiles
CREATE POLICY "Users can view their own profile"
  ON profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile"
  ON profiles FOR UPDATE
  USING (auth.uid() = id);

CREATE POLICY "Users can insert their own profile"
  ON profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

-- RLS Policies for addresses
CREATE POLICY "Users can view their own addresses"
  ON addresses FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own addresses"
  ON addresses FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own addresses"
  ON addresses FOR UPDATE
  USING (auth.uid() = user_id);

-- RLS Policies for nurses (public read for available nurses)
CREATE POLICY "Anyone can view available nurses"
  ON nurses FOR SELECT
  USING (true);

-- RLS Policies for bookings
CREATE POLICY "Users can view their own bookings"
  ON bookings FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own bookings"
  ON bookings FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own bookings"
  ON bookings FOR UPDATE
  USING (auth.uid() = user_id);

-- RLS Policies for addresses (delete)
CREATE POLICY "Users can delete their own addresses"
  ON addresses FOR DELETE
  USING (auth.uid() = user_id);

-- Insert sample nurses with realistic profiles
INSERT INTO nurses (name, phone, email, experience, specializations, rating, reviews, verified, available)
VALUES 
  ('Priya Sharma', '+919876543210', 'priya.sharma@immidit.care', '8 years', ARRAY['ICU Care', 'IV Therapy', 'Wound Care', 'Emergency Response'], '4.9', 156, true, true),
  ('Anjali Patel', '+919876543211', 'anjali.patel@immidit.care', '5 years', ARRAY['General Nursing', 'Elder Care', 'Post-Surgery Care'], '4.8', 124, true, true),
  ('Sunita Reddy', '+919876543212', 'sunita.reddy@immidit.care', '6 years', ARRAY['Pediatric Care', 'Vaccinations', 'Home Visits'], '4.7', 98, true, true),
  ('Meera Kumar', '+919876543213', 'meera.kumar@immidit.care', '10 years', ARRAY['Critical Care', 'IV Therapy', 'Emergency Response'], '5.0', 203, true, true),
  ('Kavita Nair', '+919876543214', 'kavita.nair@immidit.care', '7 years', ARRAY['Wound Dressing', 'IV Drips', 'Blood Sampling'], '4.8', 145, true, true),
  ('Deepa Iyer', '+919876543215', 'deepa.iyer@immidit.care', '4 years', ARRAY['Home Care', 'Elderly Assistance', 'Medication Management'], '4.6', 87, true, true)
ON CONFLICT DO NOTHING;

-- Create admin profile (use a test phone number or your own)
-- You'll need to sign up with this phone via the app, then run this to make it admin
-- UPDATE profiles SET role = 'admin', name = 'Admin User' WHERE phone = '+919999999999';