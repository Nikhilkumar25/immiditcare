import { useState } from 'react';
import {
    Plus,
    Trash2,
    Edit,
    Save,
    X,
    ChevronUp,
    ChevronDown,
    Package,
    ListChecks,
    Zap,
    DollarSign,
    Stethoscope,
    Loader2,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from '@/components/ui/dialog';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { toast } from '@/hooks/use-toast';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

interface ChecklistItem {
    item: string;
    quantity: number;
    required: boolean;
}

interface ProcedureStep {
    step: number;
    title: string;
    description: string;
    required: boolean;
}

interface ServiceAddon {
    name: string;
    description: string;
    price: number;
    type: 'optional' | 'doctor_recommended';
}

interface Service {
    id?: string;
    name: string;
    description: string;
    category: string;
    duration: number;
    base_price: number;
    icon_url?: string;
    must_carry_checklist: ChecklistItem[];
    procedure_steps: ProcedureStep[];
    optional_addons: ServiceAddon[];
    doctor_recommended_addons: ServiceAddon[];
    requires_doctor: boolean;
    immediate_care_eligible: boolean;
    immediate_care_price_multiplier: number;
    active?: boolean;
}

const SERVICE_CATEGORIES = [
    'Injection & IV',
    'Wound Care',
    'Vital Monitoring',
    'Elderly Care',
    'Post-Operative Care',
    'Pediatric Care',
    'Emergency Care',
    'General Nursing',
];

export default function ServiceManagement() {
    const queryClient = useQueryClient();
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [editingService, setEditingService] = useState<Service | null>(null);
    const [currentService, setCurrentService] = useState<Service>({
        name: '',
        description: '',
        category: '',
        duration: 30,
        base_price: 0,
        must_carry_checklist: [],
        procedure_steps: [],
        optional_addons: [],
        doctor_recommended_addons: [],
        requires_doctor: false,
        immediate_care_eligible: false,
        immediate_care_price_multiplier: 1.5,
    });

    // Fetch all services
    const { data: services = [], isLoading } = useQuery<Service[]>({
        queryKey: ['admin-services'],
        queryFn: async () => {
            const res = await fetch('/api/admin/services');
            if (!res.ok) throw new Error('Failed to fetch services');
            return res.json();
        },
    });

    // Create service mutation
    const createServiceMutation = useMutation({
        mutationFn: async (service: Service) => {
            const res = await fetch('/api/admin/services', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(service),
            });
            if (!res.ok) throw new Error('Failed to create service');
            return res.json();
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['admin-services'] });
            toast({ title: 'Success', description: 'Service created successfully' });
            handleCloseDialog();
        },
        onError: (error: any) => {
            toast({ title: 'Error', description: error.message, variant: 'destructive' });
        },
    });

    // Update service mutation
    const updateServiceMutation = useMutation({
        mutationFn: async ({ id, service }: { id: string; service: Service }) => {
            const res = await fetch(`/api/admin/services/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(service),
            });
            if (!res.ok) throw new Error('Failed to update service');
            return res.json();
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['admin-services'] });
            toast({ title: 'Success', description: 'Service updated successfully' });
            handleCloseDialog();
        },
        onError: (error: any) => {
            toast({ title: 'Error', description: error.message, variant: 'destructive' });
        },
    });

    // Delete service mutation
    const deleteServiceMutation = useMutation({
        mutationFn: async (id: string) => {
            const res = await fetch(`/api/admin/services/${id}`, {
                method: 'DELETE',
            });
            if (!res.ok) throw new Error('Failed to delete service');
            return res.json();
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['admin-services'] });
            toast({ title: 'Success', description: 'Service deleted successfully' });
        },
        onError: (error: any) => {
            toast({ title: 'Error', description: error.message, variant: 'destructive' });
        },
    });

    // Checklist item state
    const [newChecklistItem, setNewChecklistItem] = useState<ChecklistItem>({
        item: '',
        quantity: 1,
        required: true,
    });

    // Procedure step state
    const [newProcedureStep, setNewProcedureStep] = useState<ProcedureStep>({
        step: 1,
        title: '',
        description: '',
        required: true,
    });

    // Add-on state
    const [newAddon, setNewAddon] = useState<ServiceAddon>({
        name: '',
        description: '',
        price: 0,
        type: 'optional',
    });

    const handleOpenDialog = (service?: Service) => {
        if (service) {
            setEditingService(service);
            setCurrentService(service);
        } else {
            setEditingService(null);
            setCurrentService({
                name: '',
                description: '',
                category: '',
                duration: 30,
                base_price: 0,
                must_carry_checklist: [],
                procedure_steps: [],
                optional_addons: [],
                doctor_recommended_addons: [],
                requires_doctor: false,
                immediate_care_eligible: false,
                immediate_care_price_multiplier: 1.5,
            });
        }
        setIsDialogOpen(true);
    };

    const handleCloseDialog = () => {
        setIsDialogOpen(false);
        setEditingService(null);
    };

    const handleAddChecklistItem = () => {
        if (!newChecklistItem.item.trim()) {
            toast({ title: 'Error', description: 'Item name is required', variant: 'destructive' });
            return;
        }
        setCurrentService({
            ...currentService,
            must_carry_checklist: [...currentService.must_carry_checklist, newChecklistItem],
        });
        setNewChecklistItem({ item: '', quantity: 1, required: true });
    };

    const handleRemoveChecklistItem = (index: number) => {
        setCurrentService({
            ...currentService,
            must_carry_checklist: currentService.must_carry_checklist.filter((_, i) => i !== index),
        });
    };

    const handleAddProcedureStep = () => {
        if (!newProcedureStep.title.trim()) {
            toast({ title: 'Error', description: 'Step title is required', variant: 'destructive' });
            return;
        }
        const step = {
            ...newProcedureStep,
            step: currentService.procedure_steps.length + 1,
        };
        setCurrentService({
            ...currentService,
            procedure_steps: [...currentService.procedure_steps, step],
        });
        setNewProcedureStep({ step: 1, title: '', description: '', required: true });
    };

    const handleRemoveProcedureStep = (index: number) => {
        const updated = currentService.procedure_steps
            .filter((_, i) => i !== index)
            .map((step, i) => ({ ...step, step: i + 1 }));
        setCurrentService({
            ...currentService,
            procedure_steps: updated,
        });
    };

    const handleMoveProcedureStep = (index: number, direction: 'up' | 'down') => {
        const newIndex = direction === 'up' ? index - 1 : index + 1;
        if (newIndex < 0 || newIndex >= currentService.procedure_steps.length) return;

        const updated = [...currentService.procedure_steps];
        [updated[index], updated[newIndex]] = [updated[newIndex], updated[index]];
        const reordered = updated.map((step, i) => ({ ...step, step: i + 1 }));

        setCurrentService({
            ...currentService,
            procedure_steps: reordered,
        });
    };

    const handleAddAddon = () => {
        if (!newAddon.name.trim()) {
            toast({ title: 'Error', description: 'Add-on name is required', variant: 'destructive' });
            return;
        }
        if (newAddon.price <= 0) {
            toast({ title: 'Error', description: 'Price must be greater than 0', variant: 'destructive' });
            return;
        }

        if (newAddon.type === 'optional') {
            setCurrentService({
                ...currentService,
                optional_addons: [...currentService.optional_addons, newAddon],
            });
        } else {
            setCurrentService({
                ...currentService,
                doctor_recommended_addons: [...currentService.doctor_recommended_addons, newAddon],
            });
        }
        setNewAddon({ name: '', description: '', price: 0, type: 'optional' });
    };

    const handleRemoveAddon = (type: 'optional' | 'doctor_recommended', index: number) => {
        if (type === 'optional') {
            setCurrentService({
                ...currentService,
                optional_addons: currentService.optional_addons.filter((_, i) => i !== index),
            });
        } else {
            setCurrentService({
                ...currentService,
                doctor_recommended_addons: currentService.doctor_recommended_addons.filter((_, i) => i !== index),
            });
        }
    };

    const handleSaveService = async () => {
        // Validation
        if (!currentService.name.trim()) {
            toast({ title: 'Error', description: 'Service name is required', variant: 'destructive' });
            return;
        }
        if (!currentService.category) {
            toast({ title: 'Error', description: 'Category is required', variant: 'destructive' });
            return;
        }
        if (currentService.base_price <= 0) {
            toast({ title: 'Error', description: 'Base price must be greater than 0', variant: 'destructive' });
            return;
        }

        if (editingService?.id) {
            updateServiceMutation.mutate({ id: editingService.id, service: currentService });
        } else {
            createServiceMutation.mutate(currentService);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-bold text-gray-900">Service Management</h2>
                    <p className="text-sm text-gray-500 mt-1">Create and manage healthcare services</p>
                </div>
                <Button onClick={() => handleOpenDialog()} className="gap-2">
                    <Plus className="w-4 h-4" />
                    Create Service
                </Button>
            </div>

            {/* Services List */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {services.map((service) => (
                    <Card key={service.id} className="p-5 hover:shadow-md transition-shadow">
                        <div className="flex items-start justify-between mb-3">
                            <div className="flex-1">
                                <h3 className="font-semibold text-gray-900">{service.name}</h3>
                                <Badge variant="outline" className="mt-1 text-xs">{service.category}</Badge>
                            </div>
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleOpenDialog(service)}
                            >
                                <Edit className="w-4 h-4" />
                            </Button>
                        </div>
                        <p className="text-sm text-gray-600 mb-3 line-clamp-2">{service.description}</p>
                        <div className="flex items-center justify-between text-sm">
                            <span className="text-gray-500">{service.duration} min</span>
                            <span className="font-semibold text-primary">₹{service.base_price}</span>
                        </div>
                        {service.immediate_care_eligible && (
                            <Badge className="mt-2 bg-amber-100 text-amber-700 border-0 text-xs">
                                <Zap className="w-3 h-3 mr-1" />
                                Immediate Care
                            </Badge>
                        )}
                    </Card>
                ))}
            </div>

            {/* Service Creation/Edit Dialog */}
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>
                            {editingService ? 'Edit Service' : 'Create New Service'}
                        </DialogTitle>
                    </DialogHeader>

                    <div className="space-y-6 py-4">
                        {/* Basic Information */}
                        <div className="space-y-4">
                            <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                                <Package className="w-4 h-4" />
                                Basic Information
                            </h3>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="col-span-2">
                                    <Label htmlFor="name">Service Name *</Label>
                                    <Input
                                        id="name"
                                        value={currentService.name}
                                        onChange={(e) => setCurrentService({ ...currentService, name: e.target.value })}
                                        placeholder="e.g., IV Injection"
                                    />
                                </div>

                                <div className="col-span-2">
                                    <Label htmlFor="description">Description *</Label>
                                    <Textarea
                                        id="description"
                                        value={currentService.description}
                                        onChange={(e) => setCurrentService({ ...currentService, description: e.target.value })}
                                        placeholder="Describe the service for customers"
                                        rows={3}
                                    />
                                </div>

                                <div>
                                    <Label htmlFor="category">Category *</Label>
                                    <Select
                                        value={currentService.category}
                                        onValueChange={(value) => setCurrentService({ ...currentService, category: value })}
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select category" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {SERVICE_CATEGORIES.map((cat) => (
                                                <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div>
                                    <Label htmlFor="duration">Duration (minutes) *</Label>
                                    <Input
                                        id="duration"
                                        type="number"
                                        min="15"
                                        step="15"
                                        value={currentService.duration}
                                        onChange={(e) => setCurrentService({ ...currentService, duration: parseInt(e.target.value) || 30 })}
                                    />
                                </div>

                                <div>
                                    <Label htmlFor="base_price">Base Price (₹) *</Label>
                                    <Input
                                        id="base_price"
                                        type="number"
                                        min="0"
                                        value={currentService.base_price}
                                        onChange={(e) => setCurrentService({ ...currentService, base_price: parseInt(e.target.value) || 0 })}
                                    />
                                </div>

                                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                                    <div>
                                        <Label htmlFor="requires_doctor" className="cursor-pointer">
                                            <div className="flex items-center gap-2">
                                                <Stethoscope className="w-4 h-4" />
                                                Requires Doctor
                                            </div>
                                        </Label>
                                        <p className="text-xs text-gray-500 mt-1">Doctor consultation mandatory</p>
                                    </div>
                                    <Switch
                                        id="requires_doctor"
                                        checked={currentService.requires_doctor}
                                        onCheckedChange={(checked) => setCurrentService({ ...currentService, requires_doctor: checked })}
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Immediate Care Settings */}
                        <div className="space-y-4 p-4 bg-amber-50 rounded-lg border border-amber-200">
                            <div className="flex items-center justify-between">
                                <div>
                                    <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                                        <Zap className="w-4 h-4 text-amber-600" />
                                        Immediate Care Settings
                                    </h3>
                                    <p className="text-xs text-gray-600 mt-1">Enable for SOS/emergency bookings</p>
                                </div>
                                <Switch
                                    checked={currentService.immediate_care_eligible}
                                    onCheckedChange={(checked) => setCurrentService({ ...currentService, immediate_care_eligible: checked })}
                                />
                            </div>

                            {currentService.immediate_care_eligible && (
                                <div>
                                    <Label htmlFor="multiplier">Price Multiplier</Label>
                                    <Input
                                        id="multiplier"
                                        type="number"
                                        min="1"
                                        step="0.1"
                                        value={currentService.immediate_care_price_multiplier}
                                        onChange={(e) => setCurrentService({
                                            ...currentService,
                                            immediate_care_price_multiplier: parseFloat(e.target.value) || 1.5
                                        })}
                                    />
                                    <p className="text-xs text-gray-500 mt-1">
                                        Immediate care price: ₹{Math.round(currentService.base_price * currentService.immediate_care_price_multiplier)}
                                    </p>
                                </div>
                            )}
                        </div>

                        {/* Must-Carry Checklist */}
                        <div className="space-y-4">
                            <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                                <ListChecks className="w-4 h-4" />
                                Must-Carry Checklist
                            </h3>

                            <div className="grid grid-cols-12 gap-2">
                                <Input
                                    className="col-span-6"
                                    placeholder="Item name (e.g., Syringe 5ml)"
                                    value={newChecklistItem.item}
                                    onChange={(e) => setNewChecklistItem({ ...newChecklistItem, item: e.target.value })}
                                />
                                <Input
                                    className="col-span-2"
                                    type="number"
                                    min="1"
                                    placeholder="Qty"
                                    value={newChecklistItem.quantity}
                                    onChange={(e) => setNewChecklistItem({ ...newChecklistItem, quantity: parseInt(e.target.value) || 1 })}
                                />
                                <div className="col-span-2 flex items-center gap-2">
                                    <Switch
                                        checked={newChecklistItem.required}
                                        onCheckedChange={(checked) => setNewChecklistItem({ ...newChecklistItem, required: checked })}
                                    />
                                    <span className="text-xs text-gray-600">Required</span>
                                </div>
                                <Button
                                    className="col-span-2"
                                    size="sm"
                                    onClick={handleAddChecklistItem}
                                >
                                    <Plus className="w-4 h-4" />
                                </Button>
                            </div>

                            <div className="space-y-2">
                                {currentService.must_carry_checklist.map((item, index) => (
                                    <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                                        <div className="flex-1">
                                            <span className="font-medium">{item.item}</span>
                                            <span className="text-gray-500 text-sm ml-2">× {item.quantity}</span>
                                            {item.required && (
                                                <Badge variant="outline" className="ml-2 text-xs">Required</Badge>
                                            )}
                                        </div>
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => handleRemoveChecklistItem(index)}
                                        >
                                            <Trash2 className="w-4 h-4 text-red-500" />
                                        </Button>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Procedure Steps */}
                        <div className="space-y-4">
                            <h3 className="font-semibold text-gray-900">Procedure Steps</h3>

                            <div className="space-y-2">
                                <Input
                                    placeholder="Step title (e.g., Check vitals)"
                                    value={newProcedureStep.title}
                                    onChange={(e) => setNewProcedureStep({ ...newProcedureStep, title: e.target.value })}
                                />
                                <Textarea
                                    placeholder="Step description (detailed instructions for nurse)"
                                    value={newProcedureStep.description}
                                    onChange={(e) => setNewProcedureStep({ ...newProcedureStep, description: e.target.value })}
                                    rows={2}
                                />
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <Switch
                                            checked={newProcedureStep.required}
                                            onCheckedChange={(checked) => setNewProcedureStep({ ...newProcedureStep, required: checked })}
                                        />
                                        <span className="text-sm text-gray-600">Required step</span>
                                    </div>
                                    <Button size="sm" onClick={handleAddProcedureStep}>
                                        <Plus className="w-4 h-4 mr-1" />
                                        Add Step
                                    </Button>
                                </div>
                            </div>

                            <div className="space-y-2">
                                {currentService.procedure_steps.map((step, index) => (
                                    <div key={index} className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                                        <div className="flex flex-col gap-1">
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                className="h-6 w-6 p-0"
                                                onClick={() => handleMoveProcedureStep(index, 'up')}
                                                disabled={index === 0}
                                            >
                                                <ChevronUp className="w-4 h-4" />
                                            </Button>
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                className="h-6 w-6 p-0"
                                                onClick={() => handleMoveProcedureStep(index, 'down')}
                                                disabled={index === currentService.procedure_steps.length - 1}
                                            >
                                                <ChevronDown className="w-4 h-4" />
                                            </Button>
                                        </div>
                                        <div className="flex-1">
                                            <div className="flex items-center gap-2 mb-1">
                                                <Badge variant="outline" className="text-xs">Step {step.step}</Badge>
                                                <span className="font-medium">{step.title}</span>
                                                {step.required && (
                                                    <Badge variant="outline" className="text-xs">Required</Badge>
                                                )}
                                            </div>
                                            <p className="text-sm text-gray-600">{step.description}</p>
                                        </div>
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => handleRemoveProcedureStep(index)}
                                        >
                                            <Trash2 className="w-4 h-4 text-red-500" />
                                        </Button>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Add-ons */}
                        <div className="space-y-4">
                            <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                                <DollarSign className="w-4 h-4" />
                                Service Add-ons
                            </h3>

                            <div className="grid grid-cols-12 gap-2">
                                <Input
                                    className="col-span-4"
                                    placeholder="Add-on name"
                                    value={newAddon.name}
                                    onChange={(e) => setNewAddon({ ...newAddon, name: e.target.value })}
                                />
                                <Input
                                    className="col-span-4"
                                    placeholder="Description"
                                    value={newAddon.description}
                                    onChange={(e) => setNewAddon({ ...newAddon, description: e.target.value })}
                                />
                                <Input
                                    className="col-span-2"
                                    type="number"
                                    min="0"
                                    placeholder="Price"
                                    value={newAddon.price || ''}
                                    onChange={(e) => setNewAddon({ ...newAddon, price: parseInt(e.target.value) || 0 })}
                                />
                                <Select
                                    value={newAddon.type}
                                    onValueChange={(value: 'optional' | 'doctor_recommended') => setNewAddon({ ...newAddon, type: value })}
                                >
                                    <SelectTrigger className="col-span-2">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="optional">Optional</SelectItem>
                                        <SelectItem value="doctor_recommended">Doctor Rec.</SelectItem>
                                    </SelectContent>
                                </Select>
                                <Button
                                    className="col-span-12"
                                    size="sm"
                                    variant="outline"
                                    onClick={handleAddAddon}
                                >
                                    <Plus className="w-4 h-4 mr-1" />
                                    Add Add-on
                                </Button>
                            </div>

                            {currentService.optional_addons.length > 0 && (
                                <div>
                                    <h4 className="text-sm font-medium text-gray-700 mb-2">Optional Add-ons</h4>
                                    <div className="space-y-2">
                                        {currentService.optional_addons.map((addon, index) => (
                                            <div key={index} className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                                                <div className="flex-1">
                                                    <span className="font-medium">{addon.name}</span>
                                                    <p className="text-sm text-gray-600">{addon.description}</p>
                                                </div>
                                                <div className="flex items-center gap-3">
                                                    <span className="font-semibold text-primary">₹{addon.price}</span>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => handleRemoveAddon('optional', index)}
                                                    >
                                                        <Trash2 className="w-4 h-4 text-red-500" />
                                                    </Button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {currentService.doctor_recommended_addons.length > 0 && (
                                <div>
                                    <h4 className="text-sm font-medium text-gray-700 mb-2">Doctor-Recommended Add-ons</h4>
                                    <div className="space-y-2">
                                        {currentService.doctor_recommended_addons.map((addon, index) => (
                                            <div key={index} className="flex items-center justify-between p-3 bg-purple-50 rounded-lg">
                                                <div className="flex-1">
                                                    <span className="font-medium">{addon.name}</span>
                                                    <p className="text-sm text-gray-600">{addon.description}</p>
                                                </div>
                                                <div className="flex items-center gap-3">
                                                    <span className="font-semibold text-primary">₹{addon.price}</span>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => handleRemoveAddon('doctor_recommended', index)}
                                                    >
                                                        <Trash2 className="w-4 h-4 text-red-500" />
                                                    </Button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    <DialogFooter>
                        <Button variant="outline" onClick={handleCloseDialog}>
                            <X className="w-4 h-4 mr-1" />
                            Cancel
                        </Button>
                        <Button onClick={handleSaveService}>
                            <Save className="w-4 h-4 mr-1" />
                            {editingService ? 'Update' : 'Create'} Service
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
