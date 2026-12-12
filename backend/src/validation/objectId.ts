const OBJECT_ID_PATTERN = /^[0-9a-fA-F]{24}$/;

// A malformed id can never match a document, so callers report it as "not found".
export function isObjectId(value: string): boolean {
  return OBJECT_ID_PATTERN.test(value);
}