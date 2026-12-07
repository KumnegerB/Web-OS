import React, { useEffect, useState } from 'react';
import { Bomb, Flag, RotateCcw } from 'lucide-react';

type Difficulty = 'easy' | 'medium' | 'hard';

interface Cell {
  isMine: boolean;
  isRevealed: boolean;
  isFlagged: boolean;
  adjacent: number;
}

const PRESETS: Record<Difficulty, { rows: number; cols: number; mines: number; label: string }> = {
  easy: { rows: 9, cols: 9, mines: 10, label: 'Easy (9×9)' },
  medium: { rows: 12, cols: 12, mines: 22, label: 'Medium (12×12)' },
  hard: { rows: 12, cols: 15, mines: 35, label: 'Hard (15×12)' },
};

const NUMBER_COLORS: Record<number, string> = {
  1: 'text-blue-500',
  2: 'text-emerald-500',
  3: 'text-rose-500',
  4: 'text-indigo-500',
  5: 'text-amber-600',
  6: 'text-cyan-500',
  7: 'text-purple-500',
  8: 'text-slate-400',
};

function createEmptyBoard(rows: number, cols: number): Cell[][] {
  return Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => ({
      isMine: false,
      isRevealed: false,
      isFlagged: false,
      adjacent: 0,
    })),
  );
}

function placeMines(
  board: Cell[][],
  rows: number,
  cols: number,
  mines: number,
  safeR: number,
  safeC: number,
): Cell[][] {
  const next = board.map((row) => row.map((cell) => ({ ...cell })));
  let placed = 0;
  while (placed < mines) {
    const r = Math.floor(Math.random() * rows);
    const c = Math.floor(Math.random() * cols);
    if (next[r][c].isMine) continue;
    if (Math.abs(r - safeR) <= 1 && Math.abs(c - safeC) <= 1) continue;
    next[r][c].isMine = true;
    placed += 1;
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (next[r][c].isMine) continue;
      let count = 0;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && next[nr][nc].isMine) {
            count += 1;
          }
        }
      }
      next[r][c].adjacent = count;
    }
  }
  return next;
}

