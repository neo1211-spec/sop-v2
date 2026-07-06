// Structured error logger
// In production, replace console with Sentry/Datadog SDK
const IS_PROD = process.env.NODE_ENV === 'production';

interface LogEntry {
  level: 'error' | 'warn' | 'info';
  message: string;
  context?: Record<string, unknown>;
  timestamp: string;
}

function log(entry: LogEntry) {
  const line = `[${entry.timestamp}] ${entry.level.toUpperCase()} ${entry.message} ${entry.context ? JSON.stringify(entry.context) : ''}`;
  if (entry.level === 'error') console.error(line);
  else if (entry.level === 'warn') console.warn(line);
  else console.log(line);
}

export function logError(message: string, error?: unknown) {
  log({
    level: 'error',
    message,
    context: error instanceof Error ? { name: error.name, msg: error.message, stack: error.stack?.split('\n').slice(0, 3).join(' | ') } : { raw: String(error) },
    timestamp: new Date().toISOString(),
  });
}

export function logWarn(message: string, ctx?: Record<string, unknown>) {
  log({ level: 'warn', message, context: ctx, timestamp: new Date().toISOString() });
}

export function logInfo(message: string, ctx?: Record<string, unknown>) {
  if (IS_PROD) return; // only log info in dev
  log({ level: 'info', message, context: ctx, timestamp: new Date().toISOString() });
}
