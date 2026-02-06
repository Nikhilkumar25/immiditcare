import { useState, lazy, Suspense } from 'react';
import { MapPin, Plus, Edit, Trash2, Check, Loader2, Map as MapIcon, FormInput } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { useAuth } from '@/lib/auth-context';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabaseApi } from '@/lib/supabase-api';
import { toast } from '@/hooks/use-toast';
import type { Address } from '@shared/schema';

// Lazy load map component to avoid SSR issues with Mapbox
const MapAddressPicker = lazy(() =>
  import('./MapAddressPicker').then(module => ({ default: module.MapAddressPicker }))
);

export function AddressManager({ onSelectAddress }: { onSelectAddress?: (address: Address) => void }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [inputMode, setInputMode] = useState<'manual' | 'map'>('map');
  const [formData, setFormData] = useState({
    label: '',
    full: '',
    houseNumber: '',
    floorNumber: '',
    landmark: '',
    city: '',
    state: '',
    pincode: '',
    latitude: null as string | null,
    longitude: null as string | null,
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
    setFormData({
      label: '',
      full: '',
      houseNumber: '',
      floorNumber: '',
      landmark: '',
      city: '',
      state: '',
      pincode: '',
      latitude: null,
      longitude: null,
      isDefault: false
    });
    setEditingId(null);
    setInputMode('map');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.label.trim() || !formData.full.trim()) return;

    const dataToSubmit = {
      label: formData.label,
      full: formData.full,
      houseNumber: formData.houseNumber,
      floorNumber: formData.floorNumber,
      landmark: formData.landmark,
      city: formData.city,
      state: formData.state,
      pincode: formData.pincode,
      latitude: formData.latitude,
      longitude: formData.longitude,
      isDefault: formData.isDefault,
    };

    if (editingId) {
      updateMutation.mutate({ id: editingId, data: dataToSubmit });
    } else {
      createMutation.mutate(dataToSubmit);
    }
  };

  const handleEdit = (address: Address) => {
    setEditingId(address.id);
    setFormData({
      label: address.label,
      full: address.full,
      houseNumber: address.houseNumber || '',
      floorNumber: address.floorNumber || '',
      landmark: address.landmark || '',
      city: address.city || '',
      state: address.state || '',
      pincode: address.pincode || '',
      latitude: address.latitude,
      longitude: address.longitude,
      isDefault: address.isDefault || false,
    });
    setInputMode('manual');
    setOpen(true);
  };

  const handleMapLocationSelect = (location: {
    lat: number;
    lng: number;
    address: string;
    city: string;
    state: string;
    pincode: string;
  }) => {
    setFormData({
      ...formData,
      full: location.address,
      city: location.city,
      state: location.state,
      pincode: location.pincode,
      latitude: location.lat.toString(),
      longitude: location.lng.toString(),
    });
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
          className={`p-4 cursor-pointer transition-colors ${!address.isServiceable
            ? 'opacity-70 bg-gray-50 cursor-not-allowed border-dashed'
            : 'hover:border-primary'
            }`}
          onClick={() => {
            if (address.isServiceable) {
              onSelectAddress?.(address);
            } else {
              // Handled by the Notify Me button inside the card or the general toast
              toast({
                title: "Outside Service Zone",
                description: "We are expanding rapidly and will be in your area soon.",
              });
            }
          }}
        >
          <div className="flex items-start justify-between">
            <div className="flex items-start gap-3 flex-1">
              <MapPin className={`w-4 h-4 mt-0.5 ${!address.isServiceable ? 'text-gray-400' : 'text-primary'}`} />
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className={`font-medium ${!address.isServiceable ? 'text-gray-500' : ''}`}>{address.label}</span>
                  {address.isDefault && (
                    <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded">Default</span>
                  )}
                  {!address.isServiceable && (
                    <span className="text-xs bg-red-100 text-red-600 px-2 py-0.5 rounded font-medium flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      Out of Service Zone
                    </span>
                  )}
                </div>
                {(address.houseNumber || address.floorNumber) && (
                  <p className="text-sm text-gray-700 mt-0.5">
                    {[address.houseNumber, address.floorNumber ? `Floor ${address.floorNumber}` : ''].filter(Boolean).join(', ')}
                  </p>
                )}
                <p className="text-sm text-gray-500 mt-0.5">{address.full}</p>
                {address.landmark && (
                  <p className="text-xs text-gray-400 mt-0.5">Near: {address.landmark}</p>
                )}
                {!address.isServiceable && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-3 text-xs border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (user?.id) {
                        supabaseApi.createServiceInterest({
                          userId: user.id,
                          addressId: address.id
                        }).then(() => {
                          toast({
                            title: "Interest Noted!",
                            description: "We'll notify you as soon as we launch in your area.",
                          });
                        }).catch((err: any) => {
                          toast({
                            title: "Error",
                            description: "Failed to record interest. Please try again.",
                            variant: "destructive"
                          });
                        });
                      }
                    }}
                  >
                    Notify Me
                  </Button>
                )}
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
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingId ? 'Edit Address' : 'Add New Address'}</DialogTitle>
          </DialogHeader>

          {!editingId && (
            <Tabs value={inputMode} onValueChange={(val) => setInputMode(val as 'manual' | 'map')} className="w-full">
              <TabsList className="grid w-full grid-cols-2 mb-4">
                <TabsTrigger value="map" data-testid="tab-map-entry">
                  <MapIcon className="w-4 h-4 mr-2" />
                  Add via Map
                </TabsTrigger>
                <TabsTrigger value="manual" data-testid="tab-manual-entry">
                  <FormInput className="w-4 h-4 mr-2" />
                  Manual Entry
                </TabsTrigger>
              </TabsList>

              <TabsContent value="map" className="mt-0">
                <Suspense fallback={
                  <div className="flex items-center justify-center h-96">
                    <Loader2 className="w-8 h-8 animate-spin text-primary" />
                  </div>
                }>
                  <MapAddressPicker
                    onLocationSelect={handleMapLocationSelect}
                    initialLat={formData.latitude ? parseFloat(formData.latitude) : undefined}
                    initialLng={formData.longitude ? parseFloat(formData.longitude) : undefined}
                  />
                </Suspense>
              </TabsContent>

              <TabsContent value="manual" className="mt-0">
                <p className="text-sm text-gray-500 mb-4">Enter your address details manually below.</p>
              </TabsContent>
            </Tabs>
          )}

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
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="houseNumber">House/Flat No.</Label>
                <Input
                  id="houseNumber"
                  value={formData.houseNumber}
                  onChange={(e) => setFormData({ ...formData, houseNumber: e.target.value })}
                  placeholder="e.g., A-101"
                  data-testid="input-address-house"
                />
              </div>
              <div>
                <Label htmlFor="floorNumber">Floor</Label>
                <Input
                  id="floorNumber"
                  value={formData.floorNumber}
                  onChange={(e) => setFormData({ ...formData, floorNumber: e.target.value })}
                  placeholder="e.g., 2nd Floor"
                  data-testid="input-address-floor"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="landmark">Nearby Landmark</Label>
              <Input
                id="landmark"
                value={formData.landmark}
                onChange={(e) => setFormData({ ...formData, landmark: e.target.value })}
                placeholder="e.g., Near City Mall"
                data-testid="input-address-landmark"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="city">City</Label>
                <Input
                  id="city"
                  value={formData.city}
                  onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                  placeholder="City"
                  data-testid="input-address-city"
                />
              </div>
              <div>
                <Label htmlFor="state">State</Label>
                <Input
                  id="state"
                  value={formData.state}
                  onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                  placeholder="State"
                  data-testid="input-address-state"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="pincode">Pincode</Label>
              <Input
                id="pincode"
                value={formData.pincode}
                onChange={(e) => setFormData({ ...formData, pincode: e.target.value })}
                placeholder="Pincode"
                data-testid="input-address-pincode"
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