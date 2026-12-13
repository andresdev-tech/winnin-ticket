import { Injectable, NotFoundException } from '@nestjs/common';
import { TicketStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBoardDto, UpdateTicketDto } from './boards.schemas';

@Injectable()
export class BoardsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    const boards = await this.prisma.board.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        tickets: {
          select: { status: true },
        },
      },
    });

    return boards.map(({ tickets, ...board }) => {
      const summary = {
        total: tickets.length,
        disponibles: tickets.filter((t) => t.status === TicketStatus.DISPONIBLE)
          .length,
        registrados: tickets.filter((t) => t.status === TicketStatus.REGISTRADO)
          .length,
        pagados: tickets.filter((t) => t.status === TicketStatus.PAGADO).length,
      };
      return {
        ...board,
        ticketPrice: board.ticketPrice ? Number(board.ticketPrice) : null,
        summary,
      };
    });
  }

  async findOne(boardId: string) {
    const board = await this.prisma.board.findUnique({
      where: { id: boardId },
      include: {
        tickets: {
          orderBy: { number: 'asc' },
        },
      },
    });

    if (!board) {
      throw new NotFoundException('Tabla no encontrada');
    }

    const summary = {
      total: board.tickets.length,
      disponibles: board.tickets.filter(
        (t) => t.status === TicketStatus.DISPONIBLE,
      ).length,
      registrados: board.tickets.filter(
        (t) => t.status === TicketStatus.REGISTRADO,
      ).length,
      pagados: board.tickets.filter((t) => t.status === TicketStatus.PAGADO)
        .length,
    };

    return {
      ...board,
      ticketPrice: board.ticketPrice ? Number(board.ticketPrice) : null,
      summary,
    };
  }

  async create(dto: CreateBoardDto) {
    const board = await this.prisma.board.create({
      data: {
        name: dto.name,
        description: dto.description ? dto.description : null,
        ticketPrice: dto.ticketPrice ?? null,
        tickets: {
          create: Array.from({ length: 101 }, (_, i) => ({
            number: i,
            status: TicketStatus.DISPONIBLE,
          })),
        },
      },
      include: {
        tickets: {
          orderBy: { number: 'asc' },
        },
      },
    });

    return {
      ...board,
      ticketPrice: board.ticketPrice ? Number(board.ticketPrice) : null,
      summary: {
        total: 101,
        disponibles: 101,
        registrados: 0,
        pagados: 0,
      },
    };
  }

  async remove(boardId: string) {
    const board = await this.prisma.board.findUnique({
      where: { id: boardId },
    });
    if (!board) {
      throw new NotFoundException('Tabla no encontrada');
    }

    await this.prisma.board.delete({ where: { id: boardId } });
    return { deleted: true, id: boardId };
  }

  async updateTicket(
    boardId: string,
    ticketNumber: number,
    dto: UpdateTicketDto,
  ) {
    const existing = await this.prisma.ticket.findUnique({
      where: {
        boardId_number: {
          boardId,
          number: ticketNumber,
        },
      },
    });

    if (!existing) {
      throw new NotFoundException(
        `No se encontró el número ${ticketNumber} en esta tabla`,
      );
    }

    const cleanName = dto.buyerName?.trim() || null;
    const cleanPhone = dto.buyerPhone?.trim() || null;

    // Regla automática: si se ingresa nombre y no se especificó estado explícito, pasa a REGISTRADO
    let nextStatus: TicketStatus;
    if (dto.status) {
      nextStatus = dto.status as TicketStatus;
    } else if (cleanName) {
      nextStatus =
        existing.status === TicketStatus.PAGADO
          ? TicketStatus.PAGADO
          : TicketStatus.REGISTRADO;
    } else {
      nextStatus = TicketStatus.DISPONIBLE;
    }

    const finalBuyerName =
      nextStatus === TicketStatus.DISPONIBLE ? null : cleanName;
    const finalBuyerPhone =
      nextStatus === TicketStatus.DISPONIBLE ? null : cleanPhone;

    let action = 'ACTUALIZADO';
    if (nextStatus === TicketStatus.DISPONIBLE) {
      action = 'LIBERADO';
    } else if (
      existing.status === TicketStatus.DISPONIBLE &&
      nextStatus === TicketStatus.REGISTRADO
    ) {
      action = 'REGISTRADO';
    } else if (nextStatus === TicketStatus.PAGADO) {
      action =
        existing.status === TicketStatus.PAGADO
          ? 'DATOS_ACTUALIZADOS'
          : 'MARCADO_PAGADO';
    }

    const [updatedTicket] = await this.prisma.$transaction([
      this.prisma.ticket.update({
        where: { id: existing.id },
        data: {
          status: nextStatus,
          buyerName: finalBuyerName,
          buyerPhone: finalBuyerPhone,
        },
      }),
      this.prisma.ticketHistory.create({
        data: {
          boardId,
          ticketId: existing.id,
          ticketNumber: existing.number,
          previousStatus: existing.status,
          newStatus: nextStatus,
          buyerName: finalBuyerName,
          buyerPhone: finalBuyerPhone,
          action,
        },
      }),
    ]);

    return updatedTicket;
  }

  async getHistory(boardId: string) {
    const board = await this.prisma.board.findUnique({
      where: { id: boardId },
      select: { id: true },
    });
    if (!board) {
      throw new NotFoundException('Tabla no encontrada');
    }

    return this.prisma.ticketHistory.findMany({
      where: { boardId },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
  }
}
