import { useState } from 'react';
import { ArrowLeft, CheckCircle2, Mail, Phone, Send } from 'lucide-react';
import { z } from 'zod';
import { api } from '../api';
import { btn, inputClass, Shell } from '../components/Shell';
import { navigate } from '../session';
import type { ContactMethod } from '../types';

const SIZE_PRESETS = [10, 25, 50, 60, 100];

const schema = z
  .object({
    requesterName: z.string().trim().min(2, 'Tu nombre debe tener al menos 2 caracteres').max(120),
    contactMethod: z.enum(['EMAIL', 'PHONE']),
    contactValue: z.string().trim().min(1, 'Ingresa tu correo o teléfono'),
    boardName: z.string().trim().min(2, 'El nombre de la tabla debe tener al menos 2 caracteres').max(100),
    description: z.string().trim().max(250).optional(),
    size: z.coerce.number().int('Debe ser un número entero').min(10, 'Mínimo 10 números').max(100, 'Máximo 100 números (00 al 99)'),
    ticketPrice: z.string().trim().optional(),
    message: z.string().trim().max(500).optional(),
  })
  .superRefine((d, ctx) => {
    if (d.contactMethod === 'EMAIL' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.contactValue)) {
      ctx.addIssue({ code: 'custom', path: ['contactValue'], message: 'Ingresa un correo electrónico válido' });
    }
    if (d.contactMethod === 'PHONE' && !/^\+?[0-9\s()-]{7,20}$/.test(d.contactValue)) {
      ctx.addIssue({ code: 'custom', path: ['contactValue'], message: 'Ingresa un número de teléfono válido' });
    }
  });

