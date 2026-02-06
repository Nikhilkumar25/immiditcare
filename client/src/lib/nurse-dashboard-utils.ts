import { formatDistanceToNow, format, isPast, isFuture, differenceInHours } from 'date-fns';

export type AssignmentStatus = 'pending' | 'accepted' | 'en_route' | 'in_progress' | 'completed' | 'rejected' | 'cancelled';

export interface StatusConfig {
    label: string;
    color: string;
    bgColor: string;
    icon: string;
}

export const getStatusConfig = (status: AssignmentStatus): StatusConfig => {
    const configs: Record<AssignmentStatus, StatusConfig> = {
        pending: {
            label: 'New Request',
            color: 'text-blue-700',
            bgColor: 'bg-blue-100',
            icon: '🔔'
        },
        accepted: {
            label: 'Accepted',
            color: 'text-green-700',
            bgColor: 'bg-green-100',
            icon: '✓'
        },
        en_route: {
            label: 'On the way',
            color: 'text-amber-700',
            bgColor: 'bg-amber-100',
            icon: '🛵'
        },
        in_progress: {
            label: 'In Progress',
            color: 'text-purple-700',
            bgColor: 'bg-purple-100',
            icon: '🏃'
        },
        completed: {
            label: 'Completed',
            color: 'text-gray-700',
            bgColor: 'bg-gray-100',
            icon: '✔️'
        },
        rejected: {
            label: 'Rejected',
            color: 'text-red-700',
            bgColor: 'bg-red-100',
            icon: '✗'
        },
        cancelled: {
            label: 'Cancelled',
            color: 'text-orange-700',
            bgColor: 'bg-orange-100',
            icon: '⊗'
        }
    };

    return configs[status] || configs.pending;
};

export const formatScheduledTime = (date: string, time: string): string => {
    try {
        const scheduledDate = new Date(date);
        const today = new Date();
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);

        const isToday = scheduledDate.toDateString() === today.toDateString();
        const isTomorrow = scheduledDate.toDateString() === tomorrow.toDateString();

        if (isToday) {
            return `Today, ${time}`;
        } else if (isTomorrow) {
            return `Tomorrow, ${time}`;
        } else {
            return `${format(scheduledDate, 'MMM d')}, ${time}`;
        }
    } catch {
        return time;
    }
};

export const getTimeUntil = (date: string, time: string): string | null => {
    try {
        const scheduledDate = new Date(date);
        const now = new Date();

        if (isPast(scheduledDate)) {
            return null;
        }

        const hours = differenceInHours(scheduledDate, now);

        if (hours < 1) {
            return 'Starting soon';
        } else if (hours < 24) {
            return `In ${hours} hour${hours > 1 ? 's' : ''}`;
        } else {
            return formatDistanceToNow(scheduledDate, { addSuffix: true });
        }
    } catch {
        return null;
    }
};

export const getPrimaryAction = (status: AssignmentStatus): {
    label: string;
    variant: 'default' | 'destructive' | 'outline' | 'secondary';
    action: 'accept' | 'reject' | 'en_route' | 'checkin' | 'complete' | 'view' | null;
} | null => {
    const actions = {
        pending: { label: 'Accept', variant: 'default' as const, action: 'accept' as const },
        accepted: { label: 'Start Navigation', variant: 'default' as const, action: 'en_route' as const },
        en_route: { label: 'Arrived & Check In', variant: 'default' as const, action: 'checkin' as const },
        in_progress: { label: 'Complete Visit', variant: 'default' as const, action: 'complete' as const },
        completed: { label: 'View Details', variant: 'outline' as const, action: 'view' as const },
        rejected: null,
        cancelled: null
    };

    return actions[status] || null;
};

export const getSecondaryAction = (status: AssignmentStatus): {
    label: string;
    variant: 'destructive' | 'outline';
    action: 'reject' | 'view';
} | null => {
    if (status === 'pending') {
        return { label: 'Reject', variant: 'destructive', action: 'reject' };
    }
    if (status === 'accepted' || status === 'en_route' || status === 'in_progress') {
        return { label: 'View Details', variant: 'outline', action: 'view' };
    }
    return null;
};

export const formatAddress = (address: any): string => {
    if (!address) return 'Address not provided';

    const parts = [
        address.line1 || address.full,
        address.city
    ].filter(Boolean);

    return parts.join(', ') || 'Address not provided';
};

export const formatPrice = (price: number): string => {
    return `₹${price.toLocaleString('en-IN')}`;
};
