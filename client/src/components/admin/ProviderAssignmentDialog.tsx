import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Loader2, MapPin, Stethoscope } from 'lucide-react';
import { toast } from '@/hooks/use-toast';

interface ProviderAssignmentDialogProps {
    isOpen: boolean;
    onClose: () => void;
    providerId: string;
    providerType: 'nurse' | 'doctor';
    providerName: string;
}

export default function ProviderAssignmentDialog({
    isOpen,
    onClose,
    providerId,
    providerType,
    providerName,
}: ProviderAssignmentDialogProps) {
    const queryClient = useQueryClient();
    const [activeTab, setActiveTab] = useState('areas');
    const [selectedAreas, setSelectedAreas] = useState<string[]>([]);
    const [selectedServices, setSelectedServices] = useState<string[]>([]);

    // Fetch all serviceable areas
    const { data: allAreas = [] } = useQuery({
        queryKey: ['admin-serviceable-areas'],
        queryFn: async () => {
            const res = await fetch('/api/admin/serviceable-areas');
            if (!res.ok) throw new Error('Failed to fetch areas');
            return res.json();
        },
        enabled: isOpen,
    });

    // Fetch all services
    const { data: allServices = [] } = useQuery({
        queryKey: ['admin-services'],
        queryFn: async () => {
            const res = await fetch('/api/admin/services');
            if (!res.ok) throw new Error('Failed to fetch services');
            return res.json();
        },
        enabled: isOpen,
    });

    // Fetch current assignments
    const { data: assignments, isLoading: assignmentsLoading } = useQuery({
        queryKey: ['provider-assignments', providerType, providerId],
        queryFn: async () => {
            const res = await fetch(`/api/admin/providers/${providerType}/${providerId}/assignments`);
            if (!res.ok) throw new Error('Failed to fetch assignments');
            return res.json();
        },
        enabled: isOpen && !!providerId,
    });

    // Sync state with fetched assignments
    useEffect(() => {
        if (assignments) {
            setSelectedAreas(assignments.areaIds || []);
            setSelectedServices(assignments.serviceIds || []);
        }
    }, [assignments]);

    // Update areas mutation
    const updateAreasMutation = useMutation({
        mutationFn: async (areaIds: string[]) => {
            const res = await fetch(`/api/admin/providers/${providerType}/${providerId}/areas`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ areaIds }),
            });
            if (!res.ok) throw new Error('Failed to update area assignments');
            return res.json();
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['provider-assignments', providerType, providerId] });
            toast({ title: 'Success', description: 'Area assignments updated' });
        },
        onError: () => {
            toast({ title: 'Error', description: 'Failed to update areas', variant: 'destructive' });
        },
    });

    // Update services mutation
    const updateServicesMutation = useMutation({
        mutationFn: async (serviceIds: string[]) => {
            const res = await fetch(`/api/admin/providers/${providerType}/${providerId}/services`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ serviceIds }),
            });
            if (!res.ok) throw new Error('Failed to update service assignments');
            return res.json();
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['provider-assignments', providerType, providerId] });
            toast({ title: 'Success', description: 'Service assignments updated' });
        },
        onError: () => {
            toast({ title: 'Error', description: 'Failed to update services', variant: 'destructive' });
        },
    });

    const handleSave = () => {
        if (activeTab === 'areas') {
            updateAreasMutation.mutate(selectedAreas);
        } else {
            updateServicesMutation.mutate(selectedServices);
        }
    };

    const toggleArea = (id: string) => {
        setSelectedAreas(prev =>
            prev.includes(id) ? prev.filter(a => a !== id) : [...prev, id]
        );
    };

    const toggleService = (id: string) => {
        setSelectedServices(prev =>
            prev.includes(id) ? prev.filter(s => s !== id) : [...prev, id]
        );
    };

    const isSaving = updateAreasMutation.isPending || updateServicesMutation.isPending;

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle>Assign to {providerName}</DialogTitle>
                    <DialogDescription>
                        Manage serviceable areas and authorized services for this {providerType}.
                    </DialogDescription>
                </DialogHeader>

                {assignmentsLoading ? (
                    <div className="flex justify-center py-8">
                        <Loader2 className="w-8 h-8 animate-spin text-primary" />
                    </div>
                ) : (
                    <Tabs value={activeTab} onValueChange={setActiveTab}>
                        <TabsList className="grid w-full grid-cols-2">
                            <TabsTrigger value="areas">
                                <MapPin className="w-4 h-4 mr-2" />
                                Areas
                            </TabsTrigger>
                            <TabsTrigger value="services">
                                <Stethoscope className="w-4 h-4 mr-2" />
                                Services
                            </TabsTrigger>
                        </TabsList>

                        <TabsContent value="areas" className="mt-4">
                            <ScrollArea className="h-[300px] border rounded-md p-4">
                                {allAreas.length === 0 ? (
                                    <p className="text-center text-gray-500 py-4">No areas defined</p>
                                ) : (
                                    <div className="space-y-4">
                                        {allAreas.map((area: any) => (
                                            <div key={area.id} className="flex items-center space-x-2">
                                                <Checkbox
                                                    id={`area-${area.id}`}
                                                    checked={selectedAreas.includes(area.id)}
                                                    onCheckedChange={() => toggleArea(area.id)}
                                                />
                                                <Label htmlFor={`area-${area.id}`} className="cursor-pointer">
                                                    {area.name} <span className="text-xs text-gray-400">({area.active ? 'Active' : 'Inactive'})</span>
                                                </Label>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </ScrollArea>
                            <p className="text-xs text-gray-500 mt-2">
                                Selected: {selectedAreas.length} area(s)
                            </p>
                        </TabsContent>

                        <TabsContent value="services" className="mt-4">
                            <ScrollArea className="h-[300px] border rounded-md p-4">
                                {allServices.length === 0 ? (
                                    <p className="text-center text-gray-500 py-4">No services defined</p>
                                ) : (
                                    <div className="space-y-4">
                                        {allServices.map((service: any) => (
                                            <div key={service.id} className="flex items-center space-x-2">
                                                <Checkbox
                                                    id={`service-${service.id}`}
                                                    checked={selectedServices.includes(service.id)}
                                                    onCheckedChange={() => toggleService(service.id)}
                                                />
                                                <Label htmlFor={`service-${service.id}`} className="cursor-pointer">
                                                    {service.name} <span className="text-xs text-gray-400">({service.category})</span>
                                                </Label>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </ScrollArea>
                            <p className="text-xs text-gray-500 mt-2">
                                Selected: {selectedServices.length} service(s)
                            </p>
                        </TabsContent>
                    </Tabs>
                )}

                <DialogFooter>
                    <Button variant="outline" onClick={onClose}>Cancel</Button>
                    <Button onClick={handleSave} disabled={isSaving || assignmentsLoading}>
                        {isSaving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                        Save Changes
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
