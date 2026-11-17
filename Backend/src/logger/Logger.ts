export type LogLevel = 'DEBUG' | 'INFO' | 'SUCCESS' | 'WARN' | 'ERROR' | 'SILENT';

export type PrintableLevel = Exclude<LogLevel, 'SILENT'>;

export interface LogMeta {
  [key: string]: unknown;
}

const WEIGHT: Record<LogLevel, number> = {
  DEBUG: 10,
  INFO: 20,
  SUCCESS: 25,
  WARN: 30,
  ERROR: 40,
  SILENT: 100
};

const COLOR: Record<PrintableLevel, string> = {
  DEBUG: '\u001b[90m',
  INFO: '\u001b[36m',
  SUCCESS: '\u001b[32m',
  WARN: '\u001b[33m',
  ERROR: '\u001b[31m'
};

const RESET = '\u001b[0m';
const DIM = '\u001b[2m';

export class Logger {
  private readonly scope: string;
  private readonly level: LogLevel;
  private readonly threshold: number;
  private readonly colored: boolean;

  constructor(scope = 'pwcs', level: LogLevel = 'INFO', colored = true) {
    this.scope = scope;
    this.level = level;
    this.threshold = WEIGHT[level];
    this.colored = colored && process.env.NO_COLOR === undefined && Boolean(process.stdout.isTTY);
  }

  child(scope: string): Logger {
    return new Logger(`${this.scope}:${scope}`, this.level, this.colored);
  }

  debug(message: string, meta?: LogMeta): void {
    this.emit('DEBUG', message, meta);
  }

  info(message: string, meta?: LogMeta): void {
    this.emit('INFO', message, meta);
  }

  success(message: string, meta?: LogMeta): void {
    this.emit('SUCCESS', message, meta);
  }

  warn(message: string, meta?: LogMeta): void {
    this.emit('WARN', message, meta);
  }

  error(message: string, meta?: LogMeta): void {
    this.emit('ERROR', message, meta);
  }

  request(method: string, path: string, status: number, durationMs: number, meta?: LogMeta): void {
    const level: PrintableLevel = status >= 500 ? 'ERROR' : status >= 400 ? 'WARN' : 'SUCCESS';
    this.emit(level, `${method} ${path} ${status} ${durationMs.toFixed(1)}ms`, meta);
  }

  private emit(level: PrintableLevel, message: string, meta?: LogMeta): void {
    if (WEIGHT[level] < this.threshold) {
      return;
    }

    const stamp = new Date().toISOString();
    const label = level.padEnd(7, ' ');
    const color = this.colored ? COLOR[level] : '';
    const reset = this.colored ? RESET : '';
    const dim = this.colored ? DIM : '';
    const details = meta && Object.keys(meta).length > 0 ? ` ${dim}${JSON.stringify(meta)}${reset}` : '';
    const line = `${dim}${stamp}${reset} ${color}${label}${reset} ${this.scope} ${message}${details}`;
    const stream = level === 'ERROR' ? process.stderr : process.stdout;

    stream.write(`${line}\n`);
  }
}
