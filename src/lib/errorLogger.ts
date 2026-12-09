import type {ErrorSeverity, StructuredLogEntry} from '../types/library';

export interface LogErrorOptions {
  code: string;
  context: string;
  message: string;
  cause?: unknown;
  severity?: ErrorSeverity;
}

type LoggerListener = (entries: StructuredLogEntry[]) => void;

export function normalizeErrorCause(cause: unknown): string {
  if (cause === undefined || cause === null) {
    return 'No underlying cause provided';
  }
  if (cause instanceof Error) {
    return cause.message ? `${cause.name}: ${cause.message}` : cause.name;
  }
  if (typeof cause === 'string') {
    return cause.trim() || 'Empty error message';
  }
  try {
    return JSON.stringify(cause);
  } catch {
    return String(cause);
  }
}

export class StructuredErrorLogger {
  private entries: StructuredLogEntry[] = [];
  private listeners = new Set<LoggerListener>();
  private readonly maxEntries: number;
  private sequence = 0;

  constructor(maxEntries = 100) {
    this.maxEntries = maxEntries;
  }

  public log(options: LogErrorOptions): StructuredLogEntry {
    this.sequence += 1;
    const entry: StructuredLogEntry = {
      id: `log-${Date.now()}-${this.sequence}`,
      code: options.code,
      timestamp: new Date().toISOString(),
      context: options.context,
      message: options.message,
      cause: normalizeErrorCause(options.cause),
      severity: options.severity ?? 'error',
    };

    this.entries = [entry, ...this.entries].slice(0, this.maxEntries);
    this.notify();
    return entry;
  }

  public getEntries(): StructuredLogEntry[] {
    return [...this.entries];
  }

  public clear(): void {
    this.entries = [];
    this.notify();
  }

  public subscribe(listener: LoggerListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public safeExecute<T>(
    operation: () => T,
    fallback: T,
    meta: {code: string; context: string; message: string; severity?: ErrorSeverity},
  ): T {
    try {
      return operation();
    } catch (error) {
      this.log({
        code: meta.code,
        context: meta.context,
        message: meta.message,
        cause: error,
        severity: meta.severity ?? 'error',
      });
      return fallback;
    }
  }

  private notify(): void {
    const snapshot = this.getEntries();
    for (const listener of this.listeners) {
      try {
        listener(snapshot);
      } catch {
        // Defensive guard so a broken subscriber never crashes the logger
      }
    }
  }
}

export const errorLogger = new StructuredErrorLogger();
