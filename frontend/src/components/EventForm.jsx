import { useState } from 'react';
import { CATEGORIES, categoryLabel, toDateTimeLocal } from '../utils/format';
import Alert from './Alert';
import FormField from './FormField';
import SelectField from './SelectField';

const CATEGORY_OPTIONS = CATEGORIES.map((category) => ({ value: category, label: categoryLabel(category) }));

const EMPTY_FORM = {
  code: '',
  name: '',
  venue: '',
  category: '',
  startsAt: '',
  ticketPrice: '',
  seatsAvailable: '',
};

function formFromEvent(event) {
  return {
    code: event.code,
    name: event.name,
    venue: event.venue,
    category: event.category,
    startsAt: toDateTimeLocal(event.startsAt),
    ticketPrice: String(event.ticketPrice),
    seatsAvailable: '',
  };
}

// Used for both creating (initial is null) and editing an event.
export default function EventForm({ initial, onSubmit, onCancel, submitting, error }) {
  const isEdit = Boolean(initial);
  const [form, setForm] = useState(() => (initial ? formFromEvent(initial) : EMPTY_FORM));

  const update = (field) => (value) => setForm((current) => ({ ...current, [field]: value }));

  function handleSubmit(event) {
    event.preventDefault();
    const payload = {
      code: form.code,
      name: form.name,
      venue: form.venue,
      category: form.category,
      startsAt: new Date(form.startsAt).toISOString(),
      ticketPrice: Number(form.ticketPrice),
    };
    // Seats are set only when creating. Afterwards they change through "add seats".
    if (!isEdit) payload.seatsAvailable = Number(form.seatsAvailable);
    onSubmit(payload);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
      <h2 className="text-xl font-bold">{isEdit ? 'Edit event' : 'Add a new event'}</h2>
      <Alert>{error}</Alert>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="event-code" label="Event code" value={form.code} onChange={update('code')} hint="Must be unique, e.g. CONC-010" />
        <FormField id="event-name" label="Name" value={form.name} onChange={update('name')} />
        <FormField id="event-venue" label="Venue" value={form.venue} onChange={update('venue')} />
        <SelectField
          id="event-category"
          label="Category"
          value={form.category}
          onChange={update('category')}
          options={CATEGORY_OPTIONS}
          placeholder="Select a category"
          required
        />
        <FormField id="event-start" label="Date and time" type="datetime-local" value={form.startsAt} onChange={update('startsAt')} />
        <FormField id="event-price" label="Ticket price (₹)" type="number" min="0" step="0.01" value={form.ticketPrice} onChange={update('ticketPrice')} />
        {!isEdit && (
          <FormField id="event-seats" label="Seats available" type="number" min="0" step="1" value={form.seatsAvailable} onChange={update('seatsAvailable')} />
        )}
      </div>
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={submitting}
          className="rounded-lg bg-indigo-600 px-4 py-2 font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
        >
          {submitting ? 'Saving...' : isEdit ? 'Save changes' : 'Create event'}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-slate-300 px-4 py-2 font-medium text-slate-700 hover:bg-slate-50"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}