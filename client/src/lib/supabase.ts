import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://xtpidugboqzastkrwjdb.supabase.co';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inh0cGlkdWdib3F6YXN0a3J3amRiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njc5NzYyMjksImV4cCI6MjA4MzU1MjIyOX0.8BCIf4R02dp035cyC6SITBv1XPGVIW6pNFFTC7duECk';

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('Supabase credentials not fully configured');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
});