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
  size: number;
  ownerName: string | null;
  hasOwnerToken: boolean;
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

export type ContactMethod = 'EMAIL' | 'PHONE';
export type RequestStatus = 'PENDIENTE' | 'APROBADA' | 'RECHAZADA';

export interface BoardRequest {
  id: string;
  requesterName: string;
  contactMethod: ContactMethod;
  contactValue: string;
  boardName: string;
  description: string | null;
  size: number;
  ticketPrice: number | null;
  message: string | null;
  status: RequestStatus;
  adminNote: string | null;
  boardId: string | null;
  createdAt: string;
}

export interface ApprovedRequest {
  requestId: string;
  board: { id: string; name: string };
  accessToken: string;
  contactMethod: ContactMethod;
  contactValue: string;
  requesterName: string;
}
