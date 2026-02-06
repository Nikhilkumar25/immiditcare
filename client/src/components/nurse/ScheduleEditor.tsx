import React, { useState, useEffect } from 'react';
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Clock, Plus, Trash2, Loader2, Calendar as CalendarIcon } from 'lucide-react';
import { supabaseApi } from '@/lib/supabase-api';
import { toast } from '@/hooks/use-toast';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

interface Shift {
    id?: string;
    dayOfWeek: number;
    startTime: string;
    endTime: string;
    isActive: boolean;
}

interface ScheduleEditorProps {
    nurseId: string;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function ScheduleEditor({ nurseId, open, onOpenChange }: ScheduleEditorProps) {
    const queryClient = useQueryClient();
    const [shifts, setShifts] = useState<Shift[]>([]);

    // Fetch current schedule
    const { data: existingShifts, isLoading } = useQuery({
        queryKey: ['nurse-schedule', nurseId],
        queryFn: () => supabaseApi.getNurseSchedule(nurseId),
        enabled: !!nurseId && open,
    });

    useEffect(() => {
        if (existingShifts) {
            setShifts(existingShifts);
        } else if (!isLoading && open) {
            // Default shifts if none exist
            const defaultShifts = [1, 2, 3, 4, 5].map(day => ({
                dayOfWeek: day,
                startTime: '09:00',
                endTime: '18:00',
                isActive: true
            }));
            setShifts(defaultShifts);
        }
    }, [existingShifts, isLoading, open]);

    const updateScheduleMutation = useMutation({
        mutationFn: (newShifts: Shift[]) => supabaseApi.updateNurseSchedule(nurseId, newShifts),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['nurse-schedule', nurseId] });
            toast({ title: 'Success', description: 'Schedule updated successfully' });
            onOpenChange(false);
        },
        onError: (error: any) => {
            toast({ title: 'Error', description: error.message, variant: 'destructive' });
        }
    });

    const handleAddShift = () => {
        setShifts([...shifts, { dayOfWeek: 1, startTime: '09:00', endTime: '18:00', isActive: true }]);
    };

    const handleRemoveShift = (index: number) => {
        setShifts(shifts.filter((_, i) => i !== index));
    };

    const handleUpdateShift = (index: number, updates: Partial<Shift>) => {
        const newShifts = [...shifts];
        newShifts[index] = { ...newShifts[index], ...updates };
        setShifts(newShifts);
    };

    const handleSave = () => {
        updateScheduleMutation.mutate(shifts);
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Clock className="w-5 h-5 text-primary" />
                        Manage Weekly Schedule
                    </DialogTitle>
                    <DialogDescription>
                        Set your regular working hours for each day of the week.
                    </DialogDescription>
                </DialogHeader>

                {isLoading ? (
                    <div className="flex justify-center py-12">
                        <Loader2 className="w-8 h-8 animate-spin text-primary" />
                    </div>
                ) : (
                    <div className="space-y-4 py-4">
                        {shifts.map((shift, index) => (
                            <div key={index} className="flex items-center gap-4 p-4 border rounded-xl bg-gray-50/50">
                                <div className="flex-1 space-y-3">
                                    <div className="flex items-center justify-between">
                                        <select
                                            className="text-sm font-semibold bg-transparent border-none focus:ring-0 p-0"
                                            value={shift.dayOfWeek}
                                            onChange={(e) => handleUpdateShift(index, { dayOfWeek: parseInt(e.target.value) })}
                                        >
                                            {DAYS.map((day, dIndex) => (
                                                <option key={dIndex} value={dIndex}>{day}</option>
                                            ))}
                                        </select>
                                        <Switch
                                            checked={shift.isActive}
                                            onCheckedChange={(checked) => handleUpdateShift(index, { isActive: checked })}
                                        />
                                    </div>

                                    <div className="flex items-center gap-3">
                                        <div className="flex-1">
                                            <Label className="text-[10px] uppercase text-gray-400 font-bold mb-1 block">Start Time</Label>
                                            <Input
                                                type="time"
                                                value={shift.startTime}
                                                onChange={(e) => handleUpdateShift(index, { startTime: e.target.value })}
                                                className="h-10"
                                            />
                                        </div>
                                        <div className="flex-1">
                                            <Label className="text-[10px] uppercase text-gray-400 font-bold mb-1 block">End Time</Label>
                                            <Input
                                                type="time"
                                                value={shift.endTime}
                                                onChange={(e) => handleUpdateShift(index, { endTime: e.target.value })}
                                                className="h-10"
                                            />
                                        </div>
                                    </div>
                                </div>

                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="text-red-400 hover:text-red-500 hover:bg-red-50"
                                    onClick={() => handleRemoveShift(index)}
                                >
                                    <Trash2 className="w-5 h-5" />
                                </Button>
                            </div>
                        ))}

                        <Button
                            variant="outline"
                            className="w-full border-dashed"
                            onClick={handleAddShift}
                        >
                            <Plus className="w-4 h-4 mr-2" />
                            Add Another Shift
                        </Button>
                    </div>
                )}

                <DialogFooter className="sticky bottom-0 bg-white pt-4">
                    <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
                    <Button
                        onClick={handleSave}
                        disabled={updateScheduleMutation.isPending}
                    >
                        {updateScheduleMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                        Save Changes
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
