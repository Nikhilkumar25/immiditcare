import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Loader2, CheckCircle } from 'lucide-react';

export default function SignOut() {
  const [status, setStatus] = useState<'signing-out' | 'done'>('signing-out');

  useEffect(() => {
    const signOut = async () => {
      await supabase.auth.signOut();
      setStatus('done');
      setTimeout(() => {
        window.location.href = '/';
      }, 1000);
    };
    signOut();
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100">
      <div className="bg-white p-8 rounded-lg shadow-lg text-center">
        {status === 'signing-out' ? (
          <>
            <Loader2 className="w-8 h-8 animate-spin mx-auto text-teal-600 mb-4" />
            <p className="text-gray-700">Signing out...</p>
          </>
        ) : (
          <>
            <CheckCircle className="w-8 h-8 mx-auto text-green-600 mb-4" />
            <p className="text-gray-700">Signed out! Redirecting...</p>
          </>
        )}
      </div>
    </div>
  );
}
