import { useState, useMemo } from 'react';
import { Search, SlidersHorizontal } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { AssignmentCard } from './AssignmentCard';
import { cn } from '@/lib/utils';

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
        address: any;
    };
}

interface BookingsListProps {
    assignments: Assignment[];
    onAccept: (assignment: Assignment) => void;
    onReject: (assignment: Assignment) => void;
    onCheckin: (assignment: Assignment) => void;
    onEnRoute: (assignment: Assignment) => void;
    onComplete: (assignment: Assignment) => void;
    onView: (assignment: Assignment) => void;
    isLoading?: boolean;
    emptyMessage?: string;
    emptyIcon?: string;
}

export function BookingsList({
    assignments,
    onAccept,
    onReject,
    onCheckin,
    onEnRoute,
    onComplete,
    onView,
    isLoading = false,
    emptyMessage = "No bookings found",
    emptyIcon = "📋"
}: BookingsListProps) {
    const [searchQuery, setSearchQuery] = useState('');
    const [sortBy, setSortBy] = useState<'date' | 'price'>('date');
    const [showFilters, setShowFilters] = useState(false);

    const filteredAndSortedAssignments = useMemo(() => {
        let filtered = assignments;

        // Search filter
        if (searchQuery.trim()) {
            const query = searchQuery.toLowerCase();
            filtered = filtered.filter(a =>
                a.booking.user.full_name.toLowerCase().includes(query) ||
                a.booking.service_name.toLowerCase().includes(query) ||
                a.booking.address?.city?.toLowerCase().includes(query)
            );
        }

        // Sort
        const sorted = [...filtered].sort((a, b) => {
            if (sortBy === 'date') {
                return new Date(a.booking.scheduled_date).getTime() - new Date(b.booking.scheduled_date).getTime();
            } else {
                return b.booking.total_price - a.booking.total_price;
            }
        });

        return sorted;
    }, [assignments, searchQuery, sortBy]);

    if (assignments.length === 0) {
        return (
            <div className="py-20 text-center">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <span className="text-3xl">{emptyIcon}</span>
                </div>
                <h3 className="text-gray-900 font-medium mb-1">{emptyMessage}</h3>
                <p className="text-sm text-gray-500">New bookings will appear here</p>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            {/* Search and Filters */}
            <div className="flex gap-2">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <Input
                        placeholder="Search by patient, service, or location..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pl-10"
                    />
                </div>
                <Button
                    variant="outline"
                    size="icon"
                    onClick={() => setShowFilters(!showFilters)}
                    className={cn(showFilters && "bg-gray-100")}
                >
                    <SlidersHorizontal className="w-4 h-4" />
                </Button>
            </div>

            {/* Filter Options */}
            {showFilters && (
                <div className="flex gap-2 p-3 bg-gray-50 rounded-lg">
                    <div className="flex-1">
                        <label className="text-xs text-gray-600 mb-1 block">Sort By</label>
                        <Select value={sortBy} onValueChange={(v: any) => setSortBy(v)}>
                            <SelectTrigger className="h-9">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="date">Date (Earliest First)</SelectItem>
                                <SelectItem value="price">Price (Highest First)</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>
            )}

            {/* Results Count */}
            {searchQuery && (
                <p className="text-sm text-gray-600">
                    Found {filteredAndSortedAssignments.length} booking{filteredAndSortedAssignments.length !== 1 ? 's' : ''}
                </p>
            )}

            {/* Assignments List */}
            {filteredAndSortedAssignments.length === 0 ? (
                <div className="py-12 text-center">
                    <p className="text-gray-500">No bookings match your search</p>
                    <Button
                        variant="link"
                        onClick={() => setSearchQuery('')}
                        className="mt-2"
                    >
                        Clear search
                    </Button>
                </div>
            ) : (
                <div className="space-y-3">
                    {filteredAndSortedAssignments.map((assignment) => (
                        <AssignmentCard
                            key={assignment.id}
                            assignment={assignment}
                            onAccept={() => onAccept(assignment)}
                            onReject={() => onReject(assignment)}
                            onCheckin={() => onCheckin(assignment)}
                            onEnRoute={() => onEnRoute(assignment)}
                            onComplete={() => onComplete(assignment)}
                            onView={() => onView(assignment)}
                            isLoading={isLoading}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}
