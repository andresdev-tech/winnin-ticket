import { useState } from 'react';
import { Check, Inbox, Mail, Phone, X } from 'lucide-react';
import type { BoardRequest } from '../types';

interface RequestsPanelProps {
  items: BoardRequest[];
  loading: boolean;
  onApprove: (item: BoardRequest) => Promise<void>;
  onReject: (item: BoardRequest) => Promise<void>;
  onClose: () => void;
}

const statusStyle: Record<BoardRequest['status'], string> = {
  PENDIENTE: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  APROBADA: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  RECHAZADA: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
};

export function RequestsPanel({
  items,
  loading,
  onApprove,
  onReject,
  onClose,
}: RequestsPanelProps) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = async (id: string, fn: () => Promise<void>) => {
    setBusyId(id);
    setError(null);
    try {
      await fn();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al procesar la solicitud');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-black/60 backdrop-blur-sm">
      <div className="flex h-full w-full max-w-lg flex-col border-l border-slate-800 bg-slate-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 p-5">
          <div className="flex items-center gap-2.5">
            <Inbox className="h-5 w-5 text-indigo-400" />
            <h2 className="text-lg font-bold text-white">Solicitudes de tablas</h2>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-5">
          {error && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-300">
              {error}
            </div>
          )}
          {loading ? (
            <p className="py-10 text-center text-sm text-slate-400">Cargando solicitudes...</p>
          ) : items.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-400">No hay solicitudes todavía.</p>
          ) : (
            items.map((item) => (
              <div key={item.id} className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
                <div className="mb-2 flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-white">{item.boardName}</p>
                    <p className="text-xs text-slate-400">
                      {item.size} números (00 al {String(item.size - 1).padStart(2, '0')})
                      {item.ticketPrice && <> · ${item.ticketPrice.toLocaleString('es-CO')} c/u</>}
                    </p>
                  </div>
                  <span className={`rounded-md border px-2 py-0.5 text-[10px] font-bold ${statusStyle[item.status]}`}>
                    {item.status}
                  </span>
                </div>

                <div className="space-y-1 text-sm text-slate-300">
                  <p>
                    <span className="text-slate-500">Solicita:</span> {item.requesterName}
                  </p>
                  <p className="flex items-center gap-1.5">
                    {item.contactMethod === 'EMAIL' ? (
                      <Mail className="h-3.5 w-3.5 text-slate-500" />
                    ) : (
                      <Phone className="h-3.5 w-3.5 text-slate-500" />
                    )}
                    <span className="font-mono text-xs">{item.contactValue}</span>
                  </p>
                  {item.description && <p className="text-xs text-slate-400">{item.description}</p>}
                  {item.message && (
                    <p className="rounded-lg bg-slate-900 p-2 text-xs italic text-slate-400">
                      “{item.message}”
                    </p>
                  )}
                  <p className="text-[11px] text-slate-500">
                    {new Date(item.createdAt).toLocaleString('es-CO')}
                  </p>
                </div>

                {item.status === 'PENDIENTE' && (
                  <div className="mt-3 flex justify-end gap-2">
                    <button
                      disabled={busyId === item.id}
                      onClick={() => run(item.id, () => onReject(item))}
                      className="inline-flex items-center gap-1 rounded-xl border border-rose-500/30 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/10 disabled:opacity-50"
                    >
                      <X className="h-3.5 w-3.5" /> Rechazar
                    </button>
                    <button
                      disabled={busyId === item.id}
                      onClick={() => run(item.id, () => onApprove(item))}
                      className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
                    >
                      <Check className="h-3.5 w-3.5" /> Aprobar y crear tabla
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
