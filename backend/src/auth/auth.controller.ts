import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import { z } from 'zod';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { verifyAdminCode } from './admin.guard';

const verifyCodeSchema = z.object({
  code: z.string().min(1, 'El código es obligatorio'),
});

type VerifyCodeDto = z.infer<typeof verifyCodeSchema>;

@Controller('auth')
export class AuthController {
  @Post('verify')
  @HttpCode(HttpStatus.OK)
  verify(@Body(new ZodValidationPipe(verifyCodeSchema)) body: VerifyCodeDto) {
    if (!verifyAdminCode(body.code)) {
      throw new UnauthorizedException('Código administrativo incorrecto');
    }

    return {
      authenticated: true,
      message: 'Acceso administrativo concedido',
    };
  }
}
