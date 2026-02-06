import { useEffect, useState } from 'react';
import { useLocation } from 'wouter';
import { useAuth } from '@/lib/auth-context';
import { useAddress } from '@/lib/address-context';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './ui/dialog';
import { AddressManager } from './AddressManager';
import { MapPin } from 'lucide-react';

interface AddressGuardProps {
  children: React.ReactNode;
}

export function AddressGuard({ children }: AddressGuardProps) {
  const { user } = useAuth();
  const { addresses, selectedAddress, isReady } = useAddress();
  const [location] = useLocation();
  const [showAddressPrompt, setShowAddressPrompt] = useState(false);

  useEffect(() => {
    if (!user || !isReady) return;

    // Check if user is on a booking flow page
    const isBookingFlow = location.startsWith('/book/') || location === '/instant-care';

    // Enforcement: Must have at least one serviceable address and selected address must be serviceable
    const hasServiceableAddress = addresses.some(a => a.isServiceable);
    const currentAddressNotServiceable = selectedAddress && !selectedAddress.isServiceable;

    if (isBookingFlow && (addresses.length === 0 || !hasServiceableAddress || currentAddressNotServiceable)) {
      setShowAddressPrompt(true);
    } else {
      setShowAddressPrompt(false);
    }
  }, [user, isReady, addresses, selectedAddress, location]);

  if (!user || !isReady) {
    return <>{children}</>;
  }

  return (
    <>
      {children}

      <Dialog open={showAddressPrompt} onOpenChange={setShowAddressPrompt}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                <MapPin className="w-6 h-6 text-primary" />
              </div>
              <div>
                <DialogTitle>Service Location Required</DialogTitle>
                <DialogDescription>
                  Please select or add an address within our active service zones to continue
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
          <AddressManager />
        </DialogContent>
      </Dialog>
    </>
  );
}
