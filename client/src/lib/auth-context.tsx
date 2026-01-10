import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from './supabase';
import type { Profile } from '@shared/schema';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  session: null,
  profile: null,
  loading: true,
  signOut: async () => {},
  refreshProfile: async () => {},
});

export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchProfile = async (userId: string) => {
    try {
      console.log('Fetching profile for userId:', userId);
      // Use backend API to bypass Supabase RLS
      const response = await fetch(`/api/profile/${userId}`);
      
      if (!response.ok) {
        console.error('Profile fetch failed:', response.status);
        return;
      }
      
      const data = await response.json();
      console.log('Profile data from API:', data);
      
      if (data) {
        const profileData = {
          id: data.id,
          phone: data.phone,
          fullName: data.full_name || data.name,
          email: data.email,
          role: data.role,
          age: data.age,
          gender: data.gender,
          bloodGroup: data.blood_group,
          createdAt: data.created_at ? new Date(data.created_at) : new Date(),
        };
        console.log('Setting profile with role:', profileData.role);
        setProfile(profileData);
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
    }
  };

  useEffect(() => {
    let mounted = true;
    
    // Timeout to prevent blank screens - but allow enough time for Supabase
    const timeout = setTimeout(() => {
      if (mounted && loading) {
        console.warn('Auth check timed out, continuing without auth');
        setLoading(false);
      }
    }, 5000);

    supabase.auth.getSession()
      .then(async ({ data: { session }, error }) => {
        if (!mounted) return;
        clearTimeout(timeout);
        
        if (error) {
          console.error('Error getting session:', error);
          setLoading(false);
          return;
        }
        
        setSession(session);
        setUser(session?.user ?? null);
        
        if (session?.user) {
          try {
            // Only read profile from Supabase - no automatic writes
            await fetchProfile(session.user.id);
          } catch (e) {
            console.error('Error fetching profile:', e);
          }
        }
        
        setLoading(false);
      })
      .catch((error) => {
        if (!mounted) return;
        clearTimeout(timeout);
        console.error('Failed to get session:', error);
        setLoading(false);
      });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);

        if (event === 'SIGNED_IN' && session?.user) {
          try {
            // Only read profile from Supabase - no automatic writes
            await fetchProfile(session.user.id);
          } catch (e) {
            console.error('Error on sign in:', e);
          }
        } else if (event === 'SIGNED_OUT') {
          setProfile(null);
        }
        
        setLoading(false);
      }
    );

    return () => {
      mounted = false;
      clearTimeout(timeout);
      subscription.unsubscribe();
    };
  }, []);

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setSession(null);
    setProfile(null);
  };

  const refreshProfile = async () => {
    if (user?.id) {
      await fetchProfile(user.id);
    }
  };

  return (
    <AuthContext.Provider value={{ user, session, profile, loading, signOut, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

// Profile updates are now only triggered by explicit user action (e.g., profile form submission)
// Supabase is the master data source - no automatic writes on page load