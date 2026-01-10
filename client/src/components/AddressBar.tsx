import { useState } from 'react';
import { MapPin, ChevronDown } from 'lucide-react';
import { Button } from './ui/button';
import { useAddress } from '@/lib/address-context';
import { AddressSelectorModal } from './AddressSelectorModal';

export function AddressBar() {
  const { selectedAddress, addresses, isLoading } = useAddress();
  const [showModal, setShowModal] = useState(false);

  if (isLoading) {
    return (
      <div className="bg-white border-b border-gray-200 px-4 py-2">
        <div className="max-w-7xl mx-auto flex items-center gap-2">
          <MapPin className="w-4 h-4 text-gray-400 animate-pulse" />
          <span className="text-sm text-gray-400">Loading addresses...</span>
        </div>
      </div>
    );
  }

  if (addresses.length === 0) {
    return null; // Don't show address bar if no addresses
  }

  return (
    <>
      <div className="bg-white border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 py-2">
          <Button
            variant="ghost"
            className="flex items-center gap-2 hover:bg-gray-50 w-full justify-start p-2 h-auto"
            onClick={() => setShowModal(true)}
            data-testid="button-address-selector"
          >
            <MapPin className="w-4 h-4 text-primary flex-shrink-0" />
            <div className="flex-1 text-left overflow-hidden">
              <div className="flex items-center gap-1">
                <span className="text-sm font-semibold text-gray-900 truncate">
                  {selectedAddress?.label || 'Select Address'}
                </span>
                <ChevronDown className="w-4 h-4 text-gray-500 flex-shrink-0" />
              </div>
              {selectedAddress && (
                <p className="text-xs text-gray-500 truncate" data-testid="text-selected-address">
                  {selectedAddress.full}
                </p>
              )}
            </div>
          </Button>
        </div>
      </div>

      <AddressSelectorModal open={showModal} onOpenChange={setShowModal} />
    </>
  );
}
