import { apiClient } from './client';
import type { SeatMapResponse, LockSeatsResponse, BookingResponse } from '../types/booking';

export const getSeatMap = async (showtimeId: string): Promise<SeatMapResponse> => {
  const response = await apiClient.get<SeatMapResponse>(`/api/bookings/seatmap/${showtimeId}`);
  return response.data;
};

export const lockSeats = async (showtimeId: string, seatNumbers: string[]): Promise<LockSeatsResponse> => {
  const response = await apiClient.post<LockSeatsResponse>('/api/bookings/lock-seats', {
    showtimeId,
    seatNumbers,
  });
  return response.data;
};

export const createBooking = async (
  showtimeId: string,
  seatNumbers: string[],
  totalAmount: number
): Promise<BookingResponse> => {
  const response = await apiClient.post<BookingResponse>('/api/bookings', {
    showtimeId,
    seatNumbers,
    totalAmount,
  });
  return response.data;
};

export const getBookingHistory = async (): Promise<BookingResponse[]> => {
  const response = await apiClient.get<BookingResponse[]>('/api/bookings/history');
  return response.data;
};

export const payForBooking = async (bookingId: string): Promise<{ message: string }> => {
  const response = await apiClient.post<{ message: string }>(`/api/bookings/${bookingId}/pay`);
  return response.data;
};