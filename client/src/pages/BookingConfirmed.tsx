import { useEffect, useState } from 'react';
import { Link } from 'wouter';
import { Check, Calendar, Clock, MapPin, Phone, MessageSquare, Star, Home, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useBooking } from '@/lib/booking-context';
import { nurses } from '@/lib/data';
import { format } from 'date-fns';

export default function BookingConfirmed() {
  const { state, getTotalPrice, reset } = useBooking();
  const [showConfetti, setShowConfetti] = useState(true);
  const assignedNurse = nurses[0];

  useEffect(() => {
    if (showConfetti) {
      import('canvas-confetti').then((confetti) => {
        confetti.default({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#14b8a6', '#0d9488', '#f97316', '#fb923c']
        });
      });
      setShowConfetti(false);
    }
  }, []);

  const bookingId = `IMM${Date.now().toString().slice(-8)}`;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-lg mx-auto px-4 py-8">
        <div className="text-center mb-8">
          <div className="w-20 h-20 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-4">
            <div className="w-14 h-14 rounded-full bg-green-500 flex items-center justify-center">
              <Check className="w-8 h-8 text-white" strokeWidth={3} />
            </div>
          </div>
          
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Booking Confirmed!</h1>
          <p className="text-gray-500">Your nurse visit has been scheduled</p>
          
          <div className="inline-flex items-center gap-2 mt-4 px-4 py-2 bg-gray-100 rounded-full">
            <span className="text-sm text-gray-500">Booking ID:</span>
            <span className="font-mono font-medium text-gray-900">{bookingId}</span>
          </div>
        </div>

        <Card className="p-5 mb-4">
          <div className="flex items-center gap-4 pb-4 border-b">
            <div className="w-14 h-14 rounded-full bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center">
              <span className="text-xl font-bold text-primary">{assignedNurse.name[0]}</span>
            </div>
            <div className="flex-1">
              <p className="font-semibold text-gray-900">{assignedNurse.name}</p>
              <div className="flex items-center gap-2 mt-0.5">
                <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                <span className="text-sm font-medium">{assignedNurse.rating}</span>
                <Badge className="bg-green-100 text-green-700 border-0 text-xs">Verified</Badge>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 mt-4">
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

        <Card className="p-5 mb-4">
          <h3 className="font-semibold text-gray-900 mb-4">Appointment Details</h3>
          
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <Calendar className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="font-medium text-gray-900">
                  {state.selectedDate ? format(state.selectedDate, 'EEEE, MMMM d, yyyy') : 'Today'}
                </p>
                <p className="text-sm text-gray-500">{state.selectedSlot?.time || '10:00 AM'}</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <MapPin className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="font-medium text-gray-900">{state.address?.label || 'Home'}</p>
                <p className="text-sm text-gray-500 max-w-[250px]">
                  {state.address?.full || '42, Maple Street, Koramangala, Bangalore'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <Clock className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="font-medium text-gray-900">{state.service?.name || 'General Nurse Visit'}</p>
                <p className="text-sm text-gray-500">{state.service?.duration || '45-60 min'}</p>
              </div>
            </div>
          </div>
        </Card>

        <Card className="p-5 mb-4">
          <div className="flex justify-between items-center">
            <span className="text-gray-600">Amount to pay</span>
            <span className="text-2xl font-bold text-primary">₹{getTotalPrice() || 499}</span>
          </div>
          <p className="text-sm text-gray-500 mt-2">Pay after service completion (Cash/UPI/Card)</p>
        </Card>

        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6">
          <p className="text-sm text-amber-800">
            <strong>Important:</strong> Please keep patient details and prescription ready. 
            The nurse will arrive 10 minutes before the scheduled time.
          </p>
        </div>

        <div className="space-y-3">
          <Link href="/bookings">
            <Button className="w-full h-12" data-testid="button-view-bookings">
              View My Bookings
            </Button>
          </Link>
          <Link href="/" onClick={() => reset()}>
            <Button variant="outline" className="w-full h-12" data-testid="button-go-home">
              <Home className="w-4 h-4 mr-2" />
              Back to Home
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}