import { Phone, MapPin, Navigation, Clock, DollarSign } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import {
    getStatusConfig,
    formatScheduledTime,
    getTimeUntil,
    getPrimaryAction,
    getSecondaryAction,
    formatAddress,
    formatPrice,
    type AssignmentStatus
} from '@/lib/nurse-dashboard-utils';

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

interface AssignmentCardProps {
    assignment: Assignment;
    onAccept?: () => void;
    onReject?: () => void;
    onCheckin?: () => void;
    onEnRoute?: () => void;
    onComplete?: () => void;
    onView?: () => void;
    isLoading?: boolean;
}

export function AssignmentCard({
    assignment,
    onAccept,
    onReject,
    onCheckin,
    onEnRoute,
    onComplete,
    onView,
    isLoading = false
}: AssignmentCardProps) {
    const statusConfig = getStatusConfig(assignment.status as AssignmentStatus);
    const primaryAction = getPrimaryAction(assignment.status as AssignmentStatus);
    const secondaryAction = getSecondaryAction(assignment.status as AssignmentStatus);
    const timeUntil = getTimeUntil(assignment.booking.scheduled_date, assignment.booking.scheduled_time);

    const handlePrimaryAction = () => {
        if (!primaryAction) return;

        switch (primaryAction.action) {
            case 'accept':
                onAccept?.();
                break;
            case 'checkin':
                onCheckin?.();
                break;
            case 'en_route':
                onEnRoute?.();
                break;
            case 'complete':
                onComplete?.();
                break;
            case 'view':
                onView?.();
                break;
        }
    };

    const handleSecondaryAction = () => {
        if (!secondaryAction) return;

        switch (secondaryAction.action) {
            case 'reject':
                onReject?.();
                break;
            case 'view':
                onView?.();
                break;
        }
    };

    const handleCall = () => {
        window.location.href = `tel:${assignment.booking.user.phone}`;
    };

    const handleNavigate = () => {
        const { lat, lng } = assignment.booking.address;
        if (lat && lng) {
            window.open(`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`, '_blank');
        }
    };

    return (
        <Card className={cn(
            "p-4 transition-all hover:shadow-md",
            assignment.status === 'pending' && "border-l-4 border-l-blue-500",
            assignment.status === 'in_progress' && "border-l-4 border-l-purple-500"
        )}>
            {/* Header */}
            <div className="flex items-start justify-between mb-3">
                <div className="flex-1">
                    <h3 className="font-semibold text-gray-900 text-lg">
                        {assignment.booking.service_name}
                    </h3>
                </div>
                <Badge className={cn(statusConfig.bgColor, statusConfig.color, "border-0 font-medium")}>
                    <span className="mr-1">{statusConfig.icon}</span>
                    {statusConfig.label}
                </Badge>
            </div>

            {/* Patient Info */}
            <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2 text-gray-700">
                    <span className="text-lg">👤</span>
                    <span className="font-medium">{assignment.booking.user.full_name}</span>
                </div>
                <Button
                    variant="outline"
                    size="sm"
                    onClick={handleCall}
                    className="h-8"
                >
                    <Phone className="w-4 h-4 mr-1" />
                    Call
                </Button>
            </div>

            {/* Timing */}
            <div className="flex items-center gap-4 mb-2 text-sm">
                <div className="flex items-center gap-2 text-gray-600">
                    <Clock className="w-4 h-4" />
                    <span>{formatScheduledTime(assignment.booking.scheduled_date, assignment.booking.scheduled_time)}</span>
                </div>
                {timeUntil && (
                    <Badge variant="secondary" className="text-xs">
                        ⏱️ {timeUntil}
                    </Badge>
                )}
            </div>

            {/* Location */}
            <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2 text-gray-600 text-sm flex-1 min-w-0">
                    <MapPin className="w-4 h-4 shrink-0" />
                    <span className="truncate">{formatAddress(assignment.booking.address)}</span>
                </div>
                {assignment.booking.address.lat && assignment.booking.address.lng && (
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={handleNavigate}
                        className="h-8 ml-2 shrink-0"
                    >
                        <Navigation className="w-4 h-4 mr-1" />
                        Navigate
                    </Button>
                )}
            </div>

            {/* Price */}
            <div className="flex items-center gap-2 mb-4 text-gray-700">
                <DollarSign className="w-4 h-4" />
                <span className="font-semibold text-lg">{formatPrice(assignment.booking.total_price)}</span>
            </div>

            {/* Patient Notes */}
            {assignment.booking.patient_notes && (
                <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                    <p className="text-xs font-medium text-amber-800 mb-1">Patient Notes:</p>
                    <p className="text-sm text-amber-900">{assignment.booking.patient_notes}</p>
                </div>
            )}

            {/* Actions */}
            <div className="flex gap-2">
                {primaryAction && (
                    <Button
                        onClick={handlePrimaryAction}
                        disabled={isLoading}
                        className="flex-1"
                        variant={primaryAction.variant}
                    >
                        {primaryAction.label}
                    </Button>
                )}
                {secondaryAction && (
                    <Button
                        onClick={handleSecondaryAction}
                        disabled={isLoading}
                        variant={secondaryAction.variant}
                        className={cn(!primaryAction && "flex-1")}
                    >
                        {secondaryAction.label}
                    </Button>
                )}
            </div>
        </Card>
    );
}
