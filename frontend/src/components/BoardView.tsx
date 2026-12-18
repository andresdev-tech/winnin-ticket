import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import type { Board, Ticket, TicketStatus } from '../types';

type FilterStatus = 'ALL' | TicketStatus;

interface BoardViewProps {
  board: Board;
  canEdit: boolean;
  onTicketClick?: (ticket: Ticket) => void;
}

export function BoardView({ board, canEdit, onTicketClick }: BoardViewProps) {
  const [filter, setFilter] = useState<FilterStatus>('ALL');
  const [search, setSearch] = useState('');
  const lastNumber = String(board.size - 1).padStart(2, '0');

  const filteredTickets = useMemo(() => {
    const tickets = board.tickets ?? [];
    const q = search.trim().toLowerCase();
    return tickets.filter((t) => {
      if (filter !== 'ALL' && t.status !== filter) return false;
      if (!q) return true;
      const numStr = t.number.toString();
      const padded = numStr.padStart(2, '0');
      const nameMatch = t.buyerName?.toLowerCase().includes(q) ?? false;
      return numStr.includes(q) || padded.includes(q) || nameMatch;
    });
  }, [board, filter, search]);

  return (
    <>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">{board.name}</h2>
          <p className="mt-1 text-sm text-slate-400">
            Números del 00 al {lastNumber}
            {board.ownerName && <> · Organiza: {board.ownerName}</>}
          </p>
          {board.description && (
            <p className="mt-1 text-sm text-slate-400">{board.description}</p>
          )}
        </div>
        {board.ticketPrice && (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-sm">
            {canEdit && (
              <>
                <span className="text-slate-400">Recaudado: </span>
                <span className="font-bold text-emerald-300">
                  ${(board.summary.pagados * board.ticketPrice).toLocaleString('es-CO')}
                </span>
              </>
            )}
            <span className={canEdit ? 'ml-2 text-xs text-slate-400' : 'text-emerald-300'}>
              ${board.ticketPrice.toLocaleString('es-CO')} c/u
            </span>
          </div>
        )}
      </div>

      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Total Números" value={board.summary.total} />
        <Stat label="Disponibles" value={board.summary.disponibles} />
        <Stat label="Registrados (Sin pagar)" value={board.summary.registrados} tone="orange" />
        <Stat label="Pagados" value={board.summary.pagados} tone="green" />
      </div>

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
            placeholder={canEdit ? 'Buscar número o nombre...' : 'Buscar número...'}
            className="w-full rounded-xl border border-slate-800 bg-slate-900 py-2 pl-9 pr-3 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
          />
        </div>
      </div>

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
            ticket.status === 'DISPONIBLE' ? 'text-slate-400' : 'text-white/95';
          const label =
            ticket.buyerName ||
            (ticket.status === 'DISPONIBLE' ? 'Disponible' : 'Ocupado');

          return (
            <button
              key={ticket.id}
              type="button"
              disabled={!canEdit}
              onClick={() => canEdit && onTicketClick?.(ticket)}
              className={`flex flex-col items-start justify-between rounded-xl border p-3 text-left transition duration-150 ${statusStyles} ${
                canEdit ? 'cursor-pointer active:scale-[0.98]' : 'cursor-default'
              }`}
            >
              <div className="flex w-full items-center justify-between">
                <span className="font-mono text-lg font-bold text-white">
                  {ticket.number.toString().padStart(2, '0')}
                </span>
                <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${badgeStyles}`}>
                  {ticket.status === 'DISPONIBLE'
                    ? 'Libre'
                    : ticket.status === 'REGISTRADO'
                      ? 'Reg.'
                      : 'Pago'}
                </span>
              </div>
              <div className="mt-2 w-full">
                <p className={`truncate text-xs font-semibold ${subtextStyles}`}>{label}</p>
                {canEdit && ticket.buyerPhone && (
                  <p className="truncate text-[10px] text-white/80">{ticket.buyerPhone}</p>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </>
  );
}

function Stat({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone?: 'orange' | 'green';
}) {
  const box =
    tone === 'orange'
      ? 'border-orange-400 bg-orange-500 text-white shadow-md shadow-orange-500/20'
      : tone === 'green'
        ? 'border-emerald-400 bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
        : 'border-slate-800 bg-slate-900/70';
  const labelColor =
    tone === 'orange' ? 'text-orange-100' : tone === 'green' ? 'text-emerald-100' : 'text-slate-400';
  return (
    <div className={`rounded-2xl border p-4 ${box}`}>
      <p className={`text-xs font-semibold uppercase ${labelColor}`}>{label}</p>
      <p className="mt-1 text-2xl font-bold text-white">{value}</p>
    </div>
  );
}
