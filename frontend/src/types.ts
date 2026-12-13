export type TicketStatus = 'DISPONIBLE' | 'REGISTRADO' | 'PAGADO';

export interface BoardSummary {
  total: number;
  disponibles: number;
  registrados: number;
  pagados: number;
}

export interface Ticket {
  id: string;
  boardId: string;
  number: number;
  status: TicketStatus;
  buyerName: string | null;
  buyerPhone: string | null;
  updatedAt: string;
}

export interface Board {
  id: string;
  name: string;
  description: string | null;
  ticketPrice: number | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  summary: BoardSummary;
  tickets?: Ticket[];
}

export interface TicketHistoryItem {
  id: string;
  boardId: string;
  ticketId: string;
  ticketNumber: number;
  previousStatus: TicketStatus;
  newStatus: TicketStatus;
  buyerName: string | null;
  buyerPhone: string | null;
  action: string;
  createdAt: string;
}
