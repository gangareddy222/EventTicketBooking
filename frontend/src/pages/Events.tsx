import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { getEvents } from '../api/catalog';
import { useAuthStore } from '../store/authStore';

export default function Events() {
  const { user, logout } = useAuthStore();
  const { data: events, isLoading, error } = useQuery({
    queryKey: ['events'],
    queryFn: getEvents,
  });

  return (
    <div className="min-h-screen bg-bg-deep">
      <nav className="bg-surface border-b border-surface-light px-8 py-4 flex justify-between items-center">
        <h1 className="font-display text-2xl text-coral tracking-wide">EVENTTICKET</h1>
        <div className="flex items-center gap-5">
  {user?.role === 'Admin' && (
    <Link to="/admin" className="text-teal hover:text-coral text-sm transition-colors">Admin</Link>
  )}
  <Link to="/bookings" className="text-muted hover:text-coral text-sm transition-colors">My Bookings</Link>
  <span className="text-cream text-sm">Hi, {user?.fullName}</span>
  <button
    onClick={logout}
    className="bg-surface-light text-cream px-4 py-2 rounded-md hover:bg-coral hover:text-bg-deep text-sm font-medium transition-all"
  >
    Logout
  </button>
</div>
      </nav>

      <div className="max-w-6xl mx-auto p-8">
        <h2 className="font-display text-3xl text-cream mb-1 tracking-wide">Now Showing</h2>
        <p className="text-muted text-sm mb-6">Pick something worth the popcorn</p>

        {isLoading && <p className="text-muted">Loading events...</p>}
        {error && <p className="text-coral">Failed to load events.</p>}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {events?.map((event) => (
            <Link
              key={event.id}
              to={`/events/${event.id}`}
              className="bg-surface rounded-lg overflow-hidden hover:ring-2 hover:ring-coral transition-all group"
            >
              <div className="h-40 bg-surface-light flex items-center justify-center relative overflow-hidden">
                {event.imageUrl ? (
                  <img src={event.imageUrl} alt={event.title} className="w-full h-full object-cover" />
                ) : (
                  <span className="font-display text-4xl text-muted/20 tracking-wide">FILM</span>
                )}
                <div className="absolute top-2 right-2 bg-teal text-bg-deep text-xs font-bold px-2 py-1 rounded uppercase tracking-wide">
                  {event.category}
                </div>
              </div>
              <div className="p-4">
                <h3 className="font-display text-xl text-cream tracking-wide group-hover:text-coral transition-colors">{event.title}</h3>
                <p className="text-muted text-sm mt-1 line-clamp-2">{event.description}</p>
              </div>
            </Link>
          ))}
        </div>

        {events?.length === 0 && (
          <p className="text-muted text-center mt-12">No events available yet.</p>
        )}
      </div>
    </div>
  );
}