import { HttpException, HttpStatus } from '@nestjs/common';
import type { Request } from 'express';

/**
 * Limitador sencillo en memoria por clave (normalmente la IP).
 * En serverless cada instancia lleva su propio contador: frena abusos,
 * pero no es un límite exacto global.
 */
export class RateLimiter {
  private readonly hits = new Map<string, { count: number; firstAt: number }>();

  constructor(
    private readonly max: number,
    private readonly windowMs: number,
    private readonly message: string,
  ) {}

  private current(key: string) {
    const entry = this.hits.get(key);
    if (entry && Date.now() - entry.firstAt > this.windowMs) {
      this.hits.delete(key);
      return undefined;
    }
    return entry;
  }

  /** Lanza 429 si la clave ya alcanzó el máximo. */
  assertAllowed(key: string) {
    const entry = this.current(key);
    if (entry && entry.count >= this.max) {
      throw new HttpException(this.message, HttpStatus.TOO_MANY_REQUESTS);
    }
  }

  hit(key: string) {
    const entry = this.current(key);
    if (!entry) {
      this.hits.set(key, { count: 1, firstAt: Date.now() });
    } else {
      entry.count += 1;
    }
  }

  reset(key: string) {
    this.hits.delete(key);
  }
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers['x-forwarded-for'];
  const first = Array.isArray(forwarded) ? forwarded[0] : forwarded;
  return first?.split(',')[0].trim() || request.ip || 'unknown';
}

export function getHeader(request: Request, name: string): string | undefined {
  const raw = request.headers[name];
  return Array.isArray(raw) ? raw[0] : raw;
}

/** Intentos fallidos de código admin o token de tabla: 5 cada 15 min por IP. */
export const failedAuthLimiter = new RateLimiter(
  5,
  15 * 60 * 1000,
  'Demasiados intentos fallidos. Intenta de nuevo en unos minutos.',
);

/** Solicitudes de tabla enviadas desde la landing: 5 por hora por IP. */
export const boardRequestLimiter = new RateLimiter(
  5,
  60 * 60 * 1000,
  'Has enviado demasiadas solicitudes. Intenta de nuevo más tarde.',
);
