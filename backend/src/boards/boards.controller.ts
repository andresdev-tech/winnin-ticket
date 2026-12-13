import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { AdminGuard } from '../auth/admin.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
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
  constructor(private readonly boardsService: BoardsService) {}

  // Público: listar todas las tablas y su resumen
  @Get()
  findAll() {
    return this.boardsService.findAll();
  }

  // Público: ver una tabla específica con sus 101 números (0 al 100)
  @Get(':boardId')
  findOne(@Param('boardId') boardId: string) {
    return this.boardsService.findOne(boardId);
  }

  // Admin: crear una nueva tabla (genera automáticamente 0..100)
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

  // Admin: actualizar número (0 al 100) y registrar historial
  @Patch(':boardId/tickets/:number')
  @UseGuards(AdminGuard)
  updateTicket(
    @Param('boardId') boardId: string,
    @Param('number', new ZodValidationPipe(ticketNumberSchema))
    ticketNumber: number,
    @Body(new ZodValidationPipe(updateTicketSchema)) body: UpdateTicketDto,
  ) {
    return this.boardsService.updateTicket(boardId, ticketNumber, body);
  }

  // Admin: consultar historial completo de movimientos de la tabla
  @Get(':boardId/history')
  @UseGuards(AdminGuard)
  getHistory(@Param('boardId') boardId: string) {
    return this.boardsService.getHistory(boardId);
  }
}
