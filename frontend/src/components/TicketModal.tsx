import { useState } from 'react';
import { X } from 'lucide-react';
import { z } from 'zod';
import type { Ticket, TicketStatus } from '../types';

const ticketFormSchema = z
  .object({
    status: z.enum(['DISPONIBLE', 'REGISTRADO', 'PAGADO']),
    buyerName: z.string().trim().max(120, 'Máximo 120 caracteres'),
    buyerPhone: z.string().trim().max(30, 'Máximo 30 caracteres'),
  })
  .superRefine((val, ctx) => {
    if (
      (val.status === 'REGISTRADO' || val.status === 'PAGADO') &&
      val.buyerName.length === 0
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['buyerName'],
        message: 'El nombre del comprador es obligatorio',
      });
    }
  });

interface TicketModalProps {
  ticket: Ticket;
  onClose: () => void;
  onSave: (payload: {
    status: TicketStatus;
    buyerName: string | null;
    buyerPhone: string | null;
  }) => Promise<void>;
}

export function TicketModal({ ticket, onClose, onSave }: TicketModalProps) {
  const [status, setStatus] = useState<TicketStatus>(ticket.status);
  const [buyerName, setBuyerName] = useState(ticket.buyerName ?? '');
  const [buyerPhone, setBuyerPhone] = useState(ticket.buyerPhone ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleNameChange = (value: string) => {
    setBuyerName(value);
    // Regla automática: al escribir nombre en un número disponible, pasa a REGISTRADO
    if (value.trim().length > 0 && status === 'DISPONIBLE') {
      setStatus('REGISTRADO');
    }
  };

  const handleStatusChange = (nextStatus: TicketStatus) => {
    setStatus(nextStatus);
    if (nextStatus === 'DISPONIBLE') {
      setBuyerName('');
      setBuyerPhone('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsed = ticketFormSchema.safeParse({
      status,
      buyerName,
      buyerPhone,
    });

    if (!parsed.success) {
      setError(parsed.error.errors[0]?.message || 'Datos inválidos');
      return;
    }

    try {
      setSaving(true);
      await onSave({
        status: parsed.data.status,
        buyerName:
          parsed.data.status === 'DISPONIBLE' ? null : parsed.data.buyerName,
        buyerPhone:
          parsed.data.status === 'DISPONIBLE'
            ? null
            : parsed.data.buyerPhone || null,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Editar Ticket
            </p>
            <h2 className="text-2xl font-bold text-white">
              Número #{ticket.number.toString().padStart(2, '0')}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-300">
              Estado
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'DISPONIBLE', label: 'Disponible', active: 'border-slate-500 bg-slate-800 text-white' },
                  { id: 'REGISTRADO', label: 'Registrado', active: 'border-orange-400 bg-orange-500 text-white' },
                  { id: 'PAGADO', label: 'Pagado', active: 'border-emerald-400 bg-emerald-600 text-white' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleStatusChange(opt.id)}
                  className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                    status === opt.id
                      ? opt.active
                      : 'border-slate-800 bg-slate-950 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-300">
              Nombre del comprador{' '}
              {status !== 'DISPONIBLE' && (
                <span className="text-rose-400">*</span>
              )}
            </label>
            <input
              type="text"
              value={buyerName}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="Ej. Carlos Pérez"
              disabled={status === 'DISPONIBLE' && false}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
            <p className="mt-1 text-xs text-slate-500">
              Al escribir un nombre, el estado pasa automáticamente a Registrado.
            </p>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-300">
              Teléfono <span className="text-slate-500">(opcional)</span>
            </label>
            <input
              type="text"
              value={buyerPhone}
              onChange={(e) => setBuyerPhone(e.target.value)}
              placeholder="Ej. 300 123 4567"
              disabled={status === 'DISPONIBLE'}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none disabled:opacity-50"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-300">
              {error}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
            >
              {saving ? 'Guardando...' : 'Guardar cambios'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
