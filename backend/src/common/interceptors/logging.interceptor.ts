import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  LoggerService,
  Logger,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { Request } from 'express';

interface StructuredLogEntry {
  timestamp: string;
  level: string;
  context: string;
  message: string;
  method: string;
  url: string;
  durationMs?: number;
  user?: string;
  statusCode?: number;
  error?: boolean;
}

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger(LoggingInterceptor.name);

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest<Request>();
    const { method, url } = request;
    const user = request.user as any;

    const entry: StructuredLogEntry = {
      timestamp: new Date().toISOString(),
      level: 'log',
      context: 'HTTP',
      message: `${method} ${url}`,
      method,
      url,
      user: user?.username ?? 'anonymous',
    };

    if (entry.user === 'anonymous') delete entry.user;

    this.writeLog(entry);

    const now = Date.now();
    return next.handle().pipe(
      tap({
        next: (data) => {
          const ms = Date.now() - now;
          const response = context.switchToHttp().getResponse();
          this.writeLog({
            ...entry,
            durationMs: ms,
            statusCode: response.statusCode,
          });
        },
        error: (err) => {
          const ms = Date.now() - now;
          const response = context.switchToHttp().getResponse();
          const status = err?.getStatus?.() ?? response?.statusCode ?? 500;
          this.writeLog({
            ...entry,
            durationMs: ms,
            statusCode: status,
            error: true,
            level: 'error',
            message: `${method} ${url} - error: ${err?.message ?? 'unknown'}`,
          });
        },
      }),
    );
  }

  private writeLog(entry: StructuredLogEntry): void {
    const { level, ...rest } = entry;
    this.logger[level](JSON.stringify(rest));
  }
}
