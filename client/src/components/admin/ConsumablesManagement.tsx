import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
    Plus,
    Edit,
    Trash2,
    Loader2,
    Package,
    QrCode,
    AlertTriangle,
    Download,
    Calendar,
    User,
    RefreshCw,
} from 'lucide-react';
import { InventoryRemovalDialog, InventoryAssignmentDialog } from '@/components/nurse/InventoryActionDialogs';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
import { toast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import QRCode from 'qrcode';

interface Consumable {
    id: string;
    sku: string;
    name: string;
    category: string;
    base_price: number;
    brand?: string;
    type?: string;
    created_at: string;
}

interface InventoryItem {
    id: string;
    consumable_id: string;
    serial_number: string;
    batch_number: string;
    expiry_date: string;
    status: 'available' | 'used' | 'expired';
    used_at?: string;
    booking_id?: string;
    consumable?: Consumable;
    assigned_nurse?: { id: string, name: string };
    assignedToNurseId?: string;
}

export default function ConsumablesManagement() {
    const queryClient = useQueryClient();
    const [activeTab, setActiveTab] = useState('consumables');
    const [dialogOpen, setDialogOpen] = useState(false);
    const [qrDialogOpen, setQrDialogOpen] = useState(false);
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [selectedConsumable, setSelectedConsumable] = useState<Consumable | null>(null);
    const [consumableToDelete, setConsumableToDelete] = useState<Consumable | null>(null);
    const [showRemovalDialog, setShowRemovalDialog] = useState(false);
    const [showAssignDialog, setShowAssignDialog] = useState(false);
    const [selectedSerial, setSelectedSerial] = useState<string | undefined>(undefined);
    const [selectedNurseId, setSelectedNurseId] = useState<string | undefined>(undefined);

    // Form state
    const [formData, setFormData] = useState({
        sku: '',
        name: '',
        category: '',
        basePrice: '',
        brand: '',
        type: '',
    });

    // QR Generation form state
    const [qrFormData, setQrFormData] = useState({
        consumableId: '',
        quantity: '10',
        batchNumber: '',
        expiryDate: '',
    });

    // Fetch consumables
    const { data: consumables = [], isLoading: consumablesLoading } = useQuery({
        queryKey: ['admin-consumables'],
        queryFn: async () => {
            const res = await fetch('/api/admin/consumables');
            if (!res.ok) throw new Error('Failed to fetch consumables');
            return res.json();
        },
    });

    // Fetch inventory
    const { data: inventory = [], isLoading: inventoryLoading } = useQuery({
        queryKey: ['admin-consumables-inventory'],
        queryFn: async () => {
            const res = await fetch('/api/admin/consumables/inventory');
            if (!res.ok) throw new Error('Failed to fetch inventory');
            return res.json();
        },
    });

    // Fetch expiring soon
    const { data: expiringSoon = [], isLoading: expiringLoading } = useQuery({
        queryKey: ['admin-consumables-expiring'],
        queryFn: async () => {
            const res = await fetch('/api/admin/consumables/expiring-soon?days=30');
            if (!res.ok) throw new Error('Failed to fetch expiring consumables');
            return res.json();
        },
    });

    // Create consumable mutation
    const createConsumableMutation = useMutation({
        mutationFn: async (data: any) => {
            const res = await fetch('/api/admin/consumables', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data),
            });
            if (!res.ok) {
                const error = await res.json();
                throw new Error(error.error || 'Failed to create consumable');
            }
            return res.json();
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['admin-consumables'] });
            toast({ title: 'Success', description: 'Consumable created successfully' });
            setDialogOpen(false);
            resetForm();
        },
        onError: (error: any) => {
            toast({ title: 'Error', description: error.message, variant: 'destructive' });
        },
    });

    // Update consumable mutation
    const updateConsumableMutation = useMutation({
        mutationFn: async ({ id, data }: { id: string; data: any }) => {
            const res = await fetch(`/api/admin/consumables/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data),
            });
            if (!res.ok) {
                const error = await res.json();
                throw new Error(error.error || 'Failed to update consumable');
            }
            return res.json();
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['admin-consumables'] });
            toast({ title: 'Success', description: 'Consumable updated successfully' });
            setDialogOpen(false);
            resetForm();
        },
        onError: (error: any) => {
            toast({ title: 'Error', description: error.message, variant: 'destructive' });
        },
    });

    // Delete consumable mutation
    const deleteConsumableMutation = useMutation({
        mutationFn: async (id: string) => {
            const res = await fetch(`/api/admin/consumables/${id}`, {
                method: 'DELETE',
            });
            if (!res.ok) throw new Error('Failed to delete consumable');
            return res.json();
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['admin-consumables'] });
            toast({ title: 'Success', description: 'Consumable deleted successfully' });
            setDeleteDialogOpen(false);
            setConsumableToDelete(null);
        },
        onError: (error: any) => {
            toast({ title: 'Error', description: error.message, variant: 'destructive' });
        },
    });

    // Generate QR batch mutation
    const generateQRMutation = useMutation({
        mutationFn: async (data: any) => {
            const res = await fetch('/api/admin/consumables/generate-qr-batch', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data),
            });
            if (!res.ok) {
                const error = await res.json();
                throw new Error(error.error || 'Failed to generate QR codes');
            }
            return res.json();
        },
        onSuccess: async (data) => {
            queryClient.invalidateQueries({ queryKey: ['admin-consumables-inventory'] });
            toast({
                title: 'Success',
                description: `Generated ${data.qrCodes.length} QR codes successfully`
            });

            // Download QR codes as PDF or images
            await downloadQRCodes(data.qrCodes);

            setQrDialogOpen(false);
            resetQrForm();
        },
        onError: (error: any) => {
            toast({ title: 'Error', description: error.message, variant: 'destructive' });
        },
    });

    const resetForm = () => {
        setFormData({
            sku: '',
            name: '',
            category: '',
            basePrice: '',
            brand: '',
            type: '',
        });
        setSelectedConsumable(null);
    };

    const resetQrForm = () => {
        setQrFormData({
            consumableId: '',
            quantity: '10',
            batchNumber: '',
            expiryDate: '',
        });
    };

    const handleOpenDialog = (consumable?: Consumable) => {
        if (consumable) {
            setSelectedConsumable(consumable);
            setFormData({
                sku: consumable.sku,
                name: consumable.name,
                category: consumable.category,
                basePrice: consumable.base_price.toString(),
                brand: consumable.brand || '',
                type: consumable.type || '',
            });
        } else {
            resetForm();
        }
        setDialogOpen(true);
    };

    const handleSubmit = () => {
        const payload = {
            sku: formData.sku,
            name: formData.name,
            category: formData.category,
            basePrice: formData.basePrice,
            brand: formData.brand || null,
            type: formData.type || null,
        };

        if (selectedConsumable) {
            updateConsumableMutation.mutate({ id: selectedConsumable.id, data: payload });
        } else {
            createConsumableMutation.mutate(payload);
        }
    };

    const handleGenerateQR = () => {
        generateQRMutation.mutate({
            consumableId: qrFormData.consumableId,
            quantity: parseInt(qrFormData.quantity),
            batchNumber: qrFormData.batchNumber,
            expiryDate: qrFormData.expiryDate,
        });
    };

    const downloadQRCodes = async (qrCodes: any[]) => {
        // Create a canvas to draw all QR codes
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const qrSize = 200;
        const padding = 20;
        const cols = 4;
        const rows = Math.ceil(qrCodes.length / cols);

        canvas.width = cols * (qrSize + padding) + padding;
        canvas.height = rows * (qrSize + padding) + padding;

        ctx.fillStyle = 'white';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        for (let i = 0; i < qrCodes.length; i++) {
            const col = i % cols;
            const row = Math.floor(i / cols);
            const x = col * (qrSize + padding) + padding;
            const y = row * (qrSize + padding) + padding;

            try {
                const qrDataUrl = await QRCode.toDataURL(qrCodes[i].qrData, {
                    width: qrSize,
                    margin: 1,
                });

                const img = new Image();
                img.src = qrDataUrl;
                await new Promise((resolve) => {
                    img.onload = () => {
                        ctx.drawImage(img, x, y, qrSize, qrSize);

                        // Add serial number below QR code
                        ctx.fillStyle = 'black';
                        ctx.font = '10px monospace';
                        ctx.textAlign = 'center';
                        ctx.fillText(qrCodes[i].serialNumber, x + qrSize / 2, y + qrSize + 15);

                        resolve(null);
                    };
                });
            } catch (error) {
                console.error('Error generating QR code:', error);
            }
        }

        // Download the canvas as PNG
        const link = document.createElement('a');
        link.download = `qr-codes-${qrFormData.batchNumber}-${Date.now()}.png`;
        link.href = canvas.toDataURL();
        link.click();
    };

    const getStatusBadge = (status: string) => {
        const colors = {
            available: 'bg-green-100 text-green-700',
            used: 'bg-gray-100 text-gray-600',
            expired: 'bg-red-100 text-red-700',
        };
        return colors[status as keyof typeof colors] || 'bg-gray-100 text-gray-600';
    };

    const isExpiringSoon = (expiryDate: string) => {
        const expiry = new Date(expiryDate);
        const today = new Date();
        const daysUntilExpiry = Math.ceil((expiry.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
        return daysUntilExpiry <= 30 && daysUntilExpiry > 0;
    };

    return (
        <div className="space-y-6">
            <Card className="p-5">
                <Tabs value={activeTab} onValueChange={setActiveTab}>
                    <div className="flex items-center justify-between mb-6">
                        <div>
                            <h3 className="font-semibold text-gray-900">Consumables & Inventory</h3>
                            <p className="text-sm text-gray-500 mt-1">
                                Manage consumables, track inventory, and generate QR codes
                            </p>
                        </div>
                        <div className="flex gap-2">
                            <Button variant="outline" onClick={() => setQrDialogOpen(true)}>
                                <QrCode className="w-4 h-4 mr-2" />
                                Generate QR Batch
                            </Button>
                            <Button onClick={() => handleOpenDialog()}>
                                <Plus className="w-4 h-4 mr-2" />
                                Add Consumable
                            </Button>
                        </div>
                    </div>

                    <TabsList className="mb-4">
                        <TabsTrigger value="consumables">Consumables</TabsTrigger>
                        <TabsTrigger value="inventory">Inventory</TabsTrigger>
                        <TabsTrigger value="expiring">
                            Expiring Soon
                            {expiringSoon.length > 0 && (
                                <Badge className="ml-2 bg-amber-100 text-amber-700 border-0">
                                    {expiringSoon.length}
                                </Badge>
                            )}
                        </TabsTrigger>
                    </TabsList>

                    <TabsContent value="consumables">
                        {consumablesLoading ? (
                            <div className="flex justify-center py-12">
                                <Loader2 className="w-8 h-8 animate-spin text-primary" />
                            </div>
                        ) : consumables.length === 0 ? (
                            <div className="text-center py-12">
                                <Package className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                                <p className="text-gray-500 mb-4">No consumables added yet</p>
                                <Button onClick={() => handleOpenDialog()}>
                                    <Plus className="w-4 h-4 mr-2" />
                                    Add First Consumable
                                </Button>
                            </div>
                        ) : (
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>SKU</TableHead>
                                        <TableHead>Name</TableHead>
                                        <TableHead>Category</TableHead>
                                        <TableHead>Brand/Type</TableHead>
                                        <TableHead>Base Price</TableHead>
                                        <TableHead>Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {consumables.map((consumable: Consumable) => (
                                        <TableRow key={consumable.id}>
                                            <TableCell className="font-mono text-sm">{consumable.sku}</TableCell>
                                            <TableCell className="font-medium">{consumable.name}</TableCell>
                                            <TableCell>
                                                <Badge variant="outline">{consumable.category}</Badge>
                                            </TableCell>
                                            <TableCell className="text-sm text-gray-600">
                                                {consumable.brand && <div>{consumable.brand}</div>}
                                                {consumable.type && <div className="text-xs">{consumable.type}</div>}
                                                {!consumable.brand && !consumable.type && '-'}
                                            </TableCell>
                                            <TableCell>₹{consumable.base_price}</TableCell>
                                            <TableCell>
                                                <div className="flex items-center gap-2">
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => handleOpenDialog(consumable)}
                                                    >
                                                        <Edit className="w-4 h-4" />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                                        onClick={() => {
                                                            setConsumableToDelete(consumable);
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
                    </TabsContent>

                    <TabsContent value="inventory">
                        {inventoryLoading ? (
                            <div className="flex justify-center py-12">
                                <Loader2 className="w-8 h-8 animate-spin text-primary" />
                            </div>
                        ) : inventory.length === 0 ? (
                            <div className="text-center py-12">
                                <QrCode className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                                <p className="text-gray-500 mb-4">No inventory items yet</p>
                                <Button onClick={() => setQrDialogOpen(true)}>
                                    <QrCode className="w-4 h-4 mr-2" />
                                    Generate First Batch
                                </Button>
                            </div>
                        ) : (
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Serial Number</TableHead>
                                        <TableHead>Consumable</TableHead>
                                        <TableHead>Batch</TableHead>
                                        <TableHead>Expiry Date</TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead>Assigned To</TableHead>
                                        <TableHead>Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {inventory.map((item: InventoryItem) => (
                                        <TableRow key={item.id}>
                                            <TableCell className="font-mono text-xs">
                                                {item.serial_number}
                                            </TableCell>
                                            <TableCell>{item.consumable?.name || '-'}</TableCell>
                                            <TableCell className="font-mono text-sm">{item.batch_number}</TableCell>
                                            <TableCell>
                                                <div className="flex items-center gap-2">
                                                    {format(new Date(item.expiry_date), 'MMM dd, yyyy')}
                                                    {isExpiringSoon(item.expiry_date) && item.status === 'available' && (
                                                        <AlertTriangle className="w-4 h-4 text-amber-500" />
                                                    )}
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <Badge className={cn('border-0 capitalize', getStatusBadge(item.status))}>
                                                    {item.status}
                                                </Badge>
                                            </TableCell>
                                            <TableCell>
                                                {item.assigned_nurse ? (
                                                    <div className="flex items-center gap-2">
                                                        <User className="w-4 h-4 text-gray-400" />
                                                        <span className="text-sm">{item.assigned_nurse.name}</span>
                                                    </div>
                                                ) : (
                                                    <span className="text-xs text-gray-400 italic">Unassigned</span>
                                                )}
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex items-center gap-2">
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        title="Reassign"
                                                        onClick={() => {
                                                            setSelectedSerial(item.serial_number);
                                                            setSelectedNurseId(item.assigned_nurse?.id);
                                                            setShowAssignDialog(true);
                                                        }}
                                                    >
                                                        <RefreshCw className="w-4 h-4 text-primary" />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        title="Report Wastage"
                                                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                                        onClick={() => {
                                                            setSelectedSerial(item.serial_number);
                                                            setShowRemovalDialog(true);
                                                        }}
                                                    >
                                                        <AlertTriangle className="w-4 h-4" />
                                                    </Button>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        )}
                    </TabsContent>

                    <TabsContent value="expiring">
                        {expiringLoading ? (
                            <div className="flex justify-center py-12">
                                <Loader2 className="w-8 h-8 animate-spin text-primary" />
                            </div>
                        ) : expiringSoon.length === 0 ? (
                            <div className="text-center py-12">
                                <Calendar className="w-12 h-12 text-green-300 mx-auto mb-4" />
                                <p className="text-gray-500">No items expiring in the next 30 days</p>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex items-start gap-3">
                                    <AlertTriangle className="w-5 h-5 text-amber-600 mt-0.5" />
                                    <div>
                                        <p className="font-medium text-amber-900">
                                            {expiringSoon.length} items expiring soon
                                        </p>
                                        <p className="text-sm text-amber-700">
                                            Review and use these items before they expire
                                        </p>
                                    </div>
                                </div>

                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Serial Number</TableHead>
                                            <TableHead>Consumable</TableHead>
                                            <TableHead>Batch</TableHead>
                                            <TableHead>Expiry Date</TableHead>
                                            <TableHead>Days Left</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {expiringSoon.map((item: InventoryItem) => {
                                            const daysLeft = Math.ceil(
                                                (new Date(item.expiry_date).getTime() - new Date().getTime()) /
                                                (1000 * 60 * 60 * 24)
                                            );
                                            return (
                                                <TableRow key={item.id}>
                                                    <TableCell className="font-mono text-xs">
                                                        {item.serial_number}
                                                    </TableCell>
                                                    <TableCell>{item.consumable?.name || '-'}</TableCell>
                                                    <TableCell className="font-mono text-sm">
                                                        {item.batch_number}
                                                    </TableCell>
                                                    <TableCell>
                                                        {format(new Date(item.expiry_date), 'MMM dd, yyyy')}
                                                    </TableCell>
                                                    <TableCell>
                                                        <Badge
                                                            className={cn(
                                                                'border-0',
                                                                daysLeft <= 7
                                                                    ? 'bg-red-100 text-red-700'
                                                                    : daysLeft <= 14
                                                                        ? 'bg-orange-100 text-orange-700'
                                                                        : 'bg-amber-100 text-amber-700'
                                                            )}
                                                        >
                                                            {daysLeft} days
                                                        </Badge>
                                                    </TableCell>
                                                </TableRow>
                                            );
                                        })}
                                    </TableBody>
                                </Table>
                            </div>
                        )}
                    </TabsContent>
                </Tabs>
            </Card>

            {/* Add/Edit Consumable Dialog */}
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>
                            {selectedConsumable ? 'Edit Consumable' : 'Add New Consumable'}
                        </DialogTitle>
                        <DialogDescription>
                            {selectedConsumable
                                ? 'Update consumable information'
                                : 'Add a new consumable to the inventory system'}
                        </DialogDescription>
                    </DialogHeader>

                    <div className="grid gap-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <Label htmlFor="sku">SKU *</Label>
                                <Input
                                    id="sku"
                                    value={formData.sku}
                                    onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                                    placeholder="CON-001"
                                />
                            </div>
                            <div>
                                <Label htmlFor="category">Category *</Label>
                                <Input
                                    id="category"
                                    value={formData.category}
                                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                                    placeholder="Medical Supplies"
                                />
                            </div>
                        </div>

                        <div>
                            <Label htmlFor="name">Name *</Label>
                            <Input
                                id="name"
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                placeholder="Surgical Gloves"
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <Label htmlFor="brand">Brand</Label>
                                <Input
                                    id="brand"
                                    value={formData.brand}
                                    onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                                    placeholder="MediCare"
                                />
                            </div>
                            <div>
                                <Label htmlFor="type">Type</Label>
                                <Input
                                    id="type"
                                    value={formData.type}
                                    onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                                    placeholder="Disposable"
                                />
                            </div>
                        </div>

                        <div>
                            <Label htmlFor="basePrice">Base Price (₹)</Label>
                            <Input
                                id="basePrice"
                                type="number"
                                value={formData.basePrice}
                                onChange={(e) => setFormData({ ...formData, basePrice: e.target.value })}
                                placeholder="50"
                            />
                        </div>
                    </div>

                    <DialogFooter>
                        <Button variant="outline" onClick={() => setDialogOpen(false)}>
                            Cancel
                        </Button>
                        <Button
                            onClick={handleSubmit}
                            disabled={
                                createConsumableMutation.isPending || updateConsumableMutation.isPending
                            }
                        >
                            {(createConsumableMutation.isPending ||
                                updateConsumableMutation.isPending) && (
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                )}
                            {selectedConsumable ? 'Update' : 'Create'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Generate QR Batch Dialog */}
            <Dialog open={qrDialogOpen} onOpenChange={setQrDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Generate QR Code Batch</DialogTitle>
                        <DialogDescription>
                            Generate QR codes for a batch of consumables
                        </DialogDescription>
                    </DialogHeader>

                    <div className="grid gap-4">
                        <div>
                            <Label htmlFor="consumableId">Consumable *</Label>
                            <select
                                id="consumableId"
                                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                value={qrFormData.consumableId}
                                onChange={(e) =>
                                    setQrFormData({ ...qrFormData, consumableId: e.target.value })
                                }
                            >
                                <option value="">Select consumable...</option>
                                {consumables.map((c: Consumable) => (
                                    <option key={c.id} value={c.id}>
                                        {c.name} ({c.sku})
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <Label htmlFor="quantity">Quantity *</Label>
                                <Input
                                    id="quantity"
                                    type="number"
                                    value={qrFormData.quantity}
                                    onChange={(e) =>
                                        setQrFormData({ ...qrFormData, quantity: e.target.value })
                                    }
                                    placeholder="10"
                                    min="1"
                                    max="1000"
                                />
                            </div>
                            <div>
                                <Label htmlFor="batchNumber">Batch Number *</Label>
                                <Input
                                    id="batchNumber"
                                    value={qrFormData.batchNumber}
                                    onChange={(e) =>
                                        setQrFormData({ ...qrFormData, batchNumber: e.target.value })
                                    }
                                    placeholder="BATCH-001"
                                />
                            </div>
                        </div>

                        <div>
                            <Label htmlFor="expiryDate">Expiry Date *</Label>
                            <Input
                                id="expiryDate"
                                type="date"
                                value={qrFormData.expiryDate}
                                onChange={(e) =>
                                    setQrFormData({ ...qrFormData, expiryDate: e.target.value })
                                }
                            />
                        </div>
                    </div>

                    <DialogFooter>
                        <Button variant="outline" onClick={() => setQrDialogOpen(false)}>
                            Cancel
                        </Button>
                        <Button
                            onClick={handleGenerateQR}
                            disabled={generateQRMutation.isPending}
                        >
                            {generateQRMutation.isPending && (
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            )}
                            <Download className="w-4 h-4 mr-2" />
                            Generate & Download
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Delete Confirmation Dialog */}
            <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete Consumable?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Are you sure you want to delete "{consumableToDelete?.name}"? This action
                            cannot be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            className="bg-red-600 hover:bg-red-700"
                            onClick={() => {
                                if (consumableToDelete) {
                                    deleteConsumableMutation.mutate(consumableToDelete.id);
                                }
                            }}
                        >
                            {deleteConsumableMutation.isPending && (
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            )}
                            Delete
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            <InventoryRemovalDialog
                isOpen={showRemovalDialog}
                onClose={() => {
                    setShowRemovalDialog(false);
                    setSelectedSerial(undefined);
                }}
                prefilledSerial={selectedSerial}
            />

            <InventoryAssignmentDialog
                isOpen={showAssignDialog}
                onClose={() => {
                    setShowAssignDialog(false);
                    setSelectedSerial(undefined);
                }}
                nurseId={selectedNurseId || ''}
                serialToReassign={selectedSerial}
                isAdmin={true}
            />
        </div>
    );
}
