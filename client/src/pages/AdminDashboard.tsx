import { useState } from 'react';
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
  Star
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
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import { useQuery } from '@tanstack/react-query';
import { supabaseApi } from '@/lib/supabase-api';
import { format } from 'date-fns';
import { useAuth } from '@/lib/auth-context';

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
  const { profile } = useAuth();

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
            <TabsTrigger value="bookings">Bookings</TabsTrigger>
            <TabsTrigger value="nurses">Nurses</TabsTrigger>
            <TabsTrigger value="services">Services</TabsTrigger>
            <TabsTrigger value="areas">Service Areas</TabsTrigger>
          </TabsList>

          <TabsContent value="overview">
            {bookingsLoading || nursesLoading || profilesLoading ? (
              <div className="flex justify-center py-20">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                  <Card className="p-5">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-gray-500">Total Bookings</p>
                        <p className="text-3xl font-bold text-gray-900 mt-1">{allBookings.length}</p>
                        <p className="text-xs text-gray-500 mt-1">All time</p>
                      </div>
                      <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                        <Calendar className="w-6 h-6 text-primary" />
                      </div>
                    </div>
                  </Card>
                  <Card className="p-5">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-gray-500">Revenue</p>
                        <p className="text-3xl font-bold text-gray-900 mt-1">₹{(totalRevenue / 1000).toFixed(1)}K</p>
                        <p className="text-xs text-gray-500 mt-1">All time</p>
                      </div>
                      <div className="w-12 h-12 rounded-xl bg-green-100 flex items-center justify-center">
                        <DollarSign className="w-6 h-6 text-green-600" />
                      </div>
                    </div>
                  </Card>
                  <Card className="p-5">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-gray-500">Total Nurses</p>
                        <p className="text-3xl font-bold text-gray-900 mt-1">{allNurses.length}</p>
                        <p className="text-xs text-gray-500 mt-1">{activeNurses} available</p>
                      </div>
                      <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center">
                        <Users className="w-6 h-6 text-blue-600" />
                      </div>
                    </div>
                  </Card>
                  <Card className="p-5">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-gray-500">Total Users</p>
                        <p className="text-3xl font-bold text-gray-900 mt-1">{allProfiles.length}</p>
                        <p className="text-xs text-gray-500 mt-1">Registered</p>
                      </div>
                      <div className="w-12 h-12 rounded-xl bg-purple-100 flex items-center justify-center">
                        <Users className="w-6 h-6 text-purple-600" />
                      </div>
                    </div>
                  </Card>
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
            {nursesLoading ? (
              <div className="flex justify-center py-20">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
              </div>
            ) : (
              <Card className="p-5">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="font-semibold text-gray-900">All Nurses ({allNurses.length})</h3>
                </div>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Phone</TableHead>
                      <TableHead>Experience</TableHead>
                      <TableHead>Specializations</TableHead>
                      <TableHead>Rating</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {allNurses.map(nurse => (
                      <TableRow key={nurse.id}>
                        <TableCell className="font-medium">{nurse.fullName || nurse.name || 'N/A'}</TableCell>
                        <TableCell>{nurse.phone || 'N/A'}</TableCell>
                        <TableCell>{nurse.experienceYears ? `${nurse.experienceYears} years` : 'N/A'}</TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            {(nurse.specialization || []).slice(0, 2).map((spec: string, i: number) => (
                              <Badge key={i} variant="outline" className="text-xs">{spec}</Badge>
                            ))}
                            {(nurse.specialization || []).length > 2 && (
                              <Badge variant="outline" className="text-xs">+{(nurse.specialization || []).length - 2}</Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                            <span>{nurse.rating}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge className={nurse.available ? 'bg-green-100 text-green-700 border-0' : 'bg-gray-100 text-gray-600 border-0'}>
                            {nurse.available ? 'Available' : 'Unavailable'}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="services">
            <Card className="p-5">
              <div className="flex items-center justify-between mb-6">
                <h3 className="font-semibold text-gray-900">Services & Pricing</h3>
              </div>
              <div className="text-gray-500 text-center py-12">
                Service management coming soon
              </div>
            </Card>
          </TabsContent>

          <TabsContent value="areas">
            <Card className="p-5">
              <div className="flex items-center justify-between mb-6">
                <h3 className="font-semibold text-gray-900">Service Areas</h3>
              </div>
              <div className="text-gray-500 text-center py-12">
                Area management coming soon
              </div>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
