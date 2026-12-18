import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { RequestStatus } from '@prisma/client';
import { generateBoardToken, hashBoardToken } from '../auth/board-token';
import { buildBoardCreateData } from '../boards/boards.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBoardRequestDto, ReviewRequestDto } from './requests.schemas';

function serialize<T extends { ticketPrice: unknown }>(item: T) {
  return {
    ...item,
    ticketPrice: item.ticketPrice ? Number(item.ticketPrice) : null,
  };
}

@Injectable()
export class RequestsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateBoardRequestDto) {
    const request = await this.prisma.boardRequest.create({
      data: {
        requesterName: dto.requesterName,
        contactMethod: dto.contactMethod,
        contactValue: dto.contactValue,
        boardName: dto.boardName,
        description: dto.description || null,
        size: dto.size,
        ticketPrice: dto.ticketPrice ?? null,
        message: dto.message || null,
      },
      select: { id: true, createdAt: true },
    });

    return {
      id: request.id,
      message:
        'Solicitud enviada. El administrador te contactará con tu token de acceso.',
    };
  }

  async findAll() {
    const requests = await this.prisma.boardRequest.findMany({
      orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
      take: 200,
    });
    return requests.map(serialize);
  }

  private async getPending(id: string) {
    const request = await this.prisma.boardRequest.findUnique({ where: { id } });
    if (!request) {
      throw new NotFoundException('Solicitud no encontrada');
    }
    if (request.status !== RequestStatus.PENDIENTE) {
      throw new BadRequestException('Esta solicitud ya fue revisada');
    }
    return request;
  }

  /** Aprueba: crea la tabla y devuelve el token en claro UNA sola vez. */
  async approve(id: string, dto: ReviewRequestDto) {
    const request = await this.getPending(id);
    const accessToken = generateBoardToken();

    const board = await this.prisma.$transaction(async (tx) => {
      const created = await tx.board.create({
        data: buildBoardCreateData({
          name: request.boardName,
          description: request.description ?? undefined,
          ticketPrice: request.ticketPrice ? Number(request.ticketPrice) : null,
          size: request.size,
          ownerName: request.requesterName,
          accessTokenHash: hashBoardToken(accessToken),
        }),
        select: { id: true, name: true },
      });

      // Solo se aprueba si sigue pendiente (evita doble aprobación simultánea)
      const { count } = await tx.boardRequest.updateMany({
        where: { id, status: RequestStatus.PENDIENTE },
        data: {
          status: RequestStatus.APROBADA,
          boardId: created.id,
          adminNote: dto.adminNote || null,
        },
      });
      if (count === 0) {
        throw new BadRequestException('Esta solicitud ya fue revisada');
      }
      return created;
    });

    return {
      requestId: id,
      board,
      accessToken,
      contactMethod: request.contactMethod,
      contactValue: request.contactValue,
      requesterName: request.requesterName,
    };
  }

  async reject(id: string, dto: ReviewRequestDto) {
    await this.getPending(id);
    const updated = await this.prisma.boardRequest.update({
      where: { id },
      data: { status: RequestStatus.RECHAZADA, adminNote: dto.adminNote || null },
    });
    return serialize(updated);
  }
}
