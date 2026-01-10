import { useState } from 'react';
import { useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/lib/auth-context';
import { supabase } from '@/lib/supabase';
import { compressImageToWebP, generateFileName } from '@/lib/image-utils';
import { ArrowLeft, ArrowRight, User, GraduationCap, MapPin, Briefcase, CheckCircle, Loader2, Stethoscope, Upload, FileText, LogIn } from 'lucide-react';

interface FormData {
  name: string;
  email: string;
  phone: string;
  qualification: string;
  institution: string;
  graduationYear: string;
  currentCity: string;
  currentState: string;
  currentPincode: string;
  lastEmployer: string;
  lastWorkCity: string;
  lastWorkState: string;
  experienceYears: string;
  experienceDetails: string;
}

const QUALIFICATIONS = [
  'GNM (General Nursing and Midwifery)',
  'B.Sc Nursing',
  'M.Sc Nursing',
  'ANM (Auxiliary Nurse Midwife)',
  'Post Basic B.Sc Nursing',
  'Diploma in Nursing',
  'Other',
];

const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
  'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand',
  'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur',
  'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab',
  'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura',
  'Uttar Pradesh', 'Uttarakhand', 'West Bengal', 'Delhi', 'Chandigarh',
];

export default function NurseApply() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const { user, loading: authLoading } = useAuth();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const [formData, setFormData] = useState<FormData>({
    name: '',
    email: '',
    phone: '',
    qualification: '',
    institution: '',
    graduationYear: '',
    currentCity: '',
    currentState: '',
    currentPincode: '',
    lastEmployer: '',
    lastWorkCity: '',
    lastWorkState: '',
    experienceYears: '',
    experienceDetails: '',
  });

  const [aadhaarFront, setAadhaarFront] = useState<File | null>(null);
  const [aadhaarBack, setAadhaarBack] = useState<File | null>(null);
  const [degreeCertificate, setDegreeCertificate] = useState<File | null>(null);

  const totalSteps = 4;
  const progress = (step / totalSteps) * 100;

  const handleChange = (field: keyof FormData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const validateStep1 = () => {
    if (!formData.name || !formData.email || !formData.phone) {
      toast({ title: 'Please fill in all required fields', variant: 'destructive' });
      return false;
    }
    if (!/^\d{10}$/.test(formData.phone)) {
      toast({ title: 'Please enter a valid 10-digit phone number', variant: 'destructive' });
      return false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      toast({ title: 'Please enter a valid email address', variant: 'destructive' });
      return false;
    }
    return true;
  };

  const validateStep2 = () => {
    if (!formData.qualification || !formData.institution) {
      toast({ title: 'Please fill in qualification and institution', variant: 'destructive' });
      return false;
    }
    return true;
  };

  const validateStep3 = () => {
    if (!formData.currentCity || !formData.currentState) {
      toast({ title: 'Please fill in your current location', variant: 'destructive' });
      return false;
    }
    return true;
  };

  const validateStep4 = () => {
    if (!aadhaarFront || !aadhaarBack) {
      toast({ title: 'Please upload both Aadhaar card images', variant: 'destructive' });
      return false;
    }
    return true;
  };

  const handleNext = () => {
    if (step === 1 && !validateStep1()) return;
    if (step === 2 && !validateStep2()) return;
    if (step === 3 && !validateStep3()) return;
    setStep(prev => prev + 1);
  };

  const handleBack = () => {
    setStep(prev => prev - 1);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, setter: (f: File | null) => void) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast({ title: 'File size must be less than 5MB', variant: 'destructive' });
        return;
      }
      setter(file);
    }
  };

  const uploadFile = async (file: File, prefix: string): Promise<string | null> => {
    if (!user) return null;
    
    try {
      setUploadProgress(`Compressing ${prefix}...`);
      const compressed = await compressImageToWebP(file);
      
      const fileName = generateFileName(file.name, prefix);
      const filePath = `${user.id}/${fileName}`;
      
      setUploadProgress(`Uploading ${prefix}...`);
      const { data, error } = await supabase.storage
        .from('nurse-documents')
        .upload(filePath, compressed, {
          contentType: 'image/webp',
          upsert: false,
        });

      if (error) {
        console.error('Upload error:', error);
        throw error;
      }

      const { data: urlData } = supabase.storage
        .from('nurse-documents')
        .getPublicUrl(filePath);

      return urlData.publicUrl;
    } catch (error) {
      console.error(`Error uploading ${prefix}:`, error);
      return null;
    }
  };

  const handleSubmit = async () => {
    if (!validateStep4()) return;
    if (!user) {
      toast({ title: 'Please sign in to submit your application', variant: 'destructive' });
      return;
    }

    setLoading(true);
    try {
      let aadhaarFrontUrl = null;
      let aadhaarBackUrl = null;
      let degreeCertificateUrl = null;

      if (aadhaarFront) {
        aadhaarFrontUrl = await uploadFile(aadhaarFront, 'aadhaar_front');
      }
      if (aadhaarBack) {
        aadhaarBackUrl = await uploadFile(aadhaarBack, 'aadhaar_back');
      }
      if (degreeCertificate) {
        degreeCertificateUrl = await uploadFile(degreeCertificate, 'degree_cert');
      }

      setUploadProgress('Submitting application...');

      const applicationData = {
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        qualification: formData.qualification,
        institution: formData.institution,
        graduationYear: formData.graduationYear ? parseInt(formData.graduationYear) : null,
        currentCity: formData.currentCity,
        currentState: formData.currentState,
        currentPincode: formData.currentPincode,
        lastEmployer: formData.lastEmployer,
        lastWorkCity: formData.lastWorkCity,
        lastWorkState: formData.lastWorkState,
        experienceYears: formData.experienceYears ? parseInt(formData.experienceYears) : null,
        experienceDetails: formData.experienceDetails,
        aadhaarFrontUrl,
        aadhaarBackUrl,
        degreeCertificateUrl,
      };

      const response = await fetch('/api/nurse-applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(applicationData),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to submit application');
      }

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
      setUploadProgress('');
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-emerald-50 to-white flex items-center justify-center p-4">
        <Card className="w-full max-w-md text-center">
          <CardHeader>
            <div className="mx-auto w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mb-4">
              <Stethoscope className="w-8 h-8 text-emerald-600" />
            </div>
            <CardTitle className="text-2xl">Apply as Nurse</CardTitle>
            <CardDescription className="text-base mt-2">
              Please sign in first to submit your application. This helps us securely store your documents.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button 
              onClick={() => navigate('/login?redirect=/nurse/apply')} 
              className="w-full bg-emerald-600 hover:bg-emerald-700"
              data-testid="button-sign-in"
            >
              <LogIn className="w-4 h-4 mr-2" />
              Sign In to Continue
            </Button>
            <Button variant="outline" onClick={() => navigate('/')} className="w-full" data-testid="button-go-home">
              Back to Home
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-emerald-50 to-white flex items-center justify-center p-4">
        <Card className="w-full max-w-md text-center">
          <CardHeader>
            <div className="mx-auto w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mb-4">
              <CheckCircle className="w-8 h-8 text-emerald-600" />
            </div>
            <CardTitle className="text-2xl">Application Submitted!</CardTitle>
            <CardDescription className="text-base mt-2">
              Thank you for applying to join immidit as a nurse. Our team will review your application and contact you within 5-7 business days.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 text-left">
              <p className="text-sm text-amber-800">
                <strong>What happens next?</strong>
              </p>
              <ul className="text-sm text-amber-700 mt-2 space-y-1">
                <li>• Our team will verify your documents</li>
                <li>• You may receive a call for verification</li>
                <li>• Once approved, you'll receive login credentials</li>
              </ul>
            </div>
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
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-100">
        <div className="max-w-lg mx-auto px-4 py-4 flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => step > 1 ? handleBack() : navigate('/')} data-testid="button-back">
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div className="flex-1">
            <h1 className="font-semibold text-lg">Apply as Nurse</h1>
            <p className="text-xs text-gray-500">Step {step} of {totalSteps}</p>
          </div>
          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
            <Stethoscope className="w-5 h-5 text-primary" />
          </div>
        </div>
        <Progress value={progress} className="h-1" />
      </header>

      <main className="max-w-lg mx-auto px-4 py-6">
        {step === 1 && (
          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                  <User className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <CardTitle className="text-lg">Personal Details</CardTitle>
                  <CardDescription>Tell us about yourself</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="name">Full Name *</Label>
                <Input
                  id="name"
                  placeholder="Enter your full name"
                  value={formData.name}
                  onChange={(e) => handleChange('name', e.target.value)}
                  data-testid="input-name"
                />
              </div>
              <div>
                <Label htmlFor="email">Email Address *</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="your.email@example.com"
                  value={formData.email}
                  onChange={(e) => handleChange('email', e.target.value)}
                  data-testid="input-email"
                />
              </div>
              <div>
                <Label htmlFor="phone">Mobile Number *</Label>
                <Input
                  id="phone"
                  type="tel"
                  placeholder="10-digit mobile number"
                  value={formData.phone}
                  onChange={(e) => handleChange('phone', e.target.value.replace(/\D/g, '').slice(0, 10))}
                  data-testid="input-phone"
                />
              </div>
            </CardContent>
          </Card>
        )}

        {step === 2 && (
          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                  <GraduationCap className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <CardTitle className="text-lg">Qualification Details</CardTitle>
                  <CardDescription>Your nursing education</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Qualification *</Label>
                <Select value={formData.qualification} onValueChange={(v) => handleChange('qualification', v)}>
                  <SelectTrigger data-testid="select-qualification">
                    <SelectValue placeholder="Select your qualification" />
                  </SelectTrigger>
                  <SelectContent>
                    {QUALIFICATIONS.map((q) => (
                      <SelectItem key={q} value={q}>{q}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="institution">Institution/College *</Label>
                <Input
                  id="institution"
                  placeholder="Name of your nursing college"
                  value={formData.institution}
                  onChange={(e) => handleChange('institution', e.target.value)}
                  data-testid="input-institution"
                />
              </div>
              <div>
                <Label htmlFor="graduationYear">Year of Graduation</Label>
                <Input
                  id="graduationYear"
                  type="number"
                  placeholder="e.g., 2020"
                  value={formData.graduationYear}
                  onChange={(e) => handleChange('graduationYear', e.target.value)}
                  data-testid="input-graduation-year"
                />
              </div>
            </CardContent>
          </Card>
        )}

        {step === 3 && (
          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                  <Briefcase className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <CardTitle className="text-lg">Location & Experience</CardTitle>
                  <CardDescription>Where you are and where you've worked</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <h4 className="font-medium text-sm text-gray-700 flex items-center gap-2">
                  <MapPin className="w-4 h-4" /> Current Location
                </h4>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="currentCity">City *</Label>
                    <Input
                      id="currentCity"
                      placeholder="Your city"
                      value={formData.currentCity}
                      onChange={(e) => handleChange('currentCity', e.target.value)}
                      data-testid="input-current-city"
                    />
                  </div>
                  <div>
                    <Label>State *</Label>
                    <Select value={formData.currentState} onValueChange={(v) => handleChange('currentState', v)}>
                      <SelectTrigger data-testid="select-current-state">
                        <SelectValue placeholder="State" />
                      </SelectTrigger>
                      <SelectContent>
                        {INDIAN_STATES.map((s) => (
                          <SelectItem key={s} value={s}>{s}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div>
                  <Label htmlFor="currentPincode">Pincode</Label>
                  <Input
                    id="currentPincode"
                    placeholder="6-digit pincode"
                    value={formData.currentPincode}
                    onChange={(e) => handleChange('currentPincode', e.target.value.replace(/\D/g, '').slice(0, 6))}
                    data-testid="input-current-pincode"
                  />
                </div>
              </div>

              <div className="border-t pt-4 space-y-4">
                <h4 className="font-medium text-sm text-gray-700 flex items-center gap-2">
                  <Briefcase className="w-4 h-4" /> Last Work Experience
                </h4>
                <div>
                  <Label htmlFor="lastEmployer">Last Employer/Hospital</Label>
                  <Input
                    id="lastEmployer"
                    placeholder="Name of hospital/clinic"
                    value={formData.lastEmployer}
                    onChange={(e) => handleChange('lastEmployer', e.target.value)}
                    data-testid="input-last-employer"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="lastWorkCity">City</Label>
                    <Input
                      id="lastWorkCity"
                      placeholder="Work city"
                      value={formData.lastWorkCity}
                      onChange={(e) => handleChange('lastWorkCity', e.target.value)}
                      data-testid="input-last-work-city"
                    />
                  </div>
                  <div>
                    <Label>State</Label>
                    <Select value={formData.lastWorkState} onValueChange={(v) => handleChange('lastWorkState', v)}>
                      <SelectTrigger data-testid="select-last-work-state">
                        <SelectValue placeholder="State" />
                      </SelectTrigger>
                      <SelectContent>
                        {INDIAN_STATES.map((s) => (
                          <SelectItem key={s} value={s}>{s}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div>
                  <Label htmlFor="experienceYears">Years of Experience</Label>
                  <Select value={formData.experienceYears} onValueChange={(v) => handleChange('experienceYears', v)}>
                    <SelectTrigger data-testid="select-experience-years">
                      <SelectValue placeholder="Select experience" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="0">Fresher (0 years)</SelectItem>
                      <SelectItem value="1">1 year</SelectItem>
                      <SelectItem value="2">2 years</SelectItem>
                      <SelectItem value="3">3 years</SelectItem>
                      <SelectItem value="4">4 years</SelectItem>
                      <SelectItem value="5">5+ years</SelectItem>
                      <SelectItem value="10">10+ years</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="experienceDetails">Experience Details</Label>
                  <Textarea
                    id="experienceDetails"
                    placeholder="Briefly describe your work experience, specializations, and skills..."
                    value={formData.experienceDetails}
                    onChange={(e) => handleChange('experienceDetails', e.target.value)}
                    rows={3}
                    data-testid="textarea-experience"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {step === 4 && (
          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                  <FileText className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <CardTitle className="text-lg">Document Upload</CardTitle>
                  <CardDescription>Upload required documents for verification</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
                <p className="text-sm text-amber-800">
                  Documents are required for identity verification. All information is kept confidential.
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <Label className="mb-2 block">Aadhaar Card (Front) *</Label>
                  <div className="border-2 border-dashed border-gray-200 rounded-lg p-4 text-center hover:border-primary/50 transition-colors">
                    <input
                      type="file"
                      accept="image/*,.pdf"
                      onChange={(e) => handleFileChange(e, setAadhaarFront)}
                      className="hidden"
                      id="aadhaar-front"
                      data-testid="input-aadhaar-front"
                    />
                    <label htmlFor="aadhaar-front" className="cursor-pointer">
                      {aadhaarFront ? (
                        <div className="flex items-center justify-center gap-2 text-emerald-600">
                          <CheckCircle className="w-5 h-5" />
                          <span className="text-sm">{aadhaarFront.name}</span>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center gap-2 text-gray-500">
                          <Upload className="w-8 h-8" />
                          <span className="text-sm">Click to upload front side</span>
                        </div>
                      )}
                    </label>
                  </div>
                </div>

                <div>
                  <Label className="mb-2 block">Aadhaar Card (Back) *</Label>
                  <div className="border-2 border-dashed border-gray-200 rounded-lg p-4 text-center hover:border-primary/50 transition-colors">
                    <input
                      type="file"
                      accept="image/*,.pdf"
                      onChange={(e) => handleFileChange(e, setAadhaarBack)}
                      className="hidden"
                      id="aadhaar-back"
                      data-testid="input-aadhaar-back"
                    />
                    <label htmlFor="aadhaar-back" className="cursor-pointer">
                      {aadhaarBack ? (
                        <div className="flex items-center justify-center gap-2 text-emerald-600">
                          <CheckCircle className="w-5 h-5" />
                          <span className="text-sm">{aadhaarBack.name}</span>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center gap-2 text-gray-500">
                          <Upload className="w-8 h-8" />
                          <span className="text-sm">Click to upload back side</span>
                        </div>
                      )}
                    </label>
                  </div>
                </div>

                <div>
                  <Label className="mb-2 block">Degree Certificate (Optional)</Label>
                  <div className="border-2 border-dashed border-gray-200 rounded-lg p-4 text-center hover:border-primary/50 transition-colors">
                    <input
                      type="file"
                      accept="image/*,.pdf"
                      onChange={(e) => handleFileChange(e, setDegreeCertificate)}
                      className="hidden"
                      id="degree-cert"
                      data-testid="input-degree-certificate"
                    />
                    <label htmlFor="degree-cert" className="cursor-pointer">
                      {degreeCertificate ? (
                        <div className="flex items-center justify-center gap-2 text-emerald-600">
                          <CheckCircle className="w-5 h-5" />
                          <span className="text-sm">{degreeCertificate.name}</span>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center gap-2 text-gray-500">
                          <Upload className="w-8 h-8" />
                          <span className="text-sm">Click to upload certificate</span>
                        </div>
                      )}
                    </label>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="mt-6 flex gap-3">
          {step > 1 && (
            <Button variant="outline" onClick={handleBack} className="flex-1" data-testid="button-prev">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
          )}
          {step < totalSteps ? (
            <Button onClick={handleNext} className="flex-1" data-testid="button-next">
              Continue
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          ) : (
            <Button onClick={handleSubmit} disabled={loading} className="flex-1" data-testid="button-submit">
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  {uploadProgress || 'Submitting...'}
                </>
              ) : (
                'Submit Application'
              )}
            </Button>
          )}
        </div>
      </main>
    </div>
  );
}
