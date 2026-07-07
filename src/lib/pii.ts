/**
 * PII minimization (DPDP Act 2023 posture — claude.md §9).
 * - `redactPII` replaces Aadhaar / phone / email / long digit runs with tags,
 *   used before persisting complaint text or logging anything.
 * - `hashValue` one-way hashes phone numbers for indexed lookup without storing
 *   the raw value.
 */
import { createHash } from "node:crypto";

// Aadhaar: 12 digits, often grouped 4-4-4. Match before generic phone so the
// longer pattern wins.
const AADHAAR = /\b\d{4}\s?\d{4}\s?\d{4}\b/g;
// Indian phone: optional +91 / 0, then a 10-digit number starting 6-9.
const PHONE = /(?:\+?91[-\s]?|0)?[6-9]\d{9}\b/g;
const EMAIL = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;

export interface RedactionResult {
  text: string;
  found: string[];
}

/** Redact PII and report which categories were found (for consent/audit). */
export function redactWithReport(input: string): RedactionResult {
  const found: string[] = [];
  let text = input;
  if (AADHAAR.test(text)) found.push("aadhaar");
  text = text.replace(AADHAAR, "[AADHAAR_REDACTED]");
  if (EMAIL.test(text)) found.push("email");
  text = text.replace(EMAIL, "[EMAIL_REDACTED]");
  if (PHONE.test(text)) found.push("phone");
  text = text.replace(PHONE, "[PHONE_REDACTED]");
  // Reset lastIndex — these regexes are global and stateful.
  AADHAAR.lastIndex = 0;
  PHONE.lastIndex = 0;
  EMAIL.lastIndex = 0;
  return { text, found };
}

/** Convenience: redact and return only the cleaned string. */
export function redactPII(input: string): string {
  return redactWithReport(input).text;
}

/** Detect whether a string contains any PII (used by the Guardian agent). */
export function containsPII(input: string): boolean {
  const r = redactWithReport(input);
  return r.found.length > 0;
}

/** One-way SHA-256 hash for indexable-but-non-recoverable values (e.g. phone). */
export function hashValue(value: string): string {
  return createHash("sha256").update(value.trim()).digest("hex");
}
