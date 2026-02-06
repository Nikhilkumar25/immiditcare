import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { Zap, Phone, Shield, ArrowRight, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth-context';

type Step = 'phone' | 'otp';

export default function Login() {
  const { user, profile, loading: authLoading } = useAuth();
  const [, navigate] = useLocation();
  const [step, setStep] = useState<Step>('phone');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const getRedirectUrl = () => {
    const params = new URLSearchParams(window.location.search);
    return params.get('redirect') || '/';
  };

  useEffect(() => {
    if (user && !authLoading) {
      if (profile?.fullName) {
        navigate(getRedirectUrl());
      } else {
        navigate('/complete-profile');
      }
    }
  }, [user, profile, loading, navigate]);

  const formatPhone = (value: string) => {
    const digits = value.replace(/\D/g, '');
    return digits.slice(0, 10);
  };

  const getFullPhone = () => {
    return '+91' + phone;
  };

  const handleSendOtp = async () => {
    if (phone.length !== 10) {
      setError('Please enter a valid 10-digit phone number');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const { error } = await supabase.auth.signInWithOtp({
        phone: getFullPhone(),
      });

      if (error) throw error;
      setStep('otp');
    } catch (err: any) {
      setError(err.message || 'Failed to send OTP. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (otp.length !== 6) {
      setError('Please enter the 6-digit OTP');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const { error } = await supabase.auth.verifyOtp({
        phone: getFullPhone(),
        token: otp,
        type: 'sms',
      });

      if (error) throw error;
    } catch (err: any) {
      setError(err.message || 'Invalid OTP. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    setOtp('');
    setError('');
    await handleSendOtp();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-white to-accent/5 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl gradient-primary mb-4">
            <Zap className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900">
            immi<span className="text-primary">dit</span>
          </h1>
          <p className="text-gray-500 mt-2">Instant nursing care at your doorstep</p>
        </div>

        <Card className="p-6 shadow-xl border-0">
          {step === 'phone' ? (
            <>
              <h2 className="text-xl font-semibold text-gray-900 mb-2">Welcome</h2>
              <p className="text-gray-500 mb-6">Enter your phone number to continue</p>

              <div className="space-y-4">
                <div>
                  <Label htmlFor="phone">Phone Number</Label>
                  <div className="flex mt-1.5">
                    <div className="flex items-center px-3 bg-gray-100 border border-r-0 border-gray-200 rounded-l-lg text-gray-600">
                      +91
                    </div>
                    <Input
                      id="phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(formatPhone(e.target.value))}
                      placeholder="Enter 10-digit number"
                      className="rounded-l-none"
                      maxLength={10}
                      data-testid="input-phone"
                    />
                  </div>
                </div>

                {error && (
                  <p className="text-sm text-red-600" data-testid="text-error">{error}</p>
                )}

                <Button
                  className="w-full h-12"
                  onClick={handleSendOtp}
                  disabled={loading || phone.length !== 10}
                  data-testid="button-send-otp"
                >
                  {loading ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <>
                      Send OTP <ArrowRight className="w-5 h-5 ml-2" />
                    </>
                  )}
                </Button>
              </div>
            </>
          ) : (
            <>
              <h2 className="text-xl font-semibold text-gray-900 mb-2">Verify OTP</h2>
              <p className="text-gray-500 mb-6">
                Enter the 6-digit code sent to <strong>+91 {phone}</strong>
              </p>

              <div className="space-y-4">
                <div>
                  <Label htmlFor="otp">OTP Code</Label>
                  <Input
                    id="otp"
                    type="text"
                    inputMode="numeric"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="Enter 6-digit OTP"
                    className="mt-1.5 text-center text-xl tracking-widest"
                    maxLength={6}
                    data-testid="input-otp"
                  />
                </div>

                {error && (
                  <p className="text-sm text-red-600" data-testid="text-error">{error}</p>
                )}

                <Button
                  className="w-full h-12"
                  onClick={handleVerifyOtp}
                  disabled={loading || otp.length !== 6}
                  data-testid="button-verify-otp"
                >
                  {loading ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <>
                      Verify & Continue <ArrowRight className="w-5 h-5 ml-2" />
                    </>
                  )}
                </Button>

                <div className="text-center">
                  <button
                    type="button"
                    onClick={handleResendOtp}
                    className="text-sm text-primary hover:underline"
                    disabled={loading}
                    data-testid="button-resend-otp"
                  >
                    Didn't receive code? Resend OTP
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => { setStep('phone'); setOtp(''); setError(''); }}
                  className="w-full text-sm text-gray-500 hover:text-gray-700"
                  data-testid="button-change-number"
                >
                  Change phone number
                </button>
              </div>
            </>
          )}
        </Card>

        <div className="mt-6 flex items-center justify-center gap-6 text-sm text-gray-500">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-primary" />
            <span>Secure login</span>
          </div>
          <div className="flex items-center gap-2">
            <Phone className="w-4 h-4 text-primary" />
            <span>OTP verified</span>
          </div>
        </div>

        <p className="text-center text-xs text-gray-400 mt-6">
          By continuing, you agree to our Terms of Service and Privacy Policy
        </p>
      </div>
    </div>
  );
}