import { useEffect, useRef, useState } from 'react';
import * as signalR from '@microsoft/signalr';

const HUB_URL = 'http://localhost:5191/hubs/seats'; // Booking Service's direct port (SignalR doesn't go through YARP easily for WebSockets in this simple setup)

interface SeatEvent {
  showtimeId: string;
  seatNumbers: string[];
}

export function useSeatHub(showtimeId: string | undefined) {
  const connectionRef = useRef<signalR.HubConnection | null>(null);
  const [lockedSeats, setLockedSeats] = useState<string[]>([]);
  const [bookedSeats, setBookedSeats] = useState<string[]>([]);

  useEffect(() => {
    if (!showtimeId) return;

    const connection = new signalR.HubConnectionBuilder()
      .withUrl(HUB_URL)
      .withAutomaticReconnect()
      .build();

    connectionRef.current = connection;

    connection.on('SeatsLocked', (data: SeatEvent) => {
      if (data.showtimeId === showtimeId) {
        setLockedSeats((prev) => [...new Set([...prev, ...data.seatNumbers])]);
      }
    });

    connection.on('SeatsReleased', (data: SeatEvent) => {
      if (data.showtimeId === showtimeId) {
        setLockedSeats((prev) => prev.filter((s) => !data.seatNumbers.includes(s)));
      }
    });

    connection.on('SeatsBooked', (data: SeatEvent) => {
      if (data.showtimeId === showtimeId) {
        setBookedSeats((prev) => [...new Set([...prev, ...data.seatNumbers])]);
        setLockedSeats((prev) => prev.filter((s) => !data.seatNumbers.includes(s)));
      }
    });

    connection.start()
      .then(() => connection.invoke('JoinShowtimeGroup', showtimeId))
      .catch((err) => console.error('SignalR connection error:', err));

    return () => {
      connection.invoke('LeaveShowtimeGroup', showtimeId).catch(() => {});
      connection.stop();
    };
  }, [showtimeId]);

  return { lockedSeats, bookedSeats };
}