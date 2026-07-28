export interface SeatInfo {
  seatNumber: string;
  status: 'Available' | 'Locked' | 'Booked';
}

export interface SeatMapResponse {
  showtimeId: string;
  seats: SeatInfo[];
}

export interface LockSeatsResponse {
  success: boolean;
  message: string;
  lockedSeats: string[];
  lockExpiresAt: string | null;
}

export interface BookingResponse {
  id: string;
  showtimeId: string;
  status: string;
  totalAmount: number;
  seats: string[];
  createdAt: string;
}