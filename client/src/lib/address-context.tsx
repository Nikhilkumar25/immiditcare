import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { useAuth } from './auth-context';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabaseApi } from './supabase-api';
import type { Address } from '@shared/schema';

interface AddressContextType {
  addresses: Address[];
  selectedAddress: Address | null;
  setSelectedAddress: (address: Address | null) => void;
  refreshAddresses: () => Promise<void>;
  isLoading: boolean;
  isReady: boolean;
}

const AddressContext = createContext<AddressContextType>({
  addresses: [],
  selectedAddress: null,
  setSelectedAddress: () => {},
  refreshAddresses: async () => {},
  isLoading: true,
  isReady: false,
});

export function useAddress() {
  return useContext(AddressContext);
}

const SELECTED_ADDRESS_KEY = 'immidit_selected_address_id';

export function AddressProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [selectedAddress, setSelectedAddressState] = useState<Address | null>(null);
  const [isReady, setIsReady] = useState(false);

  // Fetch addresses when user is logged in
  const { data: addresses = [], isLoading } = useQuery({
    queryKey: ['addresses', user?.id],
    queryFn: () => user?.id ? supabaseApi.getUserAddresses(user.id) : Promise.resolve([]),
    enabled: !!user?.id,
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
  });

  // Initialize selected address from storage or default
  useEffect(() => {
    if (!user || isLoading) {
      setIsReady(false);
      return;
    }

    if (addresses.length === 0) {
      setSelectedAddressState(null);
      setIsReady(true);
      return;
    }

    // Try to restore from session storage
    const savedId = sessionStorage.getItem(SELECTED_ADDRESS_KEY);
    if (savedId) {
      const saved = addresses.find(a => a.id === savedId);
      if (saved) {
        setSelectedAddressState(saved);
        setIsReady(true);
        return;
      }
    }

    // Fall back to default address or first address
    const defaultAddr = addresses.find(a => a.isDefault) || addresses[0];
    setSelectedAddressState(defaultAddr);
    if (defaultAddr) {
      sessionStorage.setItem(SELECTED_ADDRESS_KEY, defaultAddr.id);
    }
    setIsReady(true);
  }, [addresses, user, isLoading]);

  const setSelectedAddress = (address: Address | null) => {
    setSelectedAddressState(address);
    if (address) {
      sessionStorage.setItem(SELECTED_ADDRESS_KEY, address.id);
    } else {
      sessionStorage.removeItem(SELECTED_ADDRESS_KEY);
    }
  };

  const refreshAddresses = async () => {
    await queryClient.invalidateQueries({ queryKey: ['addresses', user?.id] });
  };

  return (
    <AddressContext.Provider
      value={{
        addresses,
        selectedAddress,
        setSelectedAddress,
        refreshAddresses,
        isLoading,
        isReady,
      }}
    >
      {children}
    </AddressContext.Provider>
  );
}
