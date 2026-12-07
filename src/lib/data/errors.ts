export type DataErrorCode =
  | "not_found"
  | "forbidden"
  | "invalid"
  | "conflict"
  | "unavailable"
  | "unauthenticated"
  | "rate_limited";

/** An error whose message is safe (and meant) to show to the user, in Swedish. */
export class DataError extends Error {
  readonly code: DataErrorCode;

  constructor(code: DataErrorCode, message: string) {
    super(message);
    this.name = "DataError";
    this.code = code;
  }
}

export function httpStatusFor(error: unknown): number {
  if (!(error instanceof DataError)) return 500;
  switch (error.code) {
    case "not_found":
      return 404;
    case "forbidden":
      return 403;
    case "unauthenticated":
      return 401;
    case "conflict":
      return 409;
    case "rate_limited":
      return 429;
    case "unavailable":
      return 503;
    default:
      return 400;
  }
}

export function userMessage(error: unknown, fallback = "Något gick fel. Försök igen om en stund."): string {
  return error instanceof DataError ? error.message : fallback;
}
