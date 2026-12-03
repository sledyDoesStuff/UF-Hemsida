/**
 * Swish helpers: number validation/formatting, the QR payload and the app link.
 *
 * Swish accepts two kinds of recipients for UF companies:
 *  - Swish Företag "123-nummer": 10 digits starting with 123, shown as "123 456 78 90"
 *  - A private mobile number (e.g. the treasurer's): 10 digits starting with 07,
 *    shown as "070-123 45 67"
 */

export type SwishNumberKind = "business" | "mobile";

export function swishDigits(value: string): string {
  let digits = value.replace(/\D/g, "");
  // +46 70 123 45 67 → 0701234567
  if (digits.startsWith("46") && digits.length === 11) digits = `0${digits.slice(2)}`;
  return digits;
}

export function swishNumberKind(value: string): SwishNumberKind | null {
  const digits = swishDigits(value);
  if (/^123\d{7}$/.test(digits)) return "business";
  if (/^07\d{8}$/.test(digits)) return "mobile";
  return null;
}

export function isValidSwishNumber(value: string): boolean {
  return swishNumberKind(value) !== null;
}

/** "1234567890" → "123 456 78 90", "0701234567" → "070-123 45 67". */
export function formatSwishNumber(value: string): string {
  const digits = swishDigits(value);
  const kind = swishNumberKind(digits);
  if (kind === "business") {
    return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6, 8)} ${digits.slice(8, 10)}`;
  }
  if (kind === "mobile") {
    return `${digits.slice(0, 3)}-${digits.slice(3, 6)} ${digits.slice(6, 8)} ${digits.slice(8, 10)}`;
  }
  return value.trim();
}

/** Swish only accepts a limited character set in the message field (max 50 chars). */
export function sanitizeSwishMessage(message: string): string {
  return message
    .replace(/[^0-9A-Za-zÅÄÖåäöÉéÜü :;.,?!()"'+\-/]/g, "")
    .slice(0, 50);
}

/**
 * Pre-filled Swish QR payload: C{number};{amount};{message};{editable}.
 * The last field 0 locks all fields so the buyer can't change amount or message.
 * Scan it with the Swish app's QR scanner.
 */
export function swishQrPayload(number: string, amountSek: number, reference: string): string {
  const amount = Number.isInteger(amountSek) ? String(amountSek) : amountSek.toFixed(2);
  return `C${swishDigits(number)};${amount};${sanitizeSwishMessage(reference)};0`;
}

/** Opens the Swish app pre-filled on mobile devices. */
export function swishAppUrl(number: string, amountSek: number, reference: string): string {
  const data = {
    version: 1,
    payee: { value: swishDigits(number) },
    amount: { value: amountSek },
    message: { value: sanitizeSwishMessage(reference), editable: false },
  };
  return `swish://payment?data=${encodeURIComponent(JSON.stringify(data))}`;
}
