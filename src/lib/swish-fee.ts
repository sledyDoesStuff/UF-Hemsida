import "server-only";

import { formatSwishNumber, isValidSwishNumber, swishDigits } from "@/lib/swish";

/**
 * Paying the registration fee with Swish straight to the people running
 * UFtorget (migration 006). Switched on by FEE_SWISH_NUMBER; an admin
 * (ADMIN_EMAILS, src/lib/admin.ts) approves each payment on /admin.
 */
export interface FeeSwishConfig {
  /** Digits only, e.g. 0701234567 or 1234567890. */
  number: string;
  /** "070-123 45 67" / "123 456 78 90" */
  displayNumber: string;
  /** The name the Swish app shows for the number, so payers know it's right. */
  recipientName: string | null;
}

let warned = false;

export function feeSwishConfig(): FeeSwishConfig | null {
  const raw = process.env.FEE_SWISH_NUMBER?.trim();
  if (!raw) return null;
  if (!isValidSwishNumber(raw)) {
    if (!warned) console.warn("[swish-fee] FEE_SWISH_NUMBER is not a valid Swish number, so Swish for the fee is off.");
    warned = true;
    return null;
  }
  return {
    number: swishDigits(raw),
    displayNumber: formatSwishNumber(raw),
    recipientName: process.env.FEE_SWISH_NAME?.trim() || null,
  };
}

/** "UFT-1A2B3C": the same for a company every time, so a retry can reuse the Swish message. */
export function feeSwishReference(companyId: string): string {
  const code = companyId.replace(/[^0-9a-z]/gi, "").slice(0, 6).toUpperCase().padEnd(6, "0");
  return `UFT-${code}`;
}
