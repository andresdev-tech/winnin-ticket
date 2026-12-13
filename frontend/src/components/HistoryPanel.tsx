import { X, History } from 'lucide-react';
import type { TicketHistoryItem } from '../types';

interface HistoryPanelProps {
  items: TicketHistoryItem[];
  loading: boolean;
  onClose: () => void;
}

export function HistoryPanel({ items, loading, onClose }: HistoryPanelProps) {
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm">
      <div className="flex h-full w-full max-w-lg flex-col border-l border-slate-800 bg-slate-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 p-5">
          <div className="flex items-center gap-2.5">
            <History className="h-5 w-5 text-indigo-400" />
            <h2 className="text-lg font-bold text-white">
              Historial de Movimientos
            </h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {loading ? (
            <p className="text-center text-sm text-slate-400">
              Cargando historial...
            </p>
          ) : items.length === 0 ? (
            <p className="text-center text-sm text-slate-500">
              Aún no hay movimientos registrados en esta tabla.
            </p>
          ) : (
            <div className="space-y-3">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-sm font-bold text-white">
                      #{item.ticketNumber.toString().padStart(2, '0')}
                    </span>
                    <span className="text-xs text-slate-500">
                      {new Date(item.createdAt).toLocaleString('es-CO')}
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-center gap-2 text-xs">
                    <span className="rounded bg-slate-800 px-2 py-0.5 text-slate-300">
                      {item.previousStatus}
                    </span>
                    <span className="text-slate-500">→</span>
                    <span
                      className={`rounded px-2 py-0.5 font-semibold ${
                        item.newStatus === 'PAGADO'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : item.newStatus === 'REGISTRADO'
                            ? 'bg-amber-500/20 text-amber-300'
                            : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {item.newStatus}
                    </span>
                  </div>
                  {item.buyerName && (
                    <p className="mt-2 text-xs text-slate-300">
                      Comprador: <span className="font-medium text-white">{item.buyerName}</span>
                      {item.buyerPhone ? ` · ${item.buyerPhone}` : ''}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
