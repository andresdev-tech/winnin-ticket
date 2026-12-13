import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  History,
  Lock,
  LogOut,
  Plus,
  Search,
  ShieldCheck,
  Ticket as TicketIcon,
  Trash2,
} from 'lucide-react';
import { api } from './api';
import { HistoryPanel } from './components/HistoryPanel';
import { NewBoardModal } from './components/NewBoardModal';
import { TicketModal } from './components/TicketModal';
import type { Board, Ticket, TicketHistoryItem, TicketStatus } from './types';

type FilterStatus = 'ALL' | TicketStatus;

export default function App() {
  const [boards, setBoards] = useState<Board[]>([]);
  const [selectedBoardId, setSelectedBoardId] = useState<string | null>(null);
  const [currentBoard, setCurrentBoard] = useState<Board | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Admin auth (stored in sessionStorage so refresh keeps session until tab closes)
  const [adminCode, setAdminCode] = useState<string | null>(() =>
    sessionStorage.getItem('wt_admin_code'),
  );
  const [showAdminLogin, setShowAdminLogin] = useState(false);
  const [codeInput, setCodeInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);

  // UI controls
  const [filter, setFilter] = useState<FilterStatus>('ALL');
  const [search, setSearch] = useState('');
  const [editingTicket, setEditingTicket] = useState<Ticket | null>(null);
  const [showNewBoard, setShowNewBoard] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [historyItems, setHistoryItems] = useState<TicketHistoryItem[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const isAdmin = Boolean(adminCode);

  const loadBoards = useCallback(async (preferredId?: string) => {
    try {
      setError(null);
      const list = await api.getBoards();
      setBoards(list);
      if (list.length > 0) {
        setSelectedBoardId((prev) => {
          if (preferredId && list.some((b) => b.id === preferredId)) {
            return preferredId;
          }
          if (prev && list.some((b) => b.id === prev)) {
            return prev;
          }
          return list[0].id;
        });
      } else {
        setSelectedBoardId(null);
        setCurrentBoard(null);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo conectar con el servidor',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const loadBoardDetail = useCallback(async (boardId: string) => {
    try {
      setError(null);
      const detail = await api.getBoard(boardId);
      setCurrentBoard(detail);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Error al cargar la tabla',
      );
    }
  }, []);

  useEffect(() => {
    loadBoards();
  }, [loadBoards]);

  useEffect(() => {
    if (selectedBoardId) {
      loadBoardDetail(selectedBoardId);
    }
  }, [selectedBoardId, loadBoardDetail]);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (!codeInput.trim()) {
      setAuthError('Ingresa el código de acceso');
      return;
    }

    try {
      setVerifying(true);
      await api.verifyAdminCode(codeInput.trim());
      sessionStorage.setItem('wt_admin_code', codeInput.trim());
      setAdminCode(codeInput.trim());
      setCodeInput('');
      setShowAdminLogin(false);
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Código administrativo incorrecto',
      );
    } finally {
      setVerifying(false);
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem('wt_admin_code');
    setAdminCode(null);
    setShowHistory(false);
  };

  const handleSaveTicket = async (payload: {
    status: TicketStatus;
    buyerName: string | null;
    buyerPhone: string | null;
  }) => {
    if (!currentBoard || !editingTicket || !adminCode) return;
    await api.updateTicket(
      currentBoard.id,
      editingTicket.number,
      payload,
      adminCode,
    );
    await Promise.all([loadBoardDetail(currentBoard.id), loadBoards(currentBoard.id)]);
  };

  const handleCreateBoard = async (data: {
    name: string;
    description?: string;
    ticketPrice?: number | null;
  }) => {
    if (!adminCode) return;
    const created = await api.createBoard(data, adminCode);
    await loadBoards(created.id);
    setSelectedBoardId(created.id);
  };

  const handleDeleteBoard = async () => {
    if (!currentBoard || !adminCode) return;
    const confirmed = window.confirm(
      `¿Eliminar la tabla "${currentBoard.name}" y todo su historial?`,
    );
    if (!confirmed) return;
    await api.deleteBoard(currentBoard.id, adminCode);
    await loadBoards();
  };

  const handleOpenHistory = async () => {
    if (!currentBoard || !adminCode) return;
    setShowHistory(true);
    setLoadingHistory(true);
    try {
      const items = await api.getHistory(currentBoard.id, adminCode);
      setHistoryItems(items);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Error al cargar el historial',
      );
    } finally {
      setLoadingHistory(false);
    }
  };

  const filteredTickets = useMemo(() => {
    const tickets = currentBoard?.tickets ?? [];
    const q = search.trim().toLowerCase();

    return tickets.filter((t) => {
      if (filter !== 'ALL' && t.status !== filter) return false;
      if (!q) return true;
      const numStr = t.number.toString();
      const padded = numStr.padStart(2, '0');
      const nameMatch = t.buyerName?.toLowerCase().includes(q) ?? false;
      return numStr.includes(q) || padded.includes(q) || nameMatch;
    });
  }, [currentBoard, filter, search]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 shadow-lg shadow-indigo-600/25">
              <TicketIcon className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-white">
                Winning Ticket
              </h1>
              <p className="text-xs text-slate-400">
                {isAdmin
                  ? 'Modo Administrativo — Edición habilitada'
                  : 'Vista Pública — Solo lectura (0 al 100)'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {boards.length > 0 && (
              <select
                value={selectedBoardId ?? ''}
                onChange={(e) => setSelectedBoardId(e.target.value)}
                className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm font-medium text-white focus:border-indigo-500 focus:outline-none"
              >
                {boards.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            )}

            {isAdmin ? (
              <>
                <button
                  onClick={() => setShowNewBoard(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
                >
                  <Plus className="h-4 w-4" />
                  Nueva tabla
                </button>
                {currentBoard && (
                  <>
                    <button
                      onClick={handleOpenHistory}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800"
                    >
                      <History className="h-4 w-4" />
                      Historial
                    </button>
                    <button
                      onClick={handleDeleteBoard}
                      title="Eliminar tabla actual"
                      className="inline-flex items-center rounded-xl border border-rose-500/30 bg-rose-500/10 p-2 text-rose-400 hover:bg-rose-500/20"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </>
                )}
                <button
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 px-3 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800"
                >
                  <LogOut className="h-4 w-4" />
                  Salir
                </button>
              </>
            ) : (
              <button
                onClick={() => setShowAdminLogin(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-500/40 bg-indigo-500/10 px-4 py-2 text-sm font-semibold text-indigo-300 hover:bg-indigo-500/20"
              >
                <Lock className="h-4 w-4" />
                Acceso Admin
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {error && (
          <div className="mb-6 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
            {error}
          </div>
        )}

        {loading ? (
          <div className="py-20 text-center text-slate-400">
            Cargando tablas...
          </div>
        ) : !currentBoard ? (
          <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-12 text-center">
            <p className="text-slate-400">No hay tablas creadas todavía.</p>
            {isAdmin && (
              <button
                onClick={() => setShowNewBoard(true)}
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
              >
                <Plus className="h-4 w-4" />
                Crear primera tabla
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Board title & summary */}
            <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="text-2xl font-bold text-white">
                  {currentBoard.name}
                </h2>
                {currentBoard.description && (
                  <p className="mt-1 text-sm text-slate-400">
                    {currentBoard.description}
                  </p>
                )}
              </div>
              {currentBoard.ticketPrice && (
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-sm">
                  <span className="text-slate-400">Recaudado: </span>
                  <span className="font-bold text-emerald-300">
                    $
                    {(
                      currentBoard.summary.pagados * currentBoard.ticketPrice
                    ).toLocaleString('es-CO')}
                  </span>
                  <span className="ml-2 text-xs text-slate-400">
                    (${currentBoard.ticketPrice.toLocaleString('es-CO')} c/u)
                  </span>
                </div>
              )}
            </div>

            {/* Stats */}
            <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
                <p className="text-xs font-medium uppercase text-slate-400">
                  Total Números
                </p>
                <p className="mt-1 text-2xl font-bold text-white">
                  {currentBoard.summary.total}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
                <p className="text-xs font-medium uppercase text-slate-400">
                  Disponibles
                </p>
                <p className="mt-1 text-2xl font-bold text-slate-200">
                  {currentBoard.summary.disponibles}
                </p>
              </div>
              <div className="rounded-2xl border border-orange-400 bg-orange-500 p-4 text-white shadow-md shadow-orange-500/20">
                <p className="text-xs font-semibold uppercase text-orange-100">
                  Registrados (Sin pagar)
                </p>
                <p className="mt-1 text-2xl font-bold text-white">
                  {currentBoard.summary.registrados}
                </p>
              </div>
              <div className="rounded-2xl border border-emerald-400 bg-emerald-600 p-4 text-white shadow-md shadow-emerald-600/20">
                <p className="text-xs font-semibold uppercase text-emerald-100">
                  Pagados
                </p>
                <p className="mt-1 text-2xl font-bold text-white">
                  {currentBoard.summary.pagados}
                </p>
              </div>
            </div>

            {/* Filters & Search */}
            <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: 'ALL', label: 'Todos' },
                    { id: 'DISPONIBLE', label: 'Disponibles' },
                    { id: 'REGISTRADO', label: 'Registrados' },
                    { id: 'PAGADO', label: 'Pagados' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    onClick={() => setFilter(item.id)}
                    className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                      filter === item.id
                        ? 'bg-indigo-600 text-white'
                        : 'border border-slate-800 bg-slate-900 text-slate-400 hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar número o nombre..."
                  className="w-full rounded-xl border border-slate-800 bg-slate-900 py-2 pl-9 pr-3 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Grid 0 - 100 */}
            <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-5 md:grid-cols-7 lg:grid-cols-10">
              {filteredTickets.map((ticket) => {
                const statusStyles =
                  ticket.status === 'PAGADO'
                    ? 'border-emerald-400 bg-emerald-600 text-white shadow-md shadow-emerald-600/25 hover:bg-emerald-500'
                    : ticket.status === 'REGISTRADO'
                      ? 'border-orange-400 bg-orange-500 text-white shadow-md shadow-orange-500/25 hover:bg-orange-400'
                      : 'border-slate-800 bg-slate-900/80 text-slate-100 hover:border-slate-600 hover:bg-slate-800/80';

                const badgeStyles =
                  ticket.status === 'PAGADO'
                    ? 'bg-emerald-800/80 text-white'
                    : ticket.status === 'REGISTRADO'
                      ? 'bg-orange-700/80 text-white'
                      : 'bg-slate-800 text-slate-400';

                const subtextStyles =
                  ticket.status === 'DISPONIBLE'
                    ? 'text-slate-400'
                    : 'text-white/95';

                return (
                  <button
                    key={ticket.id}
                    type="button"
                    disabled={!isAdmin}
                    onClick={() => isAdmin && setEditingTicket(ticket)}
                    className={`flex flex-col items-start justify-between rounded-xl border p-3 text-left transition duration-150 ${statusStyles} ${
                      isAdmin ? 'cursor-pointer active:scale-[0.98]' : 'cursor-default'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between">
                      <span className="font-mono text-lg font-bold text-white">
                        {ticket.number.toString().padStart(2, '0')}
                      </span>
                      <span
                        className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${badgeStyles}`}
                      >
                        {ticket.status === 'DISPONIBLE'
                          ? 'Libre'
                          : ticket.status === 'REGISTRADO'
                            ? 'Reg.'
                            : 'Pago'}
                      </span>
                    </div>

                    <div className="mt-2 w-full">
                      <p className={`truncate text-xs font-semibold ${subtextStyles}`}>
                        {ticket.buyerName || 'Disponible'}
                      </p>
                      {isAdmin && ticket.buyerPhone && (
                        <p className="truncate text-[10px] text-white/80">
                          {ticket.buyerPhone}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </main>

      {/* Admin Login Modal */}
      {showAdminLogin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
            <div className="mb-4 flex items-center gap-2.5">
              <ShieldCheck className="h-6 w-6 text-indigo-400" />
              <h2 className="text-lg font-bold text-white">
                Acceso Administrativo
              </h2>
            </div>
            <p className="mb-4 text-xs text-slate-400">
              Ingresa el código estático configurado en el servidor para
              habilitar la edición de números y creación de tablas.
            </p>
            <form onSubmit={handleAdminLogin} className="space-y-4">
              <input
                type="password"
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value)}
                placeholder="Código de acceso"
                autoFocus
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
              {authError && (
                <p className="text-xs text-rose-400">{authError}</p>
              )}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowAdminLogin(false);
                    setAuthError(null);
                  }}
                  className="rounded-xl border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:bg-slate-800"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={verifying}
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
                >
                  {verifying ? 'Verificando...' : 'Entrar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Ticket Modal */}
      {editingTicket && (
        <TicketModal
          ticket={editingTicket}
          onClose={() => setEditingTicket(null)}
          onSave={handleSaveTicket}
        />
      )}

      {/* New Board Modal */}
      {showNewBoard && (
        <NewBoardModal
          onClose={() => setShowNewBoard(false)}
          onCreate={handleCreateBoard}
        />
      )}

      {/* History Drawer */}
      {showHistory && (
        <HistoryPanel
          items={historyItems}
          loading={loadingHistory}
          onClose={() => setShowHistory(false)}
        />
      )}
    </div>
  );
}
