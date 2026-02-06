
import { useState, useEffect } from 'react';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, QrCode, AlertTriangle, User } from 'lucide-react';
import { supabaseApi } from '@/lib/supabase-api';
import { toast } from '@/hooks/use-toast';
import { useQuery, useQueryClient } from '@tanstack/react-query';

interface InventoryRemovalDialogProps {
    isOpen: boolean;
    onClose: () => void;
    prefilledSerial?: string;
}

export function InventoryRemovalDialog({ isOpen, onClose, prefilledSerial }: InventoryRemovalDialogProps) {
    const queryClient = useQueryClient();
    const [serial, setSerial] = useState(prefilledSerial || '');
    const [reason, setReason] = useState('expired');
    const [notes, setNotes] = useState('');
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (prefilledSerial) setSerial(prefilledSerial);
    }, [prefilledSerial]);

    const handleRemove = async () => {
        if (!serial) {
            toast({ title: 'Error', description: 'Serial number is required', variant: 'destructive' });
            return;
        }
        setLoading(true);
        try {
            await supabaseApi.removeInventory(serial, reason, notes);
            toast({ title: 'Success', description: `Item ${serial} marked as ${reason}` });
            queryClient.invalidateQueries({ queryKey: ['nurse-inventory'] });
            queryClient.invalidateQueries({ queryKey: ['admin-consumables-inventory'] });
            onClose();
        } catch (error: any) {
            toast({ title: 'Error', description: error.message, variant: 'destructive' });
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <AlertTriangle className="w-5 h-5 text-amber-500" />
                        Remove from Inventory
                    </DialogTitle>
                    <DialogDescription>
                        Mark an item as unusable due to expiry, damage, or other reasons.
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4 py-4">
                    <div className="space-y-2">
                        <Label htmlFor="serial">Serial Number / QR Code</Label>
                        <Input
                            id="serial"
                            value={serial}
                            onChange={(e) => setSerial(e.target.value)}
                            placeholder="Scan or enter serial number"
                            disabled={!!prefilledSerial || loading}
                        />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="reason">Reason for Removal</Label>
                        <Select value={reason} onValueChange={setReason} disabled={loading}>
                            <SelectTrigger>
                                <SelectValue placeholder="Select reason" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="expired">Expired</SelectItem>
                                <SelectItem value="damaged">Damaged</SelectItem>
                                <SelectItem value="lost">Lost</SelectItem>
                                <SelectItem value="other">Other</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="notes">Notes (Optional)</Label>
                        <Textarea
                            id="notes"
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            placeholder="Add any additional details..."
                            disabled={loading}
                        />
                    </div>
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={onClose} disabled={loading}>Cancel</Button>
                    <Button variant="destructive" onClick={handleRemove} disabled={loading}>
                        {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                        Confirm Removal
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

interface InventoryAssignmentDialogProps {
    isOpen: boolean;
    onClose: () => void;
    nurseId: string;
    serialToReassign?: string;
    isAdmin?: boolean;
}

export function InventoryAssignmentDialog({ isOpen, onClose, nurseId: initialNurseId, serialToReassign, isAdmin = false }: InventoryAssignmentDialogProps) {
    const queryClient = useQueryClient();
    const [serial, setSerial] = useState(serialToReassign || '');
    const [nurseId, setNurseId] = useState(initialNurseId);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (serialToReassign) setSerial(serialToReassign);
        if (initialNurseId) setNurseId(initialNurseId);
    }, [serialToReassign, initialNurseId]);

    const { data: nurses = [] } = useQuery({
        queryKey: ['admin-nurses-list'],
        queryFn: () => supabaseApi.getAllNurses(),
        enabled: isAdmin && isOpen,
    });

    const handleAssign = async () => {
        if (!serial) {
            toast({ title: 'Error', description: 'Serial number is required', variant: 'destructive' });
            return;
        }
        if (!nurseId) {
            toast({ title: 'Error', description: 'Please select a nurse', variant: 'destructive' });
            return;
        }

        setLoading(true);
        try {
            await supabaseApi.assignInventory(serial, nurseId, isAdmin);
            toast({ title: 'Success', description: `Item assigned successfully` });
            queryClient.invalidateQueries({ queryKey: ['nurse-inventory'] });
            queryClient.invalidateQueries({ queryKey: ['admin-consumables-inventory'] });
            if (!serialToReassign) setSerial('');
            onClose();
        } catch (error: any) {
            toast({ title: 'Error', description: error.message, variant: 'destructive' });
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <QrCode className="w-5 h-5 text-primary" />
                        {isAdmin ? 'Inventory Assignment' : 'Claim Inventory'}
                    </DialogTitle>
                    <DialogDescription>
                        {isAdmin
                            ? 'Assign or reassign an inventory item to a nurse.'
                            : 'Scan the QR code or enter the serial number of the item you want to add to your stock.'}
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4 py-4">
                    <div className="space-y-2">
                        <Label htmlFor="serial-assign">Item Serial Number</Label>
                        <Input
                            id="serial-assign"
                            value={serial}
                            onChange={(e) => setSerial(e.target.value)}
                            placeholder="Enter serial number"
                            disabled={loading || !!serialToReassign}
                            autoFocus={!serialToReassign}
                        />
                    </div>

                    {isAdmin && (
                        <div className="space-y-2">
                            <Label htmlFor="nurse-select">Nurses</Label>
                            <Select value={nurseId} onValueChange={setNurseId} disabled={loading}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select a nurse" />
                                </SelectTrigger>
                                <SelectContent>
                                    {nurses.map((n: any) => (
                                        <SelectItem key={n.id} value={n.id}>
                                            {n.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    )}

                    <p className="text-xs text-gray-500">
                        {isAdmin
                            ? 'Warning: This will overwrite any existing assignment for this item.'
                            : 'Only items not currently assigned to another nurse can be claimed.'}
                    </p>
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={onClose} disabled={loading}>Cancel</Button>
                    <Button onClick={handleAssign} disabled={loading}>
                        {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                        {isAdmin ? 'Update Assignment' : 'Claim Item'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
