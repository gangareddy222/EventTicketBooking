import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  getEvents, createEvent, updateEvent,
  getVenues, createVenue,
  createShowtime,
} from '../api/catalog';
import type { Event } from '../types/catalog';

type Tab = 'events' | 'venues' | 'showtimes';

export default function Admin() {
  const [tab, setTab] = useState<Tab>('events');

  return (
    <div className="min-h-screen bg-bg-deep">
      <nav className="bg-surface border-b border-surface-light px-8 py-4 flex justify-between items-center">
        <h1 className="font-display text-2xl text-coral tracking-wide">EVENTTICKET ADMIN</h1>
        <Link to="/events" className="text-muted hover:text-coral text-sm transition-colors">← Back to Site</Link>
      </nav>

      <div className="max-w-4xl mx-auto p-8">
        <h2 className="font-display text-3xl text-cream mb-6 tracking-wide">Manage Content</h2>

        <div className="flex gap-2 mb-8">
          {(['events', 'venues', 'showtimes'] as Tab[]).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-5 py-2 rounded-md font-semibold text-sm uppercase tracking-wide transition-all ${
                tab === t
                  ? 'bg-coral text-bg-deep'
                  : 'bg-surface text-muted hover:text-cream'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {tab === 'events' && <EventsTab />}
        {tab === 'venues' && <VenuesTab />}
        {tab === 'showtimes' && <ShowtimesTab />}
      </div>
    </div>
  );
}

// ---------- Events Tab ----------

function EventsTab() {
  const queryClient = useQueryClient();
  const { data: events } = useQuery({ queryKey: ['events'], queryFn: getEvents });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ title: '', description: '', category: 'Movie', imageUrl: '' });
  const [error, setError] = useState('');

  const mutation = useMutation({
    mutationFn: async () => {
      const payload = { ...form, imageUrl: form.imageUrl || null };
      if (editingId) {
        return updateEvent(editingId, payload);
      }
      return createEvent(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events'] });
      setForm({ title: '', description: '', category: 'Movie', imageUrl: '' });
      setEditingId(null);
      setError('');
    },
    onError: (err: any) => setError(err.response?.data?.message || 'Failed to save event.'),
  });

  const startEdit = (event: Event) => {
    setEditingId(event.id);
    setForm({
      title: event.title,
      description: event.description,
      category: event.category,
      imageUrl: event.imageUrl || '',
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setForm({ title: '', description: '', category: 'Movie', imageUrl: '' });
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
      <div className="bg-surface rounded-lg p-6">
        <h3 className="font-display text-xl text-cream mb-4 tracking-wide">
          {editingId ? 'Edit Event' : 'New Event'}
        </h3>
        <form
          onSubmit={(e) => { e.preventDefault(); mutation.mutate(); }}
          className="space-y-3"
        >
          <input
            placeholder="Title"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            required
            className="w-full px-3 py-2 bg-surface-light border border-surface-light rounded-md text-cream focus:outline-none focus:ring-2 focus:ring-coral"
          />
          <textarea
            placeholder="Description"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            required
            rows={3}
            className="w-full px-3 py-2 bg-surface-light border border-surface-light rounded-md text-cream focus:outline-none focus:ring-2 focus:ring-coral"
          />
          <select
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            className="w-full px-3 py-2 bg-surface-light border border-surface-light rounded-md text-cream focus:outline-none focus:ring-2 focus:ring-coral"
          >
            <option value="Movie">Movie</option>
            <option value="Concert">Concert</option>
            <option value="Sports">Sports</option>
            <option value="Theatre">Theatre</option>
          </select>
          <input
            placeholder="Image URL (optional)"
            value={form.imageUrl}
            onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
            className="w-full px-3 py-2 bg-surface-light border border-surface-light rounded-md text-cream font-mono text-sm focus:outline-none focus:ring-2 focus:ring-coral"
          />

          {error && <p className="text-coral text-sm">{error}</p>}

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={mutation.isPending}
              className="flex-1 bg-coral text-bg-deep font-bold py-2 rounded-md hover:brightness-110 disabled:opacity-50 transition-all tracking-wide"
            >
              {editingId ? 'UPDATE' : 'CREATE'}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={cancelEdit}
                className="px-4 py-2 bg-surface-light text-muted rounded-md hover:text-cream transition-all"
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      <div>
        <h3 className="font-display text-xl text-cream mb-4 tracking-wide">Existing Events</h3>
        <div className="space-y-3">
          {events?.map((event) => (
            <div key={event.id} className="bg-surface rounded-lg p-4 flex justify-between items-center">
              <div>
                <p className="text-cream font-semibold">{event.title}</p>
                <p className="text-muted text-xs uppercase tracking-wide">{event.category}</p>
              </div>
              <button
                onClick={() => startEdit(event)}
                className="text-teal text-sm hover:underline"
              >
                Edit
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ---------- Venues Tab ----------

function VenuesTab() {
  const queryClient = useQueryClient();
  const { data: venues } = useQuery({ queryKey: ['venues'], queryFn: getVenues });
  const [form, setForm] = useState({ name: '', city: '', address: '', totalSeats: 100 });
  const [error, setError] = useState('');

  const mutation = useMutation({
    mutationFn: () => createVenue(form),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['venues'] });
      setForm({ name: '', city: '', address: '', totalSeats: 100 });
      setError('');
    },
    onError: (err: any) => setError(err.response?.data?.message || 'Failed to create venue.'),
  });

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
      <div className="bg-surface rounded-lg p-6">
        <h3 className="font-display text-xl text-cream mb-4 tracking-wide">New Venue</h3>
        <form onSubmit={(e) => { e.preventDefault(); mutation.mutate(); }} className="space-y-3">
          <input
            placeholder="Venue Name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
            className="w-full px-3 py-2 bg-surface-light border border-surface-light rounded-md text-cream focus:outline-none focus:ring-2 focus:ring-coral"
          />
          <input
            placeholder="City"
            value={form.city}
            onChange={(e) => setForm({ ...form, city: e.target.value })}
            required
            className="w-full px-3 py-2 bg-surface-light border border-surface-light rounded-md text-cream focus:outline-none focus:ring-2 focus:ring-coral"
          />
          <input
            placeholder="Address"
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            required
            className="w-full px-3 py-2 bg-surface-light border border-surface-light rounded-md text-cream focus:outline-none focus:ring-2 focus:ring-coral"
          />
          <input
            type="number"
            placeholder="Total Seats"
            value={form.totalSeats}
            onChange={(e) => setForm({ ...form, totalSeats: parseInt(e.target.value) || 0 })}
            required
            className="w-full px-3 py-2 bg-surface-light border border-surface-light rounded-md text-cream font-mono focus:outline-none focus:ring-2 focus:ring-coral"
          />

          {error && <p className="text-coral text-sm">{error}</p>}

          <button
            type="submit"
            disabled={mutation.isPending}
            className="w-full bg-coral text-bg-deep font-bold py-2 rounded-md hover:brightness-110 disabled:opacity-50 transition-all tracking-wide"
          >
            CREATE
          </button>
        </form>
      </div>

      <div>
        <h3 className="font-display text-xl text-cream mb-4 tracking-wide">Existing Venues</h3>
        <div className="space-y-3">
          {venues?.map((venue) => (
            <div key={venue.id} className="bg-surface rounded-lg p-4">
              <p className="text-cream font-semibold">{venue.name}</p>
              <p className="text-muted text-sm font-mono">{venue.city} · {venue.totalSeats} seats</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ---------- Showtimes Tab ----------

function ShowtimesTab() {
  const { data: events } = useQuery({ queryKey: ['events'], queryFn: getEvents });
  const { data: venues } = useQuery({ queryKey: ['venues'], queryFn: getVenues });
  const [form, setForm] = useState({ eventId: '', venueId: '', startTime: '', price: 250 });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const mutation = useMutation({
    mutationFn: () => createShowtime({ ...form, startTime: new Date(form.startTime).toISOString() }),
    onSuccess: () => {
      setSuccess('Showtime created successfully.');
      setError('');
      setForm({ eventId: '', venueId: '', startTime: '', price: 250 });
    },
    onError: (err: any) => {
      setError(err.response?.data?.message || 'Failed to create showtime.');
      setSuccess('');
    },
  });

  return (
    <div className="bg-surface rounded-lg p-6 max-w-md">
      <h3 className="font-display text-xl text-cream mb-4 tracking-wide">New Showtime</h3>
      <form onSubmit={(e) => { e.preventDefault(); mutation.mutate(); }} className="space-y-3">
        <select
          value={form.eventId}
          onChange={(e) => setForm({ ...form, eventId: e.target.value })}
          required
          className="w-full px-3 py-2 bg-surface-light border border-surface-light rounded-md text-cream focus:outline-none focus:ring-2 focus:ring-coral"
        >
          <option value="">Select Event</option>
          {events?.map((e) => (
            <option key={e.id} value={e.id}>{e.title}</option>
          ))}
        </select>

        <select
          value={form.venueId}
          onChange={(e) => setForm({ ...form, venueId: e.target.value })}
          required
          className="w-full px-3 py-2 bg-surface-light border border-surface-light rounded-md text-cream focus:outline-none focus:ring-2 focus:ring-coral"
        >
          <option value="">Select Venue</option>
          {venues?.map((v) => (
            <option key={v.id} value={v.id}>{v.name} — {v.city}</option>
          ))}
        </select>

        <input
          type="datetime-local"
          value={form.startTime}
          onChange={(e) => setForm({ ...form, startTime: e.target.value })}
          required
          className="w-full px-3 py-2 bg-surface-light border border-surface-light rounded-md text-cream font-mono focus:outline-none focus:ring-2 focus:ring-coral"
        />

        <input
          type="number"
          placeholder="Price"
          value={form.price}
          onChange={(e) => setForm({ ...form, price: parseInt(e.target.value) || 0 })}
          required
          className="w-full px-3 py-2 bg-surface-light border border-surface-light rounded-md text-cream font-mono focus:outline-none focus:ring-2 focus:ring-coral"
        />

        {error && <p className="text-coral text-sm">{error}</p>}
        {success && <p className="text-teal text-sm">{success}</p>}

        <button
          type="submit"
          disabled={mutation.isPending}
          className="w-full bg-coral text-bg-deep font-bold py-2 rounded-md hover:brightness-110 disabled:opacity-50 transition-all tracking-wide"
        >
          CREATE SHOWTIME
        </button>
      </form>
    </div>
  );
}