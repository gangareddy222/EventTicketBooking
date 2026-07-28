import { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { getSeatMap, lockSeats, createBooking } from '../api/booking';
import { useSeatHub } from '../hooks/useSeatHub';

const SEAT_PRICE = 250;

export default function SeatMap() {
  const { showtimeId } = useParams<{ showtimeId: string }>();
  const navigate = useNavigate();
  const [selectedSeats, setSelectedSeats] = useState<string[]>([]);
  const [error, setError] = useState('');

  const { data: seatMap, isLoading } = useQuery({
    queryKey: ['seatmap', showtimeId],
    queryFn: () => getSeatMap(showtimeId!),
    enabled: !!showtimeId,
  });

  const { lockedSeats: liveLockedSeats, bookedSeats: liveBookedSeats } = useSeatHub(showtimeId);

  const lockMutation = useMutation({
    mutationFn: () => lockSeats(showtimeId!, selectedSeats),
    onSuccess: async (data) => {
      if (!data.success) {
        setError(data.message);
        setSelectedSeats((prev) => prev.filter((s) => !data.lockedSeats.includes(s)));
        return;
      }
      try {
        const booking = await createBooking(showtimeId!, selectedSeats, selectedSeats.length * SEAT_PRICE);
        navigate(`/checkout/${booking.id}`, {
          state: { seats: selectedSeats, totalAmount: booking.totalAmount },
        });
      } catch (err: any) {
        setError(err.response?.data?.message || 'Booking failed.');
      }
    },
    onError: () => setError('Failed to lock seats. Please try again.'),
  });

  const toggleSeat = (seatNumber: string, status: string) => {
    if (status === 'Locked' || status === 'Booked') return;
    if (status === 'YourHold') {
      setError('You already have a pending booking for this seat. Check "My Bookings" to complete payment.');
      return;
    }
    setError('');
    setSelectedSeats((prev) =>
      prev.includes(seatNumber) ? prev.filter((s) => s !== seatNumber) : [...prev, seatNumber]
    );
  };

  const getSeatStatus = (seat: { seatNumber: string; status: string }): string => {
    if (liveBookedSeats.includes(seat.seatNumber)) return 'Booked';
    if (seat.status === 'Booked') return 'Booked';
    if (seat.status === 'YourHold') return 'YourHold';
    if (selectedSeats.includes(seat.seatNumber)) return 'Selected';
    if (liveLockedSeats.includes(seat.seatNumber) || seat.status === 'Locked') return 'Locked';
    return 'Available';
  };

const seatColor: Record<string, string> = {
  Available: 'bg-surface-light border-surface-light hover:border-coral text-cream cursor-pointer',
  Selected: 'bg-[#D4D4D8] border-[#D4D4D8] text-bg-deep/50 cursor-not-allowed line-through',
  YourHold: 'bg-teal border-teal text-bg-deep font-bold cursor-pointer',
  Locked: 'bg-surface border-muted/30 text-muted/50 cursor-not-allowed',
  Booked: 'bg-coral border-coral text-bg-deep font-bold cursor-pointer',
};

  if (isLoading) return <p className="p-8 text-muted bg-bg-deep min-h-screen">Loading seat map...</p>;

  const rows = Array.from(new Set(seatMap?.seats.map((s) => s.seatNumber[0]) ?? []));

  return (
    <div className="min-h-screen bg-bg-deep">
      <nav className="bg-surface border-b border-surface-light px-8 py-4">
        <Link to="/events" className="text-coral hover:underline text-sm">← Back to Events</Link>
      </nav>

      <div className="max-w-3xl mx-auto p-8">
        <h1 className="font-display text-3xl text-cream mb-1 tracking-wide">Select Your Seats</h1>
        <p className="text-muted mb-6 font-mono">₹{SEAT_PRICE} per seat</p>

        {/* Screen indicator */}
        <div className="mb-8 text-center">
          <div className="h-1.5 bg-gradient-to-r from-transparent via-coral to-transparent rounded-full mb-2 mx-auto w-3/4 opacity-60"></div>
          <p className="text-muted text-xs uppercase tracking-widest">Screen</p>
        </div>

        <div className="flex gap-4 mb-6 text-xs flex-wrap">
          <div className="flex items-center gap-1.5"><div className="w-4 h-4 bg-surface-light rounded"></div> <span className="text-muted">Available</span></div>
          <div className="flex items-center gap-1.5"><div className="w-4 h-4 bg-coral rounded"></div> <span className="text-muted">Selected</span></div>
          <div className="flex items-center gap-1.5"><div className="w-4 h-4 bg-teal rounded"></div> <span className="text-muted">Your Pending Hold</span></div>
          <div className="flex items-center gap-1.5"><div className="w-4 h-4 bg-surface border border-muted/30 rounded"></div> <span className="text-muted">Locked</span></div>
          <div className="flex items-center gap-1.5"><div className="w-4 h-4 bg-[#4A4560] rounded"></div> <span className="text-muted">Booked</span></div>
        </div>

        <div className="bg-surface rounded-lg p-6 mb-6">
          {rows.map((row) => (
            <div key={row} className="flex items-center gap-2 mb-2">
              <span className="w-6 text-sm font-mono font-semibold text-muted">{row}</span>
              <div className="flex gap-2 flex-wrap">
                {seatMap?.seats
                  .filter((s) => s.seatNumber[0] === row)
                  .map((seat) => {
                    const status = getSeatStatus(seat);
                    return (
                      <button
                        key={seat.seatNumber}
                        onClick={() => toggleSeat(seat.seatNumber, status)}
                        disabled={status === 'Locked' || status === 'Booked'}
                        className={`w-9 h-9 text-xs border rounded flex items-center justify-center font-mono font-medium transition-all ${seatColor[status]}`}
                      >
                        {seat.seatNumber.slice(1)}
                      </button>
                    );
                  })}
              </div>
            </div>
          ))}
        </div>

        {error && <div className="bg-coral/10 border border-coral text-coral p-3 rounded mb-4 text-sm">{error}</div>}

        <div className="bg-surface rounded-lg p-4 flex justify-between items-center">
          <div>
            <p className="text-sm text-muted font-mono">Selected: {selectedSeats.join(', ') || 'None'}</p>
            <p className="font-display text-2xl text-cream tracking-wide">Total: ₹{selectedSeats.length * SEAT_PRICE}</p>
          </div>
          <button
            onClick={() => lockMutation.mutate()}
            disabled={selectedSeats.length === 0 || lockMutation.isPending}
            className="bg-coral text-bg-deep font-bold px-6 py-2.5 rounded-md hover:brightness-110 disabled:opacity-50 transition-all tracking-wide"
          >
            {lockMutation.isPending ? 'PROCESSING...' : 'BOOK NOW'}
          </button>
        </div>
      </div>
    </div>
  );
}