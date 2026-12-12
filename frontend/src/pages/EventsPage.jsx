import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import Alert from '../components/Alert';
import BookingModal from '../components/BookingModal';
import EventCard from '../components/EventCard';
import EventFilters from '../components/EventFilters';
import { EMPTY_FILTERS, formatPrice } from '../utils/format';

function toQueryString(filters) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== '') params.set(key, value);
  });
  return params.toString();
}

export default function EventsPage() {
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const query = toQueryString(filters);
        const data = await api.get(`/events/search${query ? `?${query}` : ''}`);
        if (!cancelled) {
          setEvents(data);
          setError('');
        }
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [filters, reloadKey]);

  const selectedEvent = events.find((event) => event.id === selectedId) ?? null;
  const refresh = () => setReloadKey((key) => key + 1);

  function handleBooked(booking) {
    const event = events.find((item) => item.id === booking.event);
    setNotice({ name: event?.name ?? 'the event', tickets: booking.tickets, total: booking.totalPrice });
    setSelectedId(null);
    refresh();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Upcoming events</h1>
        <p className="mt-1 text-slate-500">Find something to go to and book your seats.</p>
      </div>

      <EventFilters onApply={setFilters} />

      {notice && (
        <Alert type="success">
          Booked {notice.tickets} {notice.tickets === 1 ? 'ticket' : 'tickets'} for {notice.name} ({formatPrice(notice.total)}).{' '}
          <Link to="/bookings" className="font-medium underline">
            View my bookings
          </Link>
        </Alert>
      )}
      <Alert>{error}</Alert>

      {loading && events.length === 0 ? (
        <p className="py-12 text-center text-slate-500">Loading events...</p>
      ) : events.length === 0 && !error ? (
        <div className="rounded-2xl bg-white py-12 text-center ring-1 ring-slate-200">
          <p className="font-medium">No events found</p>
          <p className="mt-1 text-sm text-slate-500">Try changing or resetting your filters.</p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <EventCard key={event.id} event={event} onBook={(chosen) => setSelectedId(chosen.id)} />
          ))}
        </div>
      )}

      {selectedEvent && (
        <BookingModal
          event={selectedEvent}
          onClose={() => setSelectedId(null)}
          onBooked={handleBooked}
          onStale={refresh}
        />
      )}
    </div>
  );
}