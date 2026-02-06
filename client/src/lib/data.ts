export interface Service {
  id: string;
  name: string;
  description: string;
  basePrice: number;
  duration: string;
  icon: string;
  category: string;
  prescriptionRequired: boolean;
  popular?: boolean;
  active?: boolean;
  addOns?: AddOn[];
}

export interface AddOn {
  id: string;
  name: string;
  price: number;
}

export interface TimeSlot {
  id: string;
  time: string;
  available: boolean;
  surge?: number;
}

export interface Nurse {
  id: string;
  name: string;
  photo: string;
  rating: number;
  reviews: number;
  experience: string;
  specializations: string[];
  verified: boolean;
  backgroundChecked: boolean;
}

export interface Booking {
  id: string;
  service: Service;
  nurse?: Nurse;
  date: string;
  time: string;
  address: Address;
  status: 'pending' | 'confirmed' | 'in-progress' | 'completed' | 'cancelled';
  totalPrice: number;
  addOns: AddOn[];
  prescriptionUrl?: string;
}

export interface Address {
  id: string;
  label: string;
  full: string;
  landmark?: string;
  latitude?: string;
  longitude?: string;
  isServiceable?: boolean;
}

export const services: Service[] = [
  {
    id: 'nurse-visit',
    name: 'General Nurse Visit',
    description: 'Comprehensive health checkup at home by certified nurses',
    basePrice: 499,
    duration: '45-60 min',
    icon: 'stethoscope',
    category: 'checkup',
    prescriptionRequired: false,
    popular: true,
    addOns: [
      { id: 'bp-check', name: 'BP & Sugar Check', price: 99 },
      { id: 'vitals', name: 'Full Vitals Report', price: 199 },
    ]
  },
  {
    id: 'iv-therapy',
    name: 'IV Injection & Drip',
    description: 'IV cannulation, glucose/saline drip administration',
    basePrice: 599,
    duration: '30-90 min',
    icon: 'droplet',
    category: 'injection',
    prescriptionRequired: true,
    addOns: [
      { id: 'saline-500', name: 'Saline 500ml', price: 150 },
      { id: 'glucose-500', name: 'Glucose 500ml', price: 180 },
    ]
  },
  {
    id: 'wound-care',
    name: 'Wound Dressing',
    description: 'Professional wound cleaning and sterile dressing',
    basePrice: 399,
    duration: '20-40 min',
    icon: 'bandage',
    category: 'care',
    prescriptionRequired: false,
    popular: true,
    addOns: [
      { id: 'dressing-kit', name: 'Premium Dressing Kit', price: 249 },
      { id: 'antiseptic', name: 'Medical Antiseptic', price: 99 },
    ]
  },
  {
    id: 'injection',
    name: 'IM/SC Injection',
    description: 'Intramuscular or subcutaneous injections',
    basePrice: 299,
    duration: '15-20 min',
    icon: 'syringe',
    category: 'injection',
    prescriptionRequired: true,
  },
  {
    id: 'rabies-vaccine',
    name: 'Rabies Vaccination',
    description: 'Post-exposure rabies vaccination series',
    basePrice: 799,
    duration: '20-30 min',
    icon: 'shield',
    category: 'vaccine',
    prescriptionRequired: true,
  },
  {
    id: 'tetanus-vaccine',
    name: 'Tetanus Injection',
    description: 'Tetanus toxoid vaccination',
    basePrice: 449,
    duration: '15-20 min',
    icon: 'shield-check',
    category: 'vaccine',
    prescriptionRequired: true,
  },
  {
    id: 'catheter-care',
    name: 'Catheter Care',
    description: 'Urinary catheter insertion and care',
    basePrice: 699,
    duration: '30-45 min',
    icon: 'activity',
    category: 'care',
    prescriptionRequired: true,
  },
  {
    id: 'elderly-care',
    name: 'Elderly Care Visit',
    description: 'Specialized care for elderly patients',
    basePrice: 599,
    duration: '60-90 min',
    icon: 'heart',
    category: 'checkup',
    prescriptionRequired: false,
  },
];

export const nurses: Nurse[] = [
  {
    id: 'nurse-1',
    name: 'Priya Sharma',
    photo: '',
    rating: 4.9,
    reviews: 234,
    experience: '8 years',
    specializations: ['IV Therapy', 'Wound Care', 'Elderly Care'],
    verified: true,
    backgroundChecked: true,
  },
  {
    id: 'nurse-2',
    name: 'Anjali Patel',
    photo: '',
    rating: 4.8,
    reviews: 189,
    experience: '6 years',
    specializations: ['Vaccinations', 'Injections', 'General Care'],
    verified: true,
    backgroundChecked: true,
  },
  {
    id: 'nurse-3',
    name: 'Sunita Reddy',
    photo: '',
    rating: 4.7,
    reviews: 156,
    experience: '5 years',
    specializations: ['Home ICU', 'Catheter Care', 'IV Therapy'],
    verified: true,
    backgroundChecked: true,
  },
];

export const savedAddresses: Address[] = [
  {
    id: 'addr-1',
    label: 'Home',
    full: '42, Maple Street, Koramangala, Bangalore - 560034',
    landmark: 'Near Jyoti Nivas College',
    latitude: '12.9352',
    longitude: '77.6245',
  },
  {
    id: 'addr-2',
    label: 'Office',
    full: '5th Floor, Tech Park, Whitefield, Bangalore - 560066',
    landmark: 'ITPL Main Road',
    latitude: '12.9698',
    longitude: '77.7500',
  },
];

export const generateTimeSlots = (date: Date): TimeSlot[] => {
  const slots: TimeSlot[] = [];
  const now = new Date();
  const isToday = date.toDateString() === now.toDateString();
  const currentHour = now.getHours();

  for (let hour = 7; hour <= 20; hour++) {
    const isAvailable = !isToday || hour > currentHour + 1;
    const isPeakHour = (hour >= 9 && hour <= 11) || (hour >= 17 && hour <= 19);

    slots.push({
      id: `slot-${hour}`,
      time: `${hour.toString().padStart(2, '0')}:00`,
      available: isAvailable && Math.random() > 0.2,
      surge: isPeakHour ? 1.2 : undefined,
    });

    if (hour < 20) {
      slots.push({
        id: `slot-${hour}-30`,
        time: `${hour.toString().padStart(2, '0')}:30`,
        available: isAvailable && Math.random() > 0.3,
        surge: isPeakHour ? 1.15 : undefined,
      });
    }
  }

  return slots;
};

export const mockBookings: Booking[] = [
  {
    id: 'booking-1',
    service: services[0],
    nurse: nurses[0],
    date: '2026-01-10',
    time: '10:00',
    address: savedAddresses[0],
    status: 'confirmed',
    totalPrice: 598,
    addOns: [services[0].addOns![0]],
  },
  {
    id: 'booking-2',
    service: services[2],
    nurse: nurses[1],
    date: '2026-01-08',
    time: '14:30',
    address: savedAddresses[0],
    status: 'completed',
    totalPrice: 399,
    addOns: [],
  },
];