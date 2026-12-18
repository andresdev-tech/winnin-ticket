import { useState } from 'react';
import { Check, Copy, KeyRound, Mail, MessageCircle } from 'lucide-react';
import { boardShareUrl } from '../session';
import type { ContactMethod } from '../types';
import { btn } from './Shell';

interface TokenModalProps {
  boardId: string;
  boardName: string;
  accessToken: string;
  recipient?: { name: string; method: ContactMethod; value: string };
  onClose: () => void;
}

export function TokenModal({
  boardId,
  boardName,
  accessToken,
  recipient,
  onClose,
}: TokenModalProps) {
  const [copied, setCopied] = useState<'token' | 'msg' | null>(null);
  const appUrl = `${window.location.origin}${window.location.pathname}#/acceso`;

  const message = [
    `Hola${recipient ? ` ${recipient.name}` : ''}, tu tabla "${boardName}" en Winning Ticket ya está activa.`,
    '',
    `Tu token de acceso es: ${accessToken}`,
    '',
    `Entra aquí y pega el token para administrar tus números: ${appUrl}`,
    `Link público para compartir la tabla: ${boardShareUrl(boardId)}`,
    '',
    'Guarda el token en un lugar seguro: quien lo tenga puede editar tu tabla.',
  ].join('\n');

  const copy = async (text: string, which: 'token' | 'msg') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(which);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      // el usuario puede copiarlo a mano
    }
  };

  const mailto =
    recipient?.method === 'EMAIL'
      ? `mailto:${encodeURIComponent(recipient.value)}?subject=${encodeURIComponent(
          `Tu acceso a la tabla "${boardName}"`,
        )}&body=${encodeURIComponent(message)}`
      : null;
  const whatsapp =
    recipient?.method === 'PHONE'
      ? `https://wa.me/${recipient.value.replace(/[^\d]/g, '')}?text=${encodeURIComponent(message)}`
      : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
        <div className="mb-4 flex items-center gap-2.5">
          <KeyRound className="h-6 w-6 text-emerald-400" />
          <h2 className="text-lg font-bold text-white">Token de acceso generado</h2>
        </div>

        <p className="mb-3 text-sm text-slate-400">
          Este token solo se muestra <strong className="text-slate-200">una vez</strong>.
          Envíaselo al dueño de la tabla <strong className="text-slate-200">{boardName}</strong>
          {recipient && (
            <>
              {' '}por {recipient.method === 'EMAIL' ? 'correo' : 'teléfono'}:{' '}
              <span className="font-mono text-slate-200">{recipient.value}</span>
            </>
          )}
          .
        </p>

        <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3">
          <code className="flex-1 select-all break-all font-mono text-base font-bold text-emerald-300">
            {accessToken}
          </code>
          <button type="button" onClick={() => copy(accessToken, 'token')} className={btn.secondary}>
            {copied === 'token' ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          </button>
        </div>

        <textarea
          readOnly
          value={message}
          rows={7}
          className="mb-4 w-full rounded-xl border border-slate-700 bg-slate-950 p-3 text-xs text-slate-300"
        />

        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" onClick={() => copy(message, 'msg')} className={btn.secondary}>
            {copied === 'msg' ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            Copiar mensaje
          </button>
          {mailto && (
            <a href={mailto} className={btn.secondary}>
              <Mail className="h-4 w-4" /> Abrir correo
            </a>
          )}
          {whatsapp && (
            <a href={whatsapp} target="_blank" rel="noreferrer" className={btn.secondary}>
              <MessageCircle className="h-4 w-4" /> WhatsApp
            </a>
          )}
          <button type="button" onClick={onClose} className={btn.primary}>
            Listo, ya lo envié
          </button>
        </div>
      </div>
    </div>
  );
}
