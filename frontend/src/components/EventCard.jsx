import { categoryLabel, formatDateTime, formatPrice, hasStarted } from '../utils/format';

const BADGE_STYLES = {
  concert: 'bg-pink-100 text-pink-700',
  conference: 'bg-sky-100 text-sky-700',
  sports: 'bg-emerald-100 text-emerald-700',
  theatre: 'bg-amber-100 text-amber-700',
};

export default function EventCard({ event, onBook }) {
  const started = hasStarted(event.startsAt);
  const soldOut = event.seatsAvailable <= 0;
  const unavailable = started || soldOut;
  const buttonLabel = started ? 'Event started' : soldOut ? 'Sold out' : 'Book tickets';

  return (
    <article className="flex flex-col rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
      <div className="flex items-start justify-between gap-2">
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${BADGE_STYLES[event.category]}`}>
          {categoryLabel(event.category)}
        </span>
        <span className="text-xs text-slate-400">{event.code}</span>
      </div>

      <h2 className="mt-3 text-lg font-semibold">{event.name}</h2>
      <p className="mt-1 text-sm text-slate-600">{event.venue}</p>
      <p className="text-sm text-slate-600">{formatDateTime(event.startsAt)}</p>

      <div className="mt-4 flex items-end justify-between">
        <p className="text-xl font-bold text-indigo-600">{formatPrice(event.ticketPrice)}</p>
        <p className={`text-sm ${event.seatsAvailable > 0 && event.seatsAvailable <= 10 ? 'font-medium text-amber-600' : 'text-slate-500'}`}>
          {soldOut ? 'No seats left' : `${event.seatsAvailable} seats left`}
        </p>
      </div>

      <button
        type="button"
        disabled={unavailable}
        onClick={() => onBook(event)}
        className="mt-4 w-full rounded-lg bg-indigo-600 px-4 py-2 font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500"
      >
        {buttonLabel}
      </button>
    </article>
  );
}