import { useState } from 'react';
import { useParams, useLocation } from 'wouter';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { ArrowLeft, Star, CheckCircle2, Loader2, Heart } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/lib/auth-context';
import { cn } from '@/lib/utils';

export default function PatientFeedback() {
  const { bookingId } = useParams<{ bookingId: string }>();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const { user } = useAuth();
  const [rating, setRating] = useState(0);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [comment, setComment] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const { data: booking, isLoading: bookingLoading } = useQuery({
    queryKey: ['booking', bookingId],
    queryFn: async () => {
      const res = await fetch(`/api/booking/${bookingId}`);
      if (!res.ok) throw new Error('Failed to fetch booking');
      return res.json();
    },
    enabled: !!bookingId,
  });

  const submitFeedback = useMutation({
    mutationFn: async (data: { rating: number; comment: string }) => {
      const nurseId = booking?.nurse_id || booking?.nurseId;
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookingId,
          patientId: user?.id,
          nurseId,
          rating: data.rating,
          comment: data.comment,
        }),
      });
      if (!res.ok) throw new Error('Failed to submit feedback');
      return res.json();
    },
    onSuccess: () => {
      setSubmitted(true);
      toast({ title: 'Thank you!', description: 'Your feedback has been submitted.' });
    },
    onError: (error: any) => {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    },
  });

  const handleSubmit = () => {
    if (rating === 0) {
      toast({ title: 'Please rate your experience', variant: 'destructive' });
      return;
    }
    submitFeedback.mutate({ rating, comment });
  };

  const ratingLabels = ['', 'Poor', 'Fair', 'Good', 'Very Good', 'Excellent'];

  if (bookingLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-emerald-50 to-white flex items-center justify-center p-4">
        <Card className="max-w-md w-full p-8 text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle2 className="w-8 h-8 text-green-600" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Thank You!</h1>
          <p className="text-gray-600 mb-6">
            Your feedback helps us improve our services and recognize our amazing nurses.
          </p>
          <Button onClick={() => navigate('/')} className="w-full" data-testid="button-go-home">
            Go to Home
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-50 to-white">
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-100">
        <div className="max-w-lg mx-auto px-4 py-4 flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => window.history.back()} data-testid="button-back">
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <h1 className="font-semibold text-lg">Rate Your Experience</h1>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 py-6 space-y-6">
        <Card className="p-6">
          <div className="text-center mb-8">
            <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <Heart className="w-10 h-10 text-primary" />
            </div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">How was your visit?</h2>
            <p className="text-gray-500 text-sm">
              Your feedback helps us maintain quality care for all patients.
            </p>
          </div>

          {booking && (
            <div className="bg-gray-50 rounded-lg p-4 mb-6">
              <p className="text-sm text-gray-600">Service: <span className="font-medium text-gray-900">{booking.service_name || booking.serviceName || 'Nursing Care'}</span></p>
              {(booking.nurse_id || booking.nurseId) && (
                <p className="text-sm text-gray-600 mt-1">Nurse ID: <span className="font-medium text-gray-900">{(booking.nurse_id || booking.nurseId)?.slice(0, 8)}</span></p>
              )}
            </div>
          )}

          <div className="mb-8">
            <label className="block text-sm font-medium text-gray-700 mb-4 text-center">
              Rate your experience
            </label>
            <div className="flex justify-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  onClick={() => setRating(star)}
                  onMouseEnter={() => setHoveredRating(star)}
                  onMouseLeave={() => setHoveredRating(0)}
                  className="p-1 transition-transform hover:scale-110"
                  data-testid={`star-${star}`}
                >
                  <Star
                    className={cn(
                      'w-10 h-10 transition-colors',
                      (hoveredRating || rating) >= star
                        ? 'text-amber-400 fill-amber-400'
                        : 'text-gray-300'
                    )}
                  />
                </button>
              ))}
            </div>
            {(rating > 0 || hoveredRating > 0) && (
              <p className="text-center text-sm font-medium text-gray-700 mt-3">
                {ratingLabels[hoveredRating || rating]}
              </p>
            )}
          </div>

          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Share your experience (optional)
            </label>
            <Textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Tell us what you liked or how we can improve..."
              rows={4}
              className="resize-none"
              data-testid="textarea-comment"
            />
          </div>

          <Button
            onClick={handleSubmit}
            disabled={submitFeedback.isPending || rating === 0}
            className="w-full py-6 text-base"
            data-testid="button-submit-feedback"
          >
            {submitFeedback.isPending ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Submitting...
              </>
            ) : (
              'Submit Feedback'
            )}
          </Button>
        </Card>

        <p className="text-center text-sm text-gray-500">
          Your feedback is anonymous and helps us improve our services.
        </p>
      </main>
    </div>
  );
}
