import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, TicketStatus } from '@prisma/client';
import { generateBoardToken, hashBoardToken } from '../auth/board-token';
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

    return boards.map(({ tickets, accessTokenHash, ...board }) => {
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
        hasOwnerToken: Boolean(accessTokenHash),
        ticketPrice: board.ticketPrice ? Number(board.ticketPrice) : null,
        summary,
      };
    });
  }

  async findOne(boardId: string, includeBuyerData = false) {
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

    const tickets = includeBuyerData
      ? board.tickets
      : board.tickets.map((t) => ({ ...t, buyerName: null, buyerPhone: null }));

    const { accessTokenHash, ...publicBoard } = board;

    return {
      ...publicBoard,
      hasOwnerToken: Boolean(accessTokenHash),
      tickets,
      ticketPrice: board.ticketPrice ? Number(board.ticketPrice) : null,
      summary,
    };
  }

  async create(dto: CreateBoardDto) {
    const { accessTokenHash, ...board } = await this.prisma.board.create({
      data: buildBoardCreateData(dto),
      include: {
        tickets: {
          orderBy: { number: 'asc' },
        },
      },
    });

    return {
      ...board,
      hasOwnerToken: Boolean(accessTokenHash),
      ticketPrice: board.ticketPrice ? Number(board.ticketPrice) : null,
      summary: {
        total: dto.size,
        disponibles: dto.size,
        registrados: 0,
        pagados: 0,
      },
    };
  }

  async regenerateToken(boardId: string) {
    const board = await this.prisma.board.findUnique({
      where: { id: boardId },
      select: { id: true },
    });
    if (!board) {
      throw new NotFoundException('Tabla no encontrada');
    }

    const accessToken = generateBoardToken();
    await this.prisma.board.update({
      where: { id: boardId },
      data: { accessTokenHash: hashBoardToken(accessToken) },
    });

    // El token en claro solo se devuelve aquí, una vez
    return { boardId, accessToken };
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
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.ticket.findUnique({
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

      // Bloqueo optimista: solo actualiza si nadie modificó el ticket desde que lo leímos
      const { count } = await tx.ticket.updateMany({
        where: { id: existing.id, updatedAt: existing.updatedAt },
        data: {
          status: nextStatus,
          buyerName: finalBuyerName,
          buyerPhone: finalBuyerPhone,
        },
      });

      if (count === 0) {
        throw new ConflictException(
          `El número ${ticketNumber} fue modificado por otra persona. Recarga e inténtalo de nuevo.`,
        );
      }

      await tx.ticketHistory.create({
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
      });

      return tx.ticket.findUniqueOrThrow({ where: { id: existing.id } });
    });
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

/** Datos para crear una tabla con sus números 00..size-1 (reutilizado por solicitudes). */
export function buildBoardCreateData(
  dto: CreateBoardDto & { ownerName?: string | null; accessTokenHash?: string | null },
): Prisma.BoardCreateInput {
  return {
    name: dto.name,
    description: dto.description ? dto.description : null,
    ticketPrice: dto.ticketPrice ?? null,
    size: dto.size,
    ownerName: dto.ownerName ?? null,
    accessTokenHash: dto.accessTokenHash ?? null,
    tickets: {
      create: Array.from({ length: dto.size }, (_, i) => ({
        number: i,
        status: TicketStatus.DISPONIBLE,
      })),
    },
  };
}
