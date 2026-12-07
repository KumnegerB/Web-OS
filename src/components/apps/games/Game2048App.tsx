import React, { useCallback, useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';

const BEST_KEY = 'webos_2048_best';

type Board = number[][];

function createEmpty(): Board {
  return Array.from({ length: 4 }, () => [0, 0, 0, 0]);
}

function addRandomTile(board: Board): Board {
  const empty: [number, number][] = [];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      if (board[r][c] === 0) empty.push([r, c]);
    }
  }
  if (empty.length === 0) return board;
  const [r, c] = empty[Math.floor(Math.random() * empty.length)];
  const next = board.map((row) => [...row]);
  next[r][c] = Math.random() < 0.9 ? 2 : 4;
  return next;
}

function initBoard(): Board {
  return addRandomTile(addRandomTile(createEmpty()));
}

function slideRowLeft(row: number[]): { row: number[]; gained: number } {
  const nonZero = row.filter((x) => x !== 0);
  const merged: number[] = [];
  let gained = 0;
  for (let i = 0; i < nonZero.length; i++) {
    if (i + 1 < nonZero.length && nonZero[i] === nonZero[i + 1]) {
      const val = nonZero[i] * 2;
      merged.push(val);
      gained += val;
      i += 1;
    } else {
      merged.push(nonZero[i]);
    }
  }
  while (merged.length < 4) merged.push(0);
  return { row: merged, gained };
}

function rotateCW(board: Board): Board {
  return Array.from({ length: 4 }, (_, r) =>
    Array.from({ length: 4 }, (__, c) => board[3 - c][r]),
  );
}

function moveBoard(
  board: Board,
  dir: 'left' | 'right' | 'up' | 'down',
): { next: Board; gained: number; moved: boolean } {
  let working = board.map((r) => [...r]);
  const rotations = dir === 'left' ? 0 : dir === 'down' ? 1 : dir === 'right' ? 2 : 3;
  for (let i = 0; i < rotations; i++) working = rotateCW(working);

  let gained = 0;
  const slid = working.map((row) => {
    const res = slideRowLeft(row);
    gained += res.gained;
    return res.row;
  });

  let restored = slid;
  for (let i = 0; i < (4 - rotations) % 4; i++) restored = rotateCW(restored);

  const moved = JSON.stringify(board) !== JSON.stringify(restored);
  return { next: restored, gained, moved };
}

function canMove(board: Board): boolean {
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      if (board[r][c] === 0) return true;
      if (r < 3 && board[r][c] === board[r + 1][c]) return true;
      if (c < 3 && board[r][c] === board[r][c + 1]) return true;
    }
  }
  return false;
}

const TILE_STYLES: Record<number, string> = {
  0: 'bg-black/6 dark:bg-white/6 text-transparent',
  2: 'bg-[#eee4da] text-[#776e65]',
  4: 'bg-[#ede0c8] text-[#776e65]',
  8: 'bg-[#f2b179] text-white',
  16: 'bg-[#f59563] text-white',
  32: 'bg-[#f67c5f] text-white',
  64: 'bg-[#f65e3b] text-white',
  128: 'bg-[#edcf72] text-white',
  256: 'bg-[#edcc61] text-white',
  512: 'bg-[#edc850] text-white',
  1024: 'bg-[#edc53f] text-white',
  2048: 'bg-[#0067c0] text-white',
};

