import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Service, AddOn, TimeSlot, Address, Nurse } from './data';
import { useAddress } from './address-context';

interface BookingState {
  service: Service | null;
  selectedDate: Date | null;
  selectedSlot: TimeSlot | null;
  address: Address | null;
  addOns: AddOn[];
  prescriptionFile: File | null;
  assignedNurse: Nurse | null;
  needsConsultation: boolean;
  consultationType: 'pre-service' | 'during-service' | null;
  consultationPrice: number;
}

interface BookingContextType {
  state: BookingState;
  setService: (service: Service) => void;
  setDate: (date: Date) => void;
  setSlot: (slot: TimeSlot) => void;
  setAddress: (address: Address) => void;
  toggleAddOn: (addOn: AddOn) => void;
  setPrescription: (file: File | null) => void;
  setNeedsConsultation: (needs: boolean, type?: 'pre-service' | 'during-service', price?: number) => void;
  getTotalPrice: () => number;
  reset: () => void;
}

const initialState: BookingState = {
  service: null,
  selectedDate: null,
  selectedSlot: null,
  address: null,
  addOns: [],
  prescriptionFile: null,
  assignedNurse: null,
  needsConsultation: false,
  consultationType: null,
  consultationPrice: 0,
};

const BookingContext = createContext<BookingContextType | null>(null);

export function BookingProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<BookingState>(initialState);
  const { selectedAddress } = useAddress();

  // Sync booking address with global selected address
  useEffect(() => {
    if (selectedAddress && !state.address) {
      setState(prev => ({ ...prev, address: selectedAddress as any }));
    }
  }, [selectedAddress, state.address]);

  const setService = (service: Service) => {
    setState(prev => ({
      ...prev,
      service,
      addOns: [],
      needsConsultation: false,
      consultationType: null,
      consultationPrice: 0
    }));
  };

  const setDate = (date: Date) => {
    setState(prev => ({ ...prev, selectedDate: date, selectedSlot: null }));
  };

  const setSlot = (slot: TimeSlot) => {
    setState(prev => ({ ...prev, selectedSlot: slot }));
  };

  const setAddress = (address: Address) => {
    setState(prev => ({ ...prev, address }));
  };

  const toggleAddOn = (addOn: AddOn) => {
    setState(prev => {
      const exists = prev.addOns.find(a => a.id === addOn.id);
      if (exists) {
        return { ...prev, addOns: prev.addOns.filter(a => a.id !== addOn.id) };
      }
      return { ...prev, addOns: [...prev.addOns, addOn] };
    });
  };

  const setPrescription = (file: File | null) => {
    setState(prev => ({ ...prev, prescriptionFile: file, needsConsultation: false }));
  };

  const setNeedsConsultation = (needs: boolean, type: 'pre-service' | 'during-service' | null = 'pre-service', price: number = 299) => {
    setState(prev => ({
      ...prev,
      needsConsultation: needs,
      consultationType: needs ? type : null,
      consultationPrice: needs ? price : 0,
      prescriptionFile: needs ? null : prev.prescriptionFile
    }));
  };

  const getTotalPrice = () => {
    if (!state.service) return 0;
    let total = state.service.basePrice;
    state.addOns.forEach(addOn => {
      total += addOn.price;
    });
    if (state.needsConsultation) {
      total += state.consultationPrice;
    }
    if (state.selectedSlot?.surge) {
      total = Math.round(total * state.selectedSlot.surge);
    }
    return total;
  };

  const reset = () => {
    setState({
      ...initialState,
      address: selectedAddress as any, // Keep selected address on reset
    });
  };

  return (
    <BookingContext.Provider value={{
      state,
      setService,
      setDate,
      setSlot,
      setAddress,
      toggleAddOn,
      setPrescription,
      setNeedsConsultation,
      getTotalPrice,
      reset,
    }}>
      {children}
    </BookingContext.Provider>
  );
}

export function useBooking() {
  const context = useContext(BookingContext);
  if (!context) {
    throw new Error('useBooking must be used within a BookingProvider');
  }
  return context;
}