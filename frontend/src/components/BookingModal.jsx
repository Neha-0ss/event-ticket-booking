import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { formatDateTime, formatPrice } from '../utils/format';
import Alert from './Alert';

export default function BookingModal({ event, onClose, onBooked, onStale }) {
  const [tickets, setTickets] = useState('1');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-title"
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
        onClick={(clickEvent) => clickEvent.stopPropagation()}
      >
        <h2 id="booking-title" className="text-xl font-bold">
          Book tickets
        </h2>
        <p className="mt-1 font-medium">{event.name}</p>
        <p className="text-sm text-slate-500">
          {event.venue} · {formatDateTime(event.startsAt)}
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <Alert>{error}</Alert>
          {soldOut && <Alert>This event just sold out.</Alert>}
          <div>
            <label htmlFor="tickets" className="mb-1 block text-sm font-medium text-slate-700">
              Number of tickets
            </label>
            <input
              id="tickets"
              type="number"
              min="1"
              max={event.seatsAvailable}
              step="1"
              value={tickets}
              onChange={(changeEvent) => setTickets(changeEvent.target.value)}
              autoFocus
              className="w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
            <p className="mt-1 text-xs text-slate-500">{event.seatsAvailable} seats available</p>
          </div>

          <div className="flex items-center justify-between rounded-lg bg-slate-50 px-4 py-3">
            <span className="text-sm text-slate-600">
              {formatPrice(event.ticketPrice)} × {valid ? count : 0}
            </span>
            <span className="text-lg font-bold">{formatPrice(total)}</span>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-lg border border-slate-300 px-4 py-2 font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !valid}
              className="flex-1 rounded-lg bg-indigo-600 px-4 py-2 font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? 'Booking...' : 'Confirm booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}