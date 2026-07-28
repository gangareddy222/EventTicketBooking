import { Link, useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getBookingHistory } from '../api/booking';

const statusColor: Record<string, string> = {
  Pending: 'bg-yellow-500/20 text-yellow-400',
  Confirmed: 'bg-teal/20 text-teal',
  Cancelled: 'bg-coral/20 text-coral',
  Expired: 'bg-muted/20 text-muted',
};

export default function Bookings() {
  const location = useLocation();
  const newBookingId = (location.state as { newBookingId?: string })?.newBookingId;

  const { data: bookings, isLoading, refetch } = useQuery({
    queryKey: ['bookings'],
    queryFn: getBookingHistory,
    refetchInterval: newBookingId ? 3000 : false,
  });

  return (
    <div className="min-h-screen bg-bg-deep">
      <nav className="bg-surface border-b border-surface-light px-8 py-4">
        <Link to="/events" className="text-coral hover:underline text-sm">← Back to Events</Link>
      </nav>

      <div className="max-w-3xl mx-auto p-8">
        <h1 className="font-display text-3xl text-cream mb-6 tracking-wide">My Bookings</h1>

        {newBookingId && (
          <div className="bg-surface border border-teal/30 text-teal p-4 rounded-lg mb-6 text-sm">
            Your booking is being processed — payment usually completes within a few seconds.
            <button onClick={() => refetch()} className="ml-2 underline font-medium">Refresh</button>
          </div>
        )}

        {isLoading && <p className="text-muted">Loading...</p>}

        <div className="space-y-4">
          {bookings?.map((booking) => (
            <div key={booking.id} className="ticket-stub p-5">
              <div className="flex justify-between items-start mb-2">
                <span className={`text-xs font-bold px-2 py-1 rounded uppercase tracking-wide ${statusColor[booking.status] || 'bg-muted/20 text-muted'}`}>
                  {booking.status}
                </span>
                <span className="text-muted text-xs font-mono">
                  {new Date(booking.createdAt).toLocaleString()}
                </span>
              </div>
              <div className="ticket-perforation pt-3 mt-2">
                <p className="font-mono text-cream">Seats: {booking.seats.join(', ')}</p>
                <p className="text-muted text-sm mt-1 font-mono">Total: ₹{booking.totalAmount}</p>
              </div>
            </div>
          ))}
        </div>

        {bookings?.length === 0 && (
          <p className="text-muted text-center mt-12">No bookings yet.</p>
        )}
      </div>
    </div>
  );
}