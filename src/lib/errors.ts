/**
 * Structured logging + typed errors. The logger NEVER logs PII (claude.md §5, §9).
 * Callers must redact before passing objects here; as a backstop we strip
 * common PII patterns from any string field.
 */
import { redactPII } from "./pii";

export type LogLevel = "info" | "warn" | "error";

interface LogFields {
  [key: string]: unknown;
}

function scrub(fields: LogFields): LogFields {
  const out: LogFields = {};
  for (const [k, v] of Object.entries(fields)) {
    out[k] = typeof v === "string" ? redactPII(v) : v;
  }
  return out;
}

function emit(level: LogLevel, message: string, fields: LogFields = {}): void {
  const line = JSON.stringify({
    level,
    message,
    ...scrub(fields),
    at: new Date().toISOString(),
  });
  // Structured single-line JSON to stdout/stderr — the only sanctioned output.
  if (level === "error") process.stderr.write(line + "\n");
  else process.stdout.write(line + "\n");
}

export const logger = {
  info: (message: string, fields?: LogFields) => emit("info", message, fields),
  warn: (message: string, fields?: LogFields) => emit("warn", message, fields),
  error: (message: string, fields?: LogFields) => emit("error", message, fields),
};

/** Application-level error with an HTTP status and a safe, user-facing code. */
export class AppError extends Error {
  readonly status: number;
  readonly code: string;
  constructor(code: string, message: string, status = 500) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.status = status;
  }
}

export function logError(e: unknown, context?: LogFields): void {
  if (e instanceof AppError) {
    logger.error(e.message, { code: e.code, status: e.status, ...context });
  } else if (e instanceof Error) {
    logger.error(e.message, { name: e.name, ...context });
  } else {
    logger.error("unknown_error", { value: String(e), ...context });
  }
}
