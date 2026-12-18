import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { timingSafeEqual } from 'crypto';
import type { Request } from 'express';
import { failedAuthLimiter, getClientIp, getHeader } from './rate-limit';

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

export function getAdminHeader(request: Request): string | undefined {
  return getHeader(request, 'x-admin-code');
}

/**
 * Verifica el código aplicando el límite de intentos por IP.
 * Lanza 429 si la IP está bloqueada. Devuelve true/false según el código.
 */
export function checkAdminCodeWithLimit(
  request: Request,
  providedCode: string | undefined,
): boolean {
  // Sin código no es un intento de adivinarlo: 401 normal, sin sumar al límite
  if (!providedCode) {
    return false;
  }

  const ip = getClientIp(request);
  failedAuthLimiter.assertAllowed(ip);
  if (verifyAdminCode(providedCode)) {
    failedAuthLimiter.reset(ip);
    return true;
  }
  failedAuthLimiter.hit(ip);
  return false;
}

@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();

    if (!checkAdminCodeWithLimit(request, getAdminHeader(request))) {
      throw new UnauthorizedException(
        'Código administrativo inválido o faltante',
      );
    }

    return true;
  }
}
