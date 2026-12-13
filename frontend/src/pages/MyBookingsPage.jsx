
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import Alert from '../components/Alert';
import { CalendarIcon, MapPinIcon, TicketIcon } from '../components/icons';
import StatusBadge from '../components/StatusBadge';
import { BookingCardSkeleton } from '../components/Skeletons';
import { formatDateTime, formatDay, formatMonth, formatPrice, shortId } from '../utils/format';

function DateTile({ iso }) {
  if (!iso) {
    return (
      <div className="grid h-16 w-16 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-400">
        <TicketIcon className="h-6 w-6" />
      </div>
    );
  }

  return (
    <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-xl bg-violet-50 text-center">
      <span className="text-xs font-semibold text-violet-700">{formatMonth(iso)}</span>
      <span className="text-2xl font-extrabold leading-none text-slate-900">{formatDay(iso)}</span>
    </div>
  );
}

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
        <h1 className="text-3xl font-extrabold tracking-tight">My Bookings</h1>
        <p className="mt-1 text-slate-500">Your tickets, newest first.</p>
      </div>

      <Alert type="success">{notice}</Alert>
      <Alert>{error}</Alert>

      {bookings === null && !error ? (
        <div className="space-y-4">
          <BookingCardSkeleton />
          <BookingCardSkeleton />
          <BookingCardSkeleton />
        </div>
      ) : bookings && bookings.length === 0 ? (
        <div className="rounded-2xl bg-white px-6 py-14 text-center ring-1 ring-slate-200">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-violet-100 text-violet-700">
            <TicketIcon className="h-6 w-6" />
          </span>
          <p className="mt-4 text-lg font-bold">No bookings yet</p>
          <p className="mt-1 text-sm text-slate-500">
            When you book an event, your tickets will show up here.
          </p>
          <Link
            to="/"
            className="mt-5 inline-block rounded-xl bg-violet-700 px-5 py-2.5 font-semibold text-white hover:bg-violet-800"
          >
            Browse events
          </Link>
        </div>
      ) : (
        <ul className="space-y-4">
          {(bookings ?? []).map((booking) => {
            return (
              <li key={booking.id} className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
                <div className="flex gap-4">
                  <DateTile iso={booking.event.startsAt} />

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <h2 className="text-lg font-bold text-slate-900">
                        {booking.event.name ?? 'Event no longer available'}
                      </h2>

                      <StatusBadge status={booking.status} />
                    </div>

                    {booking.event.startsAt && (
                      <ul className="mt-1 space-y-1 text-sm text-slate-600">
                        <li className="flex items-center gap-2">
                          <MapPinIcon className="h-4 w-4 shrink-0 text-violet-600" />
                          <span className="truncate">{booking.event.venue}</span>
                        </li>
                        <li className="flex items-center gap-2">
                          <CalendarIcon className="h-4 w-4 shrink-0 text-violet-600" />
                          {formatDateTime(booking.event.startsAt)}
                        </li>
                      </ul>
                    )}
                  </div>
                </div>

                <dl className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4 text-sm sm:grid-cols-4">
                  <div>
                    <dt className="text-slate-500">Booking ID</dt>
                    <dd className="font-semibold">#{shortId(booking.id)}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Tickets</dt>
                    <dd className="font-semibold">{booking.tickets}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Total paid</dt>
                    <dd className="font-semibold">{formatPrice(booking.totalPrice)}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Booked on</dt>
                    <dd className="font-semibold">{formatDateTime(booking.bookedAt)}</dd>
                  </div>
                </dl>

                {booking.status === 'cancelled' && booking.cancelledAt && (
                  <p className="mt-3 text-sm text-slate-500">
                    Cancelled on {formatDateTime(booking.cancelledAt)}
                  </p>
                )}

                <div className="mt-4">
                  {booking.canCancel ? (
                    confirmingId === booking.id ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm text-slate-600">Cancel this booking?</span>
                        <button
                          type="button"
                          disabled={cancellingId === booking.id}
                          onClick={() => handleCancel(booking)}
                          className="rounded-lg bg-red-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                        >
                          {cancellingId === booking.id ? 'Cancelling...' : 'Yes, cancel'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmingId(null)}
                          className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          Keep it
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmingId(booking.id)}
                        className="rounded-lg border border-red-300 px-3 py-1.5 text-sm font-semibold text-red-700 hover:bg-red-50"
                      >
                        Cancel booking
                      </button>
                    )
                  ) : (
                    booking.status === 'confirmed' && (
                      <p className="text-sm text-slate-500">
                        This event has started, so the booking can no longer be cancelled.
                      </p>
                    )
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
