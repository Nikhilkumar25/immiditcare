
import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/auth-context';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabaseApi } from '@/lib/supabase-api';
import { Header } from '@/components/layout/Header';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import {
    Users,
    Clock,
    CheckCircle2,
    AlertCircle,
    Loader2,
    Stethoscope,
    ExternalLink,
    MessageSquare
} from 'lucide-react';
import { format } from 'date-fns';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/lib/supabase';

// Helper to convert snake_case to camelCase (local copy since I can't export it easily)
function toCamelCase(obj: any): any {
    if (Array.isArray(obj)) return obj.map(v => toCamelCase(v));
    if (obj === null || typeof obj !== 'object' || obj instanceof Date) return obj;
    const result: any = {};
    for (const key in obj) {
        const camelKey = key.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
        result[camelKey] = toCamelCase(obj[key]);
    }
    return result;
}

export default function DoctorDashboard() {
    const { user } = useAuth();
    const queryClient = useQueryClient();
    const [activeTab, setActiveTab] = useState<'pending' | 'completed'>('pending');

    // Fetch Doctor Profile
    const { data: doctorProfile, isLoading: isDoctorLoading } = useQuery({
        queryKey: ['doctor-profile', user?.id],
        queryFn: async () => {
            const { data, error } = await supabase
                .from('doctors')
                .select('*')
                .eq('profile_id', user?.id)
                .single();
            if (error) throw error;
            return toCamelCase(data);
        },
        enabled: !!user?.id
    });

    // Fetch Doctor Tasks
    const { data: tasks = [], isLoading: isTasksLoading } = useQuery({
        queryKey: ['doctor-tasks', doctorProfile?.id],
        queryFn: async () => {
            const res = await fetch(`/api/doctor/${doctorProfile.id}/tasks`);
            if (!res.ok) throw new Error('Failed to fetch tasks');
            const data = await res.json();
            return toCamelCase(data);
        },
        enabled: !!doctorProfile?.id
    });

    // Toggle Availability
    const toggleAvailabilityMutation = useMutation({
        mutationFn: async (available: boolean) => {
            const { data, error } = await supabase
                .from('doctors')
                .update({ available })
                .eq('id', doctorProfile.id)
                .select()
                .single();
            if (error) throw error;
            return toCamelCase(data);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['doctor-profile'] });
            toast({ title: 'Status Updated', description: 'Your availability has been updated.' });
        }
    });

    // Update Task Status
    const updateTaskMutation = useMutation({
        mutationFn: async ({ taskId, status, notes }: { taskId: string, status: string, notes?: string }) => {
            const res = await fetch(`/api/doctor-tasks/${taskId}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status, notes })
            });
            if (!res.ok) throw new Error('Failed to update task');
            return res.json();
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['doctor-tasks'] });
            toast({ title: 'Task Updated', description: 'The task has been successfully updated.' });
        }
    });

    if (!user) {
        return (
            <div className="min-h-screen bg-gray-50 flex flex-col">
                <Header />
                <div className="flex-1 flex items-center justify-center p-4">
                    <Card className="max-w-md p-8 text-center">
                        <Stethoscope className="w-12 h-12 text-primary mx-auto mb-4" />
                        <h2 className="text-xl font-bold mb-2">Doctor Portal</h2>
                        <p className="text-gray-600 mb-6">
                            Please log in to your doctor account to access the dashboard.
                        </p>
                        <Button onClick={() => window.location.href = '/doctor/login'}>Log In as Doctor</Button>
                    </Card>
                </div>
            </div>
        );
    }

    if (isDoctorLoading) {
        return (
            <div className="min-h-screen bg-gray-50 flex flex-col">
                <Header />
                <div className="flex-1 flex items-center justify-center">
                    <Loader2 className="w-8 h-8 animate-spin text-primary" />
                </div>
            </div>
        );
    }

    if (!doctorProfile) {
        return (
            <div className="min-h-screen bg-gray-50 flex flex-col">
                <Header />
                <div className="flex-1 flex items-center justify-center p-4">
                    <Card className="max-w-md p-8 text-center">
                        <AlertCircle className="w-12 h-12 text-amber-500 mx-auto mb-4" />
                        <h2 className="text-xl font-bold mb-2">Access Denied</h2>
                        <p className="text-gray-600 mb-6">
                            You are not registered as a doctor on this platform. Please contact the administrator.
                        </p>
                        <Button onClick={() => window.location.href = '/'}>Back to Home</Button>
                    </Card>
                </div>
            </div>
        );
    }

    const filteredTasks = tasks.filter((t: any) =>
        activeTab === 'pending' ? t.status !== 'completed' : t.status === 'completed'
    );

    return (
        <div className="min-h-screen bg-gray-50">
            <Header />

            <main className="max-w-5xl mx-auto px-4 py-8">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-900">Dr. {doctorProfile.name}</h1>
                        <p className="text-gray-500 mt-1">{doctorProfile.specialization?.join(', ')}</p>
                    </div>
                    <div className="flex items-center gap-4 bg-white p-3 rounded-2xl shadow-sm border">
                        <div className="flex items-center gap-2">
                            <span className={cn("inline-block w-2 h-2 rounded-full", doctorProfile.available ? "bg-green-500" : "bg-gray-400")} />
                            <span className="text-sm font-medium">{doctorProfile.available ? 'Online' : 'Offline'}</span>
                        </div>
                        <Switch
                            checked={doctorProfile.available}
                            onCheckedChange={(checked) => toggleAvailabilityMutation.mutate(checked)}
                            disabled={toggleAvailabilityMutation.isPending}
                        />
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                    <Card className="p-6 flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-blue-50 flex items-center justify-center">
                            <Clock className="w-6 h-6 text-blue-600" />
                        </div>
                        <div>
                            <p className="text-sm text-gray-500">Pending Tasks</p>
                            <p className="text-2xl font-bold">{tasks.filter((t: any) => t.status !== 'completed').length}</p>
                        </div>
                    </Card>
                    <Card className="p-6 flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-green-50 flex items-center justify-center">
                            <CheckCircle2 className="w-6 h-6 text-green-600" />
                        </div>
                        <div>
                            <p className="text-sm text-gray-500">Completed</p>
                            <p className="text-2xl font-bold">{tasks.filter((t: any) => t.status === 'completed').length}</p>
                        </div>
                    </Card>
                    <Card className="p-6 flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-amber-50 flex items-center justify-center">
                            <Users className="w-6 h-6 text-amber-600" />
                        </div>
                        <div>
                            <p className="text-sm text-gray-500">Total Consults</p>
                            <p className="text-2xl font-bold">{doctorProfile.totalConsultations}</p>
                        </div>
                    </Card>
                </div>

                <div className="flex gap-4 mb-6">
                    <Button
                        variant={activeTab === 'pending' ? 'default' : 'ghost'}
                        onClick={() => setActiveTab('pending')}
                        className="rounded-full"
                    >
                        Pending Consultations
                    </Button>
                    <Button
                        variant={activeTab === 'completed' ? 'default' : 'ghost'}
                        onClick={() => setActiveTab('completed')}
                        className="rounded-full"
                    >
                        Past Record
                    </Button>
                </div>

                <div className="space-y-4">
                    {isTasksLoading ? (
                        <div className="text-center py-20">
                            <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto" />
                        </div>
                    ) : filteredTasks.length === 0 ? (
                        <Card className="p-12 text-center">
                            <Stethoscope className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                            <p className="text-gray-500">No {activeTab} consultations found.</p>
                        </Card>
                    ) : (
                        filteredTasks.map((task: any) => (
                            <Card key={task.id} className="p-6 overflow-hidden relative">
                                {task.priority === 'urgent' && (
                                    <div className="absolute top-0 left-0 w-1 h-full bg-red-500" />
                                )}
                                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                                    <div className="flex-1">
                                        <div className="flex items-center gap-3 mb-2">
                                            <h3 className="text-lg font-bold text-gray-900">{task.booking?.serviceName || 'Consultation Request'}</h3>
                                            <Badge variant={task.priority === 'urgent' ? 'destructive' : 'secondary'}>
                                                {task.priority}
                                            </Badge>
                                        </div>
                                        <p className="text-gray-600 mb-4">{task.taskDescription}</p>

                                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                                            <div>
                                                <p className="text-gray-500">Requested At</p>
                                                <p className="font-medium">{format(new Date(task.createdAt), 'MMM d, h:mm a')}</p>
                                            </div>
                                            <div>
                                                <p className="text-gray-500">Status</p>
                                                <Badge className="capitalize" variant="outline">{task.status.replace('_', ' ')}</Badge>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-2">
                                        {task.status === 'pending' && (
                                            <Button
                                                size="sm"
                                                onClick={() => updateTaskMutation.mutate({ taskId: task.id, status: 'in_progress' })}
                                                disabled={updateTaskMutation.isPending}
                                            >
                                                Accept
                                            </Button>
                                        )}
                                        {task.status === 'in_progress' && (
                                            <Button
                                                size="sm"
                                                className="bg-green-600 hover:bg-green-700"
                                                onClick={() => updateTaskMutation.mutate({ taskId: task.id, status: 'completed' })}
                                                disabled={updateTaskMutation.isPending}
                                            >
                                                Mark Completed
                                            </Button>
                                        )}
                                        <Button variant="outline" size="sm">
                                            <MessageSquare className="w-4 h-4 mr-2" />
                                            Chat
                                        </Button>
                                    </div>
                                </div>
                            </Card>
                        ))
                    )}
                </div>
            </main>
        </div>
    );
}

function cn(...classes: any[]) {
    return classes.filter(Boolean).join(' ');
}
