const MONGO_DUPLICATE_KEY_CODE = 11000;

// True when MongoDB rejected a write because of a unique index (e.g. same email or event code).
export function isDuplicateKeyError(error: unknown): boolean {
  return (error as { code?: number } | null)?.code === MONGO_DUPLICATE_KEY_CODE;
}