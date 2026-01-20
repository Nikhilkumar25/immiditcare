import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
    Plus,
    Edit,
    Trash2,
    Loader2,
    User,
    Phone,
    Mail,
    MapPin,
    Award,
    DollarSign,
    Star,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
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
import { toast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import ProviderAssignmentDialog from './ProviderAssignmentDialog';

interface Doctor {
    id: string;
    name: string;
    phone: string;
    email?: string;
    specialization: string[];
    qualification?: string;
    registration_number?: string;
    experience_years?: number;
    city?: string;
    state?: string;
    pincode?: string;
    consultation_fee: number;
    available: boolean;
    rating: string;
    total_consultations: number;
    created_at: string;
}

export default function DoctorManagement() {
    const queryClient = useQueryClient();
    const [dialogOpen, setDialogOpen] = useState(false);
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [assignmentDialogOpen, setAssignmentDialogOpen] = useState(false);
    const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);
    const [doctorToAssign, setDoctorToAssign] = useState<Doctor | null>(null);
    const [doctorToDelete, setDoctorToDelete] = useState<Doctor | null>(null);

    // Form state
    const [formData, setFormData] = useState({
        name: '',
        phone: '',
        email: '',
        specialization: '',
        qualification: '',
        registrationNumber: '',
        experience: '',
        city: '',
        state: '',
        pincode: '',
        consultationFee: '500',
        available: true,
    });

    // Fetch doctors
    const { data: doctors = [], isLoading } = useQuery({
        queryKey: ['admin-doctors'],
        queryFn: async () => {
            const res = await fetch('/api/admin/doctors');
            if (!res.ok) throw new Error('Failed to fetch doctors');
            return res.json();
        },
    });

    // Create doctor mutation
    const createDoctorMutation = useMutation({
        mutationFn: async (data: any) => {
            const res = await fetch('/api/admin/doctors', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data),
            });
            if (!res.ok) {
                const error = await res.json();
                throw new Error(error.error || 'Failed to create doctor');
            }
            return res.json();
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['admin-doctors'] });
            toast({ title: 'Success', description: 'Doctor created successfully' });
            setDialogOpen(false);
            resetForm();
        },
        onError: (error: any) => {
            toast({ title: 'Error', description: error.message, variant: 'destructive' });
        },
    });

    // Update doctor mutation
    const updateDoctorMutation = useMutation({
        mutationFn: async ({ id, data }: { id: string; data: any }) => {
            const res = await fetch(`/api/admin/doctors/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data),
            });
            if (!res.ok) {
                const error = await res.json();
                throw new Error(error.error || 'Failed to update doctor');
            }
            return res.json();
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['admin-doctors'] });
            toast({ title: 'Success', description: 'Doctor updated successfully' });
            setDialogOpen(false);
            resetForm();
        },
        onError: (error: any) => {
            toast({ title: 'Error', description: error.message, variant: 'destructive' });
        },
    });

    // Delete doctor mutation
    const deleteDoctorMutation = useMutation({
        mutationFn: async (id: string) => {
            const res = await fetch(`/api/admin/doctors/${id}`, {
                method: 'DELETE',
            });
            if (!res.ok) throw new Error('Failed to delete doctor');
            return res.json();
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['admin-doctors'] });
            toast({ title: 'Success', description: 'Doctor deleted successfully' });
            setDeleteDialogOpen(false);
            setDoctorToDelete(null);
        },
        onError: (error: any) => {
            toast({ title: 'Error', description: error.message, variant: 'destructive' });
        },
    });

    const resetForm = () => {
        setFormData({
            name: '',
            phone: '',
            email: '',
            specialization: '',
            qualification: '',
            registrationNumber: '',
            experience: '',
            city: '',
            state: '',
            pincode: '',
            consultationFee: '500',
            available: true,
        });
        setSelectedDoctor(null);
    };

    const handleOpenDialog = (doctor?: Doctor) => {
        if (doctor) {
            setSelectedDoctor(doctor);
            setFormData({
                name: doctor.name,
                phone: doctor.phone,
                email: doctor.email || '',
                specialization: doctor.specialization.join(', '),
                qualification: doctor.qualification || '',
                registrationNumber: doctor.registration_number || '',
                experience: doctor.experience_years?.toString() || '',
                city: doctor.city || '',
                state: doctor.state || '',
                pincode: doctor.pincode || '',
                consultationFee: doctor.consultation_fee.toString(),
                available: doctor.available,
            });
        } else {
            resetForm();
        }
        setDialogOpen(true);
    };

    const handleSubmit = () => {
        const specializationArray = formData.specialization
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);

        const payload = {
            name: formData.name,
            phone: formData.phone,
            email: formData.email || null,
            specialization: specializationArray,
            qualification: formData.qualification || null,
            registrationNumber: formData.registrationNumber || null,
            experience: formData.experience || null,
            city: formData.city || null,
            state: formData.state || null,
            pincode: formData.pincode || null,
            consultationFee: formData.consultationFee,
            available: formData.available,
        };

        if (selectedDoctor) {
            updateDoctorMutation.mutate({ id: selectedDoctor.id, data: payload });
        } else {
            createDoctorMutation.mutate(payload);
        }
    };

    if (isLoading) {
        return (
            <div className="flex justify-center py-20">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <Card className="p-5">
                <div className="flex items-center justify-between mb-6">
                    <div>
                        <h3 className="font-semibold text-gray-900">Doctor Management</h3>
                        <p className="text-sm text-gray-500 mt-1">
                            Manage doctors for remote consultations
                        </p>
                    </div>
                    <Button onClick={() => handleOpenDialog()}>
                        <Plus className="w-4 h-4 mr-2" />
                        Add Doctor
                    </Button>
                </div>

                {doctors.length === 0 ? (
                    <div className="text-center py-12">
                        <User className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                        <p className="text-gray-500 mb-4">No doctors added yet</p>
                        <Button onClick={() => handleOpenDialog()}>
                            <Plus className="w-4 h-4 mr-2" />
                            Add First Doctor
                        </Button>
                    </div>
                ) : (
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Name</TableHead>
                                <TableHead>Contact</TableHead>
                                <TableHead>Specialization</TableHead>
                                <TableHead>Experience</TableHead>
                                <TableHead>Fee</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead>Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {doctors.map((doctor: Doctor) => (
                                <TableRow key={doctor.id}>
                                    <TableCell>
                                        <div>
                                            <p className="font-medium">{doctor.name}</p>
                                            {doctor.qualification && (
                                                <p className="text-xs text-gray-500">{doctor.qualification}</p>
                                            )}
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <div className="text-sm">
                                            <div className="flex items-center gap-1">
                                                <Phone className="w-3 h-3" />
                                                {doctor.phone}
                                            </div>
                                            {doctor.email && (
                                                <div className="flex items-center gap-1 text-gray-500">
                                                    <Mail className="w-3 h-3" />
                                                    {doctor.email}
                                                </div>
                                            )}
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex flex-wrap gap-1">
                                            {doctor.specialization.slice(0, 2).map((spec, i) => (
                                                <Badge key={i} variant="outline" className="text-xs">
                                                    {spec}
                                                </Badge>
                                            ))}
                                            {doctor.specialization.length > 2 && (
                                                <Badge variant="outline" className="text-xs">
                                                    +{doctor.specialization.length - 2}
                                                </Badge>
                                            )}
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        {doctor.experience_years ? `${doctor.experience_years} years` : '-'}
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex items-center gap-1">
                                            <DollarSign className="w-3 h-3" />
                                            ₹{doctor.consultation_fee}
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <Badge
                                            className={cn(
                                                'border-0',
                                                doctor.available
                                                    ? 'bg-green-100 text-green-700'
                                                    : 'bg-gray-100 text-gray-600'
                                            )}
                                        >
                                            {doctor.available ? 'Available' : 'Unavailable'}
                                        </Badge>
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex items-center gap-2">
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => {
                                                    setDoctorToAssign(doctor);
                                                    setAssignmentDialogOpen(true);
                                                }}
                                            >
                                                Assign
                                            </Button>
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => handleOpenDialog(doctor)}
                                            >
                                                <Edit className="w-4 h-4" />
                                            </Button>
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                                onClick={() => {
                                                    setDoctorToDelete(doctor);
                                                    setDeleteDialogOpen(true);
                                                }}
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </Button>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                )}
            </Card>

            {/* Add/Edit Dialog */}
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>
                            {selectedDoctor ? 'Edit Doctor' : 'Add New Doctor'}
                        </DialogTitle>
                        <DialogDescription>
                            {selectedDoctor
                                ? 'Update doctor information'
                                : 'Add a new doctor to the platform'}
                        </DialogDescription>
                    </DialogHeader>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="col-span-2">
                            <Label htmlFor="name">Full Name *</Label>
                            <Input
                                id="name"
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                placeholder="Dr. John Doe"
                            />
                        </div>

                        <div>
                            <Label htmlFor="phone">Phone *</Label>
                            <Input
                                id="phone"
                                value={formData.phone}
                                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                placeholder="9876543210"
                            />
                        </div>

                        <div>
                            <Label htmlFor="email">Email</Label>
                            <Input
                                id="email"
                                type="email"
                                value={formData.email}
                                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                placeholder="doctor@example.com"
                            />
                        </div>

                        <div className="col-span-2">
                            <Label htmlFor="specialization">Specialization * (comma-separated)</Label>
                            <Input
                                id="specialization"
                                value={formData.specialization}
                                onChange={(e) =>
                                    setFormData({ ...formData, specialization: e.target.value })
                                }
                                placeholder="General Medicine, Cardiology"
                            />
                        </div>

                        <div>
                            <Label htmlFor="qualification">Qualification</Label>
                            <Input
                                id="qualification"
                                value={formData.qualification}
                                onChange={(e) =>
                                    setFormData({ ...formData, qualification: e.target.value })
                                }
                                placeholder="MBBS, MD"
                            />
                        </div>

                        <div>
                            <Label htmlFor="registrationNumber">Registration Number</Label>
                            <Input
                                id="registrationNumber"
                                value={formData.registrationNumber}
                                onChange={(e) =>
                                    setFormData({ ...formData, registrationNumber: e.target.value })
                                }
                                placeholder="MCI12345"
                            />
                        </div>

                        <div>
                            <Label htmlFor="experience">Experience (years)</Label>
                            <Input
                                id="experience"
                                type="number"
                                value={formData.experience}
                                onChange={(e) =>
                                    setFormData({ ...formData, experience: e.target.value })
                                }
                                placeholder="5"
                            />
                        </div>

                        <div>
                            <Label htmlFor="consultationFee">Consultation Fee (₹)</Label>
                            <Input
                                id="consultationFee"
                                type="number"
                                value={formData.consultationFee}
                                onChange={(e) =>
                                    setFormData({ ...formData, consultationFee: e.target.value })
                                }
                                placeholder="500"
                            />
                        </div>

                        <div>
                            <Label htmlFor="city">City</Label>
                            <Input
                                id="city"
                                value={formData.city}
                                onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                                placeholder="Bangalore"
                            />
                        </div>

                        <div>
                            <Label htmlFor="state">State</Label>
                            <Input
                                id="state"
                                value={formData.state}
                                onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                                placeholder="Karnataka"
                            />
                        </div>

                        <div className="col-span-2">
                            <div className="flex items-center justify-between">
                                <Label htmlFor="available">Available for Consultations</Label>
                                <Switch
                                    id="available"
                                    checked={formData.available}
                                    onCheckedChange={(checked) =>
                                        setFormData({ ...formData, available: checked })
                                    }
                                />
                            </div>
                        </div>
                    </div>

                    <DialogFooter>
                        <Button variant="outline" onClick={() => setDialogOpen(false)}>
                            Cancel
                        </Button>
                        <Button
                            onClick={handleSubmit}
                            disabled={
                                createDoctorMutation.isPending || updateDoctorMutation.isPending
                            }
                        >
                            {(createDoctorMutation.isPending || updateDoctorMutation.isPending) && (
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            )}
                            {selectedDoctor ? 'Update' : 'Create'} Doctor
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Delete Confirmation Dialog */}
            <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete Doctor?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Are you sure you want to delete Dr. {doctorToDelete?.name}? This action
                            cannot be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            className="bg-red-600 hover:bg-red-700"
                            onClick={() => {
                                if (doctorToDelete) {
                                    deleteDoctorMutation.mutate(doctorToDelete.id);
                                }
                            }}
                        >
                            {deleteDoctorMutation.isPending && (
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            )}
                            Delete
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            {/* Provider Assignment Dialog */}
            {doctorToAssign && (
                <ProviderAssignmentDialog
                    isOpen={assignmentDialogOpen}
                    onClose={() => {
                        setAssignmentDialogOpen(false);
                        setDoctorToAssign(null);
                    }}
                    providerId={doctorToAssign.id}
                    providerType="doctor"
                    providerName={doctorToAssign.name}
                />
            )}
        </div>
    );
}
