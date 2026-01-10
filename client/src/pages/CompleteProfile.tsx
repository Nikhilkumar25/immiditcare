import { useState } from 'react';
import { Zap, ArrowRight, Loader2, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useAuth } from '@/lib/auth-context';
import { supabase } from '@/lib/supabase';

export default function CompleteProfile() {
  const { user, signOut } = useAuth();
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  console.log('CompleteProfile rendering, user:', user);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!name.trim()) {
      setError('Name is required');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          name: name.trim(),
          age: age ? parseInt(age) : null,
          gender: gender || null,
        })
        .eq('id', user?.id);

      if (error) throw error;
      
      window.location.reload();
    } catch (err: any) {
      setError(err.message || 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-white to-accent/5 flex items-center justify-center p-4">
      {/* Debug indicator */}
      <div className="fixed top-0 left-0 bg-green-600 text-white px-4 py-2 text-xs z-50">
        CompleteProfile Mounted - User: {user?.phone || user?.id?.slice(0, 8)}
      </div>
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl gradient-primary mb-4">
            <Zap className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900">
            immi<span className="text-primary">dit</span>
          </h1>
          <p className="text-gray-500 mt-2">Complete your profile to get started</p>
        </div>

        <Card className="p-6 shadow-xl border-0">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <Label htmlFor="phone">Phone Number</Label>
              <Input
                id="phone"
                type="tel"
                value={user?.phone || ''}
                disabled
                className="mt-1.5 bg-gray-50"
              />
            </div>

            <div>
              <Label htmlFor="name">Full Name *</Label>
              <Input
                id="name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your full name"
                className="mt-1.5"
                required
                data-testid="input-name"
              />
            </div>

            <div>
              <Label htmlFor="age">Age (optional)</Label>
              <Input
                id="age"
                type="number"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                placeholder="Enter your age"
                className="mt-1.5"
                min="1"
                max="120"
                data-testid="input-age"
              />
            </div>

            <div>
              <Label>Gender (optional)</Label>
              <RadioGroup value={gender} onValueChange={setGender} className="mt-2">
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="male" id="male" />
                  <Label htmlFor="male" className="font-normal">Male</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="female" id="female" />
                  <Label htmlFor="female" className="font-normal">Female</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="other" id="other" />
                  <Label htmlFor="other" className="font-normal">Other</Label>
                </div>
              </RadioGroup>
            </div>

            {error && (
              <p className="text-sm text-red-600" data-testid="text-error">{error}</p>
            )}

            <Button
              type="submit"
              className="w-full h-12"
              disabled={loading || !name.trim()}
              data-testid="button-complete-profile"
            >
              {loading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <>
                  Continue <ArrowRight className="w-5 h-5 ml-2" />
                </>
              )}
            </Button>

            <Button
              type="button"
              variant="ghost"
              className="w-full"
              onClick={signOut}
              data-testid="button-sign-out"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Sign out
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}