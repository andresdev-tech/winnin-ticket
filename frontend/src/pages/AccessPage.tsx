import { useState } from 'react';
import { ArrowLeft, KeyRound, ShieldCheck } from 'lucide-react';
import { api } from '../api';
import { btn, inputClass, Shell } from '../components/Shell';
import { navigate, saveSession, type Session } from '../session';

export function AccessPage({ onLogin }: { onLogin: (s: Session) => void }) {
  const [mode, setMode] = useState<'owner' | 'admin'>('owner');
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const input = value.trim();
    if (!input) {
      setError(mode === 'owner' ? 'Pega tu token de acceso' : 'Ingresa el código de acceso');
      return;
    }
    try {
      setBusy(true);
      let session: Session;
      if (mode === 'owner') {
        const res = await api.ownerLogin(input);
        session = { role: 'owner', token: input, boardId: res.boardId, boardName: res.boardName };
      } else {
        await api.verifyAdminCode(input);
        session = { role: 'admin', code: input };
      }
      saveSession(session);
      onLogin(session);
      navigate('/panel');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Acceso denegado');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Shell subtitle="Acceso">
      <div className="mx-auto max-w-sm py-8">
        <button onClick={() => navigate('/')} className="mb-4 inline-flex items-center gap-1 text-sm text-slate-400 hover:text-white">
          <ArrowLeft className="h-4 w-4" /> Volver
        </button>
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
          <div className="mb-5 grid grid-cols-2 gap-1 rounded-xl bg-slate-950 p-1">
            {(
              [
                { id: 'owner', label: 'Dueño de tabla', icon: KeyRound },
                { id: 'admin', label: 'Administrador', icon: ShieldCheck },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setMode(opt.id);
                  setValue('');
                  setError(null);
                }}
                className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold ${
                  mode === opt.id ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                <opt.icon className="h-3.5 w-3.5" /> {opt.label}
              </button>
            ))}
          </div>

          <p className="mb-4 text-xs text-slate-400">
            {mode === 'owner'
              ? 'Pega el token que te envió el administrador (ej. WT-ABCD-EFGH-JKMN-PQRS).'
              : 'Ingresa el código administrativo configurado en el servidor.'}
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <input
              type="password"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder={mode === 'owner' ? 'Token de acceso' : 'Código de acceso'}
              autoFocus
              className={`${inputClass} font-mono`}
            />
            {error && <p className="text-xs text-rose-400">{error}</p>}
            <button type="submit" disabled={busy} className={`${btn.primary} w-full`}>
              {busy ? 'Verificando...' : 'Entrar'}
            </button>
          </form>

          {mode === 'owner' && (
            <p className="mt-4 text-center text-xs text-slate-500">
              ¿No tienes token?{' '}
              <button onClick={() => navigate('/solicitar')} className="text-indigo-400 hover:underline">
                Solicita tu tabla
              </button>
            </p>
          )}
        </div>
      </div>
    </Shell>
  );
}
