export const CATEGORIES = ['concert', 'conference', 'sports', 'theatre'];

const CATEGORY_PLURALS = {
  concert: 'Concerts',
  conference: 'Conferences',
  sports: 'Sports',
  theatre: 'Theatre',
};

// "All events" has an empty value, which means "no category filter".
export const CATEGORY_CHIPS = [
  { value: '', label: 'All events' },
  ...CATEGORIES.map((category) => ({ value: category, label: CATEGORY_PLURALS[category] })),
];

export const EMPTY_FILTERS = {
  name: '',
  venue: '',
  category: '',
  from: '',
  to: '',
  minPrice: '',
  maxPrice: '',
};

const priceFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2,
});

const dateFormatter = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
const monthFormatter = new Intl.DateTimeFormat('en-IN', { month: 'short' });

export function formatPrice(amount) {
  return priceFormatter.format(amount);
}

export function formatDateTime(iso) {
  return dateFormatter.format(new Date(iso));
}

export function formatMonth(iso) {
  return monthFormatter.format(new Date(iso));
}

export function formatDay(iso) {
  return String(new Date(iso).getDate());
}

export function hasStarted(iso) {
  return new Date(iso).getTime() <= Date.now();
}

export function categoryLabel(category) {
  return category.charAt(0).toUpperCase() + category.slice(1);
}

// The last 8 characters of a database id make a short, readable booking reference.
export function shortId(id) {
  return id.slice(-8).toUpperCase();
}

// Converts an ISO date into the "YYYY-MM-DDTHH:mm" text a datetime-local input expects.
export function toDateTimeLocal(iso) {
  const date = new Date(iso);
  const pad = (number) => String(number).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}