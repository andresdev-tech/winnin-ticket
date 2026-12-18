import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { AdminGuard } from '../auth/admin.guard';
import { boardRequestLimiter, getClientIp } from '../auth/rate-limit';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import {
  CreateBoardRequestDto,
  createBoardRequestSchema,
  ReviewRequestDto,
  reviewRequestSchema,
} from './requests.schemas';
import { RequestsService } from './requests.service';

@Controller('requests')
export class RequestsController {
  constructor(private readonly requestsService: RequestsService) {}

  // Público: cualquiera puede solicitar una tabla desde la landing
  @Post()
  async create(
    @Req() req: Request,
    @Body(new ZodValidationPipe(createBoardRequestSchema))
    body: CreateBoardRequestDto,
  ) {
    const ip = getClientIp(req);
    boardRequestLimiter.assertAllowed(ip);
    const result = await this.requestsService.create(body);
    boardRequestLimiter.hit(ip);
    return result;
  }

  // Admin: ver solicitudes
  @Get()
  @UseGuards(AdminGuard)
  findAll() {
    return this.requestsService.findAll();
  }

  // Admin: aprobar → crea la tabla y devuelve el token para enviárselo al solicitante
  @Post(':id/approve')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AdminGuard)
  approve(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(reviewRequestSchema)) body: ReviewRequestDto,
  ) {
    return this.requestsService.approve(id, body);
  }

  // Admin: rechazar
  @Post(':id/reject')
  @HttpCode(HttpStatus.OK)
  @UseGuards(AdminGuard)
  reject(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(reviewRequestSchema)) body: ReviewRequestDto,
  ) {
    return this.requestsService.reject(id, body);
  }
}
