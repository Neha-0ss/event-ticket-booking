import { useEffect, useState } from 'react';
import { api } from '../api/client';
import Alert from '../components/Alert';
import BookingModal from '../components/BookingModal';
import CategoryChips from '../components/CategoryChips';
import EventCard from '../components/EventCard';
import EventFilters from '../components/EventFilters';
import Hero from '../components/Hero';
import { SearchIcon, SlidersIcon } from '../components/icons';
import { EventCardSkeleton } from '../components/Skeletons';
import { EMPTY_FILTERS } from '../utils/format';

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
  const [selected, setSelected] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [filtersOpen, setFiltersOpen] = useState(false);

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

  const activeFilters = Object.values(filters).filter((value) => value !== '').length;
  // The panel and the hero search remount when the applied filters change, so they never show stale values.
  const filterKey = JSON.stringify(filters);
  // Prefer the freshly loaded copy of the event (seat counts change); fall back to the one that was clicked.
  const selectedEvent = selected ? (events.find((event) => event.id === selected.id) ?? selected) : null;
  const refresh = () => setReloadKey((key) => key + 1);
  const clearFilters = () => setFilters(EMPTY_FILTERS);

  return (
    <div className="space-y-6">
      <Hero
        key={`hero-${filters.name}`}
        initialQuery={filters.name}
        onSearch={(name) => setFilters((current) => ({ ...current, name }))}
      />

      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <CategoryChips
            value={filters.category}
            onChange={(category) => setFilters((current) => ({ ...current, category }))}
          />
        </div>
        <button
          type="button"
          aria-expanded={filtersOpen}
          aria-controls="filters-panel"
          onClick={() => setFiltersOpen((open) => !open)}
          className="flex shrink-0 items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50"
        >
          <SlidersIcon className="h-4 w-4" />
          Filters
          {activeFilters > 0 && (
            <span className="grid h-5 min-w-5 place-items-center rounded-full bg-violet-700 px-1 text-xs font-bold text-white">
              {activeFilters}
            </span>
          )}
        </button>
      </div>

      {filtersOpen && (
        <div id="filters-panel">
          <EventFilters key={filterKey} initial={filters} onApply={setFilters} />
        </div>
      )}

      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 className="text-2xl font-extrabold tracking-tight">Upcoming events</h2>
        <p className="text-sm text-slate-500" aria-live="polite">
          {loading ? 'Loading events...' : `${events.length} ${events.length === 1 ? 'event' : 'events'} found`}
        </p>
      </div>

      <Alert>{error}</Alert>

      {loading && events.length === 0 ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, index) => (
            <EventCardSkeleton key={index} />
          ))}
        </div>
      ) : events.length === 0 && !error ? (
        <div className="rounded-2xl bg-white px-6 py-14 text-center ring-1 ring-slate-200">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-violet-100 text-violet-700">
            <SearchIcon className="h-6 w-6" />
          </span>
          <p className="mt-4 text-lg font-bold">No events found</p>
          <p className="mt-1 text-sm text-slate-500">Try a different search, or clear your filters.</p>
          {activeFilters > 0 && (
            <button
              type="button"
              onClick={clearFilters}
              className="mt-5 rounded-xl bg-violet-700 px-5 py-2.5 font-semibold text-white hover:bg-violet-800"
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <div className={`grid gap-6 sm:grid-cols-2 lg:grid-cols-3 ${loading ? 'opacity-60' : ''}`} aria-busy={loading}>
          {events.map((event) => (
            <EventCard key={event.id} event={event} onBook={setSelected} />
          ))}
        </div>
      )}

      {selectedEvent && (
        <BookingModal
          event={selectedEvent}
          onClose={() => setSelected(null)}
          onBooked={refresh}
          onStale={refresh}
        />
      )}
    </div>
  );
}