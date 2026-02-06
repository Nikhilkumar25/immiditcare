import { useState, lazy, Suspense } from 'react';
import {
  Users,
  Calendar,
  DollarSign,
  TrendingUp,
  MapPin,
  Settings,
  FileText,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Search,
  Filter,
  MoreVertical,
  Eye,
  Edit,
  Shield,
  Clock,
  Zap,
  Loader2,
  Star,
  Plus,
  Trash2,
  Map as MapIcon
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabaseApi } from '@/lib/supabase-api';
import { format } from 'date-fns';
import { useAuth } from '@/lib/auth-context';
import { toast } from '@/hooks/use-toast';
import ServiceManagement from '@/components/admin/ServiceManagement';
import DoctorManagement from '@/components/admin/DoctorManagement';
import ConsumablesManagement from '@/components/admin/ConsumablesManagement';
import ProviderAssignmentDialog from '@/components/admin/ProviderAssignmentDialog';
import OperationsDashboard from '@/components/admin/OperationsDashboard';
import LiveOperations from '@/components/admin/LiveOperations';
import ScheduleEditor from '@/components/nurse/ScheduleEditor';

const PolygonMapEditor = lazy(() => import('@/components/PolygonMapEditor'));

const bookingData = [
  { date: 'Mon', bookings: 45, revenue: 22500 },
  { date: 'Tue', bookings: 52, revenue: 26000 },
  { date: 'Wed', bookings: 48, revenue: 24000 },
  { date: 'Thu', bookings: 61, revenue: 30500 },
  { date: 'Fri', bookings: 55, revenue: 27500 },
  { date: 'Sat', bookings: 72, revenue: 36000 },
  { date: 'Sun', bookings: 38, revenue: 19000 },
];

const pendingNurses = [
  { id: 'n1', name: 'Kavitha Nair', email: 'kavitha@email.com', phone: '9876543210', experience: '4 years', appliedDate: '2026-01-08', documents: 'Complete' },
  { id: 'n2', name: 'Deepa Sharma', email: 'deepa@email.com', phone: '9876543211', experience: '6 years', appliedDate: '2026-01-07', documents: 'Pending ID' },
  { id: 'n3', name: 'Meena Reddy', email: 'meena@email.com', phone: '9876543212', experience: '3 years', appliedDate: '2026-01-06', documents: 'Complete' },
];

const recentBookings = [
  { id: 'B001', patient: 'Rahul Mehta', service: 'IV Injection', nurse: 'Priya Sharma', status: 'completed', amount: 599, time: '10:00 AM' },
  { id: 'B002', patient: 'Sneha Patel', service: 'Wound Dressing', nurse: 'Anjali Patel', status: 'in-progress', amount: 399, time: '11:30 AM' },
  { id: 'B003', patient: 'Vijay Kumar', service: 'General Visit', nurse: 'Sunita Reddy', status: 'confirmed', amount: 499, time: '2:00 PM' },
  { id: 'B004', patient: 'Anita Rao', service: 'Rabies Vaccine', nurse: 'Pending', status: 'pending', amount: 799, time: '3:30 PM' },
  { id: 'B005', patient: 'Kiran Singh', service: 'IV Drip', nurse: 'Priya Sharma', status: 'cancelled', amount: 599, time: '4:00 PM' },
];

