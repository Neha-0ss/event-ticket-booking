import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { formatDateTime, formatPrice, shortId } from '../utils/format';
import Alert from './Alert';
import EventPoster from './EventPoster';
import { CalendarIcon, CheckIcon, MapPinIcon, XIcon } from './icons';

export default function BookingModal({ event, onClose, onBooked, onStale }) {
  const [tickets, setTickets] = useState('1');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [booked, setBooked] = useState(null);

  useEffect(() => {
    function handleKeyDown(keyEvent) {
      if (keyEvent.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const count = Number(tickets);
  const soldOut = event.seatsAvailable < 1;
  const valid = !soldOut && Number.isInteger(count) && count >= 1 && count <= event.seatsAvailable;
  const total = valid ? Math.round(count * event.ticketPrice * 100) / 100 : 0;

  function adjust(delta) {
    const base = Number.isInteger(count) && count >= 1 ? count : 1;
    const next = Math.min(Math.max(base + delta, 1), Math.max(event.seatsAvailable, 1));
    setTickets(String(next));
  }

  async function handleSubmit(submitEvent) {
    submitEvent.preventDefault();
    if (!valid) {
      setError(`Choose a whole number between 1 and ${event.seatsAvailable}`);
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const booking = await api.post(`/events/${event.id}/book`, { tickets: count });
      setBooked(booking);
      onBooked(booking);
    } catch (err) {
      setError(err.message);
      // Seats may have changed since the list loaded, so refresh it.
      if (err.status === 409) onStale();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-title"
        className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl"
        onClick={(clickEvent) => clickEvent.stopPropagation()}
      >
        <EventPoster category={event.category} className="h-28">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-white/90 text-slate-700 hover:bg-white"
          >
            <XIcon className="h-5 w-5" />
          </button>
        </EventPoster>

        <div className="p-6">
          <h2 id="booking-title" className="text-xl font-extrabold text-slate-900">
            {booked ? 'Booking confirmed' : event.name}
          </h2>

          {booked ? (
            <div className="mt-4 space-y-5">
              <div className="flex items-start gap-3 rounded-xl bg-emerald-50 p-4 text-emerald-800">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-emerald-600 text-white">
                  <CheckIcon className="h-5 w-5" />
                </span>
                <p className="text-sm">
                  You booked {booked.tickets} {booked.tickets === 1 ? 'ticket' : 'tickets'} for {event.name}.
                </p>
              </div>
              <dl className="space-y-2 rounded-xl bg-slate-50 p-4 text-sm">
                <div className="flex justify-between">
                  <dt className="text-slate-600">Booking ID</dt>
                  <dd className="font-semibold">#{shortId(booked.id)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-600">Total paid</dt>
                  <dd className="font-extrabold text-violet-700">{formatPrice(booked.totalPrice)}</dd>
                </div>
              </dl>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 rounded-xl border border-slate-300 px-4 py-2.5 font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Done
                </button>
                <Link
                  to="/bookings"
                  className="flex-1 rounded-xl bg-violet-700 px-4 py-2.5 text-center font-semibold text-white hover:bg-violet-800"
                >
                  View my bookings
                </Link>
              </div>
            </div>
          ) : (
            <>
              <ul className="mt-2 space-y-1.5 text-sm text-slate-600">
                <li className="flex items-center gap-2">
                  <MapPinIcon className="h-4 w-4 shrink-0 text-violet-600" />
                  {event.venue}
                </li>
                <li className="flex items-center gap-2">
                  <CalendarIcon className="h-4 w-4 shrink-0 text-violet-600" />
                  {formatDateTime(event.startsAt)}
                </li>
              </ul>

              <form onSubmit={handleSubmit} className="mt-6 space-y-5">
                <Alert>{error}</Alert>
                {soldOut && <Alert>This event just sold out.</Alert>}

                <div>
                  <label htmlFor="tickets" className="text-sm font-semibold text-slate-700">
                    Number of tickets
                  </label>
                  <div className="mt-2 flex items-center gap-3">
                    <button
                      type="button"
                      aria-label="Decrease tickets"
                      onClick={() => adjust(-1)}
                      disabled={soldOut || count <= 1}
                      className="grid h-11 w-11 place-items-center rounded-xl border border-slate-300 text-xl font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                    >
                      -
                    </button>
                    <input
                      id="tickets"
                      type="number"
                      min="1"
                      max={event.seatsAvailable}
                      step="1"
                      value={tickets}
                      onChange={(changeEvent) => setTickets(changeEvent.target.value)}
                      autoFocus
                      className="h-11 w-20 rounded-xl border border-slate-300 text-center text-lg font-semibold [appearance:textfield] focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-200 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                    />
                    <button
                      type="button"
                      aria-label="Increase tickets"
                      onClick={() => adjust(1)}
                      disabled={soldOut || count >= event.seatsAvailable}
                      className="grid h-11 w-11 place-items-center rounded-xl border border-slate-300 text-xl font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                    >
                      +
                    </button>
                    <p className="text-sm text-slate-500">{event.seatsAvailable} available</p>
                  </div>
                </div>

                <dl className="space-y-2 rounded-xl bg-slate-50 p-4 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-slate-600">Ticket price</dt>
                    <dd className="font-medium">{formatPrice(event.ticketPrice)}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-600">Quantity</dt>
                    <dd className="font-medium">{valid ? count : 0}</dd>
                  </div>
                  <div className="flex justify-between border-t border-slate-200 pt-2 text-base">
                    <dt className="font-semibold">Total</dt>
                    <dd className="font-extrabold text-violet-700">{formatPrice(total)}</dd>
                  </div>
                </dl>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="flex-1 rounded-xl border border-slate-300 px-4 py-2.5 font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting || !valid}
                    className="flex-1 rounded-xl bg-violet-700 px-4 py-2.5 font-semibold text-white hover:bg-violet-800 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {submitting ? 'Booking...' : 'Confirm booking'}
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}