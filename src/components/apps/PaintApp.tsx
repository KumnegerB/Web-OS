import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Circle,
  Eraser,
  Minus,
  Pencil,
  Save,
  Square,
  Trash2,
  Undo2,
} from 'lucide-react';
import { vfs } from '../../services/vfs';

type Tool = 'brush' | 'eraser' | 'line' | 'rect' | 'circle';

const COLORS = [
  '#0f172a',
  '#ffffff',
  '#ef4444',
  '#f59e0b',
  '#10b981',
  '#0078d4',
  '#8b5cf6',
  '#ec4899',
];

export const PaintApp: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [tool, setTool] = useState<Tool>('brush');
  const [color, setColor] = useState('#0078d4');
  const [size, setSize] = useState(4);
  const [savedPath, setSavedPath] = useState<string | null>(null);

  const historyRef = useRef<ImageData[]>([]);
  const drawingRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    snapshot?: ImageData;
  }>({ active: false, startX: 0, startY: 0 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    historyRef.current = [ctx.getImageData(0, 0, canvas.width, canvas.height)];
  }, []);

  const getCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handleDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const { x, y } = getCoords(e);
    drawingRef.current = {
      active: true,
      startX: x,
      startY: y,
      snapshot: ctx.getImageData(0, 0, canvas.width, canvas.height),
    };

    if (tool === 'brush' || tool === 'eraser') {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = size;
      ctx.strokeStyle = tool === 'eraser' ? '#ffffff' : color;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current.active) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const { x, y } = getCoords(e);
    const { startX, startY, snapshot } = drawingRef.current;

    if (tool === 'brush' || tool === 'eraser') {
      ctx.lineTo(x, y);
      ctx.stroke();
      return;
    }

    if (snapshot) ctx.putImageData(snapshot, 0, 0);
    ctx.beginPath();
    ctx.lineWidth = size;
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';

    if (tool === 'line') {
      ctx.moveTo(startX, startY);
      ctx.lineTo(x, y);
      ctx.stroke();
    } else if (tool === 'rect') {
      ctx.strokeRect(startX, startY, x - startX, y - startY);
    } else if (tool === 'circle') {
      const r = Math.hypot(x - startX, y - startY);
      ctx.arc(startX, startY, r, 0, Math.PI * 2);
      ctx.stroke();
    }
  };

  const handleUp = () => {
    if (!drawingRef.current.active) return;
    drawingRef.current.active = false;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    historyRef.current.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
    if (historyRef.current.length > 25) historyRef.current.shift();
  };

  const handleUndo = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || historyRef.current.length <= 1) return;
    historyRef.current.pop();
    const prev = historyRef.current[historyRef.current.length - 1];
    ctx.putImageData(prev, 0, 0);
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    historyRef.current.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
  };

  const handleSave = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    const stamp = new Date().toISOString().slice(11, 19).replace(/:/g, '');
    const path = `/Pictures/drawing-${stamp}.png`;
    await vfs.writeFile(path, dataUrl);
    setSavedPath(path);
    setTimeout(() => setSavedPath(null), 2500);
  };

  const tools: { id: Tool; icon: React.ReactNode; label: string }[] = [
    { id: 'brush', icon: <Pencil className="h-3.5 w-3.5" />, label: 'Brush' },
    { id: 'eraser', icon: <Eraser className="h-3.5 w-3.5" />, label: 'Eraser' },
    { id: 'line', icon: <Minus className="h-3.5 w-3.5" />, label: 'Line' },
    { id: 'rect', icon: <Square className="h-3.5 w-3.5" />, label: 'Rectangle' },
    { id: 'circle', icon: <Circle className="h-3.5 w-3.5" />, label: 'Circle' },
  ];

  return (
    <div className="flex h-full w-full flex-col text-xs">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/8 dark:border-white/10 bg-[#f3f3f3]/80 dark:bg-[#252525]/80 px-3 py-2">
        <div className="flex items-center gap-1">
          {tools.map((t) => (
            <button
              key={t.id}
              type="button"
              title={t.label}
              onClick={() => setTool(t.id)}
              className={`rounded-md p-1.5 transition-colors ${
                tool === t.id
                  ? 'bg-[#0067c0] text-white'
                  : 'hover:bg-black/6 dark:hover:bg-white/10'
              }`}
            >
              {t.icon}
            </button>
          ))}

          <div className="mx-1.5 h-5 w-px bg-black/10 dark:bg-white/10" />

          <div className="flex items-center gap-1">
            {COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                style={{ backgroundColor: c }}
                className={`h-5 w-5 rounded-full border ${
                  color === c
                    ? 'ring-2 ring-[#0067c0] ring-offset-1 border-white'
                    : 'border-black/20 dark:border-white/25'
                }`}
              />
            ))}
            <input
              type="color"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              title="Custom color"
              className="h-5 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
            />
          </div>

          <div className="mx-1.5 h-5 w-px bg-black/10 dark:bg-white/10" />

          <input
            type="range"
            min={1}
            max={24}
            value={size}
            onChange={(e) => setSize(Number(e.target.value))}
            title={`Stroke width: ${size}px`}
            className="w-20 accent-[#0067c0]"
          />
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleUndo}
            title="Undo"
            className="rounded-md p-1.5 hover:bg-black/6 dark:hover:bg-white/10"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handleClear}
            title="Clear canvas"
            className="rounded-md p-1.5 hover:bg-black/6 dark:hover:bg-white/10"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="flex items-center gap-1 rounded-md bg-[#0067c0] px-2.5 py-1 font-medium text-white hover:bg-[#005a9e]"
          >
            {savedPath ? <Check className="h-3.5 w-3.5" /> : <Save className="h-3.5 w-3.5" />}
            <span>{savedPath ? 'Saved to /Pictures' : 'Save to /Pictures'}</span>
          </button>
        </div>
      </div>

      {/* Canvas Area */}
      <div className="flex-1 overflow-auto bg-slate-200/70 dark:bg-[#141414] p-4 flex items-center justify-center">
        <canvas
          ref={canvasRef}
          width={960}
          height={600}
          onPointerDown={handleDown}
          onPointerMove={handleMove}
          onPointerUp={handleUp}
          onPointerCancel={handleUp}
          className="max-h-full max-w-full rounded-md bg-white shadow-lg cursor-crosshair touch-none"
        />
      </div>
    </div>
  );
};
