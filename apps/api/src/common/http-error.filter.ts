import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus } from '@nestjs/common';
import { type Request, type Response } from 'express';

type ErrorBody = {
  error: {
    code: string;
    message: string;
    requestId: string;
  };
};

@Catch()
export class HttpErrorFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    const status =
      exception instanceof HttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;

    const body = this.buildBody(exception, request.requestId ?? 'unknown');
    response.status(status).json(body);
  }

  private buildBody(exception: unknown, requestId: string): ErrorBody {
    if (exception instanceof HttpException) {
      const response = exception.getResponse();
      if (typeof response === 'object' && response !== null && 'code' in response) {
        return {
          error: {
            code: String(response.code),
            message: String('message' in response ? response.message : exception.message),
            requestId,
          },
        };
      }

      return {
        error: {
          code: exception.name.replace(/Exception$/, '').toUpperCase(),
          message: exception.message,
          requestId,
        },
      };
    }

    return {
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Unexpected server error.',
        requestId,
      },
    };
  }
}
