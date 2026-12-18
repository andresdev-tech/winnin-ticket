import { useCallback, useEffect, useState } from 'react';
import { AccessPage } from './pages/AccessPage';
import { Dashboard } from './pages/Dashboard';
import { Landing } from './pages/Landing';
import { PublicBoardPage } from './pages/PublicBoardPage';
import { RequestPage } from './pages/RequestPage';
import { loadSession, navigate, saveSession, useRoute, type Session } from './session';

export default function App() {
  const route = useRoute();
  const [session, setSession] = useState<Session | null>(loadSession);

  const logout = useCallback(() => {
    saveSession(null);
    setSession(null);
    navigate('/');
  }, []);

  // El panel requiere sesión
  useEffect(() => {
    if (route.name === 'panel' && !session) navigate('/acceso');
  }, [route, session]);

  switch (route.name) {
    case 'request':
      return <RequestPage />;
    case 'access':
      return <AccessPage onLogin={setSession} />;
    case 'board':
      return <PublicBoardPage boardId={route.boardId} />;
    case 'panel':
      return session ? <Dashboard key={JSON.stringify(session)} session={session} onLogout={logout} /> : null;
    default:
      return <Landing />;
  }
}
