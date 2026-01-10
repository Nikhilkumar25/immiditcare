import { useState } from 'react';
import { MapPin, Plus, Check } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { useAddress } from '@/lib/address-context';
import { AddressManager } from './AddressManager';

interface AddressSelectorModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AddressSelectorModal({ open, onOpenChange }: AddressSelectorModalProps) {
  const { addresses, selectedAddress, setSelectedAddress } = useAddress();
  const [showAddAddress, setShowAddAddress] = useState(false);

  const handleSelectAddress = (address: typeof addresses[0]) => {
    setSelectedAddress(address);
    onOpenChange(false);
  };

  if (showAddAddress) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex items-center justify-between">
              <DialogTitle>Manage Addresses</DialogTitle>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowAddAddress(false)}
                data-testid="button-back-to-addresses"
              >
                Back
              </Button>
            </div>
          </DialogHeader>
          <AddressManager />
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Select Delivery Address</DialogTitle>
        </DialogHeader>

        <div className="space-y-3 py-4">
          {addresses.map((address) => (
            <Card
              key={address.id}
              className={`p-4 cursor-pointer transition-all hover:border-primary ${
                selectedAddress?.id === address.id ? 'border-primary bg-primary/5' : ''
              }`}
              onClick={() => handleSelectAddress(address)}
              data-testid={`address-option-${address.id}`}
            >
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-semibold text-gray-900">{address.label}</h3>
                    {address.isDefault && (
                      <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded">
                        Default
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-gray-600">{address.full}</p>
                </div>
                {selectedAddress?.id === address.id && (
                  <Check className="w-5 h-5 text-primary flex-shrink-0" data-testid="icon-selected" />
                )}
              </div>
            </Card>
          ))}

          <Button
            variant="outline"
            className="w-full"
            onClick={() => setShowAddAddress(true)}
            data-testid="button-add-new-address"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add New Address
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
