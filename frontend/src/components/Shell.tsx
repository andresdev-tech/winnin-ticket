import type { ReactNode } from 'react';
import { Ticket as TicketIcon } from 'lucide-react';
import { CREATOR_NAME, navigate } from '../session';

interface ShellProps {
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
}

export function Shell({ subtitle, actions, children }: ShellProps) {
  return (
    <div className="flex min-h-screen flex-col bg-slate-950 text-slate-100">
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="flex items-center gap-3 text-left"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 shadow-lg shadow-indigo-600/25">
              <TicketIcon className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-white">
                Winning Ticket
              </h1>
              {subtitle && <p className="text-xs text-slate-400">{subtitle}</p>}
            </div>
          </button>
          {actions && (
            <div className="flex flex-wrap items-center gap-2.5">{actions}</div>
          )}
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
        {children}
      </main>

      <footer className="border-t border-slate-800/80 py-5 text-center text-xs text-slate-500">
        Winning Ticket · Creado por{' '}
        <span className="font-semibold text-slate-300">{CREATOR_NAME}</span>
      </footer>
    </div>
  );
}

export const btn = {
  primary:
    'inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50',
  secondary:
    'inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-50',
  danger:
    'inline-flex items-center justify-center rounded-xl border border-rose-500/30 bg-rose-500/10 p-2 text-rose-400 hover:bg-rose-500/20',
};

export const inputClass =
  'w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none';
