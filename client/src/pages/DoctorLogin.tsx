
import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { Stethoscope, Phone, Shield, ArrowRight, Loader2, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth-context';

type Step = 'phone' | 'otp';

export default function DoctorLogin() {
    const { user, profile, loading: authLoading } = useAuth();
    const [, navigate] = useLocation();
    const [step, setStep] = useState<Step>('phone');
    const [phone, setPhone] = useState('');
    const [otp, setOtp] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [accessDenied, setAccessDenied] = useState(false);

    useEffect(() => {
        if (user && !authLoading && profile) {
            if (profile.role === 'doctor' || profile.role === 'admin') {
                navigate('/doctor');
            } else {
                setAccessDenied(true);
                setError('Your account is not registered as a doctor.');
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
        setAccessDenied(false);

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

    const handleSignOut = async () => {
        await supabase.auth.signOut();
        setAccessDenied(false);
        setError('');
    };

    if (accessDenied) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 flex items-center justify-center p-4">
                <Card className="w-full max-w-md p-6 shadow-xl border-0">
                    <div className="text-center">
                        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-red-100 mb-4">
                            <AlertCircle className="w-8 h-8 text-red-600" />
                        </div>
                        <h2 className="text-xl font-semibold text-gray-900 mb-2">Access Denied</h2>
                        <p className="text-gray-500 mb-6">
                            Your account is not registered as a doctor. If you are a doctor and want to join, please contact administration.
                        </p>
                        <div className="space-y-3">
                            <Button
                                variant="outline"
                                className="w-full"
                                onClick={handleSignOut}
                            >
                                Sign Out
                            </Button>
                        </div>
                    </div>
                </Card>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 flex items-center justify-center p-4">
            <div className="w-full max-w-md">
                <div className="text-center mb-8">
                    <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-blue-600 mb-4">
                        <Stethoscope className="w-8 h-8 text-white" />
                    </div>
                    <h1 className="text-3xl font-bold text-gray-900">
                        immi<span className="text-blue-600">dit</span>
                    </h1>
                    <p className="text-gray-500 mt-2">Doctor Portal Login</p>
                </div>

                <Card className="p-6 shadow-xl border-0">
                    {step === 'phone' ? (
                        <>
                            <h2 className="text-xl font-semibold text-gray-900 mb-2">Welcome, Doctor</h2>
                            <p className="text-gray-500 mb-6">Enter your registered phone number to access your dashboard</p>

                            <div className="space-y-4">
                                <div>
                                    <Label htmlFor="phone">Registered Phone Number</Label>
                                    <div className="flex mt-1.5">
                                        <div className="flex items-center px-3 bg-gray-100 border border-r-0 border-gray-200 rounded-l-lg text-gray-600">
                                            +91
                                        </div>
                                        <Input
                                            id="phone"
                                            type="tel"
                                            placeholder="Enter 10-digit number"
                                            value={phone}
                                            onChange={(e) => setPhone(formatPhone(e.target.value))}
                                            className="rounded-l-none"
                                            disabled={loading}
                                        />
                                    </div>
                                </div>

                                {error && (
                                    <p className="text-sm text-red-600 flex items-center gap-1">
                                        <AlertCircle className="w-4 h-4" />
                                        {error}
                                    </p>
                                )}

                                <Button
                                    className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                                    onClick={handleSendOtp}
                                    disabled={loading || phone.length !== 10}
                                >
                                    {loading ? (
                                        <Loader2 className="w-4 h-4 animate-spin mr-2" />
                                    ) : (
                                        <Phone className="w-4 h-4 mr-2" />
                                    )}
                                    Send OTP
                                </Button>
                            </div>
                        </>
                    ) : (
                        <>
                            <div className="flex items-center gap-2 mb-4">
                                <Shield className="w-5 h-5 text-blue-600" />
                                <h2 className="text-xl font-semibold text-gray-900">Verify OTP</h2>
                            </div>
                            <p className="text-gray-500 mb-6">
                                Enter the 6-digit code sent to +91 {phone}
                            </p>

                            <div className="space-y-4">
                                <div>
                                    <Label htmlFor="otp">One-Time Password</Label>
                                    <Input
                                        id="otp"
                                        type="text"
                                        placeholder="Enter 6-digit OTP"
                                        value={otp}
                                        onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                                        className="mt-1.5 text-center text-2xl tracking-widest"
                                        disabled={loading}
                                    />
                                </div>

                                {error && (
                                    <p className="text-sm text-red-600 flex items-center gap-1">
                                        <AlertCircle className="w-4 h-4" />
                                        {error}
                                    </p>
                                )}

                                <Button
                                    className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                                    onClick={handleVerifyOtp}
                                    disabled={loading || otp.length !== 6}
                                >
                                    {loading ? (
                                        <Loader2 className="w-4 h-4 animate-spin mr-2" />
                                    ) : (
                                        <ArrowRight className="w-4 h-4 mr-2" />
                                    )}
                                    Verify & Login
                                </Button>

                                <div className="flex items-center justify-between text-sm">
                                    <button
                                        onClick={() => {
                                            setStep('phone');
                                            setOtp('');
                                            setError('');
                                        }}
                                        className="text-gray-500 hover:text-gray-700"
                                    >
                                        Change number
                                    </button>
                                    <button
                                        onClick={handleResendOtp}
                                        className="text-blue-600 font-medium hover:underline"
                                        disabled={loading}
                                    >
                                        Resend OTP
                                    </button>
                                </div>
                            </div>
                        </>
                    )}
                </Card>

                <p className="text-center text-xs text-gray-400 mt-6">
                    By continuing, you agree to our Terms of Service and Privacy Policy
                </p>
            </div>
        </div>
    );
}
