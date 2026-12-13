
import { useEffect, useState } from 'react';
import { api } from '../api/client';
import Alert from '../components/Alert';
import EventForm from '../components/EventForm';
import AdminTabs from '../components/AdminTabs';
import { categoryLabel, formatDateTime, formatPrice } from '../utils/format';

function AdminEventRow({ event, onEdit, onChanged, onError }) {
  const [seats, setSeats] = useState('');
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [busy, setBusy] = useState(false);

  async function handleAddSeats(submitEvent) {
    submitEvent.preventDefault();
    const amount = Number(seats);
    setBusy(true);

    try {
      await api.post(`/events/${event.id}/add-seats`, { seats: amount });
      setSeats('');
      onChanged(`Added ${amount} seats to ${event.name}.`);
    } catch (err) {
      onError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    setBusy(true);

    try {
      await api.delete(`/events/${event.id}`);
      onChanged(`Deleted ${event.name}.`);
    } catch (err) {
      onError(err.message);
      setConfirmingDelete(false);
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold">{event.name}</h3>
          <p className="text-sm text-slate-600">
            {event.code} · {categoryLabel(event.category)} · {event.venue}
          </p>
          <p className="text-sm text-slate-600">
            {formatDateTime(event.startsAt)} · {formatPrice(event.ticketPrice)} · {event.seatsAvailable} seats left
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => onEdit(event)}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Edit
          </button>

          {confirmingDelete ? (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={handleDelete}
                className="rounded-lg bg-red-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60"
              >
                Confirm delete
              </button>

              <button
                type="button"
                onClick={() => setConfirmingDelete(false)}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Keep
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmingDelete(true)}
              className="rounded-lg border border-red-300 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50"
            >
              Delete
            </button>
          )}
        </div>
      </div>

      <form onSubmit={handleAddSeats} className="mt-4 flex flex-wrap items-center gap-2">
        <label htmlFor={`seats-${event.id}`} className="text-sm text-slate-600">
          Add seats
        </label>

        <input
          id={`seats-${event.id}`}
          type="number"
          min="1"
          step="1"
          value={seats}
          onChange={(changeEvent) => setSeats(changeEvent.target.value)}
          required
          className="w-28 rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
        />

        <button
          type="submit"
          disabled={busy}
          className="rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
        >
          Add
        </button>
      </form>
    </li>
  );
}

export default function AdminPage() {
  const [events, setEvents] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    let cancelled = false;

    api
      .get('/events/search')
      .then((data) => {
        if (!cancelled) setEvents(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      });

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const reload = () => setReloadKey((key) => key + 1);

  function handleChanged(message) {
    setError('');
    setNotice(message);
    reload();
  }

  function handleRowError(message) {
    setNotice('');
    setError(message);
  }

  function openForm(target) {
    setFormError('');
    setNotice('');
    setEditing(target);
  }

  async function handleSave(payload) {
    setSaving(true);
    setFormError('');

    try {
      if (editing === 'new') {
        await api.post('/events', payload);
        handleChanged('Event created.');
      } else {
        await api.put(`/events/${editing.id}`, payload);
        handleChanged('Event updated.');
      }

      setEditing(null);
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <AdminTabs />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">Manage events</h1>
          <p className="mt-1 text-slate-500">
            Upcoming events. Events that already started can no longer be booked.
          </p>
        </div>

        {editing === null && (
          <button
            type="button"
            onClick={() => openForm('new')}
            className="rounded-lg bg-indigo-600 px-4 py-2 font-medium text-white hover:bg-indigo-700"
          >
            Add event
          </button>
        )}
      </div>

      <Alert type="success">{notice}</Alert>
      <Alert>{error}</Alert>

      {editing !== null && (
        <EventForm
          key={editing === 'new' ? 'new' : editing.id}
          initial={editing === 'new' ? null : editing}
          onSubmit={handleSave}
          onCancel={() => setEditing(null)}
          submitting={saving}
          error={formError}
        />
      )}

      {events === null && !error ? (
        <p className="py-12 text-center text-slate-500">
          Loading events...
        </p>
      ) : events && events.length === 0 ? (
        <div className="rounded-2xl bg-white py-12 text-center ring-1 ring-slate-200">
          <p className="font-medium">No upcoming events</p>
          <p className="mt-1 text-sm text-slate-500">
            Use "Add event" to create one.
          </p>
        </div>
      ) : (
        <ul className="space-y-4">
          {(events ?? []).map((event) => (
            <AdminEventRow
              key={event.id}
              event={event}
              onEdit={openForm}
              onChanged={handleChanged}
              onError={handleRowError}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
