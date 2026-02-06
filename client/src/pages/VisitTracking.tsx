import { useQuery } from '@tanstack/react-query';
import { useRoute } from 'wouter';
import { Header } from '@/components/layout/Header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
    Clock,
    MapPin,
    Phone,
    MessageSquare,
    CheckCircle2,
    Activity,
    HeartPulse,
    User,
    ChevronRight,
    Loader2,
    Zap,
    History
} from 'lucide-react';
import { format } from 'date-fns';
import { supabaseApi } from '@/lib/supabase-api';
import { cn } from '@/lib/utils';
import type { Booking, VitalRecord, BookingChecklist, DoctorTask, BookingCommunication } from '@shared/schema';

const statusSteps = [
    { status: 'confirmed', label: 'Confirmed', icon: CheckCircle2 },
    { status: 'en-route', label: 'Nurse En Route', icon: MapPin },
    { status: 'arrived', label: 'Arrived', icon: Zap },
    { status: 'in-progress', label: 'Care in Progress', icon: Activity },
    { status: 'completed', label: 'Visit Completed', icon: HeartPulse },
];

export default function VisitTracking() {
    const [, params] = useRoute('/tracking/:bookingId');
    const bookingId = params?.bookingId;

    // Fetch booking details
    const { data: booking, isLoading: bookingLoading } = useQuery<Booking>({
        queryKey: ['booking', bookingId],
        queryFn: () => supabaseApi.getBooking(bookingId!),
        enabled: !!bookingId,
        refetchInterval: 10000,
    });

    // Fetch vitals
    const { data: vitals = [] } = useQuery<VitalRecord[]>({
        queryKey: ['vitals', bookingId],
        queryFn: () => supabaseApi.getBookingVitals(bookingId!),
        enabled: !!bookingId,
        refetchInterval: 10000,
    });

    // Fetch activities/checklists
    const { data: checklists = [] } = useQuery<BookingChecklist[]>({
        queryKey: ['checklists', bookingId],
        queryFn: () => supabaseApi.getBookingChecklists(bookingId!),
        enabled: !!bookingId,
        refetchInterval: 10000,
    });

    // Fetch communications/logs
    const { data: communications = [] } = useQuery<BookingCommunication[]>({
        queryKey: ['communications', bookingId],
        queryFn: () => supabaseApi.getBookingCommunications(bookingId!),
        enabled: !!bookingId,
        refetchInterval: 10000,
    });

    if (bookingLoading) {
        return (
            <div className="min-h-screen bg-gray-50">
                <Header />
                <div className="flex items-center justify-center py-20">
                    <Loader2 className="w-8 h-8 animate-spin text-primary" />
                </div>
            </div>
        );
    }

    if (!booking) {
        return (
            <div className="min-h-screen bg-gray-50 text-center py-20">
                <Header />
                <h1 className="text-xl font-bold">Booking not found</h1>
            </div>
        );
    }

    const currentStepIndex = statusSteps.findIndex(s => s.status === booking.status) === -1
        ? (booking.status === 'pending' || booking.status === 'confirmed' ? 0 : 3)
        : statusSteps.findIndex(s => s.status === booking.status);

    const latestVitals = vitals[0];

    return (
        <div className="min-h-screen bg-gray-50 pb-20">
            <Header />

            <div className="max-w-3xl mx-auto px-4 py-6 space-y-6">
                {/* Status Card */}
                <Card className="overflow-hidden border-none shadow-sm">
                    <CardHeader className="bg-primary text-white pb-8">
                        <div className="flex justify-between items-start mb-4">
                            <div>
                                <Badge className="bg-white/20 text-white border-0 mb-2">Live Tracking</Badge>
                                <CardTitle className="text-2xl">{booking.serviceName}</CardTitle>
                                <p className="text-primary-foreground/80 text-sm">Booking ID: {booking.id.slice(0, 8)}</p>
                            </div>
                            <div className="text-right">
                                <p className="text-xs text-primary-foreground/60">Estimated Completion</p>
                                <p className="font-bold">{booking.scheduledTime}</p>
                            </div>
                        </div>

                        {/* Progress Stepper */}
                        <div className="relative pt-4">
                            <Progress value={(currentStepIndex / (statusSteps.length - 1)) * 100} className="h-1 bg-white/20" />
                            <div className="flex justify-between mt-4">
                                {statusSteps.map((step, idx) => {
                                    const Icon = step.icon;
                                    const isActive = idx <= currentStepIndex;
                                    const isCurrent = idx === currentStepIndex;
                                    return (
                                        <div key={step.status} className="flex flex-col items-center gap-1">
                                            <div className={cn(
                                                "w-8 h-8 rounded-full flex items-center justify-center transition-all",
                                                isActive ? "bg-white text-primary" : "bg-primary-foreground/20 text-primary-foreground",
                                                isCurrent && "ring-4 ring-white/30"
                                            )}>
                                                <Icon className="w-4 h-4" />
                                            </div>
                                            <span className={cn(
                                                "text-[10px] font-medium hidden sm:block",
                                                isActive ? "text-white" : "text-primary-foreground/60"
                                            )}>
                                                {step.label}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </CardHeader>
                </Card>

                {/* OTP Display - Only show when waiting for nurse arrival */}
                {(booking.status === 'confirmed' || booking.status === 'en-route' || booking.status === 'arrived' || booking.status === 'accepted') && booking.arrivalOtp && (
                    <Card className="bg-primary/5 border-primary/20">
                        <CardContent className="p-6 text-center">
                            <h3 className="text-lg font-medium text-gray-900 mb-2">Arrival Verification Code</h3>
                            <p className="text-sm text-gray-500 mb-4">Share this code with the nurse upon arrival</p>
                            <div className="text-4xl font-mono font-bold text-primary tracking-[0.5em] bg-white py-4 rounded-xl border-dashed border-2 border-primary/30">
                                {booking.arrivalOtp}
                            </div>
                        </CardContent>
                    </Card>
                )}

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* Left Column: Provider & Vitals */}
                    <div className="md:col-span-2 space-y-6">
                        {/* Live Vitals */}
                        <Card>
                            <CardHeader className="pb-3">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <HeartPulse className="w-5 h-5 text-red-500" />
                                        <CardTitle className="text-lg">Live Vitals</CardTitle>
                                    </div>
                                    {latestVitals && (
                                        <span className="text-xs text-muted-foreground">
                                            Last sync: {format(new Date(latestVitals.recordedAt), 'HH:mm')}
                                        </span>
                                    )}
                                </div>
                            </CardHeader>
                            <CardContent>
                                {vitals.length > 0 ? (
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                                        <VitalTile
                                            label="BP"
                                            value={`${latestVitals.bloodPressureSystolic}/${latestVitals.bloodPressureDiastolic}`}
                                            unit="mmHg"
                                            status="normal"
                                        />
                                        <VitalTile
                                            label="Pulse"
                                            value={latestVitals.pulse?.toString() || '--'}
                                            unit="bpm"
                                            status="normal"
                                        />
                                        <VitalTile
                                            label="SpO2"
                                            value={`${latestVitals.oxygenSaturation}%`}
                                            unit=""
                                            status={latestVitals.oxygenSaturation! < 95 ? 'warning' : 'normal'}
                                        />
                                        <VitalTile
                                            label="Temp"
                                            value={latestVitals.temperature || '--'}
                                            unit="°F"
                                            status="normal"
                                        />
                                    </div>
                                ) : (
                                    <div className="text-center py-6 text-muted-foreground">
                                        <p>Vitals will appear here once recorded by the nurse</p>
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        {/* Recent Activity */}
                        <Card>
                            <CardHeader className="pb-3">
                                <div className="flex items-center gap-2">
                                    <Activity className="w-5 h-5 text-blue-500" />
                                    <CardTitle className="text-lg">Visit Activity</CardTitle>
                                </div>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                {checklists.length > 0 ? (
                                    <div className="relative pl-6 border-l-2 border-gray-100 space-y-6">
                                        {checklists.filter(c => c.isCompleted).map((item, idx) => (
                                            <div key={item.id} className="relative">
                                                <div className="absolute -left-[30px] top-1 w-4 h-4 rounded-full bg-green-500 border-4 border-white shadow-sm" />
                                                <div>
                                                    <p className="font-medium text-sm text-gray-900">{item.itemName}</p>
                                                    <p className="text-xs text-gray-500">
                                                        Completed at {format(new Date(item.completedAt!), 'HH:mm')}
                                                    </p>
                                                </div>
                                            </div>
                                        ))}
                                        {checklists.filter(c => !c.isCompleted).length > 0 && (
                                            <div className="relative opacity-60">
                                                <div className="absolute -left-[30px] top-1 w-4 h-4 rounded-full bg-gray-300 border-4 border-white shadow-sm" />
                                                <p className="text-sm italic">Remaining: {checklists.filter(c => !c.isCompleted).map(c => c.itemName).join(', ')}</p>
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    <p className="text-center text-muted-foreground py-4">No activity logged yet</p>
                                )}
                            </CardContent>
                        </Card>
                    </div>

                    {/* Right Column: Providers & Help */}
                    <div className="space-y-6">
                        {/* Nurse Info */}
                        <Card>
                            <CardContent className="p-5">
                                <h3 className="text-sm font-semibold uppercase tracking-wider text-gray-500 mb-4">Assigned Nurse</h3>
                                <div className="flex items-center gap-4 mb-4">
                                    <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center overflow-hidden">
                                        {(booking as any).nurse?.photo_url ? (
                                            <img src={(booking as any).nurse.photo_url} alt="Nurse" className="w-full h-full object-cover" />
                                        ) : (
                                            <span className="text-primary font-bold">N</span>
                                        )}
                                    </div>
                                    <div className="flex-1">
                                        <p className="font-bold">{(booking as any).nurse?.name || 'Nurse ID: ' + booking.nurseId?.slice(0, 8)}</p>
                                        <div className="flex items-center gap-1 text-sm text-gray-500">
                                            <span>⭐ {(booking as any).nurse?.rating || 'New'}</span>
                                            <span>• {(booking as any).nurse?.experience || 'Certified'}</span>
                                        </div>
                                    </div>
                                </div>
                                <div className="grid grid-cols-2 gap-2 mb-4">
                                    <Button variant="outline" size="sm" className="w-full">
                                        <Phone className="w-3 h-3 mr-2" /> Call
                                    </Button>
                                    <Button variant="outline" size="sm" className="w-full">
                                        <MessageSquare className="w-3 h-3 mr-2" /> Chat
                                    </Button>
                                </div>

                                {/* Cancel Button - Only before arrival */}
                                {(booking.status === 'confirmed' || booking.status === 'en-route') && (
                                    <Button
                                        variant="destructive"
                                        size="sm"
                                        className="w-full bg-red-100 text-red-600 hover:bg-red-200 border-0"
                                        onClick={async () => {
                                            if (confirm('Are you sure you want to cancel this booking?')) {
                                                try {
                                                    await supabaseApi.cancelBooking(booking.id!, 'User requested cancellation');
                                                    window.location.href = '/bookings';
                                                } catch (e) {
                                                    alert('Failed to cancel');
                                                }
                                            }
                                        }}
                                    >
                                        Cancel Booking
                                    </Button>
                                )}
                            </CardContent>
                        </Card>

                        {/* Recent Notes/Logs */}
                        <Card>
                            <CardHeader className="pb-2">
                                <div className="flex items-center gap-2">
                                    <History className="w-4 h-4 text-gray-500" />
                                    <CardTitle className="text-sm">Care Logs</CardTitle>
                                </div>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                {communications.length > 0 ? (
                                    communications.slice(0, 3).map(comm => (
                                        <div key={comm.id} className="text-xs p-2 bg-gray-50 rounded">
                                            <p className="font-medium text-gray-700">{comm.senderRole.toUpperCase()}</p>
                                            <p className="mt-1">{comm.content}</p>
                                            <p className="text-[10px] text-gray-400 mt-1">{format(new Date(comm.createdAt!), 'HH:mm')}</p>
                                        </div>
                                    ))
                                ) : (
                                    <p className="text-xs text-muted-foreground italic">Important updates will show here</p>
                                )}
                            </CardContent>
                        </Card>

                        <Button className="w-full bg-red-500 hover:bg-red-600 font-bold">
                            <Zap className="w-4 h-4 mr-2" /> Emergency SOS
                        </Button>
                    </div>
                </div>
            </div>
        </div >
    );
}

function VitalTile({ label, value, unit, status }: { label: string, value: string, unit: string, status: 'normal' | 'warning' | 'critical' }) {
    return (
        <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
            <p className="text-[10px] font-bold uppercase text-gray-400 tracking-tight">{label}</p>
            <div className="flex items-baseline gap-1 mt-1">
                <span className={cn(
                    "text-xl font-bold",
                    status === 'warning' ? "text-amber-600" : "text-gray-900"
                )}>
                    {value}
                </span>
                <span className="text-[10px] text-gray-500">{unit}</span>
            </div>
        </div>
    );
}
