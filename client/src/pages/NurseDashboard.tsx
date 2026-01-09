import { useState } from 'react';
import { 
  Clock, 
  MapPin, 
  Navigation, 
  Check, 
  X, 
  Phone,
  ChevronRight,
  Star,
  Calendar,
  DollarSign,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  User
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Checkbox } from '@/components/ui/checkbox';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';

interface Job {
  id: string;
  patientName: string;
  service: string;
  address: string;
  time: string;
  date: string;
  distance: string;
  price: number;
  status: 'pending' | 'accepted' | 'in-progress' | 'completed';
  prescriptionRequired: boolean;
}

const mockJobs: Job[] = [
  {
    id: 'job-1',
    patientName: 'Rahul Mehta',
    service: 'IV Injection & Drip',
    address: '42, Maple Street, Koramangala',
    time: '10:00 AM',
    date: 'Today',
    distance: '2.5 km',
    price: 599,
    status: 'pending',
    prescriptionRequired: true,
  },
  {
    id: 'job-2',
    patientName: 'Priya Singh',
    service: 'Wound Dressing',
    address: '15, Oak Avenue, Indiranagar',
    time: '11:30 AM',
    date: 'Today',
    distance: '4.2 km',
    price: 399,
    status: 'accepted',
    prescriptionRequired: false,
  },
  {
    id: 'job-3',
    patientName: 'Amit Kumar',
    service: 'General Nurse Visit',
    address: '78, Pine Road, HSR Layout',
    time: '2:00 PM',
    date: 'Today',
    distance: '6.1 km',
    price: 499,
    status: 'in-progress',
    prescriptionRequired: false,
  },
];

const serviceChecklist = [
  { id: 'vitals', label: 'Checked patient vitals (BP, Temperature, SpO2)' },
  { id: 'history', label: 'Reviewed medical history' },
  { id: 'prescription', label: 'Verified prescription (if applicable)' },
  { id: 'procedure', label: 'Performed required procedure' },
  { id: 'hygiene', label: 'Maintained sterile conditions' },
  { id: 'disposal', label: 'Disposed medical waste properly' },
  { id: 'instructions', label: 'Provided aftercare instructions' },
  { id: 'followup', label: 'Scheduled follow-up if needed' },
];

