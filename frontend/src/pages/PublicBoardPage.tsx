import { useEffect, useState } from 'react';
import { api } from '../api';
import { BoardView } from '../components/BoardView';
import { Shell } from '../components/Shell';
import type { Board } from '../types';

// Vista de solo lectura para quien recibe el link de una tabla
export function PublicBoardPage({ boardId }: { boardId: string }) {
  const [board, setBoard] = useState<Board | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setBoard(null);
    setError(null);
    api
      .getBoard(boardId)
      .then(setBoard)
      .catch((err) => setError(err instanceof Error ? err.message : 'No se pudo cargar la tabla'));
  }, [boardId]);

  return (
    <Shell subtitle="Vista pública — Solo lectura">
      {error ? (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-12 text-center text-slate-400">
          {error}
        </div>
      ) : !board ? (
        <div className="py-20 text-center text-slate-400">Cargando tabla...</div>
      ) : (
        <BoardView board={board} canEdit={false} />
      )}
    </Shell>
  );
}
