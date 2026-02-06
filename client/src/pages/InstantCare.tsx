import { useState } from 'react';
import { Link, useLocation } from 'wouter';
import {
  Zap,
  MapPin,
  Phone,
  Clock,
  Shield,
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Navigation,
  Star,
  MessageSquare
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { supabaseApi } from '@/lib/supabase-api';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { cn } from '@/lib/utils';
import { useAuth } from '@/lib/auth-context';
import { useEffect } from 'react';

type Step = 'issue' | 'location' | 'searching' | 'matched' | 'arriving';

// emergencyIssues is now derived from services

export default function InstantCare() {
  const [, navigate] = useLocation();
  const { user } = useAuth();
  const [step, setStep] = useState<Step>('issue');
  const [selectedIssue, setSelectedIssue] = useState<string | null>(null);
  const [selectedAddress, setSelectedAddress] = useState<any>(null);
  const [additionalInfo, setAdditionalInfo] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [matchedNurse, setMatchedNurse] = useState<any>(null);
  const [priceMultiplier, setPriceMultiplier] = useState(1.0);
  const [isBookingCreating, setIsBookingCreating] = useState(false);
  const [currentBooking, setCurrentBooking] = useState<any>(null);
  const { toast } = useToast();

  const { data: services } = useQuery({
    queryKey: ['services'],
    queryFn: () => supabaseApi.getServices(),
  });

  const { data: addresses = [] } = useQuery({
    queryKey: ['addresses', user?.id],
    queryFn: () => user?.id ? supabaseApi.getUserAddresses(user.id) : Promise.resolve([]),
    enabled: !!user?.id,
  });

  useEffect(() => {
    if (addresses.length > 0 && !selectedAddress) {
      setSelectedAddress(addresses[0]);
    }
  }, [addresses, selectedAddress]);

  // Filter only eligible services
  const immediateServices = services?.filter((s: any) => s.immediateCareEligible) || [];

  const selectedIssueData = immediateServices.find((s: any) => s.id === selectedIssue);

  const handleConfirmLocation = async () => {
    if (!selectedAddress) {
      toast({ title: "Address required", description: "Please select an address.", variant: "destructive" });
      return;
    }
    setStep('searching');

    // Find a service ID that matches requirements (mock logic for now - picking first available or specific)
    // Ideally we map selectedIssue to a real service ID
    // Use selectedIssue as service ID directly
    const serviceId = selectedIssue;

    if (!serviceId) {
      toast({ title: "Error", description: "Service configuration error.", variant: "destructive" });
      setStep('location');
      return;
    }

    try {
      const res = await supabaseApi.checkServiceAvailability(
        parseFloat(selectedAddress.latitude || '0'),
        parseFloat(selectedAddress.longitude || '0'),
        serviceId
      );

      if (!res.serviceable || !res.availableProviders || res.availableProviders.length === 0) {
        toast({
          title: "No Nurses Nearby",
          description: res.message || "We couldn't find any available nurses in your area right now.",
          variant: "destructive"
        });
        setStep('location');
        return;
      }

      setMatchedNurse(res.availableProviders[0]);
      setPriceMultiplier(res.immediateCarePriceMultiplier || 1.5);

      // Simulate search delay for effect
      setTimeout(() => {
        setStep('matched');
      }, 2000);

    } catch (error) {
      console.error(error);
      toast({ title: "Error", description: "Failed to search for nurses.", variant: "destructive" });
      setStep('location');
    }
  };

  const handleConfirmNurse = async () => {
    if (!user || !matchedNurse || !selectedAddress || !selectedIssueData) return;

    setIsBookingCreating(true);
    try {
      const service = selectedIssueData;
      const basePrice = service.basePrice || 0;
      const totalPrice = Math.round(basePrice * priceMultiplier);

      const booking = await supabaseApi.createInstantBooking({
        userId: user.id,
        nurseId: matchedNurse.id,
        addressId: selectedAddress.id,
        serviceId: service.id,
        lat: parseFloat(selectedAddress.latitude || '0'),
        lng: parseFloat(selectedAddress.longitude || '0'),
        patientNotes: additionalInfo
      });

      setCurrentBooking(booking);
      setStep('arriving');

      toast({
        title: "Booking Confirmed",
        description: "Your nurse is on the way!",
      });

    } catch (error: any) {
      console.error(error);
      toast({
        title: "Booking Failed",
        description: error.message || "Could not book your nurse.",
        variant: "destructive"
      });
    } finally {
      setIsBookingCreating(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-red-50 to-white">
      <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-md border-b border-red-100">
        <div className="max-w-lg mx-auto px-4 py-4">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => step === 'issue' ? navigate('/') : setStep('issue')}
              data-testid="button-back"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-red-500 flex items-center justify-center">
                  <Zap className="w-4 h-4 text-white" />
                </div>
                <h1 className="font-bold text-gray-900">Instant Care</h1>
              </div>
              <p className="text-sm text-gray-500">Get a nurse in minutes</p>
            </div>
            <Badge className="bg-red-100 text-red-700 border-0 animate-pulse">
              <span className="w-2 h-2 bg-red-500 rounded-full mr-2" />
              LIVE
            </Badge>
          </div>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 py-6 pb-32">
        {step === 'issue' && (
          <div className="space-y-6">
            <div className="text-center mb-8">
              <div className="w-20 h-20 rounded-full bg-red-100 flex items-center justify-center mx-auto mb-4">
                <Zap className="w-10 h-10 text-red-500" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">What do you need help with?</h2>
              <p className="text-gray-500">Select the type of care needed. A certified nurse will be dispatched immediately.</p>
            </div>

            <div className="grid gap-3">
              {immediateServices.length === 0 ? (
                <div className="text-center p-4 text-gray-500">No immediate care services available at the moment.</div>
              ) : (
                immediateServices.map((service: any) => (
                  <button
                    key={service.id}
                    onClick={() => setSelectedIssue(service.id)}
                    className={cn(
                      "flex items-center gap-4 p-4 rounded-xl border-2 text-left transition-all",
                      selectedIssue === service.id
                        ? "border-red-500 bg-red-50"
                        : "border-gray-100 hover:border-red-200 bg-white"
                    )}
                    data-testid={`issue-${service.id}`}
                  >
                    <div className="w-12 h-12 rounded-xl bg-gray-100 flex items-center justify-center text-2xl">
                      {/* Use regex to extract emoji or use default */}
                      {/* Simple placeholder logic for icon */}
                      <Zap className={cn("w-6 h-6", selectedIssue === service.id ? "text-red-500" : "text-gray-400")} />
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold text-gray-900">{service.name}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <Clock className="w-3.5 h-3.5 text-red-500" />
                        <span className="text-sm text-red-600 font-medium">ETA: 15-20 min</span>
                        <span className="text-xs text-gray-400 ml-2">₹{service.basePrice}</span>
                      </div>
                    </div>
                    <div className={cn(
                      "w-6 h-6 rounded-full border-2 flex items-center justify-center",
                      selectedIssue === service.id ? "border-red-500 bg-red-500" : "border-gray-300"
                    )}>
                      {selectedIssue === service.id && <CheckCircle2 className="w-4 h-4 text-white" />}
                    </div>
                  </button>
                )))}
            </div>

            <Card className="p-4 bg-amber-50 border-amber-200">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-amber-800">Medical Emergency?</p>
                  <p className="text-sm text-amber-700 mt-1">
                    For life-threatening emergencies, please call <strong>108</strong> or visit your nearest hospital.
                  </p>
                </div>
              </div>
            </Card>

            <Button
              className="w-full h-14 text-lg bg-red-500 hover:bg-red-600"
              disabled={!selectedIssue}
              onClick={() => setStep('location')}
              data-testid="button-continue-issue"
            >
              <Zap className="w-5 h-5 mr-2" />
              Continue
            </Button>
          </div>
        )}

        {step === 'location' && (
          <div className="space-y-6">
            <div className="text-center mb-6">
              <h2 className="text-xl font-bold text-gray-900 mb-2">Confirm Your Location</h2>
              <p className="text-gray-500">We'll send a nurse to this address</p>
            </div>

            <Card className="p-5">
              <h3 className="font-semibold text-gray-900 mb-4">Select Address</h3>
              {addresses.length === 0 ? (
                <div className="text-center py-4 border-2 border-dashed rounded-xl">
                  <p className="text-muted-foreground mb-2">No saved addresses found.</p>
                  <Link href="/profile">
                    <Button variant="outline" size="sm">Manage Addresses</Button>
                  </Link>
                </div>
              ) : (
                <RadioGroup
                  value={selectedAddress?.id}
                  onValueChange={(val) => {
                    const addr = addresses.find((a: any) => a.id === val);
                    if (addr) {
                      if (addr.isServiceable) {
                        setSelectedAddress(addr);
                      } else {
                        toast({
                          title: "Outside Service Zone",
                          description: "This address is outside our active service areas.",
                          variant: "destructive"
                        });
                      }
                    }
                  }}
                >
                  {addresses.map((addr: any) => (
                    <div
                      key={addr.id}
                      className={cn(
                        "flex items-start gap-3 p-4 rounded-xl border-2 transition-all",
                        selectedAddress?.id === addr.id ? "border-red-500 bg-red-50" : "border-gray-100",
                        !addr.isServiceable ? "opacity-60 bg-gray-50 cursor-not-allowed grayscale" : "cursor-pointer"
                      )}
                      onClick={() => {
                        if (addr.isServiceable) {
                          setSelectedAddress(addr);
                        } else {
                          toast({
                            title: "Outside Service Zone",
                            description: "We are expanding rapidly and will be in your area soon.",
                          });
                        }
                      }}
                    >
                      <RadioGroupItem value={addr.id} className="mt-1" disabled={!addr.isServiceable} />
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <MapPin className={cn("w-4 h-4", addr.isServiceable ? "text-red-500" : "text-gray-400")} />
                          <span className={cn("font-medium", addr.isServiceable ? "text-gray-900" : "text-gray-500")}>
                            {addr.label}
                          </span>
                          {!addr.isServiceable && (
                            <Badge variant="outline" className="text-[10px] text-red-600 border-red-200 bg-red-50 px-1 py-0 h-4">
                              Outside Zone
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm text-gray-500 mt-1">{addr.full}</p>
                        {!addr.isServiceable && (
                          <Button
                            variant="outline"
                            size="sm"
                            className="mt-3 text-xs border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700 h-7"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (user?.id) {
                                supabaseApi.createServiceInterest({
                                  userId: user.id,
                                  addressId: addr.id
                                }).then(() => {
                                  toast({
                                    title: "Interest Noted!",
                                    description: "We'll notify you as soon as we launch in your area.",
                                  });
                                }).catch((err: any) => {
                                  toast({
                                    title: "Error",
                                    description: "Failed to record interest. Please try again.",
                                    variant: "destructive"
                                  });
                                });
                              }
                            }}
                          >
                            Notify Me
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </RadioGroup>
              )}
            </Card>

            <Card className="p-5">
              <h3 className="font-semibold text-gray-900 mb-4">Contact Details</h3>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="phone">Phone Number (for nurse to contact)</Label>
                  <Input
                    id="phone"
                    type="tel"
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    placeholder="Enter phone number"
                    className="mt-1.5"
                    data-testid="input-phone"
                  />
                </div>
                <div>
                  <Label htmlFor="info">Additional Information (optional)</Label>
                  <Textarea
                    id="info"
                    value={additionalInfo}
                    onChange={(e) => setAdditionalInfo(e.target.value)}
                    placeholder="Any specific symptoms or instructions..."
                    className="mt-1.5"
                    rows={3}
                    data-testid="input-additional-info"
                  />
                </div>
              </div>
            </Card>

            <div className="flex items-center gap-3 p-4 bg-green-50 border border-green-200 rounded-xl">
              <Shield className="w-5 h-5 text-green-600" />
              <div>
                <p className="font-medium text-green-800">Pay After Service</p>
                <p className="text-sm text-green-700">No upfront payment required</p>
              </div>
            </div>

            <Button
              className="w-full h-14 text-lg bg-red-500 hover:bg-red-600"
              onClick={handleConfirmLocation}
              data-testid="button-find-nurse"
            >
              <Zap className="w-5 h-5 mr-2" />
              Find Nearest Nurse
            </Button>
          </div>
        )}

        {step === 'searching' && (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="relative">
              <div className="w-32 h-32 rounded-full bg-red-100 flex items-center justify-center">
                <div className="w-24 h-24 rounded-full bg-red-200 flex items-center justify-center animate-ping absolute" />
                <Loader2 className="w-12 h-12 text-red-500 animate-spin relative z-10" />
              </div>
            </div>
            <h2 className="text-xl font-bold text-gray-900 mt-8 mb-2">Finding Nearest Nurse...</h2>
            <p className="text-gray-500 text-center max-w-xs">
              Searching for available certified nurses in your area
            </p>
            <div className="flex items-center gap-2 mt-6 text-sm text-gray-500">
              <MapPin className="w-4 h-4" />
              <span>{selectedAddress.label}</span>
            </div>
          </div>
        )}

        {step === 'matched' && (
          <div className="space-y-6">
            <div className="text-center mb-6">
              <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="w-8 h-8 text-green-600" />
              </div>
              <h2 className="text-xl font-bold text-gray-900 mb-2">Nurse Found!</h2>
              <p className="text-gray-500">A certified nurse is ready to help you</p>
            </div>

            <Card className="p-5">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center overflow-hidden">
                  {matchedNurse?.photo_url ? (
                    <img src={matchedNurse.photo_url} alt={matchedNurse.name} className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-2xl font-bold text-primary">{matchedNurse?.name?.[0]}</span>
                  )}
                </div>
                <div className="flex-1">
                  <h3 className="font-bold text-lg text-gray-900">{matchedNurse?.name}</h3>
                  <p className="text-sm text-gray-500">{matchedNurse?.experience} experience</p>
                  <div className="flex items-center gap-2 mt-1">
                    <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                    <span className="font-medium">{matchedNurse?.rating || 'New'}</span>
                    <span className="text-xs text-gray-400">({matchedNurse?.reviews || 0} reviews)</span>
                  </div>
                </div>
              </div>

              <div className="flex gap-2 mb-4">
                <Badge className="bg-green-100 text-green-700 border-0">
                  <Shield className="w-3 h-3 mr-1" />
                  Verified
                </Badge>
                <Badge className="bg-blue-100 text-blue-700 border-0">
                  Background Checked
                </Badge>
              </div>

              <div className="flex items-center gap-2 p-3 bg-red-50 rounded-lg mb-4">
                <Clock className="w-5 h-5 text-red-500" />
                <div>
                  <span className="font-semibold text-red-700">ETA: 15-20 min</span>
                  <p className="text-xs text-red-600">Distance: 2.3 km away</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Button variant="outline" className="h-12" data-testid="button-call-nurse">
                  <Phone className="w-4 h-4 mr-2" />
                  Call
                </Button>
                <Button variant="outline" className="h-12" data-testid="button-message-nurse">
                  <MessageSquare className="w-4 h-4 mr-2" />
                  Message
                </Button>
              </div>
            </Card>

            <Card className="p-5">
              <h3 className="font-semibold text-gray-900 mb-3">Service Details</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500">Service Type</span>
                  <span className="font-medium">{selectedIssueData?.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Location</span>
                  <span className="font-medium">{selectedAddress.label}</span>
                </div>
                <div className="flex justify-between pt-2 border-t">
                  <span className="text-gray-500">Total Cost (incl. Immediate Care fee)</span>
                  <span className="font-bold text-primary">₹{Math.round((selectedIssueData?.basePrice || 0) * priceMultiplier)}</span>
                </div>
              </div>
              <p className="text-xs text-gray-400 mt-3">Final amount based on services provided. Pay after completion.</p>
            </Card>

            <Button
              className="w-full h-14 text-lg bg-red-500 hover:bg-red-600"
              onClick={handleConfirmNurse}
              disabled={isBookingCreating}
              data-testid="button-confirm-nurse"
            >
              {isBookingCreating ? (
                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
              ) : (
                <CheckCircle2 className="w-5 h-5 mr-2" />
              )}
              Confirm & Track Arrival
            </Button>
          </div>
        )}

        {step === 'arriving' && (
          <div className="space-y-6">
            <Card className="p-5 bg-gradient-to-br from-red-500 to-red-600 text-white">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="text-red-100 text-sm">Nurse is on the way</p>
                  <p className="text-3xl font-bold mt-1">12 min</p>
                </div>
                <div className="w-14 h-14 rounded-full bg-white/20 flex items-center justify-center">
                  <Navigation className="w-7 h-7 text-white" />
                </div>
              </div>
              <div className="h-32 bg-white/10 rounded-xl flex items-center justify-center">
                <p className="text-white/60 text-sm">Live Map Tracking</p>
              </div>
            </Card>

            {/* OTP Display for Instant Care */}
            {currentBooking?.arrivalOtp && (
              <Card className="bg-amber-50 border-amber-200">
                <CardContent className="p-6 text-center">
                  <h3 className="text-lg font-medium text-amber-900 mb-2">Arrival Verification Code</h3>
                  <p className="text-sm text-amber-700 mb-4">Share this code with the nurse upon arrival</p>
                  <div className="text-4xl font-mono font-bold text-amber-600 tracking-[0.5em] bg-white py-4 rounded-xl border-dashed border-2 border-amber-300">
                    {currentBooking.arrivalOtp}
                  </div>
                </CardContent>
              </Card>
            )}

            <Card className="p-5">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-14 h-14 rounded-full bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center overflow-hidden">
                  {matchedNurse?.photo_url ? (
                    <img src={matchedNurse.photo_url} alt={matchedNurse.name} className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-xl font-bold text-primary">{matchedNurse?.name?.[0]}</span>
                  )}
                </div>
                <div className="flex-1">
                  <h3 className="font-bold text-gray-900">{matchedNurse?.name}</h3>
                  <div className="flex items-center gap-1 text-sm text-gray-500">
                    <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                    <span>{matchedNurse?.rating || 'New'}</span>
                  </div>
                </div>
                <Button variant="outline" size="icon" className="rounded-full">
                  <Phone className="w-4 h-4" />
                </Button>
              </div>

              <div className="space-y-3">
                <div className="flex items-center gap-3 text-sm">
                  <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center">
                    <CheckCircle2 className="w-4 h-4 text-green-600" />
                  </div>
                  <span className="text-gray-600">Request accepted</span>
                  <span className="text-xs text-gray-400 ml-auto">Just now</span>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
                    <Navigation className="w-4 h-4 text-blue-600" />
                  </div>
                  <span className="text-gray-600">On the way to your location</span>
                  <span className="text-xs text-gray-400 ml-auto">Now</span>
                </div>
                <div className="flex items-center gap-3 text-sm opacity-50">
                  <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center">
                    <MapPin className="w-4 h-4 text-gray-400" />
                  </div>
                  <span className="text-gray-400">Arriving at your location</span>
                </div>
              </div>
            </Card>

            <Card className="p-4 bg-amber-50 border-amber-200">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-amber-800">Prepare for arrival</p>
                  <p className="text-sm text-amber-700 mt-1">
                    Please keep patient details and any prescriptions ready. The nurse will call upon arrival.
                  </p>
                </div>
              </div>
            </Card>

            <div className="flex gap-3">
              <Button variant="outline" className="flex-1 h-12" data-testid="button-cancel">
                Cancel Request
              </Button>
              <Link href="/bookings" className="flex-1">
                <Button className="w-full h-12" data-testid="button-view-booking">
                  View Booking
                </Button>
              </Link>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}