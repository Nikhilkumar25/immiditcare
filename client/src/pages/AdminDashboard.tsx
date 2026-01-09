import { useState } from 'react';
import { 
  Users, 
  Calendar, 
  DollarSign, 
  TrendingUp,
  MapPin,
  Settings,
  UserCheck,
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
  Clock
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
import { services, nurses } from '@/lib/data';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';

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
  const [servicePrices, setServicePrices] = useState(
    services.reduce((acc, s) => ({ ...acc, [s.id]: s.basePrice }), {} as Record<string, number>)
  );
  const [areas, setAreas] = useState(serviceAreas);

  const toggleArea = (areaId: string) => {
    setAreas(prev => prev.map(a => 
      a.id === areaId ? { ...a, active: !a.active } : a
    ));
  };

  const statusColors: Record<string, string> = {
    completed: 'bg-green-100 text-green-700',
    'in-progress': 'bg-purple-100 text-purple-700',
    confirmed: 'bg-blue-100 text-blue-700',
    pending: 'bg-amber-100 text-amber-700',
    cancelled: 'bg-gray-100 text-gray-600',
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="sticky top-0 z-50 bg-white border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center">
                <span className="text-white font-bold text-lg">C</span>
              </div>
              <div>
                <h1 className="font-bold text-xl text-gray-900">Admin Dashboard</h1>
                <p className="text-sm text-gray-500">CareAtHome Management</p>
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
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              <Card className="p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">Total Bookings</p>
                    <p className="text-3xl font-bold text-gray-900 mt-1">1,284</p>
                    <p className="text-xs text-green-600 mt-1 flex items-center gap-1">
                      <TrendingUp className="w-3 h-3" /> +12% from last week
                    </p>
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
                    <p className="text-3xl font-bold text-gray-900 mt-1">₹4.2L</p>
                    <p className="text-xs text-green-600 mt-1 flex items-center gap-1">
                      <TrendingUp className="w-3 h-3" /> +8% from last week
                    </p>
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-green-100 flex items-center justify-center">
                    <DollarSign className="w-6 h-6 text-green-600" />
                  </div>
                </div>
              </Card>
              <Card className="p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">Active Nurses</p>
                    <p className="text-3xl font-bold text-gray-900 mt-1">48</p>
                    <p className="text-xs text-gray-500 mt-1">3 pending verification</p>
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center">
                    <Users className="w-6 h-6 text-blue-600" />
                  </div>
                </div>
              </Card>
              <Card className="p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">Service Areas</p>
                    <p className="text-3xl font-bold text-gray-900 mt-1">4</p>
                    <p className="text-xs text-gray-500 mt-1">1 area inactive</p>
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-purple-100 flex items-center justify-center">
                    <MapPin className="w-6 h-6 text-purple-600" />
                  </div>
                </div>
              </Card>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
              <Card className="p-5">
                <h3 className="font-semibold text-gray-900 mb-4">Bookings This Week</h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={bookingData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                      <XAxis dataKey="date" stroke="#9ca3af" fontSize={12} />
                      <YAxis stroke="#9ca3af" fontSize={12} />
                      <Tooltip />
                      <Area 
                        type="monotone" 
                        dataKey="bookings" 
                        stroke="#14b8a6" 
                        fill="#14b8a6" 
                        fillOpacity={0.2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </Card>

              <Card className="p-5">
                <h3 className="font-semibold text-gray-900 mb-4">Revenue This Week</h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={bookingData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                      <XAxis dataKey="date" stroke="#9ca3af" fontSize={12} />
                      <YAxis stroke="#9ca3af" fontSize={12} />
                      <Tooltip />
                      <Bar dataKey="revenue" fill="#14b8a6" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>
            </div>

            <Card className="p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-gray-900">Recent Bookings</h3>
                <Button variant="ghost" size="sm">View All</Button>
              </div>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ID</TableHead>
                    <TableHead>Patient</TableHead>
                    <TableHead>Service</TableHead>
                    <TableHead>Nurse</TableHead>
                    <TableHead>Time</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentBookings.map(booking => (
                    <TableRow key={booking.id}>
                      <TableCell className="font-mono text-sm">{booking.id}</TableCell>
                      <TableCell>{booking.patient}</TableCell>
                      <TableCell>{booking.service}</TableCell>
                      <TableCell>{booking.nurse}</TableCell>
                      <TableCell>{booking.time}</TableCell>
                      <TableCell>
                        <Badge className={cn('border-0 capitalize', statusColors[booking.status])}>
                          {booking.status.replace('-', ' ')}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-medium">₹{booking.amount}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          </TabsContent>

          <TabsContent value="bookings">
            <Card className="p-5">
              <div className="flex items-center justify-between mb-6">
                <h3 className="font-semibold text-gray-900">All Bookings</h3>
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <Input placeholder="Search bookings..." className="pl-10 w-64" />
                  </div>
                  <Button variant="outline" size="sm">
                    <Filter className="w-4 h-4 mr-2" />
                    Filters
                  </Button>
                </div>
              </div>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ID</TableHead>
                    <TableHead>Patient</TableHead>
                    <TableHead>Service</TableHead>
                    <TableHead>Nurse</TableHead>
                    <TableHead>Date & Time</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentBookings.map(booking => (
                    <TableRow key={booking.id}>
                      <TableCell className="font-mono text-sm">{booking.id}</TableCell>
                      <TableCell>{booking.patient}</TableCell>
                      <TableCell>{booking.service}</TableCell>
                      <TableCell>{booking.nurse}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1 text-sm">
                          <Clock className="w-3 h-3 text-gray-400" />
                          Today, {booking.time}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge className={cn('border-0 capitalize', statusColors[booking.status])}>
                          {booking.status.replace('-', ' ')}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-medium">₹{booking.amount}</TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                              <MoreVertical className="w-4 h-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem><Eye className="w-4 h-4 mr-2" /> View Details</DropdownMenuItem>
                            <DropdownMenuItem><Edit className="w-4 h-4 mr-2" /> Edit</DropdownMenuItem>
                            <DropdownMenuItem className="text-red-600"><XCircle className="w-4 h-4 mr-2" /> Cancel</DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          </TabsContent>

          <TabsContent value="nurses">
            <div className="grid gap-6">
              <Card className="p-5">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h3 className="font-semibold text-gray-900">Pending Verifications</h3>
                    <p className="text-sm text-gray-500">{pendingNurses.length} nurses awaiting approval</p>
                  </div>
                </div>
                <div className="space-y-4">
                  {pendingNurses.map(nurse => (
                    <div key={nurse.id} className="flex items-center gap-4 p-4 border rounded-xl">
                      <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                        <span className="font-bold text-primary">{nurse.name[0]}</span>
                      </div>
                      <div className="flex-1">
                        <h4 className="font-medium text-gray-900">{nurse.name}</h4>
                        <p className="text-sm text-gray-500">{nurse.email} • {nurse.experience}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge variant="outline" className="text-xs">
                            <FileText className="w-3 h-3 mr-1" />
                            {nurse.documents}
                          </Badge>
                          <span className="text-xs text-gray-400">Applied {nurse.appliedDate}</span>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button variant="outline" size="sm" className="text-red-600">
                          <XCircle className="w-4 h-4 mr-1" />
                          Reject
                        </Button>
                        <Button size="sm">
                          <CheckCircle2 className="w-4 h-4 mr-1" />
                          Approve
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>

              <Card className="p-5">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="font-semibold text-gray-900">Active Nurses</h3>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <Input placeholder="Search nurses..." className="pl-10 w-64" />
                  </div>
                </div>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Experience</TableHead>
                      <TableHead>Rating</TableHead>
                      <TableHead>Completed Jobs</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {nurses.map(nurse => (
                      <TableRow key={nurse.id}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                              <span className="font-bold text-primary text-sm">{nurse.name[0]}</span>
                            </div>
                            <div>
                              <p className="font-medium">{nurse.name}</p>
                              <p className="text-xs text-gray-500">{nurse.specializations.slice(0, 2).join(', ')}</p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>{nurse.experience}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <span className="font-medium">{nurse.rating}</span>
                            <span className="text-xs text-gray-400">({nurse.reviews})</span>
                          </div>
                        </TableCell>
                        <TableCell>{nurse.reviews}</TableCell>
                        <TableCell>
                          <Badge className="bg-green-100 text-green-700 border-0">
                            <Shield className="w-3 h-3 mr-1" />
                            Verified
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Button variant="ghost" size="sm">View Profile</Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="services">
            <Card className="p-5">
              <div className="flex items-center justify-between mb-6">
                <h3 className="font-semibold text-gray-900">Service Pricing</h3>
                <Button size="sm">
                  <Edit className="w-4 h-4 mr-2" />
                  Save Changes
                </Button>
              </div>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Service</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Duration</TableHead>
                    <TableHead>Prescription</TableHead>
                    <TableHead>Base Price</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {services.map(service => (
                    <TableRow key={service.id}>
                      <TableCell>
                        <div>
                          <p className="font-medium">{service.name}</p>
                          <p className="text-xs text-gray-500 max-w-xs truncate">{service.description}</p>
                        </div>
                      </TableCell>
                      <TableCell className="capitalize">{service.category}</TableCell>
                      <TableCell>{service.duration}</TableCell>
                      <TableCell>
                        {service.prescriptionRequired ? (
                          <Badge variant="outline" className="text-amber-600 border-amber-200">Required</Badge>
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Input 
                          type="number"
                          value={servicePrices[service.id]}
                          onChange={(e) => setServicePrices(prev => ({
                            ...prev,
                            [service.id]: parseInt(e.target.value) || 0
                          }))}
                          className="w-24"
                        />
                      </TableCell>
                      <TableCell>
                        <Button variant="ghost" size="sm">Edit</Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              <div className="mt-6 p-4 bg-amber-50 border border-amber-200 rounded-xl">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-medium text-amber-800">Compliance Note</h4>
                    <p className="text-sm text-amber-700 mt-1">
                      Services marked with "Prescription Required" cannot be booked without a valid prescription upload. 
                      This includes all injections, IV therapy, and vaccination services as per healthcare regulations.
                    </p>
                  </div>
                </div>
              </div>
            </Card>
          </TabsContent>

          <TabsContent value="areas">
            <Card className="p-5">
              <div className="flex items-center justify-between mb-6">
                <h3 className="font-semibold text-gray-900">Service Areas</h3>
                <Button size="sm">
                  <MapPin className="w-4 h-4 mr-2" />
                  Add New Area
                </Button>
              </div>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Area Name</TableHead>
                    <TableHead>Active Nurses</TableHead>
                    <TableHead>Total Bookings</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Active</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {areas.map(area => (
                    <TableRow key={area.id}>
                      <TableCell className="font-medium">{area.name}</TableCell>
                      <TableCell>{area.nurses}</TableCell>
                      <TableCell>{area.bookings}</TableCell>
                      <TableCell>
                        <Badge className={cn(
                          'border-0',
                          area.active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'
                        )}>
                          {area.active ? 'Active' : 'Inactive'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Switch 
                          checked={area.active}
                          onCheckedChange={() => toggleArea(area.id)}
                        />
                      </TableCell>
                      <TableCell>
                        <Button variant="ghost" size="sm">
                          <Edit className="w-4 h-4 mr-2" />
                          Edit
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}