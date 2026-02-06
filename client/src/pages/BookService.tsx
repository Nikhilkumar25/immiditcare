import { useEffect, useState } from 'react';
import { useParams, useLocation } from 'wouter';
import { format, addDays } from 'date-fns';
import {
  ArrowLeft,
  Clock,
  FileText,
  ChevronRight,
  MapPin,
  Plus,
  Check,
  Upload,
  AlertCircle,
  Zap,
  Star,
  Stethoscope,
  Loader2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { services, generateTimeSlots, nurses, TimeSlot, Address } from '@/lib/data';
import { useBooking } from '@/lib/booking-context';
import { cn } from '@/lib/utils';
import { Link } from 'wouter';
import { useAuth } from '@/lib/auth-context';
import { useMutation, useQuery } from '@tanstack/react-query';
import { supabaseApi } from '@/lib/supabase-api';
import { AddressManager } from '@/components/AddressManager';
import { toast } from '@/hooks/use-toast';

type BookingStep = 'service' | 'datetime' | 'address' | 'review';

export default function BookService() {
  const { serviceId } = useParams<{ serviceId: string }>();
  const [, navigate] = useLocation();
  const { state, setService, setDate, setSlot, setAddress, toggleAddOn, setNeedsConsultation, setPrescription, getTotalPrice } = useBooking();

  const [step, setStep] = useState<BookingStep>('service');
  const [dates, setDates] = useState<Date[]>([]);
  const [timeSlots, setTimeSlots] = useState<TimeSlot[]>([]);
  const [showAddAddress, setShowAddAddress] = useState(false);
  const [prescriptionUploaded, setPrescriptionUploaded] = useState(false);
  const [patientName, setPatientName] = useState('');
  const [patientPhone, setPatientPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [isCheckingAvailability, setIsCheckingAvailability] = useState(false);
  const [matchedProviders, setMatchedProviders] = useState<any[]>([]);

  // Must call useAuth before any conditional returns
  const { user } = useAuth();

  // Fetch service from API
  const { data: service, isLoading: serviceLoading } = useQuery({
    queryKey: ['service', serviceId],
    queryFn: () => supabaseApi.getService(serviceId!),
    enabled: !!serviceId,
  });

  useEffect(() => {
    if (service) {
      setService(service as any);
    }
    const nextDays = Array.from({ length: 7 }, (_, i) => addDays(new Date(), i));
    setDates(nextDays);
  }, [service]);

  useEffect(() => {
    if (state.selectedDate) {
      setTimeSlots(generateTimeSlots(state.selectedDate));
    }
  }, [state.selectedDate]);

  // Must define all hooks before any conditional returns
  const createBookingMutation = useMutation({
    mutationFn: async () => {
      console.log('🚀 Booking mutation started');
      console.log('User:', user?.id);
      console.log('Service:', service?.name);
      console.log('Date:', state.selectedDate);
      console.log('Slot:', state.selectedSlot);
      console.log('Address:', state.address);
      console.log('Matched Providers:', matchedProviders);

      if (!user?.id || !service || !state.selectedDate || !state.selectedSlot || !state.address) {
        console.error('❌ Missing required booking data:', {
          hasUser: !!user?.id,
          hasService: !!service,
          hasDate: !!state.selectedDate,
          hasSlot: !!state.selectedSlot,
          hasAddress: !!state.address
        });
        throw new Error('Missing required booking data');
      }

      const assignedNurse = matchedProviders[0];
      if (!assignedNurse) {
        console.error('❌ No nurse in matchedProviders');
        throw new Error("No nurse assigned for this booking");
      }

      console.log('✅ All validations passed, creating booking...');
      console.log('Assigned Nurse:', assignedNurse.name, assignedNurse.id);

      return supabaseApi.createBooking({
        userId: user.id,
        nurseId: assignedNurse.id,
        addressId: state.address.id || null,
        serviceType: service.category,
        serviceName: service.name,
        scheduledDate: state.selectedDate,
        scheduledTime: state.selectedSlot.time,
        duration: service.duration,
        basePrice: service.basePrice,
        addons: state.addOns.map(a => a.name),
        totalPrice: getTotalPrice(),
        prescriptionUrl: state.prescriptionFile ? 'uploaded' : null,
        prescriptionStatus: state.prescriptionFile ? 'pending' : (state.needsConsultation ? 'none' : 'none'),
        needsConsultation: state.needsConsultation,
        consultationType: state.consultationType,
        consultationPrice: state.consultationPrice,
        patientNotes: notes,
        status: state.needsConsultation && state.consultationType === 'pre-service' ? 'pending' : 'confirmed',
      });
    },
    onSuccess: () => {
      console.log('✅ Booking created successfully!');
      navigate('/booking-confirmed');
    },
    onError: (error) => {
      console.error('❌ Booking creation failed:', error);
      toast({
        title: 'Booking Failed',
        description: error.message || 'Failed to create booking. Please try again.',
        variant: 'destructive',
      });
    },
  });

  if (serviceLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!service) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>Service not found</p>
      </div>
    );
  }

  const steps = [
    { id: 'service', label: 'Service' },
    { id: 'datetime', label: 'Date & Time' },
    { id: 'address', label: 'Address' },
    { id: 'review', label: 'Review' },
  ];

  const currentStepIndex = steps.findIndex(s => s.id === step);

  const goToNextStep = async () => {
    if (step === 'address') {
      if (!state.address?.latitude || !state.address?.longitude) {
        toast({ title: "Invalid Address", description: "Address missing location data.", variant: "destructive" });
        return;
      }

      setIsCheckingAvailability(true);
      try {
        const res = await supabaseApi.checkServiceAvailability(
          parseFloat(state.address.latitude),
          parseFloat(state.address.longitude),
          service.id
        );

        if (!res.serviceable || !res.availableProviders || res.availableProviders.length === 0) {
          toast({
            title: "Service Unavailable",
            description: res.message || "We don't have nurses in this area yet.",
            variant: "destructive"
          });
          // Optional: don't proceed if no providers
          return;
        }

        setMatchedProviders(res.availableProviders);
        setStep('review');
      } catch (error) {
        console.error(error);
        toast({ title: "Error", description: "Failed to check availability.", variant: "destructive" });
      } finally {
        setIsCheckingAvailability(false);
      }
      return;
    }

    const nextIndex = currentStepIndex + 1;
    if (nextIndex < steps.length) {
      setStep(steps[nextIndex].id as BookingStep);
    }
  };

  const goToPrevStep = () => {
    const prevIndex = currentStepIndex - 1;
    if (prevIndex >= 0) {
      setStep(steps[prevIndex].id as BookingStep);
    } else {
      navigate('/');
    }
  };

  const canProceed = () => {
    switch (step) {
      case 'service':
        return !service.prescriptionRequired || state.prescriptionFile || state.needsConsultation;
      case 'datetime':
        return state.selectedDate && state.selectedSlot;
      case 'address':
        return state.address && patientName && patientPhone;
      case 'review':
        return true;
      default:
        return false;
    }
  };

  const handleConfirmBooking = () => {
    console.log('🔘 Confirm Booking button clicked');
    console.log('Mutation state:', {
      isPending: createBookingMutation.isPending,
      isError: createBookingMutation.isError,
      isSuccess: createBookingMutation.isSuccess
    });
    createBookingMutation.mutate();
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="sticky top-0 z-50 bg-white border-b border-gray-100">
        <div className="max-w-3xl mx-auto px-4 py-4">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={goToPrevStep} data-testid="button-back">
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div className="flex-1">
              <h1 className="font-semibold text-gray-900">{service.name}</h1>
              <p className="text-sm text-gray-500">{steps[currentStepIndex].label}</p>
            </div>
            <div className="text-right">
              <p className="text-sm text-gray-500">Total</p>
              <p className="font-bold text-primary">₹{getTotalPrice()}</p>
            </div>
          </div>

          <div className="flex gap-1 mt-4">
            {steps.map((s, i) => (
              <div
                key={s.id}
                className={cn(
                  "flex-1 h-1 rounded-full transition-colors",
                  i <= currentStepIndex ? "bg-primary" : "bg-gray-200"
                )}
              />
            ))}
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6 pb-32">
        {step === 'service' && (
          <div className="space-y-6">
            <Card className="p-5">
              <div className="flex items-start gap-4">
                <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center shrink-0">
                  <Clock className="w-8 h-8 text-primary" />
                </div>
                <div>
                  <h2 className="font-bold text-lg text-gray-900">{service.name}</h2>
                  <p className="text-sm text-gray-500 mt-1">{service.description}</p>
                  <div className="flex items-center gap-4 mt-3">
                    <Badge variant="secondary" className="text-xs">
                      <Clock className="w-3 h-3 mr-1" />
                      {service.duration}
                    </Badge>
                    {service.prescriptionRequired && (
                      <Badge variant="outline" className="text-xs text-amber-600 border-amber-200 bg-amber-50">
                        <FileText className="w-3 h-3 mr-1" />
                        Prescription Required
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
            </Card>

            {service.prescriptionRequired && (
              <Card className="p-5">
                <div className="flex items-start gap-3 mb-6">
                  <AlertCircle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                  <div>
                    <h3 className="font-semibold text-gray-900">Prescription Required</h3>
                    <p className="text-sm text-gray-500">How would you like to provide the prescription?</p>
                  </div>
                </div>

                <div className="space-y-4">
                  <Card
                    className={cn(
                      "p-4 border-2 cursor-pointer transition-all",
                      state.prescriptionFile ? "border-primary bg-primary/5 shadow-md" : "border-gray-100"
                    )}
                    onClick={() => document.getElementById('prescription-upload')?.click()}
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                        <Upload className="w-5 h-5 text-primary" />
                      </div>
                      <div className="flex-1">
                        <p className="font-medium">Upload Existing Prescription</p>
                        <p className="text-xs text-muted-foreground">PDF or Image</p>
                      </div>
                      {state.prescriptionFile && <Check className="w-5 h-5 text-primary" />}
                    </div>
                    <input
                      id="prescription-upload"
                      type="file"
                      className="hidden"
                      accept=".pdf,.jpg,.jpeg,.png"
                      onChange={(e) => e.target.files && setPrescription(e.target.files[0])}
                    />
                  </Card>

                  <div className="relative py-2">
                    <div className="absolute inset-0 flex items-center"><span className="w-full border-t" /></div>
                    <div className="relative flex justify-center text-xs uppercase"><span className="bg-white px-2 text-muted-foreground">Or</span></div>
                  </div>

                  <Card
                    className={cn(
                      "p-4 border-2 cursor-pointer transition-all",
                      state.needsConsultation ? "border-primary bg-primary/5 shadow-md" : "border-gray-100"
                    )}
                    onClick={() => setNeedsConsultation(true, 'pre-service', 299)}
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center">
                        <Stethoscope className="w-5 h-5 text-emerald-600" />
                      </div>
                      <div className="flex-1">
                        <p className="font-medium">Book Doctor Consultation</p>
                        <p className="text-xs text-muted-foreground">Instant consult for ₹299</p>
                      </div>
                      {state.needsConsultation && <Check className="w-5 h-5 text-emerald-600" />}
                    </div>
                  </Card>
                </div>

                {state.prescriptionFile && (
                  <div className="mt-4 flex items-center gap-2 p-3 bg-green-50 rounded-lg text-sm text-green-800">
                    <Check className="w-4 h-4" />
                    <span>{state.prescriptionFile.name} attached</span>
                  </div>
                )}
              </Card>
            )}

            {service.addOns && (service.addOns as any[]).length > 0 && (
              <Card className="p-5">
                <h3 className="font-semibold text-gray-900 mb-4">Add-ons (Optional)</h3>
                <div className="space-y-3">
                  {(service.addOns as any[]).map((addOn: any) => {
                    const isSelected = state.addOns.some(a => a.id === addOn.id);
                    return (
                      <div
                        key={addOn.id}
                        className={cn(
                          "flex items-center gap-4 p-4 rounded-xl border-2 cursor-pointer transition-all",
                          isSelected ? "border-primary bg-primary/5" : "border-gray-100 hover:border-gray-200"
                        )}
                        onClick={() => toggleAddOn(addOn)}
                        data-testid={`addon-${addOn.id}`}
                      >
                        <Checkbox checked={isSelected} className="pointer-events-none" />
                        <div className="flex-1">
                          <p className="font-medium text-gray-900">{addOn.name}</p>
                        </div>
                        <p className="font-semibold text-primary">+₹{addOn.price}</p>
                      </div>
                    );
                  })}
                </div>
              </Card>
            )}
          </div>
        )}

        {step === 'datetime' && (
          <div className="space-y-6">
            <Card className="p-5">
              <h3 className="font-semibold text-gray-900 mb-4">Select Date</h3>
              <div className="flex gap-2 overflow-x-auto pb-2">
                {dates.map((date, i) => {
                  const isSelected = state.selectedDate?.toDateString() === date.toDateString();
                  const isToday = i === 0;
                  return (
                    <button
                      key={i}
                      onClick={() => setDate(date)}
                      className={cn(
                        "flex flex-col items-center min-w-[72px] p-3 rounded-xl border-2 transition-all",
                        isSelected ? "border-primary bg-primary/5" : "border-gray-100 hover:border-gray-200"
                      )}
                      data-testid={`date-${i}`}
                    >
                      <span className="text-xs text-gray-500 uppercase">
                        {isToday ? 'Today' : format(date, 'EEE')}
                      </span>
                      <span className={cn("text-xl font-bold mt-1", isSelected ? "text-primary" : "text-gray-900")}>
                        {format(date, 'd')}
                      </span>
                      <span className="text-xs text-gray-400">{format(date, 'MMM')}</span>
                    </button>
                  );
                })}
              </div>
            </Card>

            {state.selectedDate && (
              <Card className="p-5">
                <h3 className="font-semibold text-gray-900 mb-4">Select Time Slot</h3>
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                  {timeSlots.map(slot => {
                    const isSelected = state.selectedSlot?.id === slot.id;
                    return (
                      <button
                        key={slot.id}
                        onClick={() => slot.available && setSlot(slot)}
                        disabled={!slot.available}
                        className={cn(
                          "relative p-3 rounded-xl border-2 text-center transition-all",
                          !slot.available && "opacity-40 cursor-not-allowed bg-gray-50",
                          isSelected ? "border-primary bg-primary/5" : "border-gray-100 hover:border-gray-200",
                          slot.available && !isSelected && "cursor-pointer"
                        )}
                        data-testid={`slot-${slot.id}`}
                      >
                        <span className={cn("font-medium", isSelected ? "text-primary" : "text-gray-900")}>
                          {slot.time}
                        </span>
                        {slot.surge && slot.available && (
                          <div className="absolute -top-2 -right-2">
                            <Badge className="bg-amber-500 text-white text-[10px] px-1.5 py-0.5">
                              <Zap className="w-2.5 h-2.5 mr-0.5" />
                              +{Math.round((slot.surge - 1) * 100)}%
                            </Badge>
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
                {state.selectedSlot?.surge && (
                  <p className="text-sm text-amber-600 mt-4 flex items-center gap-2">
                    <Zap className="w-4 h-4" />
                    Peak hour pricing: +{Math.round((state.selectedSlot.surge - 1) * 100)}% surge
                  </p>
                )}
              </Card>
            )}
          </div>
        )}

        {step === 'address' && (
          <div className="space-y-6">
            <Card className="p-5">
              <h3 className="font-semibold text-gray-900 mb-4">Patient Details</h3>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="patientName">Patient Name</Label>
                  <Input
                    id="patientName"
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                    placeholder="Enter patient's full name"
                    className="mt-1.5"
                    data-testid="input-patient-name"
                  />
                </div>
                <div>
                  <Label htmlFor="patientPhone">Contact Number</Label>
                  <Input
                    id="patientPhone"
                    value={patientPhone}
                    onChange={(e) => setPatientPhone(e.target.value)}
                    placeholder="Enter phone number"
                    className="mt-1.5"
                    data-testid="input-patient-phone"
                  />
                </div>
                <div>
                  <Label htmlFor="notes">Special Instructions (Optional)</Label>
                  <Textarea
                    id="notes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Any specific instructions for the nurse..."
                    className="mt-1.5"
                    rows={3}
                    data-testid="input-notes"
                  />
                </div>
              </div>
            </Card>

            <Card className="p-5">
              <h3 className="font-semibold text-gray-900 mb-4">Service Address</h3>
              <AddressManager onSelectAddress={(addr) => setAddress(addr as any)} />
            </Card>
          </div>
        )}

        {step === 'review' && (
          <div className="space-y-6">
            <Card className="p-5">
              <h3 className="font-semibold text-gray-900 mb-4">Booking Summary</h3>

              <div className="space-y-4">
                <div className="flex items-start gap-4 pb-4 border-b">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                    <Clock className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">{service.name}</p>
                    <p className="text-sm text-gray-500">{service.duration}</p>
                  </div>
                </div>

                <div className="flex items-center gap-4 pb-4 border-b">
                  <div className="w-12 h-12 rounded-xl bg-gray-100 flex items-center justify-center">
                    <span className="text-lg">📅</span>
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">
                      {state.selectedDate && format(state.selectedDate, 'EEEE, MMMM d, yyyy')}
                    </p>
                    <p className="text-sm text-gray-500">{state.selectedSlot?.time}</p>
                  </div>
                </div>

                <div className="flex items-start gap-4 pb-4 border-b">
                  <div className="w-12 h-12 rounded-xl bg-gray-100 flex items-center justify-center">
                    <MapPin className="w-6 h-6 text-gray-600" />
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">{state.address?.label}</p>
                    <p className="text-sm text-gray-500">{state.address?.full}</p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-gray-100 flex items-center justify-center">
                    <span className="text-lg">👤</span>
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">{patientName}</p>
                    <p className="text-sm text-gray-500">{patientPhone}</p>
                  </div>
                </div>
              </div>
            </Card>

            <Card className="p-5">
              <h3 className="font-semibold text-gray-900 mb-4">Assigned Nurse</h3>
              {matchedProviders[0] && (
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-full bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center overflow-hidden">
                    {matchedProviders[0].photo_url ? (
                      <img src={matchedProviders[0].photo_url} alt={matchedProviders[0].name} className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-xl font-bold text-primary">{matchedProviders[0].name?.[0]}</span>
                    )}
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-gray-900">{matchedProviders[0].name}</p>
                    <p className="text-sm text-gray-500">{matchedProviders[0].experience || '0'} years experience</p>
                    <div className="flex items-center gap-2 mt-1">
                      <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                      <span className="text-sm font-medium">{matchedProviders[0].rating || 'New'}</span>
                      <span className="text-xs text-gray-400">({matchedProviders[0].reviews || 0} reviews)</span>
                    </div>
                  </div>
                  {matchedProviders[0].verified && (
                    <Badge className="bg-green-100 text-green-700 border-0">Verified</Badge>
                  )}
                </div>
              )}
            </Card>

            <Card className="p-5">
              <h3 className="font-semibold text-gray-900 mb-4">Price Breakdown</h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-600">{service.name}</span>
                  <span className="font-medium">₹{service.basePrice}</span>
                </div>
                {state.addOns.map(addOn => (
                  <div key={addOn.id} className="flex justify-between">
                    <span className="text-gray-600">{addOn.name}</span>
                    <span className="font-medium">₹{addOn.price}</span>
                  </div>
                ))}
                {state.selectedSlot?.surge && (
                  <div className="flex justify-between text-amber-600">
                    <span className="flex items-center gap-1">
                      <Zap className="w-4 h-4" />
                      Peak hour charge
                    </span>
                    <span className="font-medium">
                      +{Math.round((state.selectedSlot.surge - 1) * 100)}%
                    </span>
                  </div>
                )}
                <div className="border-t pt-3 flex justify-between">
                  <span className="font-semibold text-gray-900">Total</span>
                  <span className="font-bold text-xl text-primary">₹{getTotalPrice()}</span>
                </div>
              </div>
            </Card>

            <Card className="p-5">
              <h3 className="font-semibold text-gray-900 mb-4">Payment Method</h3>
              <div className="space-y-3">
                <div className="flex items-center gap-3 p-4 rounded-xl border-2 border-primary bg-primary/5">
                  <div className="w-10 h-10 rounded-lg bg-white flex items-center justify-center">
                    💳
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-gray-900">Pay after service</p>
                    <p className="text-xs text-gray-500">Cash, UPI, or Card on delivery</p>
                  </div>
                  <Check className="w-5 h-5 text-primary" />
                </div>
              </div>
            </Card>
          </div>
        )}
      </main>

      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 p-4 shadow-lg">
        <div className="max-w-3xl mx-auto flex items-center gap-4">
          <div className="flex-1">
            <p className="text-sm text-gray-500">Total Amount</p>
            <p className="text-2xl font-bold text-primary">₹{getTotalPrice()}</p>
          </div>
          <Button
            size="lg"
            className="px-8"
            disabled={!canProceed() || isCheckingAvailability}
            onClick={step === 'review' ? handleConfirmBooking : goToNextStep}
            data-testid="button-proceed"
          >
            {isCheckingAvailability ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Checking Availability...
              </>
            ) : (
              <>
                {step === 'review' ? 'Confirm Booking' : 'Continue'}
                <ChevronRight className="w-5 h-5 ml-2" />
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}