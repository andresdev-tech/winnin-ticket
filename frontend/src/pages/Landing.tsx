import { ClipboardList, KeyRound, Send, ShieldCheck, Sparkles, Ticket } from 'lucide-react';
import { btn, Shell } from '../components/Shell';
import { CREATOR_NAME, navigate } from '../session';

export function Landing() {
  return (
    <Shell
      actions={
        <button onClick={() => navigate('/acceso')} className={btn.secondary}>
          <KeyRound className="h-4 w-4" /> Ya tengo acceso
        </button>
      }
    >
      <section className="mx-auto max-w-3xl py-12 text-center sm:py-20">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-semibold text-indigo-300">
          <Sparkles className="h-3.5 w-3.5" /> Tablas de rifas, simples y ordenadas
        </span>
        <h2 className="mt-6 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
          Lleva el control de tu rifa{' '}
          <span className="text-indigo-400">sin cuadernos ni chats</span>
        </h2>
        <p className="mx-auto mt-5 max-w-xl text-base text-slate-400">
          Crea una tabla de 10 hasta 100 números (00 al 99), marca quién reservó y
          quién ya pagó, y comparte un link para que todos vean qué números quedan
          libres.
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <button onClick={() => navigate('/solicitar')} className={`${btn.primary} px-6 py-3 text-base`}>
            <Send className="h-4 w-4" /> Solicitar mi tabla
          </button>
          <button onClick={() => navigate('/acceso')} className={`${btn.secondary} px-6 py-3 text-base`}>
            <KeyRound className="h-4 w-4" /> Entrar con mi token
          </button>
        </div>
      </section>

      <section className="mx-auto grid max-w-5xl gap-4 pb-12 sm:grid-cols-3">
        {[
          {
            icon: ClipboardList,
            title: '1. Envía tu solicitud',
            text: 'Dinos tu nombre, cómo contactarte (correo o teléfono), cuántos números quieres y el precio.',
          },
          {
            icon: ShieldCheck,
            title: '2. El admin la aprueba',
            text: 'Revisamos la solicitud, creamos tu tabla y te enviamos un token de acceso personal.',
          },
          {
            icon: Ticket,
            title: '3. Administra tus números',
            text: 'Entra con tu token, registra compradores, marca pagos y comparte el link público.',
          },
        ].map(({ icon: Icon, title, text }) => (
          <div key={title} className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
            <Icon className="mb-3 h-6 w-6 text-indigo-400" />
            <h3 className="font-semibold text-white">{title}</h3>
            <p className="mt-1.5 text-sm text-slate-400">{text}</p>
          </div>
        ))}
      </section>

      <section className="mx-auto mb-8 max-w-3xl rounded-2xl border border-slate-800 bg-slate-900/40 p-6 text-center">
        <p className="text-sm text-slate-400">
          Proyecto creado por{' '}
          <span className="font-semibold text-white">{CREATOR_NAME}</span>.
        </p>
        <button
          onClick={() => navigate('/acceso')}
          className="mt-2 text-xs text-slate-500 underline-offset-2 hover:text-slate-300 hover:underline"
        >
          Acceso administrativo
        </button>
      </section>
    </Shell>
  );
}
