import { useState } from 'react';
import { X } from 'lucide-react';
import { z } from 'zod';

const newBoardSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'El nombre debe tener al menos 2 caracteres')
    .max(100, 'Máximo 100 caracteres'),
  description: z.string().trim().max(250).optional(),
  ticketPrice: z.string().optional(),
  size: z.coerce
    .number({ invalid_type_error: 'La cantidad de números debe ser un entero' })
    .int('La cantidad de números debe ser un entero')
    .min(10, 'La tabla debe tener al menos 10 números')
    .max(100, 'Máximo 100 números (00 al 99)'),
});

const SIZE_PRESETS = [10, 25, 50, 60, 100];

function rangeLabel(size: number) {
  return `00 al ${String(size - 1).padStart(2, '0')}`;
}

interface NewBoardModalProps {
  onClose: () => void;
  onCreate: (data: {
    name: string;
    description?: string;
    ticketPrice?: number | null;
    size: number;
  }) => Promise<void>;
}

export function NewBoardModal({ onClose, onCreate }: NewBoardModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [ticketPrice, setTicketPrice] = useState('');
  const [size, setSize] = useState('100');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsed = newBoardSchema.safeParse({
      name,
      description,
      ticketPrice,
      size,
    });
    if (!parsed.success) {
      setError(parsed.error.errors[0]?.message || 'Datos inválidos');
      return;
    }

    const numericPrice = ticketPrice.trim() ? Number(ticketPrice) : null;
    if (numericPrice !== null && (Number.isNaN(numericPrice) || numericPrice <= 0)) {
      setError('El precio del número debe ser un valor mayor a 0');
      return;
    }

    try {
      setSaving(true);
      await onCreate({
        name: parsed.data.name,
        description: parsed.data.description || undefined,
        ticketPrice: numericPrice,
        size: parsed.data.size,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al crear la tabla');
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
              Nueva Tabla
            </p>
            <h2 className="text-xl font-bold text-white">Crear Talonario</h2>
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
            <label className="mb-1.5 block text-sm font-medium text-slate-300">
              Nombre de la tabla <span className="text-rose-400">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej. Rifa Diciembre 2026"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-300">
              Descripción <span className="text-slate-500">(opcional)</span>
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ej. Premio mayor o detalles de la rifa"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-300">
              Cantidad de números <span className="text-rose-400">*</span>
            </label>
            <div className="mb-2 flex flex-wrap gap-1.5">
              {SIZE_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setSize(String(preset))}
                  className={`rounded-lg border px-3 py-1 text-xs font-semibold ${
                    size === String(preset)
                      ? 'border-indigo-500 bg-indigo-600 text-white'
                      : 'border-slate-700 bg-slate-950 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
            <input
              type="number"
              min="10"
              max="100"
              step="1"
              value={size}
              onChange={(e) => setSize(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
            <p className="mt-1 text-xs text-slate-500">
              {Number.isInteger(Number(size)) && Number(size) >= 10 && Number(size) <= 100
                ? `Números del ${rangeLabel(Number(size))}`
                : 'Entre 10 y 100 números (máximo 00 al 99)'}
            </p>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-300">
              Precio por número <span className="text-slate-500">(opcional)</span>
            </label>
            <input
              type="number"
              min="1"
              step="any"
              value={ticketPrice}
              onChange={(e) => setTicketPrice(e.target.value)}
              placeholder="Ej. 10000"
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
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
              {saving ? 'Creando...' : 'Crear tabla'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
