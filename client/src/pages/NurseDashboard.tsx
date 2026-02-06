import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  MapPin,
  Navigation,
  Check,
  X,
  Phone,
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
  LogIn,
  Key as KeyIcon,
  ClipboardCheck,
  Search,
  Plus,
  ChevronRight,
  Package,
  Shield,
  Clock,
  Settings,
  Zap,
  LayoutDashboard
} from 'lucide-react';
import ScheduleEditor from '@/components/nurse/ScheduleEditor';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/lib/auth-context';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { supabaseApi } from '@/lib/supabase-api';
import { SOSOverlay } from '@/components/nurse/SOSOverlay';
import { BookingsList } from '@/components/nurse/BookingsList';
import { AssignmentCard } from '@/components/nurse/AssignmentCard';
import { InventoryRemovalDialog, InventoryAssignmentDialog } from '@/components/nurse/InventoryActionDialogs';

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
  const [showRemovalDialog, setShowRemovalDialog] = useState(false);
  const [showAssignmentDialog, setShowAssignmentDialog] = useState(false);
  const [selectedSerial, setSelectedSerial] = useState<string | undefined>(undefined);
  const [vitals, setVitals] = useState<VitalsFormData>(initialVitals);
  const [careNote, setCareNote] = useState('');
  const [isOnline, setIsOnline] = useState(true);
  const [currentStep, setCurrentStep] = useState<'details' | 'otp_arrival' | 'vitals' | 'activities' | 'tasks' | 'consumables' | 'notes' | 'otp_closing' | 'complete'>('details');
  const [bookingPhases, setBookingPhases] = useState<{ activities: any[]; consumables: any[]; checklists: any[]; tasks: any[] }>({ activities: [], consumables: [], checklists: [], tasks: [] });
  const [otpValue, setOtpValue] = useState('');
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [showPaymentBarrier, setShowPaymentBarrier] = useState(false);
  const [activeSection, setActiveSection] = useState<'jobs' | 'live' | 'inventory' | 'profile'>('jobs');
  const [isLiveLoading, setIsLiveLoading] = useState(false);
  const [scheduleEditorOpen, setScheduleEditorOpen] = useState(false);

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

  // Sync online status with nurse profile
  useEffect(() => {
    if (nurseProfile) {
      setIsOnline(nurseProfile.available);
    }
  }, [nurseProfile]);

  // Fetch Nurse Schedule
  const { data: nurseSchedule = [], isLoading: scheduleLoading } = useQuery({
    queryKey: ['nurse-schedule', nurseProfile?.id],
    queryFn: () => supabaseApi.getNurseSchedule(nurseProfile!.id),
    enabled: !!nurseProfile?.id,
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

  // Fetch inventory
  const { data: inventory = [] } = useQuery({
    queryKey: ['nurse-inventory', nurseProfile?.id],
    queryFn: () => nurseProfile ? supabaseApi.getNurseInventory(nurseProfile.id) : Promise.resolve([]),
    enabled: !!nurseProfile?.id,
  });

  // Fetch areas
  const { data: areas = [] } = useQuery({
    queryKey: ['nurse-areas', nurseProfile?.id],
    queryFn: () => nurseProfile ? supabaseApi.getNurseAreas(nurseProfile.id) : Promise.resolve([]),
    enabled: !!nurseProfile?.id,
  });

  // Fetch all services for authorization management
  const { data: allServices = [] } = useQuery({
    queryKey: ['services'],
    queryFn: () => supabaseApi.getServices(),
  });

  // Fetch current authorized services
  const { data: authorizedServices = [] } = useQuery({
    queryKey: ['authorized-services', nurseProfile?.id],
    queryFn: () => nurseProfile ? supabaseApi.getNurseServices(nurseProfile.id) : Promise.resolve([]),
    enabled: !!nurseProfile?.id,
  });

  // Fetch phases for selected assignment
  useEffect(() => {
    if (selectedAssignment?.booking_id) {
      const fetchPhases = async () => {
        try {
          const [phases, checklists, tasks] = await Promise.all([
            supabaseApi.getBookingPhases(selectedAssignment.booking_id),
            supabaseApi.getBookingChecklists(selectedAssignment.booking_id),
            supabaseApi.getDoctorTasks(selectedAssignment.booking_id)
          ]);

          setBookingPhases({
            activities: phases.activities,
            consumables: phases.consumables,
            checklists: checklists,
            tasks: tasks
          });
        } catch (error) {
          console.error('Failed to fetch phases:', error);
        }
      };
      fetchPhases();
    }
  }, [selectedAssignment]);

  // Update assignment mutation
  const updateAssignment = useMutation({
    mutationFn: async ({ id, status, ...rest }: { id: string; status: string;[key: string]: any }) => {
      const res = await fetch(`/api/bookings/${id}`, {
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
  const activeAssignments = assignments.filter(a => ['accepted', 'in_progress', 'en-route', 'en_route', 'arrived', 'confirmed'].includes(a.status));
  const completedAssignments = assignments.filter(a => a.status === 'completed');

  const handleAccept = async (assignment: Assignment) => {
    try {
      await updateAssignment.mutateAsync({ id: assignment.booking_id, status: 'accepted' });
      toast({ title: 'Job accepted!' });
    } catch (error) {
      toast({ title: 'Failed to accept job', variant: 'destructive' });
    }
  };

  const handleReject = async (assignment: Assignment) => {
    try {
      await updateAssignment.mutateAsync({
        id: assignment.booking_id,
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
        id: selectedAssignment.booking_id,
        status: 'in_progress',
        checkinLatitude: lat,
        checkinLongitude: lng
      });

      toast({ title: 'Checked in successfully!' });
    } catch (error) {
      toast({ title: 'Check-in failed', variant: 'destructive' });
    }
  };

  const handleEnRoute = async (assignment: Assignment) => {
    try {
      await updateAssignment.mutateAsync({
        id: assignment.booking_id,
        status: 'en_route'
      });
      toast({ title: 'Navigation started', description: 'You are now marked as on the way.' });
    } catch (error) {
      toast({ title: 'Failed to start navigation', variant: 'destructive' });
    }
  };

  const handleVerifyOtp = async (type: 'arrival' | 'closing') => {
    if (!selectedAssignment || !otpValue) return;

    setIsVerifyingOtp(true);
    try {
      const result = await supabaseApi.verifyOtp(selectedAssignment.booking_id, otpValue, type);
      if (result.success) {
        toast({ title: `${type === 'arrival' ? 'Arrival' : 'Closing'} OTP verified successfully!` });
        setOtpValue('');
        if (type === 'arrival') {
          setCurrentStep('vitals');
        } else {
          setCurrentStep('complete');
        }
      }
    } catch (error: any) {
      toast({ title: 'Invalid OTP', description: error.message, variant: 'destructive' });
    } finally {
      setIsVerifyingOtp(false);
    }
  };

  const handleChecklistItemToggle = async (checklistId: string, currentStatus: boolean) => {
    try {
      const updated = await supabaseApi.updateChecklist(checklistId, {
        isCompleted: !currentStatus,
        completedAt: !currentStatus ? new Date() : null,
        completedBy: user?.id
      });
      setBookingPhases(prev => ({
        ...prev,
        checklists: prev.checklists.map(c => c.id === checklistId ? updated : c)
      }));
    } catch (error) {
      toast({ title: 'Failed to update checklist', variant: 'destructive' });
    }
  };

  const handleTaskStatusToggle = async (taskId: string, status: string) => {
    try {
      const updated = await supabaseApi.updateDoctorTask(taskId, {
        status,
        completedAt: status === 'completed' ? new Date() : null,
        startedAt: status === 'in_progress' ? new Date() : null,
      });
      setBookingPhases(prev => ({
        ...prev,
        tasks: prev.tasks.map(t => t.id === taskId ? updated : t)
      }));
    } catch (error) {
      toast({ title: 'Failed to update task status', variant: 'destructive' });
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

  const handleGoLive = async (targetLive: boolean) => {
    if (!nurseProfile) return;
    setIsLiveLoading(true);
    console.log(`[handleGoLive] Attempting to set live status to: ${targetLive}`);

    try {
      let lat = 0, lng = 0;
      if (targetLive) {
        if (!navigator.geolocation) {
          throw new Error('Geolocation is not supported by your browser');
        }
        console.log('[handleGoLive] Requesting current position...');
        // Get current location for verification
        const position = await new Promise<GeolocationPosition>((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            enableHighAccuracy: true,
            timeout: 5000,
            maximumAge: 0
          });
        });
        lat = position.coords.latitude;
        lng = position.coords.longitude;
        console.log(`[handleGoLive] Position obtained: ${lat}, ${lng}`);
      }

      console.log('[handleGoLive] Calling API...');
      await supabaseApi.goLive(nurseProfile.id, lat, lng, targetLive);
      setIsOnline(targetLive);
      console.log('[handleGoLive] Status updated successfully');
      toast({
        title: targetLive ? 'You are now LIVE!' : 'You are offline',
        description: targetLive ? 'You can now receive Instant Care requests.' : 'Instant Care matching disabled.'
      });
      queryClient.invalidateQueries({ queryKey: ['nurse-profile'] });
    } catch (error: any) {
      console.error('[handleGoLive] Error:', error);
      toast({
        title: 'Go Live Failed',
        description: error.message,
        variant: 'destructive'
      });
    } finally {
      setIsLiveLoading(false);
    }
  };

  const handleToggleService = async (serviceId: string) => {
    if (!nurseProfile) return;

    const currentIds = authorizedServices.map(s => s.serviceId);
    const newIds = currentIds.includes(serviceId)
      ? currentIds.filter(id => id !== serviceId)
      : [...currentIds, serviceId];

    try {
      await supabaseApi.updateNurseServices(nurseProfile.id, newIds);
      queryClient.invalidateQueries({ queryKey: ['authorized-services'] });
    } catch (error) {
      toast({ title: 'Update failed', variant: 'destructive' });
    }
  };

  const handleCompleteVisit = async () => {
    if (!selectedAssignment) return;

    try {
      await updateAssignment.mutateAsync({
        id: selectedAssignment.booking_id,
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

  const handleConsultationRequest = async () => {
    if (!selectedAssignment || !nurseProfile) return;
    try {
      await supabaseApi.requestDoctorConsultation(selectedAssignment.booking_id, nurseProfile.id);
      toast({ title: 'Doctor consultation requested', description: 'A doctor will be assigned shortly.' });
      const tasks = await supabaseApi.getDoctorTasks(selectedAssignment.booking_id);
      setBookingPhases(prev => ({ ...prev, tasks }));
    } catch (error) {
      toast({ title: 'Failed to request consultation', variant: 'destructive' });
    }
  };

  const calculateLiveBill = () => {
    if (!selectedAssignment) return 0;
    const booking = selectedAssignment.booking;
    const base = booking.total_price || 0;
    const consumablesTotal = bookingPhases.consumables
      .filter(c => c.status === 'used')
      .reduce((sum, c) => sum + (c.price * c.quantity), 0);
    const sosFee = (booking.service_type === 'emergency') ? 49 : 0;
    return base + consumablesTotal + sosFee;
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
                {currentStep === 'activities' && 'Mandatory Activities'}
                {currentStep === 'consumables' && 'Used Consumables'}
                {currentStep === 'notes' && 'Care Notes'}
                {currentStep === 'complete' && 'Complete Visit'}
              </h1>
              <Badge className={cn(
                selectedAssignment.status === 'in_progress' || showPaymentBarrier ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'
              )}>
                {showPaymentBarrier ? 'Awaiting Payment' : selectedAssignment.status === 'in_progress' ? 'In Progress' : 'Accepted'}
              </Badge>
              <Button variant="outline" size="sm" onClick={handleConsultationRequest} className="ml-2 hover:bg-blue-50">
                <Stethoscope className="w-4 h-4 mr-1 text-primary" /> Consult
              </Button>
            </div>
          </div>
        </header>

        <main className="max-w-lg mx-auto px-4 py-6 pb-32">
          {/* Progress indicator */}
          <div className="flex items-center justify-between mb-6 overflow-x-auto pb-2 scrollbar-hide">
            {['details', 'otp_arrival', 'vitals', 'activities', 'tasks', 'consumables', 'notes', 'otp_closing', 'complete'].map((step, idx) => (
              <div key={step} className="flex items-center">
                <div className={cn(
                  "w-6 h-6 min-w-[24px] rounded-full flex items-center justify-center text-[10px] font-medium",
                  currentStep === step ? "bg-primary text-white" :
                    ['details', 'otp_arrival', 'vitals', 'activities', 'tasks', 'consumables', 'notes', 'otp_closing', 'complete'].indexOf(currentStep) > idx ? "bg-green-500 text-white" :
                      "bg-gray-200 text-gray-500"
                )}>
                  {['details', 'otp_arrival', 'vitals', 'activities', 'tasks', 'consumables', 'notes', 'otp_closing', 'complete'].indexOf(currentStep) > idx ? <Check className="w-3 h-3" /> : idx + 1}
                </div>
                {idx < 8 && <div className="w-4 h-0.5 bg-gray-200 mx-0.5" />}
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

          {currentStep === 'otp_arrival' && (
            <Card className="p-8 text-center">
              <KeyIcon className="w-16 h-16 text-primary mx-auto mb-4" />
              <h3 className="font-semibold text-xl mb-2">Arrival Verification</h3>
              <p className="text-gray-500 mb-6">Ask the patient for the 4-digit arrival OTP to begin the service.</p>
              <div className="max-w-[200px] mx-auto mb-6">
                <Input
                  type="text"
                  placeholder="0 0 0 0"
                  className="text-center text-2xl tracking-widest h-14"
                  value={otpValue}
                  onChange={(e) => setOtpValue(e.target.value.replace(/[^0-9]/g, '').slice(0, 4))}
                  maxLength={4}
                />
              </div>
              <Button
                className="w-full h-12"
                onClick={() => handleVerifyOtp('arrival')}
                disabled={otpValue.length !== 4 || isVerifyingOtp}
              >
                {isVerifyingOtp ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : <Check className="w-5 h-5 mr-2" />}
                Verify & Start Service
              </Button>
            </Card>
          )}

          {currentStep === 'activities' && (
            <div className="space-y-6">
              <Card className="p-5">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5 text-primary" />
                    <h3 className="font-semibold">Must-Carry Checklist</h3>
                  </div>
                  <Badge variant="outline">{bookingPhases.checklists.filter(c => c.checklistType === 'must_carry' && c.isCompleted).length}/{bookingPhases.checklists.filter(c => c.checklistType === 'must_carry').length}</Badge>
                </div>
                <div className="space-y-3">
                  {bookingPhases.checklists.filter(c => c.checklistType === 'must_carry').map((item) => (
                    <div key={item.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex-1">
                        <p className={cn("text-sm font-medium", item.isCompleted && "line-through text-muted-foreground")}>{item.itemName}</p>
                        {item.itemDescription && <p className="text-xs text-muted-foreground">{item.itemDescription}</p>}
                      </div>
                      <Checkbox
                        checked={item.isCompleted}
                        onCheckedChange={() => handleChecklistItemToggle(item.id, item.isCompleted)}
                      />
                    </div>
                  ))}
                  {bookingPhases.checklists.filter(c => c.checklistType === 'must_carry').length === 0 && <p className="text-sm text-center py-4 text-muted-foreground">No must-carry items listed.</p>}
                </div>
              </Card>

              <Card className="p-5">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <ClipboardCheck className="w-5 h-5 text-primary" />
                    <h3 className="font-semibold">Procedure Steps</h3>
                  </div>
                  <Badge variant="outline">{bookingPhases.checklists.filter(c => c.checklistType === 'procedure_step' && c.isCompleted).length}/{bookingPhases.checklists.filter(c => c.checklistType === 'procedure_step').length}</Badge>
                </div>
                <div className="space-y-3">
                  {bookingPhases.checklists.filter(c => c.checklistType === 'procedure_step').map((item) => (
                    <div key={item.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex-1">
                        <p className={cn("text-sm font-medium", item.isCompleted && "line-through text-muted-foreground")}>{item.itemName}</p>
                        {item.itemDescription && <p className="text-xs text-muted-foreground">{item.itemDescription}</p>}
                      </div>
                      <Checkbox
                        checked={item.isCompleted}
                        onCheckedChange={() => handleChecklistItemToggle(item.id, item.isCompleted)}
                      />
                    </div>
                  ))}
                  {bookingPhases.checklists.filter(c => c.checklistType === 'procedure_step').length === 0 && <p className="text-sm text-center py-4 text-muted-foreground">No procedure steps defined.</p>}
                </div>
              </Card>

              <Card className="p-5">
                <div className="flex items-center gap-2 mb-4">
                  <CheckCircle2 className="w-5 h-5 text-primary" />
                  <h3 className="font-semibold">Legacy Activities</h3>
                </div>
                <div className="space-y-3">
                  {bookingPhases.activities.map((activity) => (
                    <div key={activity.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <span className={cn("text-sm", activity.status === 'completed' && "line-through text-muted-foreground")}>
                        {activity.name}
                      </span>
                      <Button
                        size="sm"
                        variant={activity.status === 'completed' ? "outline" : "default"}
                        onClick={async () => {
                          const updated = await supabaseApi.updateBookingActivity(selectedAssignment.booking_id, activity.id, activity.status === 'completed' ? 'pending' : 'completed');
                          setBookingPhases(prev => ({
                            ...prev,
                            activities: prev.activities.map(a => a.id === activity.id ? updated : a)
                          }));
                        }}
                      >
                        {activity.status === 'completed' ? <Check className="w-4 h-4 mr-1" /> : "Complete"}
                        {activity.status === 'completed' ? "Done" : "Mark Done"}
                      </Button>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          )}

          {currentStep === 'tasks' && (
            <Card className="p-5">
              <div className="flex items-center gap-2 mb-4">
                <Stethoscope className="w-5 h-5 text-primary" />
                <h3 className="font-semibold">Doctor Tasks</h3>
              </div>
              <p className="text-sm text-muted-foreground mb-4">Tasks assigned by the supervisor doctor.</p>
              <div className="space-y-4">
                {bookingPhases.tasks.map((task) => (
                  <div key={task.id} className={cn(
                    "p-4 border rounded-lg",
                    task.priority === 'urgent' && "border-red-200 bg-red-50",
                    task.status === 'completed' && "opacity-60 bg-gray-50"
                  )}>
                    <div className="flex justify-between items-start mb-2">
                      <h4 className={cn("font-medium", task.status === 'completed' && "line-through")}>{task.taskDescription}</h4>
                      {task.priority === 'urgent' && <Badge className="bg-red-100 text-red-700">Urgent</Badge>}
                    </div>
                    {task.notes && <p className="text-xs text-gray-500 mb-3">{task.notes}</p>}

                    <div className="flex gap-2">
                      {task.status === 'pending' && (
                        <Button size="sm" onClick={() => handleTaskStatusToggle(task.id, 'in_progress')}>Start Task</Button>
                      )}
                      {task.status === 'in_progress' && (
                        <Button size="sm" className="bg-green-600 hover:bg-green-700" onClick={() => handleTaskStatusToggle(task.id, 'completed')}>Complete</Button>
                      )}
                      {task.status === 'completed' && (
                        <div className="flex items-center text-green-600 text-sm">
                          <Check className="w-4 h-4 mr-1" /> Completed
                        </div>
                      )}
                    </div>
                  </div>
                ))}
                {bookingPhases.tasks.length === 0 && (
                  <div className="text-center py-8">
                    <p className="text-sm text-muted-foreground">No tasks assigned by the doctor yet.</p>
                  </div>
                )}
              </div>
            </Card>
          )}

          {currentStep === 'otp_closing' && (
            <Card className="p-8 text-center">
              <KeyIcon className="w-16 h-16 text-primary mx-auto mb-4" />
              <h3 className="font-semibold text-xl mb-2">Service Completion</h3>
              <p className="text-gray-500 mb-6">Ask the patient for the 4-digit closing OTP to finalize the visit.</p>
              <div className="bg-gray-50 rounded-lg p-4 text-left mb-6 border border-dashed">
                <p className="text-xs font-bold text-gray-500 uppercase mb-2">Live Bill Preview</p>
                <div className="space-y-1">
                  <div className="flex justify-between text-sm">
                    <span>Base Service</span>
                    <span>₹{selectedAssignment.booking.total_price}</span>
                  </div>
                  {bookingPhases.consumables.filter(c => c.status === 'used').map(c => (
                    <div key={c.id} className="flex justify-between text-xs text-gray-600">
                      <span>{c.name} (x{c.quantity})</span>
                      <span>₹{c.price * c.quantity}</span>
                    </div>
                  ))}
                  {selectedAssignment.booking.service_type === 'emergency' && (
                    <div className="flex justify-between text-xs text-amber-600">
                      <span>Instant Care Fee</span>
                      <span>₹49</span>
                    </div>
                  )}
                  <div className="border-t pt-2 mt-2 flex justify-between font-bold text-primary">
                    <span>Final Amount</span>
                    <span>₹{calculateLiveBill()}</span>
                  </div>
                </div>
              </div>
              <div className="max-w-[200px] mx-auto mb-6">
                <Input
                  type="text"
                  placeholder="0 0 0 0"
                  className="text-center text-2xl tracking-widest h-14"
                  value={otpValue}
                  onChange={(e) => setOtpValue(e.target.value.replace(/[^0-9]/g, '').slice(0, 4))}
                  maxLength={4}
                />
              </div>
              <Button
                className="w-full h-12"
                onClick={() => handleVerifyOtp('closing')}
                disabled={otpValue.length !== 4 || isVerifyingOtp}
              >
                {isVerifyingOtp ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : <Check className="w-5 h-5 mr-2" />}
                Verify & Finalize Visit
              </Button>
            </Card>
          )}

          {currentStep === 'consumables' && (
            <div className="space-y-6">
              <Card className="p-5">
                <div className="flex items-center gap-2 mb-4">
                  <DollarSign className="w-5 h-5 text-primary" />
                  <h3 className="font-semibold">Billed Consumables</h3>
                </div>
                <p className="text-sm text-muted-foreground mb-4">Items added by admin or automatically billed.</p>
                <div className="space-y-3">
                  {bookingPhases.consumables.map((item) => (
                    <div key={item.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <span>{item.name}</span>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">Qty: {item.quantity}</Badge>
                        <Button
                          size="sm"
                          variant={item.status === 'used' ? "outline" : "default"}
                          onClick={async () => {
                            const updated = await supabaseApi.updateBookingConsumable(selectedAssignment.booking_id, item.id, item.status === 'used' ? 'pending' : 'used');
                            setBookingPhases(prev => ({
                              ...prev,
                              consumables: prev.consumables.map(i => i.id === item.id ? updated : i)
                            }));
                          }}
                        >
                          {item.status === 'used' ? "Used" : "Log Use"}
                        </Button>
                      </div>
                    </div>
                  ))}
                  {bookingPhases.consumables.length === 0 && <p className="text-sm text-center py-4 text-muted-foreground">No mandatory consumables for this service.</p>}
                </div>
              </Card>

              <Card className="p-5">
                <div className="flex items-center gap-2 mb-4">
                  <Search className="w-5 h-5 text-primary" />
                  <h3 className="font-semibold">Scan/Add Serialized Item</h3>
                </div>
                <p className="text-sm text-muted-foreground mb-4">Enter serial number for items like kits, expensive supplies.</p>
                <div className="flex gap-2">
                  <Input
                    placeholder="Enter Serial Number"
                    value={otpValue} // Reusing field for serial input
                    onChange={e => setOtpValue(e.target.value)}
                  />
                  <Button
                    onClick={async () => {
                      try {
                        const result = await supabaseApi.useConsumable({
                          serialNumber: otpValue,
                          bookingId: selectedAssignment.booking_id,
                          nurseId: nurseProfile.id
                        });
                        toast({ title: 'Item registered!' });
                        setOtpValue('');
                        // Refetch phases to show update if applicable
                      } catch (error: any) {
                        toast({ title: 'Failed to add item', description: error.message, variant: 'destructive' });
                      }
                    }}
                  >
                    <Plus className="w-4 h-4 mr-1" /> Add
                  </Button>
                </div>
              </Card>
            </div>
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
                  <li>• Activities: {bookingPhases.activities.filter(a => a.status === 'completed').length}/{bookingPhases.activities.length}</li>
                  <li>• Consumables logged: {bookingPhases.consumables.filter(c => c.status === 'used').length} items</li>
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
            {currentStep === 'details' && selectedAssignment.status === 'in_progress' && (
              <Button className="w-full h-12" onClick={() => setCurrentStep('vitals')} data-testid="button-record-vitals">
                <Activity className="w-5 h-5 mr-2" />
                Record Vitals
              </Button>
            )}
            {currentStep === 'otp_arrival' && (
              <Button
                variant="outline"
                className="w-full h-12"
                onClick={() => setCurrentStep('details')}
              >
                Back to Details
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
                Continue to Activities & Checklists
              </Button>
            )}
            {currentStep === 'activities' && (
              <Button
                className="w-full h-12"
                onClick={() => setCurrentStep('tasks')}
                disabled={
                  bookingPhases.activities.some(a => a.status !== 'completed') ||
                  bookingPhases.checklists.some(c => c.isRequired && !c.isCompleted)
                }
                data-testid="button-submit-activities"
              >
                <ChevronRight className="w-5 h-5 mr-2" />
                Continue to Doctor Tasks
              </Button>
            )}
            {currentStep === 'tasks' && (
              <Button
                className="w-full h-12"
                onClick={() => setCurrentStep('consumables')}
                disabled={bookingPhases.tasks.some(t => t.status !== 'completed' && t.priority === 'urgent')}
                data-testid="button-submit-tasks"
              >
                <ChevronRight className="w-5 h-5 mr-2" />
                Continue to Consumables
              </Button>
            )}
            {currentStep === 'consumables' && (
              <Button
                className="w-full h-12"
                onClick={() => setCurrentStep('notes')}
                data-testid="button-submit-consumables"
              >
                <ChevronRight className="w-5 h-5 mr-2" />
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
                Verify Closing OTP
              </Button>
            )}
            {currentStep === 'otp_closing' && (
              <Button
                variant="outline"
                className="w-full h-12"
                onClick={() => setCurrentStep('notes')}
              >
                Back to Notes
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
  const handleSOSAccept = async (bookingId: string) => {
    try {
      console.log('🚨 handleSOSAccept triggered');
      console.log('   bookingId passed:', bookingId);

      const assignment = assignments.find(a => a.booking.id === bookingId);
      console.log('   Associated assignment found:', assignment ? 'Yes' : 'No');
      if (assignment) {
        console.log('   Assignment details:', JSON.stringify({
          id: assignment.id,
          booking_id: assignment.booking_id,
          status: assignment.status
        }, null, 2));
      }

      await supabaseApi.updateBookingStatus(bookingId, 'in_progress');

      toast({
        title: "Navigation Started",
        description: "You are marked as on the way to the patient.",
      });

      queryClient.invalidateQueries({ queryKey: ['nurse-assignments'] });

      if (assignment) setSelectedAssignment(assignment);
    } catch (error: any) {
      console.error('❌ handleSOSAccept error:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to update status",
        variant: "destructive"
      });
    }
  };

  const instantCareRequest = activeAssignments.find(
    a => a.status === 'accepted' && (a.booking.service_type === 'instant_care' || a.booking.service_type === 'emergency')
  );

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* SOS Overlay for incoming immediate requests */}
      {instantCareRequest && (
        <SOSOverlay
          assignment={instantCareRequest}
          onAccept={handleSOSAccept}
          onCall={(phone) => window.location.href = `tel:${phone}`}
        />
      )}

      <header className="bg-white border-b px-4 py-6 mb-2">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="font-bold text-2xl text-gray-900">
              {activeSection === 'jobs' && 'My Jobs'}
              {activeSection === 'live' && 'Instant Care'}
              {activeSection === 'inventory' && 'My Inventory'}
              {activeSection === 'profile' && 'Profile & Schedule'}
            </h1>
            <p className="text-sm text-gray-500">
              {activeSection === 'jobs' && `Welcome back, ${nurseProfile.name}`}
              {activeSection === 'live' && (isOnline ? 'You are currently LIVE for Instant Care' : 'Go live to receive emergency requests')}
              {activeSection === 'inventory' && `Tracking ${inventory.length} items in hand`}
              {activeSection === 'profile' && 'Manage your schedule and services'}
            </p>
          </div >
          {activeSection === 'jobs' && (
            <Badge
              className={cn(
                "px-3 py-1 cursor-pointer hover:bg-opacity-80 transition-all select-none",
                isOnline ? "bg-green-100 text-green-700 hover:bg-green-200" : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              )}
              onClick={() => !isLiveLoading && handleGoLive(!isOnline)}
            >
              {isLiveLoading ? (
                <Loader2 className="w-3 h-3 animate-spin mr-2" />
              ) : (
                <div className={cn("w-2 h-2 rounded-full mr-2", isOnline ? "bg-green-500" : "bg-gray-400")} />
              )}
              {isOnline ? 'Online' : 'Offline'}
            </Badge>
          )}
        </div >
      </header >

      <main className="max-w-3xl mx-auto px-4 py-4">
        {activeSection === 'jobs' && (
          <div className="space-y-6">
            {/* Earnings Grid */}
            <div className="grid grid-cols-3 gap-3 mb-2">
              <Card className="p-3 border-none bg-white shadow-sm">
                <p className="text-[10px] uppercase text-gray-400 font-bold mb-1">Completed</p>
                <div className="flex items-end gap-1">
                  <span className="text-xl font-bold">{completedAssignments.length}</span>
                  <span className="text-[10px] text-gray-500 mb-1">Jobs</span>
                </div>
              </Card>
              <Card className="p-3 border-none bg-white shadow-sm">
                <p className="text-[10px] uppercase text-gray-400 font-bold mb-1">Earnings</p>
                <div className="flex items-end gap-1">
                  <span className="text-xl font-bold">₹{completedAssignments.reduce((sum, a) => sum + (a.booking?.total_price || 0), 0)}</span>
                </div>
              </Card>
              <Card className="p-3 border-none bg-white shadow-sm">
                <p className="text-[10px] uppercase text-gray-400 font-bold mb-1">Rating</p>
                <div className="flex items-center gap-1">
                  <span className="text-xl font-bold">{nurseProfile.rating}</span>
                  <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                </div>
              </Card>
            </div>

            {/* Next Visit Card */}
            {activeAssignments.filter(a => a.status === 'accepted').length > 0 && (
              <Card className="p-4 bg-emerald-600 border-none shadow-lg relative overflow-hidden group">
                <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:scale-110 transition-transform">
                  <Clock className="w-24 h-24" />
                </div>
                <div className="relative z-10">
                  <div className="flex items-center justify-between mb-3">
                    <Badge className="bg-white/20 text-white border-none hover:bg-white/30">Next Appointment</Badge>
                    <span className="text-white/80 text-xs font-medium">
                      {activeAssignments.find(a => a.status === 'accepted')?.booking.scheduled_time}
                    </span>
                  </div>
                  <h3 className="text-white text-lg font-bold mb-1">
                    {activeAssignments.find(a => a.status === 'accepted')?.booking.service_name}
                  </h3>
                  <div className="flex items-center gap-2 text-white/90 text-sm mb-4">
                    <User className="w-4 h-4 text-white/70" />
                    <span>{activeAssignments.find(a => a.status === 'accepted')?.booking.user.full_name}</span>
                  </div>
                  <Button
                    className="w-full bg-white text-emerald-700 hover:bg-emerald-50 font-bold h-11"
                    onClick={() => setSelectedAssignment(activeAssignments.find(a => a.status === 'accepted') || null)}
                  >
                    Start Service <ChevronRight className="w-4 h-4 ml-1" />
                  </Button>
                </div>
              </Card>
            )}

            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="grid w-full grid-cols-3 mb-6 bg-white p-1 border">
                <TabsTrigger value="pending" className="data-[state=active]:bg-emerald-50 data-[state=active]:text-emerald-700">
                  New ({pendingAssignments.length})
                </TabsTrigger>
                <TabsTrigger value="active" className="data-[state=active]:bg-emerald-50 data-[state=active]:text-emerald-700">
                  Active ({activeAssignments.length})
                </TabsTrigger>
                <TabsTrigger value="completed" className="data-[state=active]:bg-emerald-50 data-[state=active]:text-emerald-700">
                  Done ({completedAssignments.length})
                </TabsTrigger>
              </TabsList>

              <TabsContent value="pending" className="space-y-4">
                {!isOnline && (
                  <Card className="p-6 bg-amber-50 border-amber-100 mb-4">
                    <div className="flex gap-3">
                      <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
                      <div>
                        <p className="text-sm font-medium text-amber-900">You are offline</p>
                        <p className="text-xs text-amber-700 mb-2">Go online to receive new service requests in your area.</p>
                        <Button size="sm" onClick={() => handleGoLive(true)} className="bg-amber-600 hover:bg-amber-700 h-8">Go Online</Button>
                      </div>
                    </div>
                  </Card>
                )}
                {assignmentsLoading ? (
                  <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
                ) : (
                  <BookingsList
                    assignments={pendingAssignments}
                    onAccept={handleAccept}
                    onReject={handleReject}
                    onCheckin={handleCheckin}
                    onEnRoute={handleEnRoute}
                    onComplete={() => { }}
                    onView={setSelectedAssignment}
                    isLoading={updateAssignment.isPending}
                    emptyMessage="No new requests"
                    emptyIcon="🔔"
                  />
                )}
              </TabsContent>

              <TabsContent value="active" className="space-y-4">
                {activeAssignments.length === 0 ? (
                  <div className="py-20 text-center">
                    <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Calendar className="w-8 h-8 text-gray-400" />
                    </div>
                    <h3 className="text-gray-900 font-medium">No active tasks</h3>
                    <p className="text-sm text-gray-500">Pick up some new jobs from the "New" tab.</p>
                  </div>
                ) : (
                  activeAssignments.map(assignment => (
                    <AssignmentCard
                      key={assignment.id}
                      assignment={assignment}
                      onAccept={() => handleAccept(assignment)}
                      onReject={() => handleReject(assignment)}
                      onCheckin={handleCheckin}
                      onEnRoute={() => handleEnRoute(assignment)}
                      onComplete={() => { }}
                      onView={() => setSelectedAssignment(assignment)}
                      isLoading={updateAssignment.isPending}
                    />
                  ))
                )}
              </TabsContent>

              <TabsContent value="completed" className="space-y-4">
                <BookingsList
                  assignments={completedAssignments}
                  onAccept={() => { }}
                  onReject={() => { }}
                  onCheckin={() => { }}
                  onEnRoute={() => { }}
                  onComplete={() => { }}
                  onView={setSelectedAssignment}
                  isLoading={false}
                  emptyMessage="No completed visits yet"
                  emptyIcon="✅"
                />
              </TabsContent>
            </Tabs>
          </div>
        )}

        {activeSection === 'live' && (
          <div className="space-y-6">
            <Card className="p-6 border-t-4 border-t-emerald-500">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className={cn("p-3 rounded-xl", isOnline ? "bg-emerald-100" : "bg-gray-100")}>
                    <Zap className={cn("w-6 h-6", isOnline ? "text-emerald-600" : "text-gray-400")} />
                  </div>
                  <div>
                    <h3 className="font-bold text-lg">Immediate Care Status</h3>
                    <p className="text-sm text-muted-foreground">Emergency matching mode</p>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <div className="flex items-center h-10 w-20 bg-gray-100 rounded-full p-1 cursor-pointer" onClick={() => !isLiveLoading && handleGoLive(!isOnline)}>
                    <div className={cn(
                      "h-8 w-8 rounded-full transition-all duration-300 flex items-center justify-center",
                      isOnline ? "translate-x-10 bg-emerald-600 text-white shadow-lg" : "translate-x-0 bg-white text-gray-400"
                    )}>
                      {isLiveLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : (isOnline ? <Check className="w-4 h-4" /> : <X className="w-4 h-4" />)}
                    </div>
                  </div>
                  <span className="text-[10px] uppercase font-bold text-gray-400">{isOnline ? 'Online' : 'Offline'}</span>
                </div>
              </div>

              {!isOnline && (
                <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 flex gap-3 text-blue-800">
                  <Shield className="w-5 h-5 text-blue-600 shrink-0" />
                  <div className="text-sm">
                    <p className="font-bold">Location Verification</p>
                    <p className="opacity-90">To go live, we'll verify your current location. You must be within your assigned delivery area.</p>
                  </div>
                </div>
              )}

              {isOnline && (
                <div className="space-y-4">
                  <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-100 flex items-center gap-4">
                    <div className="w-3 h-3 bg-emerald-500 rounded-full animate-ping" />
                    <div>
                      <p className="text-sm font-bold text-emerald-800">Scanner Active</p>
                      <p className="text-xs text-emerald-700">Listening for emergency requests nearby...</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <Card className="p-3 bg-gray-50 border-none">
                      <p className="text-[10px] uppercase text-gray-500 font-bold mb-1">Assigned Areas</p>
                      <p className="text-sm font-bold">{areas.length} Primary Zones</p>
                    </Card>
                    <Card className="p-3 bg-gray-50 border-none">
                      <p className="text-[10px] uppercase text-gray-500 font-bold mb-1">Avg Response</p>
                      <p className="text-sm font-bold">---</p>
                    </Card>
                  </div>
                </div>
              )}
            </Card>

            <div className="space-y-3">
              <h4 className="text-sm font-bold uppercase text-gray-500 flex items-center gap-2">
                <MapPin className="w-4 h-4" /> Assigned Areas
              </h4>
              {areas.map((item: any) => (
                <Card key={item.id} className="p-4 flex items-center justify-between">
                  <div>
                    <p className="font-semibold">{item.area.name}</p>
                    <p className="text-xs text-muted-foreground">{item.area.city}</p>
                  </div>
                  <Badge variant="secondary" className="bg-emerald-50 text-emerald-700">Authorized</Badge>
                </Card>
              ))}
              {areas.length === 0 && (
                <Card className="p-8 text-center bg-gray-50 border-dashed">
                  <p className="text-sm text-muted-foreground">No serviceable areas assigned yet.</p>
                </Card>
              )}
            </div>
          </div>
        )}

        {activeSection === 'inventory' && (
          <div className="space-y-4">
            <div className="flex gap-4 mb-2">
              <Card className="p-4 flex-1">
                <p className="text-[10px] uppercase text-gray-500 font-bold mb-1">Total Stock</p>
                <p className="text-2xl font-bold">{inventory.length}</p>
              </Card>
              <Card className="p-4 flex-1">
                <p className="text-[10px] uppercase text-gray-500 font-bold mb-1">Kit Items</p>
                <p className="text-2xl font-bold">{inventory.filter((i: any) => i.consumable.category === 'Medical Kit').length}</p>
              </Card>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-sm font-bold uppercase text-gray-500">Items in your possession</h4>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 border-emerald-200 text-emerald-700 bg-emerald-50"
                  onClick={() => setShowAssignmentDialog(true)}
                >
                  <Plus className="w-4 h-4 mr-1" /> Claim New Item
                </Button>
              </div>
              {inventory.map((item: any) => (
                <Card key={item.id} className="p-4 flex items-center gap-4">
                  <div className="w-12 h-12 bg-primary/5 rounded-xl flex items-center justify-center">
                    <Package className="w-6 h-6 text-primary" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <p className="font-bold">{item.consumable.name}</p>
                      <button
                        className="text-xs text-red-500 hover:text-red-700 flex items-center gap-1 bg-red-50 px-2 py-1 rounded"
                        onClick={() => {
                          setSelectedSerial(item.serialNumber);
                          setShowRemovalDialog(true);
                        }}
                      >
                        <AlertCircle className="w-3 h-3" />
                        Report Issue
                      </button>
                    </div>
                    <div className="flex items-center justify-between mt-1">
                      <div className="flex items-center gap-3">
                        <span className="text-xs text-muted-foreground">S/N: {item.serialNumber}</span>
                        <span className="text-xs text-muted-foreground">Expires: {format(new Date(item.expiryDate), 'MMM yyyy')}</span>
                      </div>
                    </div>
                  </div>
                </Card>
              ))}
              {inventory.length === 0 && (
                <div className="py-20 text-center">
                  <Package className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500">No inventory assigned to you.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {activeSection === 'profile' && (
          <div className="space-y-6">
            <Card className="p-6">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center text-primary text-2xl font-bold">
                  {nurseProfile.name[0]}
                </div>
                <div>
                  <h3 className="font-bold text-xl">{nurseProfile.name}</h3>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge className="bg-emerald-100 text-emerald-700 border-none">Verified Nurse</Badge>
                    <div className="flex items-center gap-1 text-sm text-gray-500">
                      <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                      {nurseProfile.rating} ({nurseProfile.reviews} reviews)
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <h4 className="font-bold flex items-center gap-2">
                  <Shield className="w-5 h-5 text-primary" /> Authorized Services
                </h4>
                <div className="space-y-2">
                  {allServices.map((service: any) => {
                    const isAuthorized = authorizedServices.some(s => s.serviceId === service.id);
                    return (
                      <div key={service.id} className="flex items-center justify-between p-3 border rounded-xl bg-white shadow-sm">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-gray-50 flex items-center justify-center">
                            <Stethoscope className="w-5 h-5 text-gray-400" />
                          </div>
                          <span className="text-sm font-medium">{service.name}</span>
                        </div>
                        <Checkbox
                          checked={isAuthorized}
                          onCheckedChange={() => handleToggleService(service.id)}
                          className="w-6 h-6 data-[state=checked]:bg-emerald-600 data-[state=checked]:border-none"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            </Card>

            <Card className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h4 className="font-bold flex items-center gap-2">
                  <Clock className="w-5 h-5 text-primary" /> Weekly Schedule
                </h4>
                <Button variant="outline" size="sm" onClick={() => setScheduleEditorOpen(true)}>Modify</Button>
              </div>
              <div className="space-y-3">
                {scheduleLoading ? (
                  <div className="flex justify-center py-4">
                    <Loader2 className="w-5 h-5 animate-spin text-primary" />
                  </div>
                ) : (nurseSchedule || []).length > 0 ? (
                  (nurseSchedule as any[])
                    .sort((a: any, b: any) => a.day_of_week - b.day_of_week)
                    .map((shift: any) => (
                      <div key={shift.id} className="flex items-center justify-between text-sm py-2 border-b last:border-0">
                        <span className="text-gray-600">
                          {['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][shift.day_of_week]}
                        </span>
                        <span className="font-medium">{shift.start_time} - {shift.end_time}</span>
                      </div>
                    ))
                ) : (
                  <div className="py-4 text-center">
                    <p className="text-sm text-gray-500">No recurring schedule set.</p>
                  </div>
                )}
              </div>
            </Card>

            <ScheduleEditor
              nurseId={nurseProfile.id}
              open={scheduleEditorOpen}
              onOpenChange={setScheduleEditorOpen}
            />

            <Button variant="destructive" className="w-full h-12" onClick={() => navigate('/logout')}>
              <LogIn className="w-4 h-4 mr-2 rotate-180" /> Logout
            </Button>
          </div>
        )}
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 px-6 py-3 shadow-[0_-4px_10px_rgba(0,0,0,0.05)] z-50">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <button
            onClick={() => setActiveSection('jobs')}
            className={cn("flex flex-col items-center gap-1 min-w-[64px]", activeSection === 'jobs' ? "text-emerald-600" : "text-gray-400")}
          >
            <div className={cn("p-1 rounded-lg transition-colors", activeSection === 'jobs' ? "bg-emerald-50" : "")}>
              <LayoutDashboard className="w-6 h-6" />
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider">Jobs</span>
          </button>

          <button
            onClick={() => setActiveSection('live')}
            className={cn("flex flex-col items-center gap-1 min-w-[64px]", activeSection === 'live' ? "text-emerald-600" : "text-gray-400")}
          >
            <div className={cn("p-1 rounded-lg transition-colors", activeSection === 'live' ? "bg-emerald-50" : "")}>
              <Zap className="w-6 h-6" />
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider">Live</span>
          </button>

          <div className="w-px h-8 bg-gray-100 mx-2" />

          <button
            onClick={() => setActiveSection('inventory')}
            className={cn("flex flex-col items-center gap-1 min-w-[64px]", activeSection === 'inventory' ? "text-emerald-600" : "text-gray-400")}
          >
            <div className={cn("p-1 rounded-lg transition-colors", activeSection === 'inventory' ? "bg-emerald-50" : "")}>
              <Package className="w-6 h-6" />
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider">Inventory</span>
          </button>

          <button
            onClick={() => setActiveSection('profile')}
            className={cn("flex flex-col items-center gap-1 min-w-[64px]", activeSection === 'profile' ? "text-emerald-600" : "text-gray-400")}
          >
            <div className={cn("p-1 rounded-lg transition-colors", activeSection === 'profile' ? "bg-emerald-50" : "")}>
              <User className="w-6 h-6" />
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider">Profile</span>
          </button>
        </div>
      </nav>

      <InventoryRemovalDialog
        isOpen={showRemovalDialog}
        onClose={() => {
          setShowRemovalDialog(false);
          setSelectedSerial(undefined);
        }}
        prefilledSerial={selectedSerial}
      />
      <InventoryAssignmentDialog
        isOpen={showAssignmentDialog}
        onClose={() => setShowAssignmentDialog(false)}
        nurseId={nurseProfile?.id || ''}
      />
    </div>
  );
}