export const Game2048App: React.FC = () => {
  const [board, setBoard] = useState<Board>(initBoard);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState<number>(() => {
    const saved = localStorage.getItem(BEST_KEY);
    return saved ? Number(saved) || 0 : 0;
  });
  const [won, setWon] = useState(false);
  const [keepPlaying, setKeepPlaying] = useState(false);
  const [gameOver, setGameOver] = useState(false);

  const reset = () => {
    setBoard(initBoard());
    setScore(0);
    setWon(false);
    setKeepPlaying(false);
    setGameOver(false);
  };

  const handleMove = useCallback(
    (dir: 'left' | 'right' | 'up' | 'down') => {
      if (gameOver || (won && !keepPlaying)) return;
      const { next, gained, moved } = moveBoard(board, dir);
      if (!moved) return;

      const spawned = addRandomTile(next);
      const nextScore = score + gained;
      setBoard(spawned);
      setScore(nextScore);

      if (nextScore > best) {
        setBest(nextScore);
        localStorage.setItem(BEST_KEY, String(nextScore));
      }

      if (!won && spawned.some((r) => r.includes(2048))) {
        setWon(true);
      } else if (!canMove(spawned)) {
        setGameOver(true);
      }
    },
    [board, score, best, gameOver, won, keepPlaying],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      const k = e.key.toLowerCase();
      if (k === 'arrowleft' || k === 'a') {
        e.preventDefault();
        handleMove('left');
      } else if (k === 'arrowright' || k === 'd') {
        e.preventDefault();
        handleMove('right');
      } else if (k === 'arrowup' || k === 'w') {
        e.preventDefault();
        handleMove('up');
      } else if (k === 'arrowdown' || k === 's') {
        e.preventDefault();
        handleMove('down');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleMove]);

  return (
    <div className="flex h-full w-full flex-col items-center justify-between p-4 gap-3 select-none">
      {/* Header */}
      <div className="flex w-full items-center justify-between gap-2">
        <div className="text-2xl font-bold tracking-tight">2048</div>

        <div className="flex items-center gap-2 text-xs">
          <div className="rounded-md bg-black/6 dark:bg-white/10 px-3 py-1 text-center">
            <div className="text-[10px] uppercase text-slate-500 dark:text-slate-400">
              Score
            </div>
            <div className="font-bold tabular-nums">{score}</div>
          </div>
          <div className="rounded-md bg-black/6 dark:bg-white/10 px-3 py-1 text-center">
            <div className="text-[10px] uppercase text-slate-500 dark:text-slate-400">
              Best
            </div>
            <div className="font-bold tabular-nums">{best}</div>
          </div>
          <button
            type="button"
            onClick={reset}
            className="flex items-center gap-1 rounded-md bg-[#0067c0] px-2.5 py-2 text-xs font-medium text-white hover:bg-[#005a9e]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>New</span>
          </button>
        </div>
      </div>

      {/* Board */}
      <div className="relative flex items-center justify-center">
        <div className="grid grid-cols-4 gap-2.5 rounded-xl bg-black/10 dark:bg-black/40 p-3">
          {board.map((row, r) =>
            row.map((val, c) => (
              <div
                key={`${r}-${c}`}
                className={`flex h-16 w-16 items-center justify-center rounded-lg font-bold transition-all ${
                  val >= 1024 ? 'text-lg' : val >= 128 ? 'text-xl' : 'text-2xl'
                } ${TILE_STYLES[val] ?? 'bg-[#0067c0] text-white'}`}
              >
                {val > 0 ? val : ''}
              </div>
            )),
          )}
        </div>

        {(gameOver || (won && !keepPlaying)) && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-xl bg-black/65 backdrop-blur-xs text-white p-4 text-center">
            <div className="text-xl font-bold">
              {won ? 'You reached 2048!' : 'Game Over'}
            </div>
            <div className="flex gap-2">
              {won && (
                <button
                  type="button"
                  onClick={() => setKeepPlaying(true)}
                  className="rounded-md bg-white/20 px-3 py-1.5 text-xs font-medium hover:bg-white/30"
                >
                  Continue
                </button>
              )}
              <button
                type="button"
                onClick={reset}
                className="rounded-md bg-[#0067c0] px-3 py-1.5 text-xs font-medium hover:bg-[#005a9e]"
              >
                Play Again
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="text-[11px] text-slate-500 dark:text-slate-400">
        Use Arrow keys or W A S D to slide tiles
      </div>
    </div>
  );
};
