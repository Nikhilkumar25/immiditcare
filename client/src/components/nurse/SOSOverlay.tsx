
import React from 'react';
import {
    AlertTriangle,
    MapPin,
    Navigation,
    Phone,
    Clock
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface SOSOverlayProps {
    assignment: any;
    onAccept: (id: string) => void;
    onCall: (phone: string) => void;
}

export function SOSOverlay({ assignment, onAccept, onCall }: SOSOverlayProps) {
    if (!assignment) return null;

    const { booking } = assignment;

    return (
        <div className="fixed inset-0 z-50 bg-red-600/95 flex flex-col items-center justify-center p-4 animate-in fade-in duration-300">
            <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-red-500 rounded-full blur-3xl opacity-50 animate-pulse" />
            </div>

            <Card className="w-full max-w-md bg-white border-0 shadow-2xl relative overflow-hidden">
                <div className="bg-red-600 p-6 text-center text-white relative">
                    <div className="absolute top-0 left-0 w-full h-1 bg-white/20 animate-loading-bar" />
                    <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4 animate-bounce">
                        <AlertTriangle className="w-8 h-8 text-white" />
                    </div>
                    <h2 className="text-2xl font-black uppercase tracking-wider">Instant Care Request</h2>
                    <p className="text-red-100 mt-1">Immediate assistance required</p>
                </div>

                <div className="p-6 space-y-6">
                    <div className="flex items-start gap-4 p-4 bg-red-50 rounded-xl border border-red-100">
                        <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center border border-red-100 shrink-0">
                            {/* Determine icon based on service name if possible, else generic */}
                            <img src={`https://api.dicebear.com/7.x/initials/svg?seed=${booking.service_name}`} alt="" className="w-6 h-6" />
                        </div>
                        <div>
                            <h3 className="font-bold text-gray-900 text-lg">{booking.service_name}</h3>
                            <p className="text-gray-500 text-sm">Patient: <span className="font-medium text-gray-900">{booking.user?.full_name}</span></p>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <div className="flex items-center gap-3">
                            <MapPin className="w-5 h-5 text-red-500 shrink-0" />
                            <div>
                                <p className="text-sm text-gray-500">Location</p>
                                <p className="font-medium text-gray-900 line-clamp-2">{booking.address?.full || "Address details loading..."}</p>
                            </div>
                        </div>

                        <div className="flex items-center gap-3">
                            <Clock className="w-5 h-5 text-red-500 shrink-0" />
                            <div>
                                <p className="text-sm text-gray-500">Time</p>
                                <p className="font-medium text-gray-900">IMMEDIATE (Now)</p>
                            </div>
                        </div>

                        {booking.patient_notes && (
                            <div className="p-3 bg-gray-50 rounded-lg text-sm text-gray-600 italic border border-gray-100">
                                "{booking.patient_notes}"
                            </div>
                        )}
                    </div>

                    <div className="grid grid-cols-2 gap-3 pt-2">
                        <Button variant="outline" className="h-14 text-lg border-2" onClick={() => onCall(booking.user?.phone)}>
                            <Phone className="w-5 h-5 mr-2" />
                            Call
                        </Button>
                        <Button
                            className="h-14 text-lg bg-red-600 hover:bg-red-700 shadow-lg shadow-red-200 animate-pulse"
                            onClick={() => onAccept(booking.id)}
                        >
                            <Navigation className="w-5 h-5 mr-2" />
                            Go Now
                        </Button>
                    </div>
                </div>
            </Card>

            <p className="text-white/80 mt-6 text-sm font-medium">Please accept immediately to start navigation</p>
        </div>
    );
}
