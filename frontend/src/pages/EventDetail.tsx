import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getEventById, getShowtimesByEvent } from '../api/catalog';

export default function EventDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { data: event } = useQuery({
    queryKey: ['event', id],
    queryFn: () => getEventById(id!),
    enabled: !!id,
  });

  const { data: showtimes, isLoading } = useQuery({
    queryKey: ['showtimes', id],
    queryFn: () => getShowtimesByEvent(id!),
    enabled: !!id,
  });

  return (
    <div className="min-h-screen bg-bg-deep">
      <nav className="bg-surface border-b border-surface-light px-8 py-4">
        <Link to="/events" className="text-coral hover:underline text-sm">← Back to Events</Link>
      </nav>

      <div className="max-w-4xl mx-auto p-8">
        {event && (
          <div className="bg-surface rounded-lg p-6 mb-8">
            <span className="text-teal text-xs font-bold uppercase tracking-wide">{event.category}</span>
            <h1 className="font-display text-4xl text-cream mt-2 tracking-wide">{event.title}</h1>
            <p className="text-muted mt-3">{event.description}</p>
          </div>
        )}

        <h2 className="font-display text-2xl text-cream mb-4 tracking-wide">Select a Showtime</h2>

        {isLoading && <p className="text-muted">Loading showtimes...</p>}

        <div className="space-y-3">
          {showtimes?.map((showtime) => (
            <button
              key={showtime.id}
              onClick={() => navigate(`/showtimes/${showtime.id}/seats`)}
              className="w-full bg-surface rounded-lg p-4 flex justify-between items-center hover:ring-2 hover:ring-coral transition-all text-left"
            >
              <div>
                <p className="font-semibold text-cream">{showtime.venueName}</p>
                <p className="text-sm text-muted font-mono">
                  {new Date(showtime.startTime).toLocaleString()}
                </p>
              </div>
              <span className="font-mono text-lg font-bold text-coral">₹{showtime.price}</span>
            </button>
          ))}
        </div>

        {showtimes?.length === 0 && (
          <p className="text-muted mt-6">No showtimes scheduled yet.</p>
        )}
      </div>
    </div>
  );
}