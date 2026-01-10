import { useState } from 'react';
import { MapPin, Plus, Edit, Trash2, Check, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { useAuth } from '@/lib/auth-context';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabaseApi } from '@/lib/supabase-api';
import { toast } from '@/hooks/use-toast';
import type { Address } from '@shared/schema';

export function AddressManager({ onSelectAddress }: { onSelectAddress?: (address: Address) => void }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    label: '',
    full: '',
    isDefault: false,
  });

  const { data: addresses = [], isLoading } = useQuery({
    queryKey: ['addresses', user?.id],
    queryFn: () => user?.id ? supabaseApi.getUserAddresses(user.id) : Promise.resolve([]),
    enabled: !!user?.id,
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => supabaseApi.createAddress({ ...data, userId: user?.id }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['addresses', user?.id] });
      setOpen(false);
      resetForm();
      toast({ title: 'Address added successfully' });
    },
    onError: () => {
      toast({ title: 'Failed to add address', variant: 'destructive' });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => supabaseApi.updateAddress(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['addresses', user?.id] });
      setOpen(false);
      resetForm();
      toast({ title: 'Address updated successfully' });
    },
    onError: () => {
      toast({ title: 'Failed to update address', variant: 'destructive' });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => supabaseApi.deleteAddress(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['addresses', user?.id] });
      toast({ title: 'Address deleted successfully' });
    },
    onError: () => {
      toast({ title: 'Failed to delete address', variant: 'destructive' });
    },
  });

  const resetForm = () => {
    setFormData({ label: '', full: '', isDefault: false });
    setEditingId(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.label.trim() || !formData.full.trim()) return;

    if (editingId) {
      updateMutation.mutate({ id: editingId, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const handleEdit = (address: Address) => {
    setEditingId(address.id);
    setFormData({
      label: address.label,
      full: address.full,
      isDefault: address.isDefault || false,
    });
    setOpen(true);
  };

  if (isLoading) {
    return <Loader2 className="w-5 h-5 animate-spin" />;
  }

  if (!user) {
    return (
      <div className="text-center py-6">
        <MapPin className="w-10 h-10 text-gray-300 mx-auto mb-3" />
        <p className="text-gray-600 mb-4">Sign in to save and manage your addresses</p>
        <Button 
          onClick={() => window.location.href = '/login?redirect=' + encodeURIComponent(window.location.pathname)}
          data-testid="button-login-address"
        >
          Sign In to Continue
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {addresses.map((address) => (
        <Card
          key={address.id}
          className="p-4 cursor-pointer hover:border-primary transition-colors"
          onClick={() => onSelectAddress?.(address)}
        >
          <div className="flex items-start justify-between">
            <div className="flex items-start gap-3 flex-1">
              <MapPin className="w-4 h-4 text-primary mt-0.5" />
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-medium">{address.label}</span>
                  {address.isDefault && (
                    <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded">Default</span>
                  )}
                </div>
                <p className="text-sm text-gray-500 mt-0.5">{address.full}</p>
              </div>
            </div>
            <div className="flex gap-1">
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={(e) => {
                  e.stopPropagation();
                  handleEdit(address);
                }}
              >
                <Edit className="w-4 h-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-red-600"
                onClick={(e) => {
                  e.stopPropagation();
                  deleteMutation.mutate(address.id);
                }}
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </Card>
      ))}

      <Dialog open={open} onOpenChange={(val) => { setOpen(val); if (!val) resetForm(); }}>
        <DialogTrigger asChild>
          <Button variant="outline" className="w-full" data-testid="button-add-address">
            <Plus className="w-4 h-4 mr-2" />
            Add New Address
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingId ? 'Edit Address' : 'Add New Address'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="label">Label *</Label>
              <Input
                id="label"
                value={formData.label}
                onChange={(e) => setFormData({ ...formData, label: e.target.value })}
                placeholder="Home, Office, etc."
                required
                data-testid="input-address-label"
              />
            </div>
            <div>
              <Label htmlFor="full">Full Address *</Label>
              <Input
                id="full"
                value={formData.full}
                onChange={(e) => setFormData({ ...formData, full: e.target.value })}
                placeholder="Street, City, State, Pincode"
                required
                data-testid="input-address-full"
              />
            </div>
            <div className="flex items-center gap-2">
              <Checkbox
                id="default"
                checked={formData.isDefault}
                onCheckedChange={(checked) => setFormData({ ...formData, isDefault: !!checked })}
                data-testid="checkbox-default"
              />
              <Label htmlFor="default" className="font-normal">Set as default address</Label>
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="flex-1"
                disabled={createMutation.isPending || updateMutation.isPending}
                data-testid="button-save-address"
              >
                {createMutation.isPending || updateMutation.isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <Check className="w-4 h-4 mr-2" />
                    {editingId ? 'Update' : 'Add'}
                  </>
                )}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}