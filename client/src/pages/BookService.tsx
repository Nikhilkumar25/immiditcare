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
  Star
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { services, generateTimeSlots, savedAddresses, nurses, TimeSlot, Address } from '@/lib/data';
import { useBooking } from '@/lib/booking-context';
import { cn } from '@/lib/utils';
import { Link } from 'wouter';
import { useAuth } from '@/lib/auth-context';
import { useMutation } from '@tanstack/react-query';
import { supabaseApi } from '@/lib/supabase-api';
import { toast } from '@/hooks/use-toast';

type BookingStep = 'service' | 'datetime' | 'address' | 'review';

export default function BookService() {
  const { serviceId } = useParams<{ serviceId: string }>();
  const [, navigate] = useLocation();
  const { state, setService, setDate, setSlot, setAddress, toggleAddOn, getTotalPrice } = useBooking();
  
  const [step, setStep] = useState<BookingStep>('service');
  const [dates, setDates] = useState<Date[]>([]);
  const [timeSlots, setTimeSlots] = useState<TimeSlot[]>([]);
  const [showAddAddress, setShowAddAddress] = useState(false);
  const [prescriptionUploaded, setPrescriptionUploaded] = useState(false);
  const [patientName, setPatientName] = useState('');
  const [patientPhone, setPatientPhone] = useState('');
  const [notes, setNotes] = useState('');

  const service = services.find(s => s.id === serviceId);

  useEffect(() => {
    if (service) {
      setService(service);
    }
    const nextDays = Array.from({ length: 7 }, (_, i) => addDays(new Date(), i));
    setDates(nextDays);
  }, [service]);

  useEffect(() => {
    if (state.selectedDate) {
      setTimeSlots(generateTimeSlots(state.selectedDate));
    }
  }, [state.selectedDate]);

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

  const goToNextStep = () => {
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
        return !service.prescriptionRequired || prescriptionUploaded;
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

  const { user } = useAuth();
  
  const createBookingMutation = useMutation({
    mutationFn: async () => {
      if (!user?.id || !service || !state.selectedDate || !state.selectedSlot || !state.address) {
        throw new Error('Missing required booking data');
      }

      const nurses = await supabaseApi.getNurses(true);
      const assignedNurse = nurses[0];

      return supabaseApi.createBooking({
        userId: user.id,
        nurseId: assignedNurse?.id || null,
        addressId: state.address.id || null,
        serviceType: service.category,
        serviceName: service.name,
        scheduledDate: state.selectedDate,
        scheduledTime: state.selectedSlot.time,
        duration: service.duration,
        basePrice: service.basePrice,
        addons: state.addOns.map(a => a.name),
        totalPrice: getTotalPrice(),
        prescriptionUrl: prescriptionUploaded ? 'uploaded' : null,
        patientNotes: notes,
        status: 'confirmed',
      });
    },
    onSuccess: () => {
      navigate('/booking-confirmed');
    },
    onError: (error) => {
      toast({
        title: 'Booking Failed',
        description: error.message || 'Failed to create booking. Please try again.',
        variant: 'destructive',
      });
    },
  });

  const handleConfirmBooking = () => {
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
                <div className="flex items-start gap-3 mb-4">
                  <AlertCircle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                  <div>
                    <h3 className="font-semibold text-gray-900">Prescription Required</h3>
                    <p className="text-sm text-gray-500">This service requires a valid prescription from a licensed doctor.</p>
                  </div>
                </div>
                
                {!prescriptionUploaded ? (
                  <label className="flex flex-col items-center justify-center p-8 border-2 border-dashed border-gray-200 rounded-xl cursor-pointer hover:border-primary/50 transition-colors">
                    <Upload className="w-10 h-10 text-gray-400 mb-3" />
                    <span className="font-medium text-gray-700">Upload Prescription</span>
                    <span className="text-sm text-gray-400 mt-1">PDF, JPG or PNG (max 5MB)</span>
                    <input 
                      type="file" 
                      className="hidden" 
                      accept=".pdf,.jpg,.jpeg,.png"
                      onChange={() => setPrescriptionUploaded(true)}
                      data-testid="input-prescription"
                    />
                  </label>
                ) : (
                  <div className="flex items-center gap-3 p-4 bg-green-50 rounded-xl">
                    <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center">
                      <Check className="w-5 h-5 text-green-600" />
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-green-800">Prescription uploaded</p>
                      <p className="text-sm text-green-600">prescription.pdf</p>
                    </div>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      onClick={() => setPrescriptionUploaded(false)}
                      className="text-green-700"
                    >
                      Change
                    </Button>
                  </div>
                )}
              </Card>
            )}

            {service.addOns && service.addOns.length > 0 && (
              <Card className="p-5">
                <h3 className="font-semibold text-gray-900 mb-4">Add-ons (Optional)</h3>
                <div className="space-y-3">
                  {service.addOns.map(addOn => {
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
              <RadioGroup 
                value={state.address?.id || ''} 
                onValueChange={(val) => {
                  const addr = savedAddresses.find(a => a.id === val);
                  if (addr) setAddress(addr);
                }}
              >
                {savedAddresses.map(addr => (
                  <div 
                    key={addr.id}
                    className={cn(
                      "flex items-start gap-3 p-4 rounded-xl border-2 cursor-pointer transition-all",
                      state.address?.id === addr.id ? "border-primary bg-primary/5" : "border-gray-100"
                    )}
                    onClick={() => setAddress(addr)}
                    data-testid={`address-${addr.id}`}
                  >
                    <RadioGroupItem value={addr.id} className="mt-1" />
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-primary" />
                        <span className="font-medium text-gray-900">{addr.label}</span>
                      </div>
                      <p className="text-sm text-gray-500 mt-1">{addr.full}</p>
                      {addr.landmark && (
                        <p className="text-xs text-gray-400 mt-1">Landmark: {addr.landmark}</p>
                      )}
                    </div>
                  </div>
                ))}
              </RadioGroup>

              <Button 
                variant="outline" 
                className="w-full mt-4"
                onClick={() => setShowAddAddress(true)}
                data-testid="button-add-address"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add New Address
              </Button>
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
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-full bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center">
                  <span className="text-xl font-bold text-primary">{nurses[0].name[0]}</span>
                </div>
                <div className="flex-1">
                  <p className="font-medium text-gray-900">{nurses[0].name}</p>
                  <p className="text-sm text-gray-500">{nurses[0].experience} experience</p>
                  <div className="flex items-center gap-2 mt-1">
                    <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                    <span className="text-sm font-medium">{nurses[0].rating}</span>
                    <span className="text-xs text-gray-400">({nurses[0].reviews} reviews)</span>
                  </div>
                </div>
                <Badge className="bg-green-100 text-green-700 border-0">Verified</Badge>
              </div>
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
            disabled={!canProceed()}
            onClick={step === 'review' ? handleConfirmBooking : goToNextStep}
            data-testid="button-proceed"
          >
            {step === 'review' ? 'Confirm Booking' : 'Continue'}
            <ChevronRight className="w-5 h-5 ml-2" />
          </Button>
        </div>
      </div>
    </div>
  );
}