export const MinesweeperApp: React.FC = () => {
  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const config = PRESETS[difficulty];

  const [board, setBoard] = useState<Cell[][]>(() =>
    createEmptyBoard(config.rows, config.cols),
  );
  const [started, setStarted] = useState(false);
  const [status, setStatus] = useState<'playing' | 'won' | 'lost'>('playing');
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (!started || status !== 'playing') return;
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [started, status]);

  const resetGame = (diff: Difficulty = difficulty) => {
    const cfg = PRESETS[diff];
    setDifficulty(diff);
    setBoard(createEmptyBoard(cfg.rows, cfg.cols));
    setStarted(false);
    setStatus('playing');
    setSeconds(0);
  };

  const revealCell = (r: number, c: number) => {
    if (status !== 'playing') return;
    let current = board;
    if (current[r][c].isFlagged || current[r][c].isRevealed) return;

    if (!started) {
      current = placeMines(current, config.rows, config.cols, config.mines, r, c);
      setStarted(true);
    } else {
      current = current.map((row) => row.map((cell) => ({ ...cell })));
    }

    if (current[r][c].isMine) {
      for (let rr = 0; rr < config.rows; rr++) {
        for (let cc = 0; cc < config.cols; cc++) {
          if (current[rr][cc].isMine) current[rr][cc].isRevealed = true;
        }
      }
      setBoard(current);
      setStatus('lost');
      return;
    }

    // Flood-fill BFS
    const queue: [number, number][] = [[r, c]];
    while (queue.length > 0) {
      const [cr, cc] = queue.shift()!;
      const cell = current[cr][cc];
      if (cell.isRevealed || cell.isFlagged) continue;
      cell.isRevealed = true;
      if (cell.adjacent === 0) {
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const nr = cr + dr;
            const nc = cc + dc;
            if (
              nr >= 0 &&
              nr < config.rows &&
              nc >= 0 &&
              nc < config.cols &&
              !current[nr][nc].isRevealed
            ) {
              queue.push([nr, nc]);
            }
          }
        }
      }
    }

    let safeUnrevealed = 0;
    for (let rr = 0; rr < config.rows; rr++) {
      for (let cc = 0; cc < config.cols; cc++) {
        if (!current[rr][cc].isMine && !current[rr][cc].isRevealed) {
          safeUnrevealed += 1;
        }
      }
    }

    setBoard(current);
    if (safeUnrevealed === 0) {
      setStatus('won');
    }
  };

  const toggleFlag = (e: React.MouseEvent, r: number, c: number) => {
    e.preventDefault();
    if (status !== 'playing' || board[r][c].isRevealed) return;
    setBoard((prev) =>
      prev.map((row, ri) =>
        row.map((cell, ci) =>
          ri === r && ci === c ? { ...cell, isFlagged: !cell.isFlagged } : cell,
        ),
      ),
    );
  };

  const flaggedCount = board.flat().filter((c) => c.isFlagged).length;
  const minesLeft = config.mines - flaggedCount;

  return (
    <div className="flex h-full w-full flex-col items-center justify-between p-4 gap-3 text-xs select-none">
      {/* Header Controls */}
      <div className="flex w-full items-center justify-between gap-2">
        <select
          value={difficulty}
          onChange={(e) => resetGame(e.target.value as Difficulty)}
          className="rounded-md border border-black/10 dark:border-white/15 bg-white dark:bg-[#2b2b2b] px-2.5 py-1.5 text-xs font-medium"
        >
          {Object.entries(PRESETS).map(([k, v]) => (
            <option key={k} value={k}>
              {v.label}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-3 font-mono text-xs">
          <span className="flex items-center gap-1 rounded-md bg-black/5 dark:bg-white/10 px-2.5 py-1">
            <Flag className="h-3.5 w-3.5 text-rose-500" />
            <span>{minesLeft}</span>
          </span>
          <span className="rounded-md bg-black/5 dark:bg-white/10 px-2.5 py-1 tabular-nums">
            {String(seconds).padStart(3, '0')}s
          </span>
        </div>

        <button
          type="button"
          onClick={() => resetGame()}
          className="flex items-center gap-1 rounded-md bg-[#0067c0] px-2.5 py-1.5 font-medium text-white hover:bg-[#005a9e]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>New</span>
        </button>
      </div>

      {/* Status Banner */}
      {status !== 'playing' && (
        <div
          className={`w-full rounded-md px-3 py-1.5 text-center font-semibold ${
            status === 'won'
              ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
              : 'bg-rose-500/15 text-rose-600 dark:text-rose-300'
          }`}
        >
          {status === 'won' ? 'You cleared the minefield!' : 'Boom! Game Over.'}
        </div>
      )}

      {/* Grid */}
      <div className="flex flex-1 items-center justify-center overflow-auto w-full">
        <div
          className="grid gap-1 rounded-lg border border-black/10 dark:border-white/10 bg-black/5 dark:bg-black/30 p-2"
          style={{
            gridTemplateColumns: `repeat(${config.cols}, minmax(24px, 28px))`,
          }}
        >
          {board.map((row, r) =>
            row.map((cell, c) => (
              <button
                key={`${r}-${c}`}
                type="button"
                onClick={() => revealCell(r, c)}
                onContextMenu={(e) => toggleFlag(e, r, c)}
                className={`flex h-7 w-7 items-center justify-center rounded text-xs font-bold transition-colors ${
                  cell.isRevealed
                    ? cell.isMine
                      ? 'bg-rose-500 text-white'
                      : 'bg-white/80 dark:bg-[#1e1e1e] border border-black/5 dark:border-white/5'
                    : 'bg-white dark:bg-[#333333] hover:bg-slate-200 dark:hover:bg-[#3f3f3f] shadow-2xs border border-black/10 dark:border-white/10'
                }`}
              >
                {cell.isRevealed ? (
                  cell.isMine ? (
                    <Bomb className="h-3.5 w-3.5" />
                  ) : cell.adjacent > 0 ? (
                    <span className={NUMBER_COLORS[cell.adjacent]}>{cell.adjacent}</span>
                  ) : null
                ) : cell.isFlagged ? (
                  <Flag className="h-3.5 w-3.5 text-rose-500" />
                ) : null}
              </button>
            )),
          )}
        </div>
      </div>

      <div className="text-[11px] text-slate-500 dark:text-slate-400">
        Left-click to reveal · Right-click to flag
      </div>
    </div>
  );
};
