import { authHeaders, type Session } from './session';
import type {
  ApprovedRequest,
  Board,
  BoardRequest,
  ContactMethod,
  Ticket,
  TicketHistoryItem,
  TicketStatus,
} from './types';

const API_URL =
  import.meta.env.VITE_API_URL?.replace(/\/$/, '') || 'http://localhost:3001/api';

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  session?: Session | null,
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
    ...authHeaders(session ?? null),
  };

  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, { ...options, headers });
  } catch {
    throw new ApiError('No se pudo conectar con el servidor', 0);
  }

  if (!res.ok) {
    let message = `Error ${res.status}`;
    try {
      const data = await res.json();
      if (data?.errors?.length) {
        message = data.errors.map((e: { message: string }) => e.message).join('. ');
      } else if (data?.message) {
        message = Array.isArray(data.message) ? data.message.join('. ') : data.message;
      }
    } catch {
      // ignore json parse error
    }
    throw new ApiError(message, res.status);
  }

  return res.json();
}

const post = (body: unknown): RequestInit => ({
  method: 'POST',
  body: JSON.stringify(body),
});

export interface NewBoardData {
  name: string;
  description?: string;
  ticketPrice?: number | null;
  size: number;
}

export interface NewRequestData {
  requesterName: string;
  contactMethod: ContactMethod;
  contactValue: string;
  boardName: string;
  description?: string;
  size: number;
  ticketPrice?: number | null;
  message?: string;
}

export const api = {
  verifyAdminCode: (code: string) =>
    request<{ authenticated: boolean }>('/auth/verify', post({ code })),

  ownerLogin: (token: string) =>
    request<{ boardId: string; boardName: string }>('/auth/owner', post({ token })),

  getBoards: (session: Session) => request<Board[]>('/boards', {}, session),

  getBoard: (boardId: string, session?: Session | null) =>
    request<Board>(`/boards/${boardId}`, {}, session),

  createBoard: (data: NewBoardData, session: Session) =>
    request<Board>('/boards', post(data), session),

  deleteBoard: (boardId: string, session: Session) =>
    request<{ deleted: boolean }>(`/boards/${boardId}`, { method: 'DELETE' }, session),

  regenerateToken: (boardId: string, session: Session) =>
    request<{ boardId: string; accessToken: string }>(
      `/boards/${boardId}/token`,
      post({}),
      session,
    ),

  updateTicket: (
    boardId: string,
    ticketNumber: number,
    data: { status?: TicketStatus; buyerName?: string | null; buyerPhone?: string | null },
    session: Session,
  ) =>
    request<Ticket>(
      `/boards/${boardId}/tickets/${ticketNumber}`,
      { method: 'PATCH', body: JSON.stringify(data) },
      session,
    ),

  getHistory: (boardId: string, session: Session) =>
    request<TicketHistoryItem[]>(`/boards/${boardId}/history`, {}, session),

  createRequest: (data: NewRequestData) =>
    request<{ id: string; message: string }>('/requests', post(data)),

  getRequests: (session: Session) => request<BoardRequest[]>('/requests', {}, session),

  approveRequest: (id: string, session: Session, adminNote?: string) =>
    request<ApprovedRequest>(`/requests/${id}/approve`, post({ adminNote }), session),

  rejectRequest: (id: string, session: Session, adminNote?: string) =>
    request<BoardRequest>(`/requests/${id}/reject`, post({ adminNote }), session),
};
