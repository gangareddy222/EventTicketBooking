import { apiClient } from './client';
import type { Event, Venue, Showtime } from '../types/catalog';

export const getEvents = async (): Promise<Event[]> => {
  const response = await apiClient.get<Event[]>('/api/events');
  return response.data;
};

export const getEventById = async (id: string): Promise<Event> => {
  const response = await apiClient.get<Event>(`/api/events/${id}`);
  return response.data;
};

export const getShowtimesByEvent = async (eventId: string): Promise<Showtime[]> => {
  const response = await apiClient.get<Showtime[]>(`/api/showtimes/event/${eventId}`);
  return response.data;
};

export const createEvent = async (data: {
  title: string;
  description: string;
  category: string;
  imageUrl: string | null;
}): Promise<Event> => {
  const response = await apiClient.post<Event>('/api/events', data);
  return response.data;
};

export const updateEvent = async (id: string, data: {
  title: string;
  description: string;
  category: string;
  imageUrl: string | null;
}): Promise<Event> => {
  const response = await apiClient.put<Event>(`/api/events/${id}`, data);
  return response.data;
};

export const getVenues = async (): Promise<Venue[]> => {
  const response = await apiClient.get<Venue[]>('/api/venues');
  return response.data;
};

export const createVenue = async (data: {
  name: string;
  city: string;
  address: string;
  totalSeats: number;
}): Promise<Venue> => {
  const response = await apiClient.post<Venue>('/api/venues', data);
  return response.data;
};

export const createShowtime = async (data: {
  eventId: string;
  venueId: string;
  startTime: string;
  price: number;
}): Promise<Showtime> => {
  const response = await apiClient.post<Showtime>('/api/showtimes', data);
  return response.data;
};