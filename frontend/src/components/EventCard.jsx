import {
  categoryLabel,
  formatDateTime,
  formatDay,
  formatMonth,
  formatPrice,
  hasStarted,
} from '../utils/format';
import EventPoster from './EventPoster';
import { CalendarIcon, CategoryIcon, MapPinIcon, UsersIcon } from './icons';

const LOW_SEATS = 10;

export default function EventCard({ event, onBook }) {
  const started = hasStarted(event.startsAt);
  const soldOut = event.seatsAvailable <= 0;
  const unavailable = started || soldOut;
  const lowSeats = !soldOut && event.seatsAvailable <= LOW_SEATS;
  const buttonLabel = started ? 'Event started' : soldOut ? 'Sold out' : 'Book now';
  const seatsText = soldOut
    ? 'No seats left'
    : `${event.seatsAvailable} ${event.seatsAvailable === 1 ? 'seat' : 'seats'} left`;

  return (
    <article className="flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 transition duration-200 hover:-translate-y-1 hover:shadow-xl motion-reduce:transition-none motion-reduce:hover:translate-y-0">
      <EventPoster category={event.category} className="aspect-[16/10]">
        <div className="absolute left-3 top-3 rounded-xl bg-white px-3 py-1.5 text-center shadow-sm">
          <p className="text-xs font-semibold text-violet-700">{formatMonth(event.startsAt)}</p>
          <p className="text-xl font-extrabold leading-none text-slate-900">{formatDay(event.startsAt)}</p>
        </div>
        <span className="absolute right-3 top-3 flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-violet-800">
          <CategoryIcon category={event.category} className="h-3.5 w-3.5" />
          {categoryLabel(event.category)}
        </span>
        {unavailable && (
          <span className="absolute bottom-3 left-3 rounded-full bg-slate-900/80 px-3 py-1 text-xs font-semibold text-white">
            {started ? 'Started' : 'Sold out'}
          </span>
        )}
      </EventPoster>

      <div className="flex flex-1 flex-col p-5">
        <h2 className="line-clamp-2 min-h-12 text-lg font-bold leading-6 text-slate-900">{event.name}</h2>

        <ul className="mt-3 space-y-1.5 text-sm text-slate-600">
          <li className="flex items-center gap-2">
            <MapPinIcon className="h-4 w-4 shrink-0 text-violet-600" />
            <span className="truncate">{event.venue}</span>
          </li>
          <li className="flex items-center gap-2">
            <CalendarIcon className="h-4 w-4 shrink-0 text-violet-600" />
            <span>{formatDateTime(event.startsAt)}</span>
          </li>
          <li className="flex items-center gap-2">
            <UsersIcon className="h-4 w-4 shrink-0 text-violet-600" />
            <span className={lowSeats ? 'font-semibold text-amber-700' : ''}>{seatsText}</span>
          </li>
        </ul>

        <div className="mt-auto pt-5">
          <div className="flex items-end justify-between gap-2">
            <div>
              <p className="text-2xl font-extrabold text-violet-700">{formatPrice(event.ticketPrice)}</p>
              <p className="text-xs text-slate-500">per ticket</p>
            </div>
            <p className="text-xs text-slate-400">ID {event.code}</p>
          </div>
          <button
            type="button"
            disabled={unavailable}
            onClick={() => onBook(event)}
            className="mt-4 w-full rounded-xl bg-violet-700 py-2.5 font-semibold text-white transition-colors hover:bg-violet-800 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
          >
            {buttonLabel}
          </button>
        </div>
      </div>
    </article>
  );
}