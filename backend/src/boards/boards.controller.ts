import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import {
  AdminGuard,
  getAdminHeader,
  verifyAdminCode,
} from '../auth/admin.guard';
import { BoardAccessGuard, tokenOwnsBoard } from '../auth/board-access.guard';
import { getHeader } from '../auth/rate-limit';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateBoardDto,
  createBoardSchema,
  ticketNumberSchema,
  UpdateTicketDto,
  updateTicketSchema,
} from './boards.schemas';
import { BoardsService } from './boards.service';

@Controller('boards')
export class BoardsController {
  constructor(
    private readonly boardsService: BoardsService,
    private readonly prisma: PrismaService,
  ) {}

  // Admin: listar todas las tablas y su resumen
  // (ya no es público: quien tenga el link de la app no ve las tablas de otros)
  @Get()
  @UseGuards(AdminGuard)
  findAll() {
    return this.boardsService.findAll();
  }

  // Público con el link: ver una tabla con sus números (00 hasta size-1).
  // Los datos del comprador solo se incluyen para el admin o el dueño de la tabla.
  @Get(':boardId')
  async findOne(@Param('boardId') boardId: string, @Req() req: Request) {
    const includeBuyerData =
      verifyAdminCode(getAdminHeader(req)) ||
      (await tokenOwnsBoard(
        this.prisma,
        boardId,
        getHeader(req, 'x-board-token'),
      ));
    return this.boardsService.findOne(boardId, includeBuyerData);
  }

  // Admin: crear una nueva tabla (genera automáticamente 00..size-1, máx. 00-99)
  @Post()
  @UseGuards(AdminGuard)
  create(
    @Body(new ZodValidationPipe(createBoardSchema)) body: CreateBoardDto,
  ) {
    return this.boardsService.create(body);
  }

  // Admin: eliminar una tabla
  @Delete(':boardId')
  @UseGuards(AdminGuard)
  remove(@Param('boardId') boardId: string) {
    return this.boardsService.remove(boardId);
  }

  // Admin: generar (o regenerar) el token de acceso del dueño de la tabla.
  // El token anterior deja de funcionar.
  @Post(':boardId/token')
  @UseGuards(AdminGuard)
  regenerateToken(@Param('boardId') boardId: string) {
    return this.boardsService.regenerateToken(boardId);
  }

  // Admin o dueño: actualizar número (00 al 99) y registrar historial
  @Patch(':boardId/tickets/:number')
  @UseGuards(BoardAccessGuard)
  updateTicket(
    @Param('boardId') boardId: string,
    @Param('number', new ZodValidationPipe(ticketNumberSchema))
    ticketNumber: number,
    @Body(new ZodValidationPipe(updateTicketSchema)) body: UpdateTicketDto,
  ) {
    return this.boardsService.updateTicket(boardId, ticketNumber, body);
  }

  // Admin o dueño: consultar historial de movimientos de la tabla
  @Get(':boardId/history')
  @UseGuards(BoardAccessGuard)
  getHistory(@Param('boardId') boardId: string) {
    return this.boardsService.getHistory(boardId);
  }
}
