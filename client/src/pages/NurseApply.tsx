import { useState } from 'react';
import { useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/lib/auth-context';
import { ArrowLeft, ArrowRight, User, FileText, CheckCircle, Loader2, Stethoscope } from 'lucide-react';
import { supabase } from '@/lib/supabase';

const SPECIALIZATIONS = [
  'IV Therapy',
  'Wound Care',
  'Injections',
  'Health Checkup',
  'Post-Surgery Care',
  'Elderly Care',
  'Pediatric Care',
  'Chronic Disease Management',
  'Physical Therapy',
  'Palliative Care',
];

interface FormData {
  name: string;
  phone: string;
  email: string;
  experience: string;
  specializations: string[];
  bio: string;
  govtIdNumber: string;
  city: string;
  state: string;
  pincode: string;
}

export default function NurseApply() {
  const [, navigate] = useLocation();
  const { user } = useAuth();
  const { toast } = useToast();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const [formData, setFormData] = useState<FormData>({
    name: '',
    phone: user?.phone || '',
    email: '',
    experience: '',
    specializations: [],
    bio: '',
    govtIdNumber: '',
    city: '',
    state: '',
    pincode: '',
  });

  const totalSteps = 3;
  const progress = (step / totalSteps) * 100;

  const handleChange = (field: keyof FormData, value: string | string[]) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const toggleSpecialization = (spec: string) => {
    setFormData(prev => ({
      ...prev,
      specializations: prev.specializations.includes(spec)
        ? prev.specializations.filter(s => s !== spec)
        : [...prev.specializations, spec],
    }));
  };

  const validateStep1 = () => {
    if (!formData.name || !formData.phone || !formData.email) {
      toast({ title: 'Please fill in all required fields', variant: 'destructive' });
      return false;
    }
    return true;
  };

  const validateStep2 = () => {
    if (!formData.experience || formData.specializations.length === 0) {
      toast({ title: 'Please select your experience and at least one specialization', variant: 'destructive' });
      return false;
    }
    return true;
  };

  const validateStep3 = () => {
    if (!formData.govtIdNumber || !formData.city || !formData.state) {
      toast({ title: 'Please fill in all required fields', variant: 'destructive' });
      return false;
    }
    return true;
  };

  const handleNext = () => {
    if (step === 1 && !validateStep1()) return;
    if (step === 2 && !validateStep2()) return;
    setStep(prev => prev + 1);
  };

  const handleBack = () => {
    setStep(prev => prev - 1);
  };

  const handleSubmit = async () => {
    if (!validateStep3()) return;

    setLoading(true);
    try {
      const { error } = await supabase.from('nurses').insert({
        profile_id: user?.id || null,
        name: formData.name,
        phone: formData.phone,
        email: formData.email,
        experience: formData.experience,
        specializations: formData.specializations,
        bio: formData.bio,
        govt_id_number: formData.govtIdNumber,
        city: formData.city,
        state: formData.state,
        pincode: formData.pincode,
        status: 'pending',
        verified: false,
        available: false,
      });

      if (error) throw error;

      setSubmitted(true);
      toast({ title: 'Application submitted successfully!' });
    } catch (error: any) {
      console.error('Error submitting application:', error);
      toast({ 
        title: 'Failed to submit application', 
        description: error.message,
        variant: 'destructive' 
      });
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-emerald-50 to-white flex items-center justify-center p-4">
        <Card className="w-full max-w-md text-center">
          <CardHeader>
            <div className="mx-auto w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mb-4">
              <CheckCircle className="w-8 h-8 text-emerald-600" />
            </div>
            <CardTitle className="text-2xl">Application Submitted!</CardTitle>
            <CardDescription>
              Thank you for applying to join immidit as a nurse. Our team will review your application and get back to you within 2-3 business days.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => navigate('/')} className="w-full" data-testid="button-go-home">
              Back to Home
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-50 to-white">
      <div className="sticky top-0 bg-white border-b z-10">
        <div className="max-w-2xl mx-auto px-4 py-4">
          <div className="flex items-center gap-3 mb-4">
            <Button variant="ghost" size="icon" onClick={() => navigate('/')} data-testid="button-back">
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div className="flex items-center gap-2">
              <Stethoscope className="w-6 h-6 text-emerald-600" />
              <h1 className="text-xl font-semibold">Join as a Nurse</h1>
            </div>
          </div>
          <Progress value={progress} className="h-2" />
          <p className="text-sm text-gray-500 mt-2">Step {step} of {totalSteps}</p>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-8">
        {step === 1 && (
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2 mb-2">
                <User className="w-5 h-5 text-emerald-600" />
                <CardTitle>Personal Information</CardTitle>
              </div>
              <CardDescription>Tell us about yourself</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Full Name *</Label>
                <Input
                  id="name"
                  placeholder="Enter your full name"
                  value={formData.name}
                  onChange={e => handleChange('name', e.target.value)}
                  data-testid="input-name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">Phone Number *</Label>
                <Input
                  id="phone"
                  placeholder="Enter your phone number"
                  value={formData.phone}
                  onChange={e => handleChange('phone', e.target.value)}
                  data-testid="input-phone"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email Address *</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="Enter your email"
                  value={formData.email}
                  onChange={e => handleChange('email', e.target.value)}
                  data-testid="input-email"
                />
              </div>
            </CardContent>
          </Card>
        )}

        {step === 2 && (
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2 mb-2">
                <Stethoscope className="w-5 h-5 text-emerald-600" />
                <CardTitle>Professional Details</CardTitle>
              </div>
              <CardDescription>Tell us about your experience</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="experience">Years of Experience *</Label>
                <Select value={formData.experience} onValueChange={v => handleChange('experience', v)}>
                  <SelectTrigger data-testid="select-experience">
                    <SelectValue placeholder="Select experience" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="0-1">0-1 years</SelectItem>
                    <SelectItem value="1-3">1-3 years</SelectItem>
                    <SelectItem value="3-5">3-5 years</SelectItem>
                    <SelectItem value="5-10">5-10 years</SelectItem>
                    <SelectItem value="10+">10+ years</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Specializations * (select all that apply)</Label>
                <div className="grid grid-cols-2 gap-2 mt-2">
                  {SPECIALIZATIONS.map(spec => (
                    <div key={spec} className="flex items-center space-x-2">
                      <Checkbox
                        id={spec}
                        checked={formData.specializations.includes(spec)}
                        onCheckedChange={() => toggleSpecialization(spec)}
                        data-testid={`checkbox-${spec.toLowerCase().replace(/\s/g, '-')}`}
                      />
                      <Label htmlFor={spec} className="text-sm font-normal cursor-pointer">
                        {spec}
                      </Label>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="bio">Brief Bio (optional)</Label>
                <Textarea
                  id="bio"
                  placeholder="Tell patients about yourself..."
                  value={formData.bio}
                  onChange={e => handleChange('bio', e.target.value)}
                  rows={4}
                  data-testid="textarea-bio"
                />
              </div>
            </CardContent>
          </Card>
        )}

        {step === 3 && (
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2 mb-2">
                <FileText className="w-5 h-5 text-emerald-600" />
                <CardTitle>Verification Details</CardTitle>
              </div>
              <CardDescription>Required for identity verification</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="govtId">Government ID Number (Aadhaar/PAN) *</Label>
                <Input
                  id="govtId"
                  placeholder="Enter your ID number"
                  value={formData.govtIdNumber}
                  onChange={e => handleChange('govtIdNumber', e.target.value)}
                  data-testid="input-govt-id"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="city">City *</Label>
                  <Input
                    id="city"
                    placeholder="City"
                    value={formData.city}
                    onChange={e => handleChange('city', e.target.value)}
                    data-testid="input-city"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="state">State *</Label>
                  <Input
                    id="state"
                    placeholder="State"
                    value={formData.state}
                    onChange={e => handleChange('state', e.target.value)}
                    data-testid="input-state"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="pincode">Pincode</Label>
                <Input
                  id="pincode"
                  placeholder="Pincode"
                  value={formData.pincode}
                  onChange={e => handleChange('pincode', e.target.value)}
                  data-testid="input-pincode"
                />
              </div>

              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mt-4">
                <p className="text-sm text-amber-800">
                  <strong>Note:</strong> Document uploads (ID proof, nursing certification) will be requested after initial review. Our team may contact you for additional verification.
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="flex justify-between mt-6">
          {step > 1 ? (
            <Button variant="outline" onClick={handleBack} data-testid="button-back-step">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
          ) : (
            <div />
          )}

          {step < totalSteps ? (
            <Button onClick={handleNext} data-testid="button-next-step">
              Next
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          ) : (
            <Button onClick={handleSubmit} disabled={loading} data-testid="button-submit-application">
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Submitting...
                </>
              ) : (
                'Submit Application'
              )}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
