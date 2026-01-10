import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  Clock, 
  MapPin, 
  Navigation, 
  Check, 
  X, 
  Phone,
  ChevronRight,
  Star,
  Calendar,
  DollarSign,
  AlertCircle,
  CheckCircle2,
  User,
  Activity,
  FileText,
  Loader2,
  Stethoscope,
  LogIn
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/lib/auth-context';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';

interface Assignment {
  id: string;
  booking_id: string;
  nurse_id: string;
  status: string;
  assigned_at: string;
  accepted_at: string | null;
  checkin_at: string | null;
  completed_at: string | null;
  booking: {
    id: string;
    service_type: string;
    service_name: string;
    scheduled_date: string;
    scheduled_time: string;
    total_price: number;
    patient_notes: string | null;
    user: {
      id: string;
      full_name: string;
      phone: string;
    };
    address: {
      line1?: string;
      full?: string;
      city?: string;
      lat?: string;
      lng?: string;
    };
  };
}

interface NurseProfile {
  id: string;
  profile_id: string;
  name: string;
  status: string;
  rating: string;
  reviews: number;
  verified: boolean;
  available: boolean;
}

interface VitalsFormData {
  bloodPressureSystolic: string;
  bloodPressureDiastolic: string;
  pulse: string;
  temperature: string;
  oxygenSaturation: string;
  respirationRate: string;
  weight: string;
  bloodGlucose: string;
  notes: string;
}

const initialVitals: VitalsFormData = {
  bloodPressureSystolic: '',
  bloodPressureDiastolic: '',
  pulse: '',
  temperature: '',
  oxygenSaturation: '',
  respirationRate: '',
  weight: '',
  bloodGlucose: '',
  notes: '',
};

