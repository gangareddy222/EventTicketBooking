export interface Event {
  id: string;
  title: string;
  description: string;
  category: string;
  imageUrl: string | null;
  createdAt: string;
}

export interface Venue {
  id: string;
  name: string;
  city: string;
  address: string;
  totalSeats: number;
}

export interface Showtime {
  id: string;
  eventId: string;
  eventTitle: string;
  venueId: string;
  venueName: string;
  startTime: string;
  price: number;
}