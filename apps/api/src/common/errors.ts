import { ArgumentsHost, Catch, ExceptionFilter, HttpException, Logger } from '@nestjs/common';
import type { ApiErrorBody } from '@podocare/contracts';
import type { Response } from 'express';
import { ZodValidationException } from 'nestjs-zod';
import type { ZodError } from 'zod';

/** Error de negocio con un código estable que los clientes pueden tratar. */
export class AppError extends HttpException {
  constructor(
    status: number,
    readonly code: string,
    message: string,
  ) {
    super(message, status);
  }
}
export const notFound = (what: string) =>
  new AppError(404, 'NOT_FOUND', `${what}: no existe o no tienes acceso`);
export const forbidden = (message = 'No tienes permiso para hacer esto') =>
  new AppError(403, 'FORBIDDEN', message);
export const conflict = (code: string, message: string) => new AppError(409, code, message);

/** Postgres avisa con 23P01 (exclusión), 23505 (único), 40P01 (interbloqueo)… El código puede venir anidado. */
export function hasPgCode(error: unknown, code: string): boolean {
  for (let e = error as Record<string, unknown> | undefined, i = 0; e && i < 6; i++) {
    if (
      e.code === code ||
      e.originalCode === code ||
      (typeof e.message === 'string' && e.message.includes(code))
    )
      return true;
    const meta = e.meta as Record<string, unknown> | undefined;
    e = (e.cause ?? meta?.driverAdapterError ?? undefined) as Record<string, unknown> | undefined;
  }
  return false;
}
export const isUniqueViolation = (e: unknown) =>
  (e as { code?: string })?.code === 'P2002' || hasPgCode(e, '23505');

@Catch()
export class ErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger('Error');

  catch(error: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    const body = this.toBody(error);
    if (body.statusCode >= 500)
      this.logger.error(error instanceof Error ? error.stack : String(error));
    res.status(body.statusCode).json(body);
  }

  private toBody(error: unknown): ApiErrorBody {
    if (error instanceof ZodValidationException) {
      const issues = (error.getZodError() as ZodError).issues.map((i) => ({
        path: i.path.join('.'),
        message: i.message,
      }));
      return {
        statusCode: 400,
        code: 'VALIDATION',
        message: issues[0]?.message ?? 'Datos no válidos',
        issues,
      };
    }
    if (error instanceof AppError)
      return { statusCode: error.getStatus(), code: error.code, message: error.message };
    if (error instanceof HttpException) {
      const statusCode = error.getStatus();
      const known: Record<number, [string, string]> = {
        400: ['VALIDATION', 'Datos no válidos'],
        404: ['NOT_FOUND', 'No encontrado'],
        429: ['RATE_LIMITED', 'Demasiados intentos. Espera un minuto y vuelve a probar.'],
      };
      const [code, message] = known[statusCode] ?? ['HTTP_ERROR', error.message];
      return { statusCode, code, message };
    }
    // body-parser: JSON roto o cuerpo demasiado grande
    const status = (error as { status?: number })?.status;
    if (status && status >= 400 && status < 500)
      return { statusCode: status, code: 'VALIDATION', message: 'Petición no válida' };
    return { statusCode: 500, code: 'INTERNAL', message: 'Error interno. Inténtalo de nuevo.' };
  }
}
