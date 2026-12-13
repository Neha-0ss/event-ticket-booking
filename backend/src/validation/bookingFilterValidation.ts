import { AppError } from '../errors/AppError';
import { BOOKING_STATUSES, BookingStatus } from '../models/Booking';
import { isObjectId } from './objectId';

export interface BookingFilters {
  event?: string;
  status?: BookingStatus;
}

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

export function parseBookingFilters(query: Record<string, unknown>): BookingFilters {
  const event = readOptionalText(query.event, 'Event');
  const status = readOptionalText(query.status, 'Status');

  if (event !== undefined && !isObjectId(event)) {
    throw new AppError(400, 'Event filter must be a valid event id');
  }
  if (status !== undefined && !BOOKING_STATUSES.includes(status as BookingStatus)) {
    throw new AppError(400, `Status must be one of: ${BOOKING_STATUSES.join(', ')}`);
  }

  return { event, status: status as BookingStatus | undefined };
}