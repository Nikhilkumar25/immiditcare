import { useState } from 'react';
import { Header } from '@/components/layout/Header';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Calendar,
  Clock,
  MapPin,
  Star,
  RotateCcw,
  ChevronRight,
  MessageSquare,
  Phone,
  Loader2
} from 'lucide-react';
import { format } from 'date-fns';
import { Link } from 'wouter';
import { cn } from '@/lib/utils';
import { useAuth } from '@/lib/auth-context';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabaseApi } from '@/lib/supabase-api';
import type { Booking } from '@shared/schema';
import { PaymentBarrier } from '@/components/PaymentBarrier';

const statusColors = {
  pending: 'bg-amber-100 text-amber-700',
  confirmed: 'bg-blue-100 text-blue-700',
  'in-progress': 'bg-purple-100 text-purple-700',
  'in_progress': 'bg-purple-100 text-purple-700',
  'en-route': 'bg-indigo-100 text-indigo-700',
  'arrived': 'bg-orange-100 text-orange-700',
  completed: 'bg-green-100 text-green-700',
  'awaiting_payment': 'bg-pink-100 text-pink-700',
  cancelled: 'bg-gray-100 text-gray-600',
  accepted: 'bg-blue-100 text-blue-700', // Treated same as confirmed
  'rescheduling_required': 'bg-red-100 text-red-700',
};

const statusLabels = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  'in-progress': 'In Progress',
  'in_progress': 'In Progress',
  'en-route': 'Nurse En Route',
  'arrived': 'Nurse Arrived',
  completed: 'Completed',
  'awaiting_payment': 'Awaiting Payment',
  cancelled: 'Cancelled',
  accepted: 'Nurse Accepted',
  'rescheduling_required': 'Rescheduling Required',
};

export default function MyBookings() {
  const [activeTab, setActiveTab] = useState('upcoming');
  const [payingBooking, setPayingBooking] = useState<Booking | null>(null);
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: bookings = [], isLoading } = useQuery({
    queryKey: ['bookings', user?.id],
    queryFn: () => user?.id ? supabaseApi.getUserBookings(user.id) : Promise.resolve([]),
    enabled: !!user?.id,
  });

  const upcomingBookings = bookings.filter(b =>
    b.status === 'pending' || b.status === 'confirmed' || b.status === 'in_progress' || b.status === 'awaiting_payment' || b.status === 'accepted' || b.status === 'en-route' || b.status === 'arrived' || b.status === 'rescheduling_required'
  );
  const pastBookings = bookings.filter(b =>
    b.status === 'completed' || b.status === 'cancelled'
  );

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />

      <div className="max-w-3xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">My Bookings</h1>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-2 mb-6">
            <TabsTrigger value="upcoming" data-testid="tab-upcoming">
              Upcoming ({upcomingBookings.length})
            </TabsTrigger>
            <TabsTrigger value="past" data-testid="tab-past">
              Past ({pastBookings.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="upcoming" className="space-y-4">
            {upcomingBookings.length === 0 ? (
              <Card className="p-8 text-center">
                <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-4">
                  <Calendar className="w-8 h-8 text-gray-400" />
                </div>
                <h3 className="font-semibold text-gray-900 mb-2">No upcoming bookings</h3>
                <p className="text-gray-500 mb-4">Book a nurse visit to get started</p>
                <Link href="/">
                  <Button data-testid="button-book-now">Book Now</Button>
                </Link>
              </Card>
            ) : (
              upcomingBookings.map(booking => (
                <BookingCard key={booking.id} booking={booking} onPay={setPayingBooking} />
              ))
            )}
          </TabsContent>

          <TabsContent value="past" className="space-y-4">
            {pastBookings.length === 0 ? (
              <Card className="p-8 text-center">
                <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-4">
                  <Clock className="w-8 h-8 text-gray-400" />
                </div>
                <h3 className="font-semibold text-gray-900 mb-2">No past bookings</h3>
                <p className="text-gray-500">Your completed bookings will appear here</p>
              </Card>
            ) : (
              pastBookings.map(booking => (
                <BookingCard key={booking.id} booking={booking} isPast onPay={setPayingBooking} />
              ))
            )}
          </TabsContent>
          {payingBooking && (
            <PaymentBarrier
              booking={payingBooking}
              onSuccess={() => {
                setPayingBooking(null);
                queryClient.invalidateQueries({ queryKey: ['bookings'] });
              }}
            />
          )}
        </Tabs>
      </div>
    </div>
  );
}

