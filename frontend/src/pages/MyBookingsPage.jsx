import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import Alert from '../components/Alert';
import { formatDateTime, formatPrice } from '../utils/format';

const STATUS_STYLES = {
  confirmed: 'bg-green-100 text-green-700',
  cancelled: 'bg-slate-200 text-slate-600',
};

export default function MyBookingsPage() {
  const [bookings, setBookings] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [confirmingId, setConfirmingId] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);

  useEffect(() => {
    let cancelled = false;
    api
      .get('/bookings/me')
      .then((data) => {
        if (!cancelled) setBookings(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  async function handleCancel(booking) {
    setCancellingId(booking.id);
    setError('');
    setNotice('');
    try {
      await api.post(`/bookings/${booking.id}/cancel`);
      setNotice(`Cancelled your booking for ${booking.event.name}. The tickets were returned.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setCancellingId(null);
      setConfirmingId(null);
      setReloadKey((key) => key + 1);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">My bookings</h1>
        <p className="mt-1 text-slate-500">Your tickets, newest first.</p>
      </div>

      <Alert type="success">{notice}</Alert>
      <Alert>{error}</Alert>

      {bookings === null && !error ? (
        <p className="py-12 text-center text-slate-500">Loading your bookings...</p>
      ) : bookings && bookings.length === 0 ? (
        <div className="rounded-2xl bg-white py-12 text-center ring-1 ring-slate-200">
          <p className="font-medium">You have no bookings yet</p>
          <Link to="/" className="mt-2 inline-block text-sm font-medium text-indigo-600 hover:underline">
            Browse events
          </Link>
        </div>
      ) : (
        <ul className="space-y-4">
          {(bookings ?? []).map((booking) => (
            <li key={booking.id} className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold">{booking.event.name ?? 'Event no longer available'}</h2>
                  {booking.event.startsAt && (
                    <p className="text-sm text-slate-600">
                      {booking.event.venue} · {formatDateTime(booking.event.startsAt)}
                    </p>
                  )}
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-medium ${STATUS_STYLES[booking.status]}`}>
                  {booking.status === 'confirmed' ? 'Confirmed' : 'Cancelled'}
                </span>
              </div>

              <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
                <div>
                  <dt className="text-slate-500">Tickets</dt>
                  <dd className="font-medium">{booking.tickets}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Total paid</dt>
                  <dd className="font-medium">{formatPrice(booking.totalPrice)}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Booked on</dt>
                  <dd className="font-medium">{formatDateTime(booking.bookedAt)}</dd>
                </div>
              </dl>

              <div className="mt-4">
                {booking.canCancel ? (
                  confirmingId === booking.id ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm text-slate-600">Cancel this booking?</span>
                      <button
                        type="button"
                        disabled={cancellingId === booking.id}
                        onClick={() => handleCancel(booking)}
                        className="rounded-lg bg-red-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60"
                      >
                        {cancellingId === booking.id ? 'Cancelling...' : 'Yes, cancel'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmingId(null)}
                        className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Keep it
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmingId(booking.id)}
                      className="rounded-lg border border-red-300 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50"
                    >
                      Cancel booking
                    </button>
                  )
                ) : (
                  booking.status === 'confirmed' && (
                    <p className="text-sm text-slate-500">This event has started, so the booking can no longer be cancelled.</p>
                  )
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}