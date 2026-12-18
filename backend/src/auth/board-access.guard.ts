import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import { PrismaService } from '../prisma/prisma.service';
import {
  checkAdminCodeWithLimit,
  getAdminHeader,
  verifyAdminCode,
} from './admin.guard';
import { hashBoardToken } from './board-token';
import { failedAuthLimiter, getClientIp, getHeader } from './rate-limit';

/** ¿El token enviado pertenece a esta tabla? (sin límite de intentos) */
export async function tokenOwnsBoard(
  prisma: PrismaService,
  boardId: string,
  token: string | undefined,
): Promise<boolean> {
  if (!token) return false;
  const board = await prisma.board.findFirst({
    where: { id: boardId, accessTokenHash: hashBoardToken(token) },
    select: { id: true },
  });
  return Boolean(board);
}

/**
 * Permite el paso al administrador (x-admin-code) o al dueño de la tabla
 * (x-board-token cuyo hash coincide con la tabla :boardId).
 */
@Injectable()
export class BoardAccessGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const adminCode = getAdminHeader(request);
    const boardToken = getHeader(request, 'x-board-token');

    if (adminCode) {
      if (checkAdminCodeWithLimit(request, adminCode)) return true;
      throw new UnauthorizedException('Código administrativo inválido');
    }

    // Solo un token enviado y erróneo cuenta como intento fallido
    if (boardToken) {
      const ip = getClientIp(request);
      failedAuthLimiter.assertAllowed(ip);
      const rawId = request.params.boardId;
      const boardId = Array.isArray(rawId) ? rawId[0] : rawId;
      if (boardId && (await tokenOwnsBoard(this.prisma, boardId, boardToken))) {
        return true;
      }
      failedAuthLimiter.hit(ip);
    }
    throw new UnauthorizedException(
      'No tienes permiso para modificar esta tabla',
    );
  }
}

export { verifyAdminCode };