function BookingCard({ booking, isPast = false, onPay }: { booking: Partial<Booking>, isPast?: boolean, onPay?: (b: any) => void }) {
  const isAwaitingPayment = booking.status === 'awaiting_payment';
  return (
    <Card className="overflow-hidden" data-testid={`booking-${booking.id}`}>
      <div className="p-5">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h3 className="font-semibold text-gray-900">{booking.serviceName}</h3>
            <p className="text-sm text-gray-500 mt-0.5">Booking ID: {booking.id?.slice(0, 8)}</p>
          </div>
          <Badge className={cn('border-0', statusColors[booking.status as keyof typeof statusColors])}>
            {statusLabels[booking.status as keyof typeof statusLabels]}
          </Badge>
        </div>

        {booking.status === 'rescheduling_required' && (
          <div className="mb-4 p-3 bg-red-50 border border-red-100 rounded-xl flex items-start gap-3">
            <RotateCcw className="w-5 h-5 text-red-600 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-red-900">No Nurse Available</p>
              <p className="text-xs text-red-700 mt-1">
                We couldn't find an alternative nurse for this time slot. Please reschedule to another time.
              </p>
              <Link href={`/book/${booking.serviceId}`}>
                <Button variant="outline" size="sm" className="mt-3 text-red-700 border-red-200 hover:bg-red-100 h-8">
                  Reschedule Task
                </Button>
              </Link>
            </div>
          </div>
        )}

        <div className="space-y-3 mb-4">
          <div className="flex items-center gap-3 text-sm">
            <Calendar className="w-4 h-4 text-gray-400" />
            <span>{booking.scheduledDate ? format(new Date(booking.scheduledDate), 'EEE, MMM d, yyyy') : 'No Date'}</span>
            <span className="text-gray-300">•</span>
            <Clock className="w-4 h-4 text-gray-400" />
            <span>{booking.scheduledTime}</span>
          </div>
        </div>

        {booking.nurseId && (
          <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl mb-4">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
              <span className="font-bold text-primary">N</span>
            </div>
            <div className="flex-1">
              <p className="font-medium text-gray-900">{(booking as any).nurse?.name || 'Assigned Nurse'}</p>
              <p className="text-sm text-gray-500">{(booking as any).nurse?.phone ? `+91 ${(booking as any).nurse.phone}` : `ID: ${booking.nurseId?.slice(0, 8)}`}</p>
            </div>
            {!isPast && (
              <div className="flex gap-2">
                <Button variant="ghost" size="icon" className="h-8 w-8">
                  <Phone className="w-4 h-4" />
                </Button>
                <Button variant="ghost" size="icon" className="h-8 w-8">
                  <MessageSquare className="w-4 h-4" />
                </Button>
              </div>
            )}
          </div>
        )}

        <div className="flex items-center justify-between pt-4 border-t">
          <div>
            <span className="text-sm text-gray-500">Total</span>
            <p className="font-bold text-primary">₹{booking.totalPrice}</p>
          </div>

          {isAwaitingPayment ? (
            <Button
              size="sm"
              className="bg-pink-600 hover:bg-pink-700 font-bold"
              onClick={() => onPay?.(booking)}
              data-testid={`button-pay-${booking.id}`}
            >
              Pay Now
              <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          ) : isPast && booking.status === 'completed' ? (
            <div className="flex gap-2">
              <Link href={`/feedback/${booking.id}`}>
                <Button
                  variant="outline"
                  size="sm"
                  data-testid={`button-rate-${booking.id}`}
                >
                  <Star className="w-4 h-4 mr-1" />
                  Leave Feedback
                </Button>
              </Link>
              <Link href="/">
                <Button size="sm" data-testid={`button-rebook-${booking.id}`}>
                  <RotateCcw className="w-4 h-4 mr-1" />
                  Book Again
                </Button>
              </Link>
            </div>
          ) : (
            <Link href={`/tracking/${booking.id}`}>
              <Button variant="ghost" size="sm" data-testid={`button-details-${booking.id}`}>
                View Details
                <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </Link>
          )}
        </div>
      </div>
    </Card>
  );
}