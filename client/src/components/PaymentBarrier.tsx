import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2, CreditCard, ChevronRight, X } from 'lucide-react';
import { supabaseApi } from '@/lib/supabase-api';
import { useToast } from '@/hooks/use-toast';

interface PaymentBarrierProps {
    booking: any;
    onSuccess: () => void;
}

export const PaymentBarrier: React.FC<PaymentBarrierProps> = ({ booking, onSuccess }) => {
    const [loading, setLoading] = useState(false);
    const { toast } = useToast();

    const handlePayment = async () => {
        setLoading(true);
        try {
            // 1. Create Order
            const order = await supabaseApi.createRazorpayOrder(booking.id);

            // 2. Simulate Razorpay Popup (In a real app, use window.Razorpay)
            console.log('Simulating Razorpay for order:', order.id);

            // Mock delay
            await new Promise(resolve => setTimeout(resolve, 1500));

            // 3. Verify Payment
            await supabaseApi.verifyPayment(booking.id, {
                razorpay_order_id: order.id,
                razorpay_payment_id: `pay_${Math.random().toString(36).substring(7)}`
            });

            toast({
                title: "Payment Successful",
                description: "Your service is now marked as complete.",
            });

            onSuccess();
        } catch (err: any) {
            toast({
                variant: "destructive",
                title: "Payment Failed",
                description: err.message || "An error occurred during payment.",
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[100] bg-background/80 backdrop-blur-sm flex items-center justify-center p-4">
            <Card className="w-full max-w-md shadow-2xl border-primary/20 animate-in fade-in zoom-in duration-300">
                <CardHeader className="text-center pb-2">
                    <div className="mx-auto w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mb-4">
                        <CreditCard className="w-6 h-6 text-primary" />
                    </div>
                    <CardTitle className="text-2xl font-bold">Final Bill</CardTitle>
                    <p className="text-sm text-muted-foreground">Booking ID: {booking.id.substring(0, 8)}</p>
                </CardHeader>

                <CardContent className="space-y-6">
                    <div className="space-y-3">
                        <div className="flex justify-between items-center py-2 border-b border-dashed">
                            <span className="text-muted-foreground">Service</span>
                            <span className="font-medium">{booking.serviceName}</span>
                        </div>
                        <div className="flex justify-between items-center py-2 border-b border-dashed">
                            <span className="text-muted-foreground">Base Price</span>
                            <span className="font-medium">₹{booking.basePrice}</span>
                        </div>
                        {booking.consultationPrice > 0 && (
                            <div className="flex justify-between items-center py-2 border-b border-dashed">
                                <span className="text-muted-foreground">Doctor Consultation</span>
                                <span className="font-medium text-emerald-600">+₹{booking.consultationPrice}</span>
                            </div>
                        )}
                        <div className="flex justify-between items-center pt-4">
                            <span className="text-lg font-bold">Total Amount</span>
                            <span className="text-2xl font-black text-primary">₹{booking.totalPrice}</span>
                        </div>
                    </div>

                    <div className="bg-muted/50 p-4 rounded-lg space-y-2">
                        <Badge variant="outline" className="mb-1">Payment Method</Badge>
                        <div className="flex items-center gap-3">
                            <div className="w-8 h-8 bg-background rounded border flex items-center justify-center">
                                <img src="https://razorpay.com/favicon.png" alt="Razorpay" className="w-5 h-5" />
                            </div>
                            <div>
                                <p className="text-sm font-semibold">Razorpay Secure</p>
                                <p className="text-xs text-muted-foreground">UPI, Cards, Netbanking</p>
                            </div>
                        </div>
                    </div>
                </CardContent>

                <CardFooter className="flex-col gap-3">
                    <Button
                        className="w-full h-12 text-lg font-bold"
                        size="lg"
                        onClick={handlePayment}
                        disabled={loading}
                    >
                        {loading ? "Processing..." : "Pay Now"}
                        {!loading && <ChevronRight className="ml-2 w-5 h-5" />}
                    </Button>
                    <p className="text-xs text-center text-muted-foreground flex items-center justify-center gap-1">
                        <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                        Secure encrypted payment
                    </p>
                </CardFooter>
            </Card>
        </div>
    );
};