export default function NurseDashboard() {
  const [, navigate] = useLocation();
  const { user, loading: authLoading } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [activeTab, setActiveTab] = useState('pending');
  const [selectedAssignment, setSelectedAssignment] = useState<Assignment | null>(null);
  const [vitals, setVitals] = useState<VitalsFormData>(initialVitals);
  const [careNote, setCareNote] = useState('');
  const [isOnline, setIsOnline] = useState(true);
  const [currentStep, setCurrentStep] = useState<'details' | 'vitals' | 'notes' | 'complete'>('details');

  // Fetch nurse profile
  const { data: nurseProfile, isLoading: nurseLoading } = useQuery<NurseProfile>({
    queryKey: ['nurse-profile', user?.id],
    queryFn: async () => {
      const res = await fetch(`/api/nurse/profile/${user?.id}`);
      if (!res.ok) {
        if (res.status === 404) return null;
        throw new Error('Failed to fetch nurse profile');
      }
      return res.json();
    },
    enabled: !!user?.id,
  });

  // Fetch assignments
  const { data: assignments = [], isLoading: assignmentsLoading } = useQuery<Assignment[]>({
    queryKey: ['nurse-assignments', nurseProfile?.id],
    queryFn: async () => {
      const res = await fetch(`/api/nurse/${nurseProfile?.id}/assignments`);
      if (!res.ok) throw new Error('Failed to fetch assignments');
      return res.json();
    },
    enabled: !!nurseProfile?.id,
  });

  // Update assignment mutation
  const updateAssignment = useMutation({
    mutationFn: async ({ id, status, ...rest }: { id: string; status: string; [key: string]: any }) => {
      const res = await fetch(`/api/nurse/assignment/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, ...rest }),
      });
      if (!res.ok) throw new Error('Failed to update assignment');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['nurse-assignments'] });
    },
  });

  // Submit vitals mutation
  const submitVitals = useMutation({
    mutationFn: async (data: any) => {
      const res = await fetch('/api/vitals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('Failed to submit vitals');
      return res.json();
    },
  });

  // Submit care note mutation
  const submitCareNote = useMutation({
    mutationFn: async (data: any) => {
      const res = await fetch('/api/care-notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('Failed to submit care note');
      return res.json();
    },
  });

  const pendingAssignments = assignments.filter(a => a.status === 'pending');
  const activeAssignments = assignments.filter(a => ['accepted', 'checked_in'].includes(a.status));
  const completedAssignments = assignments.filter(a => a.status === 'completed');

  const handleAccept = async (assignment: Assignment) => {
    try {
      await updateAssignment.mutateAsync({ id: assignment.id, status: 'accepted' });
      toast({ title: 'Job accepted!' });
    } catch (error) {
      toast({ title: 'Failed to accept job', variant: 'destructive' });
    }
  };

  const handleReject = async (assignment: Assignment) => {
    try {
      await updateAssignment.mutateAsync({ 
        id: assignment.id, 
        status: 'rejected',
        rejectionReason: 'Declined by nurse'
      });
      toast({ title: 'Job declined' });
    } catch (error) {
      toast({ title: 'Failed to decline job', variant: 'destructive' });
    }
  };

  const handleCheckin = async () => {
    if (!selectedAssignment) return;
    
    try {
      // Get current location
      let lat = '', lng = '';
      if (navigator.geolocation) {
        const position = await new Promise<GeolocationPosition>((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject);
        }).catch(() => null);
        
        if (position) {
          lat = position.coords.latitude.toString();
          lng = position.coords.longitude.toString();
        }
      }

      await updateAssignment.mutateAsync({
        id: selectedAssignment.id,
        status: 'checked_in',
        checkinLatitude: lat,
        checkinLongitude: lng,
      });
      
      setCurrentStep('vitals');
      toast({ title: 'Checked in successfully!' });
    } catch (error) {
      toast({ title: 'Failed to check in', variant: 'destructive' });
    }
  };

  const handleSubmitVitals = async () => {
    if (!selectedAssignment || !nurseProfile) return;

    try {
      await submitVitals.mutateAsync({
        bookingId: selectedAssignment.booking_id,
        nurseId: nurseProfile.id,
        bloodPressureSystolic: vitals.bloodPressureSystolic ? parseInt(vitals.bloodPressureSystolic) : null,
        bloodPressureDiastolic: vitals.bloodPressureDiastolic ? parseInt(vitals.bloodPressureDiastolic) : null,
        pulse: vitals.pulse ? parseInt(vitals.pulse) : null,
        temperature: vitals.temperature || null,
        oxygenSaturation: vitals.oxygenSaturation ? parseInt(vitals.oxygenSaturation) : null,
        respirationRate: vitals.respirationRate ? parseInt(vitals.respirationRate) : null,
        weight: vitals.weight || null,
        bloodGlucose: vitals.bloodGlucose ? parseInt(vitals.bloodGlucose) : null,
        notes: vitals.notes || null,
      });

      setCurrentStep('notes');
      toast({ title: 'Vitals recorded!' });
    } catch (error) {
      toast({ title: 'Failed to record vitals', variant: 'destructive' });
    }
  };

  const handleSubmitNotes = async () => {
    if (!selectedAssignment || !nurseProfile) return;

    try {
      if (careNote.trim()) {
        await submitCareNote.mutateAsync({
          bookingId: selectedAssignment.booking_id,
          nurseId: nurseProfile.id,
          noteText: careNote,
        });
      }

      setCurrentStep('complete');
    } catch (error) {
      toast({ title: 'Failed to save notes', variant: 'destructive' });
    }
  };

  const handleCompleteVisit = async () => {
    if (!selectedAssignment) return;

    try {
      await updateAssignment.mutateAsync({
        id: selectedAssignment.id,
        status: 'completed',
      });

      toast({ title: 'Visit completed successfully!' });
      setSelectedAssignment(null);
      setVitals(initialVitals);
      setCareNote('');
      setCurrentStep('details');
    } catch (error) {
      toast({ title: 'Failed to complete visit', variant: 'destructive' });
    }
  };

  // Loading states
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  // Not logged in
  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="max-w-md w-full p-8 text-center">
          <Stethoscope className="w-16 h-16 text-emerald-600 mx-auto mb-4" />
          <h1 className="text-2xl font-bold mb-2">Nurse Portal</h1>
          <p className="text-gray-500 mb-6">Please login with your registered phone number to access the nurse dashboard</p>
          <Button onClick={() => navigate('/nurse/login')} className="w-full bg-emerald-600 hover:bg-emerald-700" data-testid="button-login">
            <LogIn className="w-4 h-4 mr-2" />
            Nurse Login
          </Button>
          <div className="mt-4">
            <p className="text-sm text-gray-500 mb-2">Want to join as a nurse?</p>
            <Button variant="outline" onClick={() => navigate('/nurse/apply')} className="w-full" data-testid="button-apply">
              Apply Now
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  // Not a nurse yet
  if (nurseLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!nurseProfile) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="max-w-md w-full p-8 text-center">
          <Stethoscope className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h1 className="text-2xl font-bold mb-2">Not Registered as Nurse</h1>
          <p className="text-gray-500 mb-6">You haven't registered as a nurse yet. Apply to join our team!</p>
          <Button onClick={() => navigate('/nurse/apply')} className="w-full" data-testid="button-apply">
            Apply to Join
          </Button>
        </Card>
      </div>
    );
  }

  if (nurseProfile.status === 'pending') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="max-w-md w-full p-8 text-center">
          <Clock className="w-16 h-16 text-amber-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold mb-2">Application Pending</h1>
          <p className="text-gray-500 mb-4">Your application is under review. We'll notify you once it's approved.</p>
          <Badge className="bg-amber-100 text-amber-700">Pending Approval</Badge>
        </Card>
      </div>
    );
  }

  if (nurseProfile.status === 'rejected') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="max-w-md w-full p-8 text-center">
          <X className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold mb-2">Application Rejected</h1>
          <p className="text-gray-500 mb-4">Unfortunately, your application was not approved. Please contact support for more information.</p>
          <Button variant="outline" onClick={() => navigate('/')}>Go Home</Button>
        </Card>
      </div>
    );
  }

  // Active visit flow
  if (selectedAssignment) {
    const booking = selectedAssignment.booking;
    
    return (
      <div className="min-h-screen bg-gray-50">
        <header className="sticky top-0 z-50 bg-white border-b">
          <div className="max-w-lg mx-auto px-4 py-4">
            <div className="flex items-center justify-between">
              <Button variant="ghost" size="icon" onClick={() => {
                setSelectedAssignment(null);
                setCurrentStep('details');
                setVitals(initialVitals);
                setCareNote('');
              }}>
                <X className="w-5 h-5" />
              </Button>
              <h1 className="font-semibold">
                {currentStep === 'details' && 'Visit Details'}
                {currentStep === 'vitals' && 'Record Vitals'}
                {currentStep === 'notes' && 'Care Notes'}
                {currentStep === 'complete' && 'Complete Visit'}
              </h1>
              <Badge className={cn(
                selectedAssignment.status === 'checked_in' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'
              )}>
                {selectedAssignment.status === 'checked_in' ? 'In Progress' : 'Accepted'}
              </Badge>
            </div>
          </div>
        </header>

        <main className="max-w-lg mx-auto px-4 py-6 pb-32">
          {/* Progress indicator */}
          <div className="flex items-center justify-between mb-6">
            {['details', 'vitals', 'notes', 'complete'].map((step, idx) => (
              <div key={step} className="flex items-center">
                <div className={cn(
                  "w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium",
                  currentStep === step ? "bg-primary text-white" :
                  ['details', 'vitals', 'notes', 'complete'].indexOf(currentStep) > idx ? "bg-green-500 text-white" :
                  "bg-gray-200 text-gray-500"
                )}>
                  {['details', 'vitals', 'notes', 'complete'].indexOf(currentStep) > idx ? <Check className="w-4 h-4" /> : idx + 1}
                </div>
                {idx < 3 && <div className="w-12 h-0.5 bg-gray-200 mx-1" />}
              </div>
            ))}
          </div>

          {currentStep === 'details' && (
            <>
              <Card className="p-5 mb-6">
                <div className="flex items-start gap-4 mb-4">
                  <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                    <User className="w-6 h-6 text-primary" />
                  </div>
                  <div className="flex-1">
                    <h2 className="font-semibold text-gray-900">{booking?.user?.full_name || 'Patient'}</h2>
                    <p className="text-sm text-gray-500">{booking?.service_name}</p>
                  </div>
                  {booking?.user?.phone && (
                    <Button variant="outline" size="icon" asChild>
                      <a href={`tel:${booking.user.phone}`}>
                        <Phone className="w-4 h-4" />
                      </a>
                    </Button>
                  )}
                </div>

                <div className="flex items-center gap-2 text-sm text-gray-600 mb-2">
                  <MapPin className="w-4 h-4" />
                  <span>{booking?.address?.full || booking?.address?.line1 || 'Address not available'}</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-600 mb-4">
                  <Clock className="w-4 h-4" />
                  <span>
                    {booking?.scheduled_date && format(new Date(booking.scheduled_date), 'MMM d, yyyy')} at {booking?.scheduled_time}
                  </span>
                </div>

                {booking?.patient_notes && (
                  <div className="bg-gray-50 rounded-lg p-3 mt-4">
                    <p className="text-sm font-medium text-gray-700 mb-1">Patient Notes:</p>
                    <p className="text-sm text-gray-600">{booking.patient_notes}</p>
                  </div>
                )}
              </Card>

              {booking?.address?.lat && booking?.address?.lng && (
                <Button 
                  variant="outline" 
                  className="w-full mb-4"
                  onClick={() => window.open(`https://www.google.com/maps/dir/?api=1&destination=${booking.address.lat},${booking.address.lng}`, '_blank')}
                  data-testid="button-navigate"
                >
                  <Navigation className="w-4 h-4 mr-2" />
                  Navigate to Patient
                </Button>
              )}
            </>
          )}

          {currentStep === 'vitals' && (
            <Card className="p-5">
              <div className="flex items-center gap-2 mb-4">
                <Activity className="w-5 h-5 text-primary" />
                <h3 className="font-semibold">Patient Vitals</h3>
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>BP Systolic (mmHg)</Label>
                    <Input
                      type="number"
                      placeholder="120"
                      value={vitals.bloodPressureSystolic}
                      onChange={e => setVitals(v => ({ ...v, bloodPressureSystolic: e.target.value }))}
                      data-testid="input-bp-systolic"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>BP Diastolic (mmHg)</Label>
                    <Input
                      type="number"
                      placeholder="80"
                      value={vitals.bloodPressureDiastolic}
                      onChange={e => setVitals(v => ({ ...v, bloodPressureDiastolic: e.target.value }))}
                      data-testid="input-bp-diastolic"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Pulse (bpm)</Label>
                    <Input
                      type="number"
                      placeholder="72"
                      value={vitals.pulse}
                      onChange={e => setVitals(v => ({ ...v, pulse: e.target.value }))}
                      data-testid="input-pulse"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Temperature (°C)</Label>
                    <Input
                      type="text"
                      placeholder="37.0"
                      value={vitals.temperature}
                      onChange={e => setVitals(v => ({ ...v, temperature: e.target.value }))}
                      data-testid="input-temperature"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>SpO2 (%)</Label>
                    <Input
                      type="number"
                      placeholder="98"
                      value={vitals.oxygenSaturation}
                      onChange={e => setVitals(v => ({ ...v, oxygenSaturation: e.target.value }))}
                      data-testid="input-spo2"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Respiration Rate</Label>
                    <Input
                      type="number"
                      placeholder="16"
                      value={vitals.respirationRate}
                      onChange={e => setVitals(v => ({ ...v, respirationRate: e.target.value }))}
                      data-testid="input-respiration"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Weight (kg)</Label>
                    <Input
                      type="text"
                      placeholder="70"
                      value={vitals.weight}
                      onChange={e => setVitals(v => ({ ...v, weight: e.target.value }))}
                      data-testid="input-weight"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Blood Glucose (mg/dL)</Label>
                    <Input
                      type="number"
                      placeholder="100"
                      value={vitals.bloodGlucose}
                      onChange={e => setVitals(v => ({ ...v, bloodGlucose: e.target.value }))}
                      data-testid="input-glucose"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Additional Notes</Label>
                  <Textarea
                    placeholder="Any observations about the patient's condition..."
                    value={vitals.notes}
                    onChange={e => setVitals(v => ({ ...v, notes: e.target.value }))}
                    rows={3}
                    data-testid="textarea-vitals-notes"
                  />
                </div>
              </div>
            </Card>
          )}

          {currentStep === 'notes' && (
            <Card className="p-5">
              <div className="flex items-center gap-2 mb-4">
                <FileText className="w-5 h-5 text-primary" />
                <h3 className="font-semibold">Care Notes</h3>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Service Notes</Label>
                  <Textarea
                    placeholder="Describe the care provided, patient response, any concerns..."
                    value={careNote}
                    onChange={e => setCareNote(e.target.value)}
                    rows={6}
                    data-testid="textarea-care-notes"
                  />
                </div>

                <div className="bg-blue-50 rounded-lg p-3">
                  <p className="text-sm text-blue-700">
                    These notes will be visible to the patient and admin. Include relevant details about the care provided.
                  </p>
                </div>
              </div>
            </Card>
          )}

          {currentStep === 'complete' && (
            <Card className="p-5 text-center">
              <CheckCircle2 className="w-16 h-16 text-green-500 mx-auto mb-4" />
              <h3 className="font-semibold text-xl mb-2">Ready to Complete</h3>
              <p className="text-gray-500 mb-4">
                Review completed. Click below to finalize the visit.
              </p>

              <div className="bg-gray-50 rounded-lg p-4 text-left mb-4">
                <p className="text-sm font-medium mb-2">Visit Summary:</p>
                <ul className="text-sm text-gray-600 space-y-1">
                  <li>• Patient: {selectedAssignment.booking?.user?.full_name}</li>
                  <li>• Service: {selectedAssignment.booking?.service_name}</li>
                  <li>• Vitals recorded: Yes</li>
                  <li>• Care notes: {careNote ? 'Added' : 'None'}</li>
                </ul>
              </div>
            </Card>
          )}
        </main>

        <div className="fixed bottom-0 left-0 right-0 bg-white border-t p-4">
          <div className="max-w-lg mx-auto">
            {currentStep === 'details' && selectedAssignment.status === 'accepted' && (
              <Button className="w-full h-12" onClick={handleCheckin} data-testid="button-checkin">
                <LogIn className="w-5 h-5 mr-2" />
                Check In at Location
              </Button>
            )}
            {currentStep === 'details' && selectedAssignment.status === 'checked_in' && (
              <Button className="w-full h-12" onClick={() => setCurrentStep('vitals')} data-testid="button-record-vitals">
                <Activity className="w-5 h-5 mr-2" />
                Record Vitals
              </Button>
            )}
            {currentStep === 'vitals' && (
              <Button 
                className="w-full h-12" 
                onClick={handleSubmitVitals}
                disabled={submitVitals.isPending}
                data-testid="button-submit-vitals"
              >
                {submitVitals.isPending ? <Loader2 className="w-5 h-5 mr-2 animate-spin" /> : <ChevronRight className="w-5 h-5 mr-2" />}
                Continue to Notes
              </Button>
            )}
            {currentStep === 'notes' && (
              <Button 
                className="w-full h-12" 
                onClick={handleSubmitNotes}
                disabled={submitCareNote.isPending}
                data-testid="button-submit-notes"
              >
                {submitCareNote.isPending ? <Loader2 className="w-5 h-5 mr-2 animate-spin" /> : <ChevronRight className="w-5 h-5 mr-2" />}
                Review & Complete
              </Button>
            )}
            {currentStep === 'complete' && (
              <Button 
                className="w-full h-12 bg-green-600 hover:bg-green-700" 
                onClick={handleCompleteVisit}
                disabled={updateAssignment.isPending}
                data-testid="button-complete-visit"
              >
                {updateAssignment.isPending ? <Loader2 className="w-5 h-5 mr-2 animate-spin" /> : <CheckCircle2 className="w-5 h-5 mr-2" />}
                Complete Visit
              </Button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Main dashboard
  return (
    <div className="min-h-screen bg-gray-50">
      <header className="sticky top-0 z-50 bg-white border-b">
        <div className="max-w-3xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="font-bold text-xl text-gray-900">Nurse Dashboard</h1>
              <p className="text-sm text-gray-500">Welcome, {nurseProfile.name}</p>
            </div>
            <div className="flex items-center gap-3">
              <Button
                variant={isOnline ? 'default' : 'outline'}
                size="sm"
                onClick={() => setIsOnline(!isOnline)}
                className={isOnline ? 'bg-green-600 hover:bg-green-700' : ''}
                data-testid="button-toggle-online"
              >
                <span className={cn(
                  "w-2 h-2 rounded-full mr-2",
                  isOnline ? "bg-white" : "bg-gray-400"
                )} />
                {isOnline ? 'Online' : 'Offline'}
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6">
        <div className="grid grid-cols-3 gap-4 mb-6">
          <Card className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <Calendar className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{completedAssignments.length}</p>
                <p className="text-xs text-gray-500">Completed</p>
              </div>
            </div>
          </Card>
          <Card className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center">
                <DollarSign className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">
                  ₹{completedAssignments.reduce((sum, a) => sum + (a.booking?.total_price || 0), 0)}
                </p>
                <p className="text-xs text-gray-500">Earnings</p>
              </div>
            </div>
          </Card>
          <Card className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-amber-100 flex items-center justify-center">
                <Star className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{nurseProfile.rating}</p>
                <p className="text-xs text-gray-500">Rating</p>
              </div>
            </div>
          </Card>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-3 mb-6">
            <TabsTrigger value="pending">
              New ({pendingAssignments.length})
            </TabsTrigger>
            <TabsTrigger value="active">
              Active ({activeAssignments.length})
            </TabsTrigger>
            <TabsTrigger value="completed">
              Done ({completedAssignments.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="pending" className="space-y-4">
            {!isOnline ? (
              <Card className="p-8 text-center">
                <AlertCircle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <h3 className="font-semibold text-gray-900 mb-2">You're offline</h3>
                <p className="text-gray-500 mb-4">Go online to see new jobs</p>
                <Button onClick={() => setIsOnline(true)}>Go Online</Button>
              </Card>
            ) : assignmentsLoading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
              </div>
            ) : pendingAssignments.length === 0 ? (
              <Card className="p-8 text-center">
                <Clock className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <h3 className="font-semibold text-gray-900 mb-2">No new jobs</h3>
                <p className="text-gray-500">New assignments will appear here</p>
              </Card>
            ) : (
              pendingAssignments.map(assignment => (
                <AssignmentCard 
                  key={assignment.id} 
                  assignment={assignment} 
                  onAccept={() => handleAccept(assignment)}
                  onReject={() => handleReject(assignment)}
                />
              ))
            )}
          </TabsContent>

          <TabsContent value="active" className="space-y-4">
            {activeAssignments.length === 0 ? (
              <Card className="p-8 text-center">
                <Calendar className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <h3 className="font-semibold text-gray-900 mb-2">No active jobs</h3>
                <p className="text-gray-500">Accept jobs from the New tab</p>
              </Card>
            ) : (
              activeAssignments.map(assignment => (
                <AssignmentCard 
                  key={assignment.id} 
                  assignment={assignment} 
                  onStart={() => setSelectedAssignment(assignment)}
                  isActive
                />
              ))
            )}
          </TabsContent>

          <TabsContent value="completed" className="space-y-4">
            {completedAssignments.length === 0 ? (
              <Card className="p-8 text-center">
                <Check className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <h3 className="font-semibold text-gray-900 mb-2">No completed jobs yet</h3>
                <p className="text-gray-500">Completed visits will appear here</p>
              </Card>
            ) : (
              completedAssignments.map(assignment => (
                <AssignmentCard key={assignment.id} assignment={assignment} isCompleted />
              ))
            )}
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}

function AssignmentCard({ 
  assignment, 
  onAccept, 
  onReject,
  onStart,
  isActive = false,
  isCompleted = false
}: { 
  assignment: Assignment; 
  onAccept?: () => void;
  onReject?: () => void;
  onStart?: () => void;
  isActive?: boolean;
  isCompleted?: boolean;
}) {
  const booking = assignment.booking;
  
  return (
    <Card className="p-5" data-testid={`assignment-${assignment.id}`}>
      <div className="flex items-start justify-between mb-3">
        <div>
          <h3 className="font-semibold text-gray-900">{booking?.service_name || 'Service'}</h3>
          <p className="text-sm text-gray-500">{booking?.user?.full_name || 'Patient'}</p>
        </div>
        <div className="text-right">
          <p className="font-bold text-primary">₹{booking?.total_price || 0}</p>
        </div>
      </div>

      <div className="flex items-center gap-4 text-sm text-gray-600 mb-4">
        <div className="flex items-center gap-1">
          <Clock className="w-4 h-4" />
          <span>
            {booking?.scheduled_date && format(new Date(booking.scheduled_date), 'MMM d')}, {booking?.scheduled_time}
          </span>
        </div>
      </div>

      <div className="flex items-start gap-2 text-sm text-gray-600 mb-4">
        <MapPin className="w-4 h-4 shrink-0 mt-0.5" />
        <span>{booking?.address?.full || booking?.address?.line1 || 'Address not available'}</span>
      </div>

      {!isCompleted && !isActive && (
        <div className="flex gap-2">
          <Button variant="outline" className="flex-1" onClick={onReject} data-testid={`button-reject-${assignment.id}`}>
            <X className="w-4 h-4 mr-1" />
            Decline
          </Button>
          <Button className="flex-1" onClick={onAccept} data-testid={`button-accept-${assignment.id}`}>
            <Check className="w-4 h-4 mr-1" />
            Accept
          </Button>
        </div>
      )}

      {isActive && (
        <div className="flex gap-2">
          {booking?.address?.lat && booking?.address?.lng && (
            <Button 
              variant="outline" 
              className="flex-1"
              onClick={() => window.open(`https://www.google.com/maps/dir/?api=1&destination=${booking.address.lat},${booking.address.lng}`, '_blank')}
              data-testid={`button-navigate-${assignment.id}`}
            >
              <Navigation className="w-4 h-4 mr-1" />
              Navigate
            </Button>
          )}
          <Button className="flex-1" onClick={onStart} data-testid={`button-start-${assignment.id}`}>
            Start Service
            <ChevronRight className="w-4 h-4 ml-1" />
          </Button>
        </div>
      )}

      {isCompleted && (
        <div className="flex items-center gap-2 pt-3 border-t">
          <CheckCircle2 className="w-5 h-5 text-green-600" />
          <span className="text-sm text-green-700 font-medium">Completed</span>
          {assignment.completed_at && (
            <span className="text-xs text-gray-400 ml-auto">
              {format(new Date(assignment.completed_at), 'MMM d, h:mm a')}
            </span>
          )}
        </div>
      )}
    </Card>
  );
}
