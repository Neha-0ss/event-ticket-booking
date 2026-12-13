import { useState } from 'react';
import { SearchIcon } from './icons';

export default function Hero({ initialQuery, onSearch }) {
  const [query, setQuery] = useState(initialQuery);

  function handleSubmit(event) {
    event.preventDefault();
    onSearch(query.trim());
  }

  return (
    <section className="relative overflow-hidden rounded-3xl bg-violet-950 px-6 py-12 text-white sm:px-12 sm:py-16">
      <svg
        aria-hidden="true"
        viewBox="0 0 320 200"
        fill="none"
        className="pointer-events-none absolute -right-6 top-1/2 hidden w-80 -translate-y-1/2 rotate-6 text-white md:block"
      >
        <path
          d="M16 0H214a16 16 0 0 0 32 0H304a16 16 0 0 1 16 16V84a16 16 0 0 0 0 32V184a16 16 0 0 1-16 16H246a16 16 0 0 0-32 0H16A16 16 0 0 1 0 184V116a16 16 0 0 0 0-32V16A16 16 0 0 1 16 0Z"
          fill="currentColor"
          fillOpacity="0.07"
          stroke="currentColor"
          strokeOpacity="0.25"
          strokeWidth="2"
        />
        <line x1="230" y1="16" x2="230" y2="184" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2" strokeDasharray="6 6" />
        <g fill="currentColor" fillOpacity="0.2">
          <rect x="32" y="48" width="120" height="10" rx="5" />
          <rect x="32" y="74" width="90" height="8" rx="4" />
          <rect x="32" y="140" width="140" height="14" rx="7" />
        </g>
      </svg>

      <div className="relative max-w-2xl">
        <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">Discover Events You&apos;ll Love</h1>
        <p className="mt-4 max-w-xl text-lg text-violet-100">
          Find unforgettable experiences and book your next adventure.
        </p>

        <form
          onSubmit={handleSubmit}
          role="search"
          className="mt-8 flex flex-col gap-2 rounded-2xl bg-white p-2 shadow-xl focus-within:ring-4 focus-within:ring-violet-400/40 sm:flex-row sm:items-center"
        >
          <label htmlFor="hero-search" className="sr-only">
            Search events by name
          </label>
          <div className="flex flex-1 items-center gap-2 px-3">
            <SearchIcon className="h-5 w-5 shrink-0 text-slate-400" />
            <input
              id="hero-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search events by name"
              className="w-full bg-transparent py-3 text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-violet-700 px-6 py-3 font-semibold text-white transition-colors hover:bg-violet-800"
          >
            Search events
          </button>
        </form>
      </div>
    </section>
  );
}