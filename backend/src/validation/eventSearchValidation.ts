import { AppError } from '../errors/AppError';
import { EVENT_CATEGORIES, EventCategory } from '../models/Event';

export interface EventSearchCriteria {
  name?: string;
  venue?: string;
  category?: EventCategory;
  from?: Date;
  to?: Date;
  minPrice?: number;
  maxPrice?: number;
}

const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

// Missing or blank values mean "no filter". Anything that is not a single string is rejected.
function readOptionalText(value: unknown, label: string): string | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (typeof value !== 'string') {
    throw new AppError(400, `${label} must be a single value`);
  }
  const trimmed = value.trim();
  return trimmed === '' ? undefined : trimmed;
}

function readOptionalPrice(value: unknown, label: string): number | undefined {
  const text = readOptionalText(value, label);
  if (text === undefined) {
    return undefined;
  }
  const price = Number(text);
  if (!Number.isFinite(price) || price < 0) {
    throw new AppError(400, `${label} must be a number of 0 or more`);
  }
  return price;
}

// A date-only "to" (2026-12-25) means the END of that day, so events on that day are included.
function readOptionalDate(value: unknown, label: string, endOfDay: boolean): Date | undefined {
  const text = readOptionalText(value, label);
  if (text === undefined) {
    return undefined;
  }
  const isDateOnly = DATE_ONLY_PATTERN.test(text);
  const date = new Date(isDateOnly && endOfDay ? `${text}T23:59:59.999Z` : text);
  if (Number.isNaN(date.getTime())) {
    throw new AppError(400, `${label} must be a valid date`);
  }
  return date;
}

function readOptionalCategory(value: unknown): EventCategory | undefined {
  const text = readOptionalText(value, 'Category');
  if (text === undefined) {
    return undefined;
  }
  if (!EVENT_CATEGORIES.includes(text as EventCategory)) {
    throw new AppError(400, `Category must be one of: ${EVENT_CATEGORIES.join(', ')}`);
  }
  return text as EventCategory;
}

export function parseSearchCriteria(query: Record<string, unknown>): EventSearchCriteria {
  const criteria: EventSearchCriteria = {
    name: readOptionalText(query.name, 'Name'),
    venue: readOptionalText(query.venue, 'Venue'),
    category: readOptionalCategory(query.category),
    from: readOptionalDate(query.from, 'From date', false),
    to: readOptionalDate(query.to, 'To date', true),
    minPrice: readOptionalPrice(query.minPrice, 'Minimum price'),
    maxPrice: readOptionalPrice(query.maxPrice, 'Maximum price'),
  };

  if (criteria.from && criteria.to && criteria.from.getTime() > criteria.to.getTime()) {
    throw new AppError(400, 'From date must not be after the to date');
  }
  if (
    criteria.minPrice !== undefined &&
    criteria.maxPrice !== undefined &&
    criteria.minPrice > criteria.maxPrice
  ) {
    throw new AppError(400, 'Minimum price must not be higher than the maximum price');
  }

  return criteria;
}