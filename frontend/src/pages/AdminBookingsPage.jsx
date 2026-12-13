import { useEffect, useState } from 'react';
import { api } from '../api/client';
import AdminTabs from '../components/AdminTabs';
import Alert from '../components/Alert';
import SelectField from '../components/SelectField';
import StatusBadge from '../components/StatusBadge';
import { formatDateTime, formatPrice, shortId } from '../utils/format';

const STATUS_OPTIONS = [
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'cancelled', label: 'Cancelled' },
];
const NO_FILTERS = { event: '', status: '' };

// The event filter lists every event that has at least one booking (past events included).
function buildEventOptions(bookings) {
  const options = new Map();
  bookings.forEach(({ event }) => {
    if (event.name && !options.has(event.id)) {
      options.set(event.id, { value: event.id, label: `${event.name} (${event.code})` });
    }
  });
  return [...options.values()].sort((a, b) => a.label.localeCompare(b.label));
}

export default function AdminBookingsPage() {
  const [filters, setFilters] = useState(NO_FILTERS);
  const [eventOptions, setEventOptions] = useState([]);
  const [bookings, setBookings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    api
      .get('/bookings')
      .then((data) => {
        if (!cancelled) setEventOptions(buildEventOptions(data));
      })
      .catch(() => {
        // The main list below reports any error.
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (filters.event) params.set('event', filters.event);
        if (filters.status) params.set('status', filters.status);
        const query = params.toString();
        const data = await api.get(`/bookings${query ? `?${query}` : ''}`);
        if (!cancelled) {
          setBookings(data);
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

  const update = (field) => (value) => setFilters((current) => ({ ...current, [field]: value }));
  const hasFilters = filters.event !== '' || filters.status !== '';

  const confirmed = (bookings ?? []).filter((booking) => booking.status === 'confirmed');
  const confirmedTickets = confirmed.reduce((sum, booking) => sum + booking.tickets, 0);
  const confirmedRevenue = confirmed.reduce((sum, booking) => sum + booking.totalPrice, 0);

  return (
    <div className="space-y-6">
      <AdminTabs />

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">All bookings</h1>
          <p className="mt-1 text-slate-500">Every booking made by every customer.</p>
        </div>
        <button
          type="button"
          onClick={() => setReloadKey((key) => key + 1)}
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          Refresh
        </button>
      </div>

      <div className="grid items-end gap-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:grid-cols-3">
        <SelectField
          id="bookings-event"
          label="Event"
          value={filters.event}
          onChange={update('event')}
          options={eventOptions}
          placeholder="All events"
        />
        <SelectField
          id="bookings-status"
          label="Status"
          value={filters.status}
          onChange={update('status')}
          options={STATUS_OPTIONS}
          placeholder="All statuses"
        />
        <button
          type="button"
          disabled={!hasFilters}
          onClick={() => setFilters(NO_FILTERS)}
          className="rounded-lg border border-slate-300 px-4 py-2 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          Reset filters
        </button>
      </div>

      <Alert>{error}</Alert>

      {bookings === null && !error ? (
        <p className="py-12 text-center text-slate-500">Loading bookings...</p>
      ) : bookings && bookings.length === 0 ? (
        <div className="rounded-2xl bg-white px-6 py-14 text-center ring-1 ring-slate-200">
          <p className="text-lg font-bold">No bookings found</p>
          <p className="mt-1 text-sm text-slate-500">
            Nobody has booked yet, or no booking matches these filters.
          </p>
        </div>
      ) : (
        bookings && (
          <>
            <p className="text-sm text-slate-600" aria-live="polite">
              Showing {bookings.length} {bookings.length === 1 ? 'booking' : 'bookings'}. Confirmed bookings: {confirmedTickets}{' '}
              {confirmedTickets === 1 ? 'ticket' : 'tickets'}, {formatPrice(confirmedRevenue)}.
            </p>
            <div className={`overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 ${loading ? 'opacity-60' : ''}`}>
              <table className="w-full min-w-[56rem] text-left text-sm">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-semibold">Booking ID</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Customer</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Event</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Tickets</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Total</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Booked on</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {bookings.map((booking) => (
                    <tr key={booking.id} className="align-top">
                      <td className="px-4 py-3 font-semibold">#{shortId(booking.id)}</td>
                      <td className="px-4 py-3">
                        <p className="font-medium">{booking.user.name ?? 'Deleted user'}</p>
                        {booking.user.email && <p className="text-slate-500">{booking.user.email}</p>}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium">{booking.event.name ?? 'Event no longer available'}</p>
                        {booking.event.startsAt && (
                          <>
                            <p className="text-slate-500">
                              {booking.event.code}, {booking.event.venue}
                            </p>
                            <p className="text-slate-500">{formatDateTime(booking.event.startsAt)}</p>
                          </>
                        )}
                      </td>
                      <td className="px-4 py-3 font-medium">{booking.tickets}</td>
                      <td className="px-4 py-3 font-medium">{formatPrice(booking.totalPrice)}</td>
                      <td className="px-4 py-3">{formatDateTime(booking.bookedAt)}</td>
                      <td className="px-4 py-3">
                        <StatusBadge status={booking.status} />
                        {booking.status === 'cancelled' && booking.cancelledAt && (
                          <p className="mt-1 text-xs text-slate-500">{formatDateTime(booking.cancelledAt)}</p>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )
      )}
    </div>
  );
}