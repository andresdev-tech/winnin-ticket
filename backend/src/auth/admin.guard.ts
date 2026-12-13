import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { timingSafeEqual } from 'crypto';
import type { Request } from 'express';

export function verifyAdminCode(providedCode: string | undefined): boolean {
  const expectedCode = process.env.ADMIN_ACCESS_CODE;
  if (!expectedCode || !providedCode) {
    return false;
  }

  const providedBuf = Buffer.from(providedCode, 'utf8');
  const expectedBuf = Buffer.from(expectedCode, 'utf8');

  if (providedBuf.length !== expectedBuf.length) {
    return false;
  }

  return timingSafeEqual(providedBuf, expectedBuf);
}

@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const rawHeader = request.headers['x-admin-code'];
    const code = Array.isArray(rawHeader) ? rawHeader[0] : rawHeader;

    if (!verifyAdminCode(code)) {
      throw new UnauthorizedException(
        'Código administrativo inválido o faltante',
      );
    }

    return true;
  }
}
