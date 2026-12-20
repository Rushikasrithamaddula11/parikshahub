export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

const LEVEL_PRIORITY: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  service: string;
  message: string;
  correlationId?: string;
  context?: Record<string, unknown>;
  error?: {
    name: string;
    message: string;
    stack?: string;
  };
}

export interface Logger {
  debug(message: string, context?: Record<string, unknown>): void;
  info(message: string, context?: Record<string, unknown>): void;
  warn(message: string, context?: Record<string, unknown>): void;
  error(message: string, error?: unknown, context?: Record<string, unknown>): void;
  child(bindings: Record<string, unknown>): Logger;
}

function parseLogLevel(raw?: string): LogLevel {
  const normalized = (raw ?? 'info').toLowerCase();
  if (normalized === 'debug' || normalized === 'info' || normalized === 'warn' || normalized === 'error') {
    return normalized;
  }
  return 'info';
}

function serializeError(err: unknown): LogEntry['error'] | undefined {
  if (!err) return undefined;
  if (err instanceof Error) {
    return {
      name: err.name,
      message: err.message,
      stack: process.env.NODE_ENV === 'production' ? undefined : err.stack,
    };
  }
  return {
    name: 'UnknownError',
    message: String(err),
  };
}

export interface CreateLoggerOptions {
  service: string;
  level?: LogLevel;
  baseContext?: Record<string, unknown>;
  writer?: (line: string, level: LogLevel) => void;
}

export function createLogger(options: CreateLoggerOptions): Logger {
  const threshold = LEVEL_PRIORITY[options.level ?? parseLogLevel(process.env.LOG_LEVEL)];
  const baseContext = options.baseContext ?? {};
  const write =
    options.writer ??
    ((line: string, level: LogLevel) => {
      if (level === 'error' || level === 'warn') {
        process.stderr.write(`${line}\n`);
      } else {
        process.stdout.write(`${line}\n`);
      }
    });

  const emit = (
    level: LogLevel,
    message: string,
    context?: Record<string, unknown>,
    err?: unknown
  ): void => {
    if (LEVEL_PRIORITY[level] < threshold) return;

    const mergedContext = { ...baseContext, ...context };
    const correlationId =
      typeof mergedContext.correlationId === 'string'
        ? mergedContext.correlationId
        : undefined;

    if (correlationId) {
      delete mergedContext.correlationId;
    }

    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      service: options.service,
      message,
      ...(correlationId ? { correlationId } : {}),
      ...(Object.keys(mergedContext).length > 0 ? { context: mergedContext } : {}),
      ...(err !== undefined ? { error: serializeError(err) } : {}),
    };

    write(JSON.stringify(entry), level);
  };

  return {
    debug: (message, context) => emit('debug', message, context),
    info: (message, context) => emit('info', message, context),
    warn: (message, context) => emit('warn', message, context),
    error: (message, error, context) => emit('error', message, context, error),
    child: (bindings) =>
      createLogger({
        service: options.service,
        level: options.level,
        baseContext: { ...baseContext, ...bindings },
        writer: options.writer,
      }),
  };
}
