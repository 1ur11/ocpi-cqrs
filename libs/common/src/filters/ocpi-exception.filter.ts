import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Response } from 'express';
import {
  LocationNotFoundException,
  EvseNotFoundException,
  ConnectorNotFoundException,
  EvseNotAvailableException,
  SessionNotFoundException,
  SessionInvariantViolationException,
  ConcurrencyConflictException,
} from '@app/domain';
import { ocpiError } from '../ocpi-response.js';
import { OcpiStatusCode } from '../ocpi-status-codes.js';

/**
 * Global exception filter that maps domain and HTTP exceptions to
 * OCPI 2.2.1 response envelopes with appropriate HTTP status codes.
 *
 * Domain exceptions → specific OCPI status codes and HTTP statuses.
 * NestJS HttpExceptions → pass through with OCPI envelope.
 * Unknown errors → 500 SERVER_ERROR.
 */
@Catch()
export class OcpiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(OcpiExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    const { status, body } = this.resolve(exception);

    if (status >= 500) {
      this.logger.error(
        exception instanceof Error ? exception.message : String(exception),
        exception instanceof Error ? exception.stack : undefined,
      );
    }

    response.status(status).json(body);
  }

  private resolve(exception: unknown): { status: number; body: object } {
    // ── Domain exceptions ───────────────────────────────────────────────────

    if (
      exception instanceof LocationNotFoundException ||
      exception instanceof EvseNotFoundException ||
      exception instanceof ConnectorNotFoundException
    ) {
      return {
        status: HttpStatus.NOT_FOUND,
        body: ocpiError(OcpiStatusCode.UNKNOWN_LOCATION, exception.message),
      };
    }

    if (exception instanceof SessionNotFoundException) {
      return {
        status: HttpStatus.NOT_FOUND,
        body: ocpiError(OcpiStatusCode.CLIENT_ERROR, exception.message),
      };
    }

    if (exception instanceof EvseNotAvailableException) {
      return {
        status: HttpStatus.CONFLICT,
        body: ocpiError(OcpiStatusCode.CLIENT_ERROR, exception.message),
      };
    }

    if (exception instanceof SessionInvariantViolationException) {
      return {
        status: HttpStatus.UNPROCESSABLE_ENTITY,
        body: ocpiError(OcpiStatusCode.CLIENT_ERROR, exception.message),
      };
    }

    if (exception instanceof ConcurrencyConflictException) {
      return {
        status: HttpStatus.CONFLICT,
        body: ocpiError(OcpiStatusCode.SERVER_ERROR, exception.message),
      };
    }

    // ── NestJS HttpExceptions (e.g. ValidationPipe, NotFoundException) ──────

    if (exception instanceof HttpException) {
      const httpStatus = exception.getStatus() as HttpStatus;
      const exceptionResponse = exception.getResponse();

      // ValidationPipe produces an object with { message: string[] }
      const message =
        typeof exceptionResponse === 'object' &&
        exceptionResponse !== null &&
        'message' in exceptionResponse
          ? (exceptionResponse as { message: string | string[] }).message
          : exception.message;

      const flatMessage = Array.isArray(message) ? message.join('; ') : message;
      const ocpiCode =
        httpStatus === HttpStatus.NOT_FOUND
          ? OcpiStatusCode.UNKNOWN_LOCATION
          : httpStatus < HttpStatus.INTERNAL_SERVER_ERROR
            ? OcpiStatusCode.INVALID_PARAMETERS
            : OcpiStatusCode.SERVER_ERROR;

      return {
        status: httpStatus,
        body: ocpiError(ocpiCode, flatMessage),
      };
    }

    // ── Unknown / unhandled errors ──────────────────────────────────────────

    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      body: ocpiError(
        OcpiStatusCode.SERVER_ERROR,
        'An unexpected error occurred',
      ),
    };
  }
}