export function RequestPage() {
  const [form, setForm] = useState({
    requesterName: '',
    contactMethod: 'EMAIL' as ContactMethod,
    contactValue: '',
    boardName: '',
    description: '',
    size: '100',
    ticketPrice: '',
    message: '',
  });
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const set = (key: keyof typeof form) => (value: string) =>
    setForm((f) => ({ ...f, [key]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const parsed = schema.safeParse(form);
    if (!parsed.success) {
      setError(parsed.error.errors[0]?.message || 'Revisa los datos');
      return;
    }
    const price = parsed.data.ticketPrice ? Number(parsed.data.ticketPrice) : null;
    if (price !== null && (Number.isNaN(price) || price <= 0)) {
      setError('El precio debe ser un valor mayor a 0');
      return;
    }
    try {
      setSending(true);
      await api.createRequest({
        ...parsed.data,
        description: parsed.data.description || undefined,
        message: parsed.data.message || undefined,
        ticketPrice: price,
      });
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo enviar la solicitud');
    } finally {
      setSending(false);
    }
  };

  if (sent) {
    return (
      <Shell>
        <div className="mx-auto max-w-md py-16 text-center">
          <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-400" />
          <h2 className="mt-4 text-2xl font-bold text-white">¡Solicitud enviada!</h2>
          <p className="mt-2 text-sm text-slate-400">
            El administrador revisará tu solicitud y te enviará tu token de acceso
            {form.contactMethod === 'EMAIL' ? ' al correo ' : ' al teléfono '}
            <span className="font-mono text-slate-200">{form.contactValue}</span>.
          </p>
          <div className="mt-6 flex justify-center gap-2">
            <button onClick={() => navigate('/')} className={btn.secondary}>Volver al inicio</button>
            <button onClick={() => navigate('/acceso')} className={btn.primary}>Ya tengo mi token</button>
          </div>
        </div>
      </Shell>
    );
  }

  const sizeNum = Number(form.size);
  const sizeValid = Number.isInteger(sizeNum) && sizeNum >= 10 && sizeNum <= 100;

  return (
    <Shell subtitle="Solicitar una tabla">
      <div className="mx-auto max-w-xl">
        <button onClick={() => navigate('/')} className="mb-4 inline-flex items-center gap-1 text-sm text-slate-400 hover:text-white">
          <ArrowLeft className="h-4 w-4" /> Volver
        </button>
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
          <h2 className="text-xl font-bold text-white">Solicitar mi tabla</h2>
          <p className="mt-1 text-sm text-slate-400">
            El administrador revisará tu solicitud y te enviará un token para administrarla.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <fieldset className="space-y-4">
              <legend className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">Tus datos</legend>
              <Field label="Tu nombre" required>
                <input className={inputClass} value={form.requesterName} onChange={(e) => set('requesterName')(e.target.value)} placeholder="Ej. María Gómez" />
              </Field>

              <Field label="¿Cómo te contactamos?" required>
                <div className="mb-2 grid grid-cols-2 gap-2">
                  {(
                    [
                      { id: 'EMAIL', label: 'Correo electrónico', icon: Mail, hint: 'Recomendado' },
                      { id: 'PHONE', label: 'Teléfono', icon: Phone },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, contactMethod: opt.id, contactValue: '' }))}
                      className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-sm font-medium ${
                        form.contactMethod === opt.id
                          ? 'border-indigo-500 bg-indigo-600 text-white'
                          : 'border-slate-700 bg-slate-950 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      <opt.icon className="h-4 w-4" />
                      {opt.label}
                      {'hint' in opt && <span className="rounded bg-white/15 px-1 text-[10px]">{opt.hint}</span>}
                    </button>
                  ))}
                </div>
                <input
                  className={inputClass}
                  type={form.contactMethod === 'EMAIL' ? 'email' : 'tel'}
                  value={form.contactValue}
                  onChange={(e) => set('contactValue')(e.target.value)}
                  placeholder={form.contactMethod === 'EMAIL' ? 'tucorreo@ejemplo.com' : '+57 300 123 4567'}
                />
              </Field>
            </fieldset>

            <fieldset className="space-y-4">
              <legend className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">Tu tabla</legend>
              <Field label="Nombre de la tabla" required>
                <input className={inputClass} value={form.boardName} onChange={(e) => set('boardName')(e.target.value)} placeholder="Ej. Rifa de Navidad" />
              </Field>
              <Field label="Cantidad de números" required>
                <div className="mb-2 flex flex-wrap gap-1.5">
                  {SIZE_PRESETS.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => set('size')(String(p))}
                      className={`rounded-lg border px-3 py-1 text-xs font-semibold ${
                        form.size === String(p)
                          ? 'border-indigo-500 bg-indigo-600 text-white'
                          : 'border-slate-700 bg-slate-950 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
                <input className={inputClass} type="number" min="10" max="100" value={form.size} onChange={(e) => set('size')(e.target.value)} />
                <p className="mt-1 text-xs text-slate-500">
                  {sizeValid ? `Números del 00 al ${String(sizeNum - 1).padStart(2, '0')}` : 'Entre 10 y 100 números'}
                </p>
              </Field>
              <Field label="Precio por número" hint="opcional">
                <input className={inputClass} type="number" min="1" step="any" value={form.ticketPrice} onChange={(e) => set('ticketPrice')(e.target.value)} placeholder="Ej. 10000" />
              </Field>
              <Field label="Descripción / premio" hint="opcional">
                <input className={inputClass} value={form.description} onChange={(e) => set('description')(e.target.value)} placeholder="Ej. Premio: una ancheta navideña" />
              </Field>
              <Field label="Mensaje para el admin" hint="opcional">
                <textarea className={inputClass} rows={3} value={form.message} onChange={(e) => set('message')(e.target.value)} placeholder="Fecha del sorteo, forma de pago, etc." />
              </Field>
            </fieldset>

            {error && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-300">{error}</div>
            )}

            <button type="submit" disabled={sending} className={`${btn.primary} w-full py-3`}>
              <Send className="h-4 w-4" /> {sending ? 'Enviando...' : 'Enviar solicitud'}
            </button>
          </form>
        </div>
      </div>
    </Shell>
  );
}

function Field({
  label,
  required,
  hint,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-slate-300">
        {label} {required && <span className="text-rose-400">*</span>}
        {hint && <span className="text-slate-500"> ({hint})</span>}
      </label>
      {children}
    </div>
  );
}