export default function NurseDashboard() {
  const [activeTab, setActiveTab] = useState('available');
  const [jobs, setJobs] = useState<Job[]>(mockJobs);
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [checkedItems, setCheckedItems] = useState<string[]>([]);
  const [isOnline, setIsOnline] = useState(true);

  const availableJobs = jobs.filter(j => j.status === 'pending');
  const myJobs = jobs.filter(j => j.status === 'accepted' || j.status === 'in-progress');
  const completedJobs = jobs.filter(j => j.status === 'completed');

  const handleAcceptJob = (jobId: string) => {
    setJobs(prev => prev.map(j => 
      j.id === jobId ? { ...j, status: 'accepted' } : j
    ));
  };

  const handleStartJob = (job: Job) => {
    setJobs(prev => prev.map(j => 
      j.id === job.id ? { ...j, status: 'in-progress' } : j
    ));
    setSelectedJob({ ...job, status: 'in-progress' });
  };

  const handleCompleteJob = () => {
    if (selectedJob) {
      setJobs(prev => prev.map(j => 
        j.id === selectedJob.id ? { ...j, status: 'completed' } : j
      ));
      setSelectedJob(null);
      setCheckedItems([]);
    }
  };

  const toggleCheckItem = (id: string) => {
    setCheckedItems(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const checklistProgress = (checkedItems.length / serviceChecklist.length) * 100;

  if (selectedJob?.status === 'in-progress') {
    return (
      <div className="min-h-screen bg-gray-50">
        <header className="sticky top-0 z-50 bg-white border-b border-gray-100">
          <div className="max-w-lg mx-auto px-4 py-4">
            <div className="flex items-center justify-between">
              <Button variant="ghost" size="icon" onClick={() => setSelectedJob(null)}>
                <X className="w-5 h-5" />
              </Button>
              <h1 className="font-semibold">Service in Progress</h1>
              <Badge className="bg-purple-100 text-purple-700 border-0">Active</Badge>
            </div>
          </div>
        </header>

        <main className="max-w-lg mx-auto px-4 py-6 pb-32">
          <Card className="p-5 mb-6">
            <div className="flex items-start gap-4 mb-4">
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                <User className="w-6 h-6 text-primary" />
              </div>
              <div className="flex-1">
                <h2 className="font-semibold text-gray-900">{selectedJob.patientName}</h2>
                <p className="text-sm text-gray-500">{selectedJob.service}</p>
              </div>
              <Button variant="outline" size="icon">
                <Phone className="w-4 h-4" />
              </Button>
            </div>

            <div className="flex items-center gap-2 text-sm text-gray-600 mb-2">
              <MapPin className="w-4 h-4" />
              <span>{selectedJob.address}</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <Clock className="w-4 h-4" />
              <span>{selectedJob.time}</span>
            </div>
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-gray-900">Service Checklist</h3>
              <span className="text-sm text-gray-500">
                {checkedItems.length}/{serviceChecklist.length}
              </span>
            </div>
            
            <Progress value={checklistProgress} className="h-2 mb-6" />

            <div className="space-y-3">
              {serviceChecklist.map(item => (
                <div 
                  key={item.id}
                  className={cn(
                    "flex items-start gap-3 p-3 rounded-xl border transition-colors cursor-pointer",
                    checkedItems.includes(item.id) 
                      ? "bg-green-50 border-green-200" 
                      : "border-gray-100 hover:bg-gray-50"
                  )}
                  onClick={() => toggleCheckItem(item.id)}
                  data-testid={`checklist-${item.id}`}
                >
                  <Checkbox 
                    checked={checkedItems.includes(item.id)}
                    className="mt-0.5"
                  />
                  <span className={cn(
                    "text-sm",
                    checkedItems.includes(item.id) ? "text-green-800" : "text-gray-700"
                  )}>
                    {item.label}
                  </span>
                </div>
              ))}
            </div>
          </Card>
        </main>

        <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 p-4">
          <div className="max-w-lg mx-auto">
            <Button 
              className="w-full h-12"
              disabled={checkedItems.length < serviceChecklist.length}
              onClick={handleCompleteJob}
              data-testid="button-complete-service"
            >
              <CheckCircle2 className="w-5 h-5 mr-2" />
              Complete Service
            </Button>
            {checkedItems.length < serviceChecklist.length && (
              <p className="text-xs text-center text-gray-500 mt-2">
                Complete all checklist items to finish
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="sticky top-0 z-50 bg-white border-b border-gray-100">
        <div className="max-w-3xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="font-bold text-xl text-gray-900">Nurse Dashboard</h1>
              <p className="text-sm text-gray-500">Welcome back, Priya</p>
            </div>
            <div className="flex items-center gap-3">
              <Button
                variant={isOnline ? 'default' : 'outline'}
                size="sm"
                onClick={() => setIsOnline(!isOnline)}
                className={isOnline ? 'bg-green-600 hover:bg-green-700' : ''}
                data-testid="button-toggle-online"
              >
                <span className={cn(
                  "w-2 h-2 rounded-full mr-2",
                  isOnline ? "bg-white" : "bg-gray-400"
                )} />
                {isOnline ? 'Online' : 'Offline'}
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6">
        <div className="grid grid-cols-3 gap-4 mb-6">
          <Card className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <Calendar className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">12</p>
                <p className="text-xs text-gray-500">This Week</p>
              </div>
            </div>
          </Card>
          <Card className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center">
                <DollarSign className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">₹8.5k</p>
                <p className="text-xs text-gray-500">Earnings</p>
              </div>
            </div>
          </Card>
          <Card className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-amber-100 flex items-center justify-center">
                <Star className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">4.9</p>
                <p className="text-xs text-gray-500">Rating</p>
              </div>
            </div>
          </Card>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-3 mb-6">
            <TabsTrigger value="available">
              Available ({availableJobs.length})
            </TabsTrigger>
            <TabsTrigger value="my-jobs">
              My Jobs ({myJobs.length})
            </TabsTrigger>
            <TabsTrigger value="completed">
              Done ({completedJobs.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="available" className="space-y-4">
            {!isOnline ? (
              <Card className="p-8 text-center">
                <AlertCircle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <h3 className="font-semibold text-gray-900 mb-2">You're offline</h3>
                <p className="text-gray-500 mb-4">Go online to see available jobs</p>
                <Button onClick={() => setIsOnline(true)}>Go Online</Button>
              </Card>
            ) : availableJobs.length === 0 ? (
              <Card className="p-8 text-center">
                <Clock className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <h3 className="font-semibold text-gray-900 mb-2">No jobs available</h3>
                <p className="text-gray-500">New jobs will appear here</p>
              </Card>
            ) : (
              availableJobs.map(job => (
                <JobCard 
                  key={job.id} 
                  job={job} 
                  onAccept={() => handleAcceptJob(job.id)}
                />
              ))
            )}
          </TabsContent>

          <TabsContent value="my-jobs" className="space-y-4">
            {myJobs.length === 0 ? (
              <Card className="p-8 text-center">
                <Calendar className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <h3 className="font-semibold text-gray-900 mb-2">No active jobs</h3>
                <p className="text-gray-500">Accept jobs from the Available tab</p>
              </Card>
            ) : (
              myJobs.map(job => (
                <JobCard 
                  key={job.id} 
                  job={job} 
                  onStart={() => handleStartJob(job)}
                  isMyJob
                />
              ))
            )}
          </TabsContent>

          <TabsContent value="completed" className="space-y-4">
            {completedJobs.length === 0 ? (
              <Card className="p-8 text-center">
                <Check className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <h3 className="font-semibold text-gray-900 mb-2">No completed jobs yet</h3>
                <p className="text-gray-500">Completed jobs will appear here</p>
              </Card>
            ) : (
              completedJobs.map(job => (
                <JobCard key={job.id} job={job} isCompleted />
              ))
            )}
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}

function JobCard({ 
  job, 
  onAccept, 
  onStart,
  isMyJob = false,
  isCompleted = false
}: { 
  job: Job; 
  onAccept?: () => void;
  onStart?: () => void;
  isMyJob?: boolean;
  isCompleted?: boolean;
}) {
  return (
    <Card className="p-5" data-testid={`job-${job.id}`}>
      <div className="flex items-start justify-between mb-3">
        <div>
          <h3 className="font-semibold text-gray-900">{job.service}</h3>
          <p className="text-sm text-gray-500">{job.patientName}</p>
        </div>
        <div className="text-right">
          <p className="font-bold text-primary">₹{job.price}</p>
          <p className="text-xs text-gray-400">{job.distance}</p>
        </div>
      </div>

      <div className="flex items-center gap-4 text-sm text-gray-600 mb-4">
        <div className="flex items-center gap-1">
          <Clock className="w-4 h-4" />
          <span>{job.date}, {job.time}</span>
        </div>
        {job.prescriptionRequired && (
          <Badge variant="outline" className="text-xs text-amber-600 border-amber-200">
            Rx Required
          </Badge>
        )}
      </div>

      <div className="flex items-start gap-2 text-sm text-gray-600 mb-4">
        <MapPin className="w-4 h-4 shrink-0 mt-0.5" />
        <span>{job.address}</span>
      </div>

      {!isCompleted && (
        <div className="flex gap-2">
          {!isMyJob ? (
            <>
              <Button variant="outline" className="flex-1" data-testid={`button-reject-${job.id}`}>
                <X className="w-4 h-4 mr-1" />
                Decline
              </Button>
              <Button className="flex-1" onClick={onAccept} data-testid={`button-accept-${job.id}`}>
                <Check className="w-4 h-4 mr-1" />
                Accept
              </Button>
            </>
          ) : (
            <>
              <Button variant="outline" className="flex-1" data-testid={`button-navigate-${job.id}`}>
                <Navigation className="w-4 h-4 mr-1" />
                Navigate
              </Button>
              <Button className="flex-1" onClick={onStart} data-testid={`button-start-${job.id}`}>
                Start Service
                <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </>
          )}
        </div>
      )}

      {isCompleted && (
        <div className="flex items-center gap-2 pt-3 border-t">
          <CheckCircle2 className="w-5 h-5 text-green-600" />
          <span className="text-sm text-green-700 font-medium">Completed</span>
        </div>
      )}
    </Card>
  );
}