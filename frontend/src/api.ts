import type { Board, Ticket, TicketHistoryItem, TicketStatus } from './types';

const API_URL =
  import.meta.env.VITE_API_URL?.replace(/\/$/, '') || 'http://localhost:3001/api';

async function request<T>(
  path: string,
  options: RequestInit = {},
  adminCode?: string | null,
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (adminCode) {
    headers['x-admin-code'] = adminCode;
  }

  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let message = `Error ${res.status}`;
    try {
      const data = await res.json();
      if (data?.errors?.length) {
        message = data.errors.map((e: { message: string }) => e.message).join('. ');
      } else if (data?.message) {
        message = Array.isArray(data.message)
          ? data.message.join('. ')
          : data.message;
      }
    } catch {
      // ignore json parse error
    }
    throw new Error(message);
  }

  return res.json();
}

export const api = {
  verifyAdminCode: (code: string) =>
    request<{ authenticated: boolean; message: string }>('/auth/verify', {
      method: 'POST',
      body: JSON.stringify({ code }),
    }),

  getBoards: () => request<Board[]>('/boards'),

  getBoard: (boardId: string) => request<Board>(`/boards/${boardId}`),

  createBoard: (
    data: { name: string; description?: string; ticketPrice?: number | null },
    adminCode: string,
  ) =>
    request<Board>(
      '/boards',
      {
        method: 'POST',
        body: JSON.stringify(data),
      },
      adminCode,
    ),

  deleteBoard: (boardId: string, adminCode: string) =>
    request<{ deleted: boolean; id: string }>(
      `/boards/${boardId}`,
      { method: 'DELETE' },
      adminCode,
    ),

  updateTicket: (
    boardId: string,
    ticketNumber: number,
    data: {
      status?: TicketStatus;
      buyerName?: string | null;
      buyerPhone?: string | null;
    },
    adminCode: string,
  ) =>
    request<Ticket>(
      `/boards/${boardId}/tickets/${ticketNumber}`,
      {
        method: 'PATCH',
        body: JSON.stringify(data),
      },
      adminCode,
    ),

  getHistory: (boardId: string, adminCode: string) =>
    request<TicketHistoryItem[]>(`/boards/${boardId}/history`, {}, adminCode),
};
