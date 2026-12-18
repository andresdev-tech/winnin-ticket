import { useCallback, useEffect, useState } from 'react';
import { Check, History, Inbox, KeyRound, Link2, LogOut, Plus, Trash2 } from 'lucide-react';
import { ApiError, api, type NewBoardData } from '../api';
import { BoardView } from '../components/BoardView';
import { HistoryPanel } from '../components/HistoryPanel';
import { NewBoardModal } from '../components/NewBoardModal';
import { RequestsPanel } from '../components/RequestsPanel';
import { btn, Shell } from '../components/Shell';
import { TicketModal } from '../components/TicketModal';
import { TokenModal } from '../components/TokenModal';
import { boardShareUrl, type Session } from '../session';
import type {
  ApprovedRequest,
  Board,
  BoardRequest,
  Ticket,
  TicketHistoryItem,
  TicketStatus,
} from '../types';

interface DashboardProps {
  session: Session;
  onLogout: () => void;
}

type TokenInfo = {
  boardId: string;
  boardName: string;
  accessToken: string;
  recipient?: { name: string; method: ApprovedRequest['contactMethod']; value: string };
};

export function Dashboard({ session, onLogout }: DashboardProps) {
  const isAdmin = session.role === 'admin';

  const [boards, setBoards] = useState<Board[]>([]);
  const [selectedBoardId, setSelectedBoardId] = useState<string | null>(
    session.role === 'owner' ? session.boardId : null,
  );
  const [currentBoard, setCurrentBoard] = useState<Board | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editingTicket, setEditingTicket] = useState<Ticket | null>(null);
  const [showNewBoard, setShowNewBoard] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [historyItems, setHistoryItems] = useState<TicketHistoryItem[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [showRequests, setShowRequests] = useState(false);
  const [requests, setRequests] = useState<BoardRequest[]>([]);
  const [loadingRequests, setLoadingRequests] = useState(false);
  const [tokenInfo, setTokenInfo] = useState<TokenInfo | null>(null);
  const [linkCopied, setLinkCopied] = useState(false);

  // Si el código o token deja de ser válido, cerrar sesión
  const handleError = useCallback(
    (err: unknown, fallback: string) => {
      if (err instanceof ApiError && err.status === 401) {
        onLogout();
        return;
      }
      setError(err instanceof Error ? err.message : fallback);
    },
    [onLogout],
  );

  const loadBoards = useCallback(
    async (preferredId?: string) => {
      if (!isAdmin) return;
      try {
        setError(null);
        const list = await api.getBoards(session);
        setBoards(list);
        setSelectedBoardId((prev) => {
          if (preferredId && list.some((b) => b.id === preferredId)) return preferredId;
          if (prev && list.some((b) => b.id === prev)) return prev;
          return list[0]?.id ?? null;
        });
        if (list.length === 0) setCurrentBoard(null);
      } catch (err) {
        handleError(err, 'No se pudieron cargar las tablas');
      } finally {
        setLoading(false);
      }
    },
    [isAdmin, session, handleError],
  );

  const loadBoardDetail = useCallback(
    async (boardId: string) => {
      try {
        setError(null);
        setCurrentBoard(await api.getBoard(boardId, session));
      } catch (err) {
        handleError(err, 'Error al cargar la tabla');
      } finally {
        setLoading(false);
      }
    },
    [session, handleError],
  );

  const loadRequests = useCallback(async () => {
    if (!isAdmin) return;
    setLoadingRequests(true);
    try {
      setRequests(await api.getRequests(session));
    } catch (err) {
      handleError(err, 'Error al cargar las solicitudes');
    } finally {
      setLoadingRequests(false);
    }
  }, [isAdmin, session, handleError]);

  useEffect(() => {
    loadBoards();
    loadRequests();
  }, [loadBoards, loadRequests]);

  useEffect(() => {
    if (selectedBoardId) loadBoardDetail(selectedBoardId);
  }, [selectedBoardId, loadBoardDetail]);

  const pendingCount = requests.filter((r) => r.status === 'PENDIENTE').length;

  const handleSaveTicket = async (payload: {
    status: TicketStatus;
    buyerName: string | null;
    buyerPhone: string | null;
  }) => {
    if (!currentBoard || !editingTicket) return;
    await api.updateTicket(currentBoard.id, editingTicket.number, payload, session);
    await Promise.all([loadBoardDetail(currentBoard.id), loadBoards(currentBoard.id)]);
  };

  const handleCreateBoard = async (data: NewBoardData) => {
    const created = await api.createBoard(data, session);
    await loadBoards(created.id);
    setSelectedBoardId(created.id);
  };

  const handleDeleteBoard = async () => {
    if (!currentBoard) return;
    if (!window.confirm(`¿Eliminar la tabla "${currentBoard.name}" y todo su historial?`)) return;
    try {
      await api.deleteBoard(currentBoard.id, session);
      setSelectedBoardId(null);
      await loadBoards();
    } catch (err) {
      handleError(err, 'No se pudo eliminar la tabla');
    }
  };

  const handleOpenHistory = async () => {
    if (!currentBoard) return;
    setShowHistory(true);
    setLoadingHistory(true);
    try {
      setHistoryItems(await api.getHistory(currentBoard.id, session));
    } catch (err) {
      handleError(err, 'Error al cargar el historial');
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleRegenerateToken = async () => {
    if (!currentBoard) return;
    const warning = currentBoard.hasOwnerToken
      ? `Se generará un token nuevo para "${currentBoard.name}" y el anterior dejará de funcionar. ¿Continuar?`
      : `¿Generar un token de acceso para "${currentBoard.name}"?`;
    if (!window.confirm(warning)) return;
    try {
      const res = await api.regenerateToken(currentBoard.id, session);
      setTokenInfo({ boardId: currentBoard.id, boardName: currentBoard.name, accessToken: res.accessToken });
      await loadBoardDetail(currentBoard.id);
    } catch (err) {
      handleError(err, 'No se pudo generar el token');
    }
  };

  const handleApprove = async (item: BoardRequest) => {
    const res = await api.approveRequest(item.id, session);
    setTokenInfo({
      boardId: res.board.id,
      boardName: res.board.name,
      accessToken: res.accessToken,
      recipient: { name: res.requesterName, method: res.contactMethod, value: res.contactValue },
    });
    await Promise.all([loadRequests(), loadBoards(res.board.id)]);
    setShowRequests(false);
  };

  const handleReject = async (item: BoardRequest) => {
    if (!window.confirm(`¿Rechazar la solicitud "${item.boardName}" de ${item.requesterName}?`)) return;
    await api.rejectRequest(item.id, session);
    await loadRequests();
  };

  const handleCopyLink = async () => {
    if (!currentBoard) return;
    try {
      await navigator.clipboard.writeText(boardShareUrl(currentBoard.id));
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2000);
    } catch {
      window.prompt('Copia el link de la tabla:', boardShareUrl(currentBoard.id));
    }
  };

  return (
    <Shell
      subtitle={
        isAdmin
          ? 'Modo Administrativo'
          : `Mi tabla — ${session.role === 'owner' ? session.boardName : ''}`
      }
      actions={
        <>
          {isAdmin && boards.length > 0 && (
            <select
              value={selectedBoardId ?? ''}
              onChange={(e) => setSelectedBoardId(e.target.value)}
              className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm font-medium text-white focus:border-indigo-500 focus:outline-none"
            >
              {boards.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.size})
                </option>
              ))}
            </select>
          )}
          {isAdmin && (
            <>
              <button onClick={() => setShowRequests(true)} className={`${btn.secondary} relative`}>
                <Inbox className="h-4 w-4" /> Solicitudes
                {pendingCount > 0 && (
                  <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-500 px-1 text-[10px] font-bold text-white">
                    {pendingCount}
                  </span>
                )}
              </button>
              <button onClick={() => setShowNewBoard(true)} className={btn.primary}>
                <Plus className="h-4 w-4" /> Nueva tabla
              </button>
            </>
          )}
          {currentBoard && (
            <>
              <button onClick={handleCopyLink} className={btn.secondary} title="Copiar link público">
                {linkCopied ? <Check className="h-4 w-4" /> : <Link2 className="h-4 w-4" />}
                {linkCopied ? 'Copiado' : 'Link'}
              </button>
              <button onClick={handleOpenHistory} className={btn.secondary}>
                <History className="h-4 w-4" /> Historial
              </button>
              {isAdmin && (
                <>
                  <button
                    onClick={handleRegenerateToken}
                    className={btn.secondary}
                    title={currentBoard.hasOwnerToken ? 'Regenerar token del dueño' : 'Generar token para un dueño'}
                  >
                    <KeyRound className="h-4 w-4" />
                  </button>
                  <button onClick={handleDeleteBoard} title="Eliminar tabla actual" className={btn.danger}>
                    <Trash2 className="h-4 w-4" />
                  </button>
                </>
              )}
            </>
          )}
          <button onClick={onLogout} className={btn.secondary}>
            <LogOut className="h-4 w-4" /> Salir
          </button>
        </>
      }
    >
      {error && (
        <div className="mb-6 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-20 text-center text-slate-400">Cargando...</div>
      ) : !currentBoard ? (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-12 text-center">
          <p className="text-slate-400">
            {isAdmin ? 'No hay tablas creadas todavía.' : 'No se encontró tu tabla.'}
          </p>
          {isAdmin && (
            <div className="mt-4 flex justify-center gap-2">
              <button onClick={() => setShowNewBoard(true)} className={btn.primary}>
                <Plus className="h-4 w-4" /> Crear primera tabla
              </button>
              {pendingCount > 0 && (
                <button onClick={() => setShowRequests(true)} className={btn.secondary}>
                  <Inbox className="h-4 w-4" /> Ver {pendingCount} solicitud(es)
                </button>
              )}
            </div>
          )}
        </div>
      ) : (
        <BoardView board={currentBoard} canEdit onTicketClick={setEditingTicket} />
      )}

      {editingTicket && (
        <TicketModal ticket={editingTicket} onClose={() => setEditingTicket(null)} onSave={handleSaveTicket} />
      )}
      {showNewBoard && (
        <NewBoardModal onClose={() => setShowNewBoard(false)} onCreate={handleCreateBoard} />
      )}
      {showHistory && (
        <HistoryPanel items={historyItems} loading={loadingHistory} onClose={() => setShowHistory(false)} />
      )}
      {showRequests && (
        <RequestsPanel
          items={requests}
          loading={loadingRequests}
          onApprove={handleApprove}
          onReject={handleReject}
          onClose={() => setShowRequests(false)}
        />
      )}
      {tokenInfo && <TokenModal {...tokenInfo} onClose={() => setTokenInfo(null)} />}
    </Shell>
  );
}
