import { useEffect, useState } from 'react';

export type Session =
  | { role: 'admin'; code: string }
  | { role: 'owner'; token: string; boardId: string; boardName: string };

const KEY = 'wt_session';

export function loadSession(): Session | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

export function saveSession(session: Session | null) {
  if (session) sessionStorage.setItem(KEY, JSON.stringify(session));
  else sessionStorage.removeItem(KEY);
  // limpia la clave antigua de versiones anteriores
  sessionStorage.removeItem('wt_admin_code');
}

export function authHeaders(session: Session | null): Record<string, string> {
  if (!session) return {};
  return session.role === 'admin'
    ? { 'x-admin-code': session.code }
    : { 'x-board-token': session.token };
}

// ---- Rutas por hash: #/, #/solicitar, #/acceso, #/panel, #/tabla/:id ----
export type Route =
  | { name: 'landing' }
  | { name: 'request' }
  | { name: 'access' }
  | { name: 'panel' }
  | { name: 'board'; boardId: string };

function parseHash(hash: string): Route {
  const path = hash.replace(/^#/, '') || '/';
  const boardMatch = path.match(/^\/tabla\/([\w-]+)$/);
  if (boardMatch) return { name: 'board', boardId: boardMatch[1] };
  if (path === '/solicitar') return { name: 'request' };
  if (path === '/acceso') return { name: 'access' };
  if (path === '/panel') return { name: 'panel' };
  return { name: 'landing' };
}

export function navigate(path: string) {
  window.location.hash = path;
  window.scrollTo(0, 0);
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash));
  useEffect(() => {
    const onChange = () => setRoute(parseHash(window.location.hash));
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return route;
}

export function boardShareUrl(boardId: string) {
  return `${window.location.origin}${window.location.pathname}#/tabla/${boardId}`;
}

export const CREATOR_NAME = import.meta.env.VITE_CREATOR_NAME || 'andresdev-tech';