const serviceAreas = [
  { id: 'area-1', name: 'Koramangala', active: true, nurses: 12, bookings: 156 },
  { id: 'area-2', name: 'Indiranagar', active: true, nurses: 8, bookings: 124 },
  { id: 'area-3', name: 'HSR Layout', active: true, nurses: 10, bookings: 98 },
  { id: 'area-4', name: 'Whitefield', active: true, nurses: 15, bookings: 187 },
  { id: 'area-5', name: 'Electronic City', active: false, nurses: 3, bookings: 0 },
];

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('overview');
  const { profile, user } = useAuth();
  const queryClient = useQueryClient();

  // Service Areas state
  const [editorOpen, setEditorOpen] = useState(false);
  const [editorMode, setEditorMode] = useState<'create' | 'edit'>('create');
  const [selectedArea, setSelectedArea] = useState<any>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [areaToDelete, setAreaToDelete] = useState<any>(null);

  // Fetch real data from backend APIs
  const { data: allBookings = [], isLoading: bookingsLoading } = useQuery({
    queryKey: ['admin-bookings'],
    queryFn: () => supabaseApi.getAllBookings(),
    enabled: profile?.role === 'admin',
  });

  const { data: allNurses = [], isLoading: nursesLoading } = useQuery({
    queryKey: ['admin-nurses'],
    queryFn: () => supabaseApi.getAllNurses(),
    enabled: profile?.role === 'admin',
  });

  const { data: allProfiles = [], isLoading: profilesLoading } = useQuery({
    queryKey: ['admin-profiles'],
    queryFn: () => supabaseApi.getAllProfiles(),
    enabled: profile?.role === 'admin',
  });

  const { data: allAddresses = [], isLoading: addressesLoading } = useQuery({
    queryKey: ['admin-addresses'],
    queryFn: () => supabaseApi.getAllAddresses(),
    enabled: profile?.role === 'admin',
  });

  const { data: serviceableAreas = [], isLoading: areasLoading } = useQuery({
    queryKey: ['admin-serviceable-areas'],
    queryFn: () => supabaseApi.getAllServiceableAreas(),
    enabled: profile?.role === 'admin',
  });

  // Nurse applications query
  const [applicationFilter, setApplicationFilter] = useState<'pending' | 'approved' | 'rejected' | 'all'>('pending');
  const { data: nurseApplications = [], isLoading: applicationsLoading, refetch: refetchApplications } = useQuery({
    queryKey: ['admin-nurse-applications', applicationFilter],
    queryFn: async () => {
      const url = applicationFilter === 'all'
        ? '/api/admin/applications'
        : `/api/admin/applications?status=${applicationFilter}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('Failed to fetch applications');
      return res.json();
    },
    enabled: profile?.role === 'admin',
  });

  // Application review state
  const [selectedApplication, setSelectedApplication] = useState<any>(null);
  const [applicationDialogOpen, setApplicationDialogOpen] = useState(false);
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");
  const [createNurseDialogOpen, setCreateNurseDialogOpen] = useState(false);
  const [nurseToAssign, setNurseToAssign] = useState<any | null>(null);
  const [assignmentDialogOpen, setAssignmentDialogOpen] = useState(false);
  const [scheduleEditorOpen, setScheduleEditorOpen] = useState(false);
  const [selectedNurseId, setSelectedNurseId] = useState<string | null>(null);

  const [view, setView] = useState('overview');
  const updateApplicationMutation = useMutation({
    mutationFn: async ({ id, status, rejectionReason }: { id: string; status: string; rejectionReason?: string }) => {
      const res = await fetch(`/api/admin/applications/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, rejectionReason, reviewedBy: user?.id }),
      });
      if (!res.ok) throw new Error('Failed to update application');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-nurse-applications'] });
      toast({ title: 'Success', description: 'Application updated' });
    },
    onError: (error: any) => {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    },
  });

  const createNurseMutation = useMutation({
    mutationFn: async ({ applicationId, nurseData }: { applicationId: string; nurseData: any }) => {
      const res = await fetch('/api/admin/create-nurse-from-application', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ applicationId, nurseData }),
      });
      if (!res.ok) throw new Error('Failed to create nurse');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-nurse-applications'] });
      queryClient.invalidateQueries({ queryKey: ['admin-nurses'] });
      toast({ title: 'Success', description: 'Nurse profile created successfully' });
      setCreateNurseDialogOpen(false);
      setSelectedApplication(null);
    },
    onError: (error: any) => {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    },
  });

  // Nurse status update mutation
  const updateNurseStatusMutation = useMutation({
    mutationFn: async ({ id, status, rejectionReason }: { id: string; status: string; rejectionReason?: string }) => {
      const res = await fetch(`/api/admin/nurse/${id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, rejectionReason, approvedBy: user?.id }),
      });
      if (!res.ok) throw new Error('Failed to update nurse status');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-nurses'] });
      queryClient.invalidateQueries({ queryKey: ['admin-nurse-applications'] });
      toast({ title: 'Success', description: 'Nurse status updated' });
    },
    onError: (error: any) => {
      toast({ title: 'Error', description: error.message || 'Failed to update status', variant: 'destructive' });
    },
  });

  // Service Areas mutations
  const createAreaMutation = useMutation({
    mutationFn: (data: { name: string; geometry: any; city?: string }) =>
      supabaseApi.createServiceableArea(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-serviceable-areas'] });
      toast({ title: 'Success', description: 'Serviceable area created successfully' });
      setEditorOpen(false);
    },
    onError: (error: any) => {
      toast({ title: 'Error', description: error.message || 'Failed to create area', variant: 'destructive' });
    },
  });

  const updateAreaMutation = useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: any }) =>
      supabaseApi.updateServiceableArea(id, updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-serviceable-areas'] });
      toast({ title: 'Success', description: 'Serviceable area updated successfully' });
      setEditorOpen(false);
    },
    onError: (error: any) => {
      toast({ title: 'Error', description: error.message || 'Failed to update area', variant: 'destructive' });
    },
  });

  const deleteAreaMutation = useMutation({
    mutationFn: (id: string) => supabaseApi.deleteServiceableArea(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-serviceable-areas'] });
      toast({ title: 'Success', description: 'Serviceable area deleted successfully' });
      setDeleteDialogOpen(false);
      setAreaToDelete(null);
    },
    onError: (error: any) => {
      toast({ title: 'Error', description: error.message || 'Failed to delete area', variant: 'destructive' });
    },
  });

  const handleCreateArea = async (data: { name: string; geometry: any; city?: string }) => {
    await createAreaMutation.mutateAsync(data);
  };

  const handleUpdateArea = async (data: { name: string; geometry: any; city?: string }) => {
    if (selectedArea) {
      await updateAreaMutation.mutateAsync({ id: selectedArea.id, updates: data });
    }
  };

  const handleToggleActive = async (area: any) => {
    await updateAreaMutation.mutateAsync({
      id: area.id,
      updates: { active: !area.active }
    });
  };

  const handleDeleteArea = async () => {
    if (areaToDelete) {
      await deleteAreaMutation.mutateAsync(areaToDelete.id);
    }
  };

  const statusColors: Record<string, string> = {
    completed: 'bg-green-100 text-green-700',
    'in-progress': 'bg-purple-100 text-purple-700',
    confirmed: 'bg-blue-100 text-blue-700',
    pending: 'bg-amber-100 text-amber-700',
    cancelled: 'bg-gray-100 text-gray-600',
  };

  if (profile?.role !== 'admin') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Card className="p-8 text-center">
          <AlertTriangle className="w-12 h-12 text-amber-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-gray-900 mb-2">Access Denied</h2>
          <p className="text-gray-500">You don't have permission to access this page.</p>
        </Card>
      </div>
    );
  }

  const totalRevenue = allBookings.reduce((sum, b) => sum + (b.totalPrice || 0), 0);
  const activeNurses = allNurses.filter(n => n.available).length;

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="sticky top-0 z-50 bg-white border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center">
                <Zap className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="font-bold text-xl text-gray-900">Admin Dashboard</h1>
                <p className="text-sm text-gray-500">immidit Management</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Button variant="outline" size="sm">
                <Settings className="w-4 h-4 mr-2" />
                Settings
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-6">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="live-ops" className="text-red-600 font-bold">
              <Zap className="w-3 h-3 mr-1" /> Live Ops
            </TabsTrigger>
            <TabsTrigger value="bookings">Bookings</TabsTrigger>
            <TabsTrigger value="nurses">Nurses</TabsTrigger>
            <TabsTrigger value="doctors">Doctors</TabsTrigger>
            <TabsTrigger value="applications">Applications</TabsTrigger>
            <TabsTrigger value="services">Services</TabsTrigger>
            <TabsTrigger value="consumables">Consumables</TabsTrigger>
            <TabsTrigger value="areas">Service Areas</TabsTrigger>
          </TabsList>

          <TabsContent value="overview">
            {bookingsLoading || nursesLoading || profilesLoading ? (
              <div className="flex justify-center py-20">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
              </div>
            ) : (
              <>
                <div className="mb-6">
                  <OperationsDashboard />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                  <Card className="p-5">
                    <h3 className="font-semibold text-gray-900 mb-4">Recent Bookings</h3>
                    <div className="space-y-3">
                      {allBookings.slice(0, 5).map(booking => (
                        <div key={booking.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                          <div className="flex-1">
                            <p className="font-medium text-sm">{booking.serviceName}</p>
                            <p className="text-xs text-gray-500">{format(new Date(booking.scheduledDate), 'MMM d, yyyy')}</p>
                          </div>
                          <Badge className={cn('border-0 text-xs', statusColors[booking.status as keyof typeof statusColors])}>
                            {booking.status}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </Card>

                  <Card className="p-5">
                    <h3 className="font-semibold text-gray-900 mb-4">Top Nurses</h3>
                    <div className="space-y-3">
                      {allNurses.slice(0, 5).map(nurse => (
                        <div key={nurse.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                            <span className="font-bold text-primary text-sm">{nurse.name[0]}</span>
                          </div>
                          <div className="flex-1">
                            <p className="font-medium text-sm">{nurse.name}</p>
                            <div className="flex items-center gap-1 mt-0.5">
                              <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                              <span className="text-xs">{nurse.rating}</span>
                              <span className="text-xs text-gray-400">({nurse.reviews} reviews)</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </Card>
                </div>
              </>
            )}
          </TabsContent>

          <TabsContent value="live-ops">
            <LiveOperations />
          </TabsContent>

          <TabsContent value="bookings">
            {bookingsLoading ? (
              <div className="flex justify-center py-20">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
              </div>
            ) : (
              <Card className="p-5">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="font-semibold text-gray-900">All Bookings ({allBookings.length})</h3>
                </div>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Service</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Time</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {allBookings.map(booking => (
                      <TableRow key={booking.id}>
                        <TableCell>{booking.serviceName}</TableCell>
                        <TableCell>{format(new Date(booking.scheduledDate), 'MMM d, yyyy')}</TableCell>
                        <TableCell>{booking.scheduledTime}</TableCell>
                        <TableCell>
                          <Badge className={cn('border-0 capitalize', statusColors[booking.status as keyof typeof statusColors])}>
                            {booking.status.replace('-', ' ')}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right font-medium">₹{booking.totalPrice}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="nurses">
            <div className="space-y-6">
              {/* Pending Applications Section */}
              {applicationsLoading ? (
                <Card className="p-5">
                  <div className="flex justify-center py-8">
                    <Loader2 className="w-6 h-6 animate-spin text-primary" />
                  </div>
                </Card>
              ) : nurseApplications.length > 0 && (
                <Card className="p-5 border-amber-200 bg-amber-50/30">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="w-5 h-5 text-amber-600" />
                      <h3 className="font-semibold text-gray-900">Pending Applications ({nurseApplications.length})</h3>
                    </div>
                  </div>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Name</TableHead>
                        <TableHead>Phone</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>Experience</TableHead>
                        <TableHead>Specializations</TableHead>
                        <TableHead>Applied</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {nurseApplications.map((nurse: any) => (
                        <TableRow key={nurse.id}>
                          <TableCell className="font-medium">{nurse.name}</TableCell>
                          <TableCell>{nurse.phone}</TableCell>
                          <TableCell>{nurse.email}</TableCell>
                          <TableCell>{nurse.experience}</TableCell>
                          <TableCell>
                            <div className="flex flex-wrap gap-1">
                              {(nurse.specializations || []).slice(0, 2).map((spec: string, i: number) => (
                                <Badge key={i} variant="outline" className="text-xs">{spec}</Badge>
                              ))}
                              {(nurse.specializations || []).length > 2 && (
                                <Badge variant="outline" className="text-xs">+{nurse.specializations.length - 2}</Badge>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="text-gray-500 text-sm">
                            {nurse.created_at ? format(new Date(nurse.created_at), 'MMM d, yyyy') : 'N/A'}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                className="text-green-600 hover:text-green-700 hover:bg-green-50"
                                onClick={() => updateNurseStatusMutation.mutate({ id: nurse.id, status: 'approved' })}
                                disabled={updateNurseStatusMutation.isPending}
                                data-testid={`button-approve-${nurse.id}`}
                              >
                                <CheckCircle2 className="w-4 h-4 mr-1" />
                                Approve
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                onClick={() => updateNurseStatusMutation.mutate({ id: nurse.id, status: 'rejected', rejectionReason: 'Application rejected by admin' })}
                                disabled={updateNurseStatusMutation.isPending}
                                data-testid={`button-reject-${nurse.id}`}
                              >
                                <XCircle className="w-4 h-4 mr-1" />
                                Reject
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </Card>
              )}

              {/* All Nurses Section */}
              {nursesLoading ? (
                <div className="flex justify-center py-20">
                  <Loader2 className="w-8 h-8 animate-spin text-primary" />
                </div>
              ) : (
                <Card className="p-5">
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="font-semibold text-gray-900">Approved Nurses ({allNurses.filter((n: any) => n.status === 'approved' || n.verified).length})</h3>
                  </div>
                  {allNurses.filter((n: any) => n.status === 'approved' || n.verified).length === 0 ? (
                    <div className="text-center py-12 text-gray-500">
                      No approved nurses yet
                    </div>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Name</TableHead>
                          <TableHead>Phone</TableHead>
                          <TableHead>Experience</TableHead>
                          <TableHead>Specializations</TableHead>
                          <TableHead>Rating</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {allNurses.filter((n: any) => n.status === 'approved' || n.verified).map((nurse: any) => (
                          <TableRow key={nurse.id}>
                            <TableCell className="font-medium">{nurse.fullName || nurse.name || 'N/A'}</TableCell>
                            <TableCell>{nurse.phone || 'N/A'}</TableCell>
                            <TableCell>{nurse.experience || nurse.experienceYears || 'N/A'}</TableCell>
                            <TableCell>
                              <div className="flex flex-wrap gap-1">
                                {(nurse.specializations || nurse.specialization || []).slice(0, 2).map((spec: string, i: number) => (
                                  <Badge key={i} variant="outline" className="text-xs">{spec}</Badge>
                                ))}
                                {((nurse.specializations || nurse.specialization || []).length > 2) && (
                                  <Badge variant="outline" className="text-xs">+{(nurse.specializations || nurse.specialization || []).length - 2}</Badge>
                                )}
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-1">
                                <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                                <span>{nurse.rating || '4.5'}</span>
                              </div>
                            </TableCell>
                            <TableCell>
                              <Badge className={nurse.available ? 'bg-green-100 text-green-700 border-0' : 'bg-gray-100 text-gray-600 border-0'}>
                                {nurse.available ? 'Available' : 'Unavailable'}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <div className="flex gap-2">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    setNurseToAssign(nurse);
                                    setAssignmentDialogOpen(true);
                                  }}
                                >
                                  Assign
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => {
                                    setSelectedNurseId(nurse.id);
                                    setScheduleEditorOpen(true);
                                  }}
                                  title="Edit Schedule"
                                >
                                  <Clock className="w-4 h-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </Card>
              )}
            </div>
          </TabsContent>

          <TabsContent value="applications">
            <Card className="p-5">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="font-semibold text-gray-900">Nurse Applications</h3>
                  <p className="text-sm text-gray-500 mt-1">Review and approve nurse applications</p>
                </div>
                <div className="flex gap-2">
                  {(['pending', 'approved', 'rejected', 'all'] as const).map((status) => (
                    <Button
                      key={status}
                      variant={applicationFilter === status ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setApplicationFilter(status)}
                      data-testid={`filter-${status}`}
                    >
                      {status.charAt(0).toUpperCase() + status.slice(1)}
                    </Button>
                  ))}
                </div>
              </div>

              {applicationsLoading ? (
                <div className="flex justify-center py-12">
                  <Loader2 className="w-8 h-8 animate-spin text-primary" />
                </div>
              ) : nurseApplications.length === 0 ? (
                <div className="text-center py-12">
                  <FileText className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500">No {applicationFilter === 'all' ? '' : applicationFilter} applications found</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Contact</TableHead>
                      <TableHead>Qualification</TableHead>
                      <TableHead>Location</TableHead>
                      <TableHead>Experience</TableHead>
                      <TableHead>Applied</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {nurseApplications.map((app: any) => (
                      <TableRow key={app.id}>
                        <TableCell className="font-medium">{app.name}</TableCell>
                        <TableCell>
                          <div className="text-sm">
                            <div>{app.phone}</div>
                            <div className="text-gray-500 text-xs">{app.email}</div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm">
                            <div>{app.qualification}</div>
                            <div className="text-gray-500 text-xs">{app.institution}</div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm">{app.current_city}, {app.current_state}</div>
                        </TableCell>
                        <TableCell>{app.experience_years ? `${app.experience_years} years` : 'Fresher'}</TableCell>
                        <TableCell className="text-sm text-gray-500">
                          {app.created_at ? format(new Date(app.created_at), 'MMM d, yyyy') : '-'}
                        </TableCell>
                        <TableCell>
                          <Badge className={cn('border-0 capitalize',
                            app.status === 'pending' && 'bg-amber-100 text-amber-700',
                            app.status === 'approved' && 'bg-green-100 text-green-700',
                            app.status === 'rejected' && 'bg-red-100 text-red-700'
                          )}>
                            {app.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setSelectedApplication(app);
                                setApplicationDialogOpen(true);
                              }}
                              data-testid={`view-application-${app.id}`}
                            >
                              <Eye className="w-4 h-4" />
                            </Button>
                            {app.status === 'pending' && (
                              <>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="text-green-600 hover:text-green-700 hover:bg-green-50"
                                  onClick={() => {
                                    setSelectedApplication(app);
                                    setCreateNurseDialogOpen(true);
                                  }}
                                  data-testid={`approve-application-${app.id}`}
                                >
                                  <CheckCircle2 className="w-4 h-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                  onClick={() => {
                                    setSelectedApplication(app);
                                    setRejectDialogOpen(true);
                                  }}
                                  data-testid={`reject-application-${app.id}`}
                                >
                                  <XCircle className="w-4 h-4" />
                                </Button>
                              </>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </Card>

            {/* Application Details Dialog */}
            <AlertDialog open={applicationDialogOpen} onOpenChange={setApplicationDialogOpen}>
              <AlertDialogContent className="max-w-2xl">
                <AlertDialogHeader>
                  <AlertDialogTitle>Application Details</AlertDialogTitle>
                </AlertDialogHeader>
                {selectedApplication && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm text-gray-500">Full Name</p>
                        <p className="font-medium">{selectedApplication.name}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">Phone</p>
                        <p className="font-medium">{selectedApplication.phone}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">Email</p>
                        <p className="font-medium">{selectedApplication.email}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">Qualification</p>
                        <p className="font-medium">{selectedApplication.qualification}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">Institution</p>
                        <p className="font-medium">{selectedApplication.institution}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">Graduation Year</p>
                        <p className="font-medium">{selectedApplication.graduation_year || '-'}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">Current Location</p>
                        <p className="font-medium">{selectedApplication.current_city}, {selectedApplication.current_state}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500">Experience</p>
                        <p className="font-medium">{selectedApplication.experience_years ? `${selectedApplication.experience_years} years` : 'Fresher'}</p>
                      </div>
                    </div>
                    {selectedApplication.last_employer && (
                      <div>
                        <p className="text-sm text-gray-500">Last Employer</p>
                        <p className="font-medium">{selectedApplication.last_employer} ({selectedApplication.last_work_city}, {selectedApplication.last_work_state})</p>
                      </div>
                    )}
                    {selectedApplication.experience_details && (
                      <div>
                        <p className="text-sm text-gray-500">Experience Details</p>
                        <p className="text-sm">{selectedApplication.experience_details}</p>
                      </div>
                    )}

                    <div className="border-t pt-4">
                      <p className="text-sm font-medium text-gray-700 mb-3">Uploaded Documents</p>
                      <div className="grid grid-cols-3 gap-3">
                        <div className="text-center">
                          <p className="text-xs text-gray-500 mb-2">Aadhaar Front</p>
                          {selectedApplication.aadhaar_front_url ? (
                            <a href={selectedApplication.aadhaar_front_url} target="_blank" rel="noopener noreferrer">
                              <img
                                src={selectedApplication.aadhaar_front_url}
                                alt="Aadhaar Front"
                                className="w-full h-20 object-cover rounded border hover:opacity-80 transition-opacity"
                              />
                            </a>
                          ) : (
                            <div className="w-full h-20 bg-gray-100 rounded border flex items-center justify-center">
                              <span className="text-xs text-gray-400">Not uploaded</span>
                            </div>
                          )}
                        </div>
                        <div className="text-center">
                          <p className="text-xs text-gray-500 mb-2">Aadhaar Back</p>
                          {selectedApplication.aadhaar_back_url ? (
                            <a href={selectedApplication.aadhaar_back_url} target="_blank" rel="noopener noreferrer">
                              <img
                                src={selectedApplication.aadhaar_back_url}
                                alt="Aadhaar Back"
                                className="w-full h-20 object-cover rounded border hover:opacity-80 transition-opacity"
                              />
                            </a>
                          ) : (
                            <div className="w-full h-20 bg-gray-100 rounded border flex items-center justify-center">
                              <span className="text-xs text-gray-400">Not uploaded</span>
                            </div>
                          )}
                        </div>
                        <div className="text-center">
                          <p className="text-xs text-gray-500 mb-2">Degree Certificate</p>
                          {selectedApplication.degree_certificate_url ? (
                            <a href={selectedApplication.degree_certificate_url} target="_blank" rel="noopener noreferrer">
                              <img
                                src={selectedApplication.degree_certificate_url}
                                alt="Degree Certificate"
                                className="w-full h-20 object-cover rounded border hover:opacity-80 transition-opacity"
                              />
                            </a>
                          ) : (
                            <div className="w-full h-20 bg-gray-100 rounded border flex items-center justify-center">
                              <span className="text-xs text-gray-400">Not uploaded</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
                <AlertDialogFooter>
                  <AlertDialogCancel>Close</AlertDialogCancel>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>

            {/* Reject Dialog */}
            <AlertDialog open={rejectDialogOpen} onOpenChange={setRejectDialogOpen}>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Reject Application</AlertDialogTitle>
                  <AlertDialogDescription>
                    Are you sure you want to reject this application from {selectedApplication?.name}?
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <div>
                  <label className="text-sm font-medium">Reason for rejection (optional)</label>
                  <Input
                    placeholder="Enter reason..."
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    className="mt-2"
                    data-testid="input-rejection-reason"
                  />
                </div>
                <AlertDialogFooter>
                  <AlertDialogCancel onClick={() => setRejectionReason('')}>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    className="bg-red-600 hover:bg-red-700"
                    onClick={() => {
                      if (selectedApplication) {
                        updateApplicationMutation.mutate({
                          id: selectedApplication.id,
                          status: 'rejected',
                          rejectionReason,
                        });
                        setRejectDialogOpen(false);
                        setRejectionReason('');
                        setSelectedApplication(null);
                      }
                    }}
                    data-testid="confirm-reject"
                  >
                    Reject Application
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>

            {/* Create Nurse Profile Dialog */}
            <AlertDialog open={createNurseDialogOpen} onOpenChange={setCreateNurseDialogOpen}>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Approve & Create Nurse Profile</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will approve the application and create a nurse profile for {selectedApplication?.name}.
                    The nurse will be able to receive job assignments.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <div className="space-y-3">
                  <div className="bg-gray-50 rounded-lg p-3">
                    <p className="text-sm"><strong>Name:</strong> {selectedApplication?.name}</p>
                    <p className="text-sm"><strong>Phone:</strong> {selectedApplication?.phone}</p>
                    <p className="text-sm"><strong>Location:</strong> {selectedApplication?.current_city}, {selectedApplication?.current_state}</p>
                  </div>
                </div>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    className="bg-green-600 hover:bg-green-700"
                    onClick={() => {
                      if (selectedApplication) {
                        createNurseMutation.mutate({
                          applicationId: selectedApplication.id,
                          nurseData: {
                            name: selectedApplication.name,
                            phone: selectedApplication.phone,
                            email: selectedApplication.email,
                            experience: selectedApplication.experience_years ? `${selectedApplication.experience_years} years` : 'Fresher',
                            experienceYears: selectedApplication.experience_years,
                            experienceDetails: selectedApplication.experience_details,
                            qualification: selectedApplication.qualification,
                            institution: selectedApplication.institution,
                            graduationYear: selectedApplication.graduation_year,
                            lastEmployer: selectedApplication.last_employer,
                            city: selectedApplication.current_city,
                            state: selectedApplication.current_state,
                            pincode: selectedApplication.current_pincode,
                          },
                        });
                      }
                    }}
                    data-testid="confirm-create-nurse"
                  >
                    {createNurseMutation.isPending ? (
                      <Loader2 className="w-4 h-4 animate-spin mr-2" />
                    ) : null}
                    Approve & Create Profile
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </TabsContent>

          <TabsContent value="services">
            <ServiceManagement />
          </TabsContent>

          <TabsContent value="doctors">
            <DoctorManagement />
          </TabsContent>

          <TabsContent value="consumables">
            <ConsumablesManagement />
          </TabsContent>

          <TabsContent value="areas">
            {areasLoading ? (
              <div className="flex justify-center py-20">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
              </div>
            ) : (
              <Card className="p-5">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="font-semibold text-gray-900">Serviceable Areas ({serviceableAreas.length})</h3>
                  <Button
                    onClick={() => {
                      setSelectedArea(null);
                      setEditorMode('create');
                      setEditorOpen(true);
                    }}
                    data-testid="button-create-area"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Draw New Area
                  </Button>
                </div>

                {serviceableAreas.length === 0 ? (
                  <div className="text-center py-12">
                    <MapIcon className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-500 mb-4">No serviceable areas defined yet</p>
                    <Button onClick={() => {
                      setSelectedArea(null);
                      setEditorMode('create');
                      setEditorOpen(true);
                    }}>
                      <Plus className="w-4 h-4 mr-2" />
                      Create First Area
                    </Button>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Area Name</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Version</TableHead>
                        <TableHead>Created</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {serviceableAreas.map((area: any) => (
                        <TableRow key={area.id}>
                          <TableCell className="font-medium">{area.name}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Switch
                                checked={area.active}
                                onCheckedChange={() => handleToggleActive(area)}
                                data-testid={`switch-area-${area.id}`}
                              />
                              <Badge className={area.active ? 'bg-green-100 text-green-700 border-0' : 'bg-gray-100 text-gray-600 border-0'}>
                                {area.active ? 'Active' : 'Inactive'}
                              </Badge>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">v{area.version}</Badge>
                          </TableCell>
                          <TableCell className="text-gray-500">
                            {format(new Date(area.createdAt), 'MMM dd, yyyy')}
                          </TableCell>
                          <TableCell>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="sm">
                                  <MoreVertical className="w-4 h-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem
                                  onClick={() => {
                                    setSelectedArea(area);
                                    setEditorMode('edit');
                                    setEditorOpen(true);
                                  }}
                                  data-testid={`button-edit-${area.id}`}
                                >
                                  <Edit className="w-4 h-4 mr-2" />
                                  Edit Polygon
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  className="text-red-600"
                                  onClick={() => {
                                    setAreaToDelete(area);
                                    setDeleteDialogOpen(true);
                                  }}
                                  data-testid={`button-delete-${area.id}`}
                                >
                                  <Trash2 className="w-4 h-4 mr-2" />
                                  Delete Area
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </Card>
            )}

            {/* Polygon Map Editor Modal */}
            <Suspense fallback={<div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"><div className="bg-white p-6 rounded-lg">Loading map editor...</div></div>}>
              {editorOpen && (
                <PolygonMapEditor
                  open={editorOpen}
                  onClose={() => {
                    setEditorOpen(false);
                    setSelectedArea(null);
                  }}
                  onSave={editorMode === 'create' ? handleCreateArea : handleUpdateArea}
                  area={selectedArea}
                  mode={editorMode}
                />
              )}
            </Suspense>

            {/* Delete Confirmation Dialog */}
            <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete Serviceable Area?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Are you sure you want to delete "{areaToDelete?.name}"? This action cannot be undone and will affect address serviceability checks.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel data-testid="button-cancel-delete">Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={handleDeleteArea}
                    className="bg-red-600 hover:bg-red-700"
                    data-testid="button-confirm-delete"
                  >
                    Delete Area
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </TabsContent>
        </Tabs>
      </main>
      {/* Provider Assignment Dialog */}
      {nurseToAssign && (
        <ProviderAssignmentDialog
          isOpen={assignmentDialogOpen}
          onClose={() => {
            setAssignmentDialogOpen(false);
            setNurseToAssign(null);
          }}
          providerId={nurseToAssign.id}
          providerType="nurse"
          providerName={nurseToAssign.name || nurseToAssign.fullName || 'Nurse'}
        />
      )}
      {selectedNurseId && (
        <ScheduleEditor
          nurseId={selectedNurseId}
          open={scheduleEditorOpen}
          onOpenChange={setScheduleEditorOpen}
        />
      )}
    </div>
  );
}
