export interface Service {
  id: string;
  name: string;
  category: string;
  price: number;
  duration: number;
  image: string;
  active: boolean;
}

export interface BookingHistoryEntry {
  status: string;
  at: string;
  reason?: string;
}

export interface Booking {
  id: string;
  customerName: string;
  phone: string;
  serviceIds: string[];
  date: string;
  startTime: string;
  durationMin: number;
  total: number;
  status: string;
  note?: string;
  rejectionReason?: string;
  history?: BookingHistoryEntry[];
}

export interface Customer {
  phone: string;
  name: string;
}

export interface Schedule {
  workingHours: {
    start: string;
    end: string;
  };
  slotLength: number;
  break: {
    start: string;
    end: string;
  };
  holidays: string[];
}

export interface SelectedSlot {
  date: string;
  slot: string;
}

export interface ServiceForm {
  id: string;
  name: string;
  category: string;
  price: number | string;
  duration: number | string;
  image: string;
  active: boolean;
}

export interface Notification {
  id: string;
  message: string;
  bookingId: string;
  phone: string;
  dedupeKey: string;
  at: string;
  read: boolean;
}
