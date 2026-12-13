import { AppError } from '../errors/AppError';

// Reads an optional query-string value. Missing or blank means "no filter";
// anything that is not a single string (for example ?name=a&name=b) is rejected.
export function readOptionalText(value: unknown, label: string): string | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (typeof value !== 'string') {
    throw new AppError(400, `${label} must be a single value`);
  }
  const trimmed = value.trim();
  return trimmed === '' ? undefined : trimmed;
}