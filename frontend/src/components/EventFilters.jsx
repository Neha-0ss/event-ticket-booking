import { useState } from 'react';
import { CATEGORIES, EMPTY_FILTERS, categoryLabel } from '../utils/format';
import FormField from './FormField';
import SelectField from './SelectField';

const CATEGORY_OPTIONS = CATEGORIES.map((category) => ({ value: category, label: categoryLabel(category) }));

export default function EventFilters({ onApply }) {
  const [draft, setDraft] = useState(EMPTY_FILTERS);

  const update = (field) => (value) => setDraft((current) => ({ ...current, [field]: value }));

  function handleSubmit(event) {
    event.preventDefault();
    onApply(draft);
  }

  function handleReset() {
    setDraft(EMPTY_FILTERS);
    onApply(EMPTY_FILTERS);
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <FormField id="filter-name" label="Event name" value={draft.name} onChange={update('name')} required={false} />
        <FormField id="filter-venue" label="Venue" value={draft.venue} onChange={update('venue')} required={false} />
        <SelectField
          id="filter-category"
          label="Category"
          value={draft.category}
          onChange={update('category')}
          options={CATEGORY_OPTIONS}
          placeholder="All categories"
        />
        <div className="grid grid-cols-2 gap-2">
          <FormField id="filter-min" label="Min price" type="number" min="0" value={draft.minPrice} onChange={update('minPrice')} required={false} />
          <FormField id="filter-max" label="Max price" type="number" min="0" value={draft.maxPrice} onChange={update('maxPrice')} required={false} />
        </div>
        <FormField id="filter-from" label="From date" type="date" value={draft.from} onChange={update('from')} required={false} />
        <FormField id="filter-to" label="To date" type="date" value={draft.to} onChange={update('to')} required={false} />
      </div>
      <div className="mt-4 flex gap-2">
        <button type="submit" className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700">
          Search
        </button>
        <button
          type="button"
          onClick={handleReset}
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Reset
        </button>
      </div>
    </form>
  );
}