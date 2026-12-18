import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import { z } from 'zod';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { PrismaService } from '../prisma/prisma.service';
import { checkAdminCodeWithLimit } from './admin.guard';
import { hashBoardToken } from './board-token';
import { failedAuthLimiter, getClientIp } from './rate-limit';

const verifyCodeSchema = z.object({
  code: z.string().min(1, 'El código es obligatorio'),
});
type VerifyCodeDto = z.infer<typeof verifyCodeSchema>;

const ownerLoginSchema = z.object({
  token: z.string().trim().min(1, 'El token es obligatorio').max(64),
});
type OwnerLoginDto = z.infer<typeof ownerLoginSchema>;

@Controller('auth')
export class AuthController {
  constructor(private readonly prisma: PrismaService) {}

  @Post('verify')
  @HttpCode(HttpStatus.OK)
  verify(
    @Req() req: Request,
    @Body(new ZodValidationPipe(verifyCodeSchema)) body: VerifyCodeDto,
  ) {
    if (!checkAdminCodeWithLimit(req, body.code)) {
      throw new UnauthorizedException('Código administrativo incorrecto');
    }

    return {
      authenticated: true,
      message: 'Acceso administrativo concedido',
    };
  }

  // Dueño de una tabla: intercambia su token por los datos de su tabla
  @Post('owner')
  @HttpCode(HttpStatus.OK)
  async ownerLogin(
    @Req() req: Request,
    @Body(new ZodValidationPipe(ownerLoginSchema)) body: OwnerLoginDto,
  ) {
    const ip = getClientIp(req);
    failedAuthLimiter.assertAllowed(ip);

    const board = await this.prisma.board.findUnique({
      where: { accessTokenHash: hashBoardToken(body.token) },
      select: { id: true, name: true },
    });

    if (!board) {
      failedAuthLimiter.hit(ip);
      throw new UnauthorizedException('Token de acceso inválido');
    }

    failedAuthLimiter.reset(ip);
    return { boardId: board.id, boardName: board.name };
  }
}
