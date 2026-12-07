import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';

const HIGH_KEY = 'webos_snake_best';
const GRID = 20;
const CELL = 18;

type Point = { x: number; y: number };

function randomFood(snake: Point[]): Point {
  while (true) {
    const p = {
      x: Math.floor(Math.random() * GRID),
      y: Math.floor(Math.random() * GRID),
    };
    if (!snake.some((s) => s.x === p.x && s.y === p.y)) return p;
  }
}

export const SnakeApp: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [score, setScore] = useState(0);
  const [best, setBest] = useState<number>(() => {
    const saved = localStorage.getItem(HIGH_KEY);
    return saved ? Number(saved) || 0 : 0;
  });
  const [running, setRunning] = useState(true);
  const [gameOver, setGameOver] = useState(false);

  const stateRef = useRef<{
    snake: Point[];
    dir: Point;
    nextDir: Point;
    food: Point;
    score: number;
  }>({
    snake: [
      { x: 10, y: 10 },
      { x: 9, y: 10 },
      { x: 8, y: 10 },
    ],
    dir: { x: 1, y: 0 },
    nextDir: { x: 1, y: 0 },
    food: { x: 15, y: 10 },
    score: 0,
  });

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const { snake, food } = stateRef.current;

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, GRID * CELL, GRID * CELL);

    // Subtle grid
    ctx.strokeStyle = 'rgba(255,255,255,0.04)';
    ctx.lineWidth = 1;
    for (let i = 1; i < GRID; i++) {
      ctx.beginPath();
      ctx.moveTo(i * CELL, 0);
      ctx.lineTo(i * CELL, GRID * CELL);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i * CELL);
      ctx.lineTo(GRID * CELL, i * CELL);
      ctx.stroke();
    }

    // Apple
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(
      food.x * CELL + CELL / 2,
      food.y * CELL + CELL / 2,
      CELL * 0.36,
      0,
      Math.PI * 2,
    );
    ctx.fill();

    // Snake
    snake.forEach((seg, idx) => {
      ctx.fillStyle = idx === 0 ? '#4ade80' : '#22c55e';
      ctx.beginPath();
      ctx.roundRect(seg.x * CELL + 1.5, seg.y * CELL + 1.5, CELL - 3, CELL - 3, 4);
      ctx.fill();
    });
  }, []);

  const reset = useCallback(() => {
    stateRef.current = {
      snake: [
        { x: 10, y: 10 },
        { x: 9, y: 10 },
        { x: 8, y: 10 },
      ],
      dir: { x: 1, y: 0 },
      nextDir: { x: 1, y: 0 },
      food: { x: 15, y: 10 },
      score: 0,
    };
    setScore(0);
    setGameOver(false);
    setRunning(true);
    draw();
  }, [draw]);

  useEffect(() => {
    draw();
  }, [draw]);

  useEffect(() => {
    if (!running || gameOver) return;

    const speedMs = Math.max(70, 140 - Math.floor(score / 3) * 6);
    const id = window.setInterval(() => {
      const st = stateRef.current;
      st.dir = st.nextDir;
      const head = { x: st.snake[0].x + st.dir.x, y: st.snake[0].y + st.dir.y };

      if (
        head.x < 0 ||
        head.x >= GRID ||
        head.y < 0 ||
        head.y >= GRID ||
        st.snake.some((s) => s.x === head.x && s.y === head.y)
      ) {
        setGameOver(true);
        setRunning(false);
        return;
      }

      const nextSnake = [head, ...st.snake];
      if (head.x === st.food.x && head.y === st.food.y) {
        st.score += 1;
        setScore(st.score);
        if (st.score > best) {
          setBest(st.score);
          localStorage.setItem(HIGH_KEY, String(st.score));
        }
        st.food = randomFood(nextSnake);
      } else {
        nextSnake.pop();
      }
      st.snake = nextSnake;
      draw();
    }, speedMs);

    return () => window.clearInterval(id);
  }, [running, gameOver, score, best, draw]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      const k = e.key.toLowerCase();
      const d = stateRef.current.dir;
      if ((k === 'arrowup' || k === 'w') && d.y !== 1) {
        e.preventDefault();
        stateRef.current.nextDir = { x: 0, y: -1 };
      } else if ((k === 'arrowdown' || k === 's') && d.y !== -1) {
        e.preventDefault();
        stateRef.current.nextDir = { x: 0, y: 1 };
      } else if ((k === 'arrowleft' || k === 'a') && d.x !== 1) {
        e.preventDefault();
        stateRef.current.nextDir = { x: -1, y: 0 };
      } else if ((k === 'arrowright' || k === 'd') && d.x !== -1) {
        e.preventDefault();
        stateRef.current.nextDir = { x: 1, y: 0 };
      } else if (k === ' ') {
        e.preventDefault();
        if (!gameOver) setRunning((r) => !r);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [gameOver]);

  return (
    <div className="flex h-full w-full flex-col items-center justify-between p-4 gap-3 select-none text-xs">
      {/* Header */}
      <div className="flex w-full items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="rounded-md bg-black/6 dark:bg-white/10 px-3 py-1">
            Score: <strong className="tabular-nums">{score}</strong>
          </span>
          <span className="rounded-md bg-black/6 dark:bg-white/10 px-3 py-1">
            Best: <strong className="tabular-nums">{best}</strong>
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={gameOver}
            onClick={() => setRunning((r) => !r)}
            className="flex items-center gap-1 rounded-md border border-black/10 dark:border-white/15 px-2.5 py-1.5 hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-40"
          >
            {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            <span>{running ? 'Pause' : 'Resume'}</span>
          </button>
          <button
            type="button"
            onClick={reset}
            className="flex items-center gap-1 rounded-md bg-[#0067c0] px-2.5 py-1.5 font-medium text-white hover:bg-[#005a9e]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Restart</span>
          </button>
        </div>
      </div>

      {/* Canvas */}
      <div className="relative overflow-hidden rounded-xl border border-black/10 dark:border-white/15 shadow-md">
        <canvas ref={canvasRef} width={GRID * CELL} height={GRID * CELL} />

        {gameOver && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 bg-black/65 backdrop-blur-xs text-white">
            <div className="text-lg font-bold">Game Over</div>
            <div className="text-xs text-slate-300">Final Score: {score}</div>
            <button
              type="button"
              onClick={reset}
              className="rounded-md bg-[#0067c0] px-3.5 py-1.5 text-xs font-medium hover:bg-[#005a9e]"
            >
              Play Again
            </button>
          </div>
        )}
      </div>

      <div className="text-[11px] text-slate-500 dark:text-slate-400">
        Arrow keys or WASD to steer · Space to pause
      </div>
    </div>
  );
};
