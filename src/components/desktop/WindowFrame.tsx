import React, { useRef, useState } from 'react';
import { Copy, Minus, Square, X } from 'lucide-react';
import { useOS } from '../../context/OSContext';
import type { AppId, WindowState } from '../../types/os';
import { Win11AppIcon } from '../icons/Win11Icons';

type ResizeDir = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';

const TASKBAR_HEIGHT = 48;

function getAppIcon(appId: AppId) {
  return <Win11AppIcon appId={appId} className="h-4 w-4 shrink-0" />;
}

interface WindowFrameProps {
  win: WindowState;
  children: React.ReactNode;
}

export const WindowFrame: React.FC<WindowFrameProps> = ({ win, children }) => {
  const {
    activeWindowId,
    focusWindow,
    closeWindow,
    minimizeWindow,
    toggleMaximizeWindow,
    updateWindowBounds,
  } = useOS();

  const [isInteracting, setIsInteracting] = useState(false);

  const interactionRef = useRef<{
    type: 'drag' | 'resize';
    dir?: ResizeDir;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    origW: number;
    origH: number;
  } | null>(null);

  const isActive = activeWindowId === win.id;

  const startDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || win.isMaximized) return;
    if ((e.target as HTMLElement).closest('button')) return;
    e.preventDefault();
    focusWindow(win.id);
    interactionRef.current = {
      type: 'drag',
      startX: e.clientX,
      startY: e.clientY,
      origX: win.x,
      origY: win.y,
      origW: win.width,
      origH: win.height,
    };
    setIsInteracting(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const startResize = (dir: ResizeDir) => (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || win.isMaximized) return;
    e.preventDefault();
    e.stopPropagation();
    focusWindow(win.id);
    interactionRef.current = {
      type: 'resize',
      dir,
      startX: e.clientX,
      startY: e.clientY,
      origX: win.x,
      origY: win.y,
      origW: win.width,
      origH: win.height,
    };
    setIsInteracting(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const state = interactionRef.current;
    if (!state) return;

    const dx = e.clientX - state.startX;
    const dy = e.clientY - state.startY;
    const vw = window.innerWidth;
    const vh = window.innerHeight - TASKBAR_HEIGHT;

    if (state.type === 'drag') {
      const nextX = Math.max(-state.origW + 120, Math.min(vw - 120, state.origX + dx));
      const nextY = Math.max(0, Math.min(vh - 36, state.origY + dy));
      updateWindowBounds(win.id, { x: nextX, y: nextY });
      return;
    }

    const dir = state.dir!;
    let nextX = state.origX;
    let nextY = state.origY;
    let nextW = state.origW;
    let nextH = state.origH;

    if (dir.includes('e')) {
      nextW = Math.max(win.minWidth, Math.min(vw - state.origX, state.origW + dx));
    }
    if (dir.includes('s')) {
      nextH = Math.max(win.minHeight, Math.min(vh - state.origY, state.origH + dy));
    }
    if (dir.includes('w')) {
      const maxDelta = state.origW - win.minWidth;
      const clampedDx = Math.max(-state.origX, Math.min(maxDelta, dx));
      nextX = state.origX + clampedDx;
      nextW = state.origW - clampedDx;
    }
    if (dir.includes('n')) {
      const maxDelta = state.origH - win.minHeight;
      const clampedDy = Math.max(-state.origY, Math.min(maxDelta, dy));
      nextY = state.origY + clampedDy;
      nextH = state.origH - clampedDy;
    }

    updateWindowBounds(win.id, { x: nextX, y: nextY, width: nextW, height: nextH });
  };

  const endInteraction = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactionRef.current) return;
    interactionRef.current = null;
    setIsInteracting(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  if (win.isMinimized) return null;

  const frameStyle: React.CSSProperties = win.isMaximized
    ? {
        left: 0,
        top: 0,
        width: '100vw',
        height: `calc(100vh - ${TASKBAR_HEIGHT}px)`,
        zIndex: win.zIndex,
      }
    : {
        left: win.x,
        top: win.y,
        width: win.width,
        height: win.height,
        zIndex: win.zIndex,
      };

  return (
    <div
      data-window-id={win.id}
      data-app-id={win.appId}
      style={frameStyle}
      onPointerDown={() => {
        if (!isActive) focusWindow(win.id);
      }}
      className={`fixed flex flex-col overflow-hidden transition-shadow duration-150 ${
        win.isMaximized ? 'rounded-none' : 'rounded-xl'
      } ${
        isActive
          ? 'ring-1 ring-black/15 dark:ring-white/15 shadow-[0_18px_50px_rgba(0,0,0,0.45)]'
          : 'ring-1 ring-black/10 dark:ring-white/8 shadow-[0_10px_30px_rgba(0,0,0,0.25)]'
      } bg-[#f9f9f9]/95 dark:bg-[#202020]/95 backdrop-blur-2xl text-slate-900 dark:text-slate-100`}
    >
      {/* Windows 11 Titlebar */}
      <div
        data-window-titlebar={win.id}
        onPointerDown={startDrag}
        onPointerMove={handlePointerMove}
        onPointerUp={endInteraction}
        onPointerCancel={endInteraction}
        onDoubleClick={() => toggleMaximizeWindow(win.id)}
        className={`flex h-9 shrink-0 items-center justify-between pl-3 select-none cursor-default ${
          isActive
            ? 'bg-[#f3f3f3]/90 dark:bg-[#202020]/90'
            : 'bg-[#f3f3f3]/60 dark:bg-[#1c1c1c]/80 opacity-85'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          {getAppIcon(win.appId)}
          <span className="truncate text-xs font-normal text-slate-800 dark:text-slate-200">
            {win.title}
          </span>
        </div>

        {/* Windows 11 Caption Buttons */}
        <div className="flex h-full items-center">
          <button
            type="button"
            title="Minimize"
            aria-label="Minimize"
            onClick={(e) => {
              e.stopPropagation();
              minimizeWindow(win.id);
            }}
            className="flex h-full w-11 items-center justify-center text-slate-600 hover:bg-black/8 dark:text-slate-300 dark:hover:bg-white/10 transition-colors"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            title={win.isMaximized ? 'Restore' : 'Maximize'}
            aria-label={win.isMaximized ? 'Restore' : 'Maximize'}
            onClick={(e) => {
              e.stopPropagation();
              toggleMaximizeWindow(win.id);
            }}
            className="flex h-full w-11 items-center justify-center text-slate-600 hover:bg-black/8 dark:text-slate-300 dark:hover:bg-white/10 transition-colors"
          >
            {win.isMaximized ? (
              <Copy className="h-3 w-3" />
            ) : (
              <Square className="h-3 w-3" />
            )}
          </button>
          <button
            type="button"
            title="Close"
            aria-label="Close"
            onClick={(e) => {
              e.stopPropagation();
              closeWindow(win.id);
            }}
            className="flex h-full w-11 items-center justify-center text-slate-600 hover:bg-[#c42b1c] hover:text-white dark:text-slate-300 dark:hover:bg-[#c42b1c] dark:hover:text-white transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Window Body */}
      <div
        className={`relative flex-1 min-h-0 overflow-hidden ${
          isInteracting ? 'pointer-events-none' : ''
        }`}
      >
        {children}
      </div>

      {/* 8-Direction Resize Handles */}
      {!win.isMaximized && (
        <>
          <div
            onPointerDown={startResize('n')}
            onPointerMove={handlePointerMove}
            onPointerUp={endInteraction}
            className="absolute top-0 left-2 right-2 h-1.5 cursor-ns-resize"
          />
          <div
            onPointerDown={startResize('s')}
            onPointerMove={handlePointerMove}
            onPointerUp={endInteraction}
            className="absolute bottom-0 left-2 right-2 h-1.5 cursor-ns-resize"
          />
          <div
            onPointerDown={startResize('e')}
            onPointerMove={handlePointerMove}
            onPointerUp={endInteraction}
            className="absolute top-2 bottom-2 right-0 w-1.5 cursor-ew-resize"
          />
          <div
            onPointerDown={startResize('w')}
            onPointerMove={handlePointerMove}
            onPointerUp={endInteraction}
            className="absolute top-2 bottom-2 left-0 w-1.5 cursor-ew-resize"
          />
          <div
            onPointerDown={startResize('nw')}
            onPointerMove={handlePointerMove}
            onPointerUp={endInteraction}
            className="absolute top-0 left-0 h-3 w-3 cursor-nwse-resize"
          />
          <div
            onPointerDown={startResize('ne')}
            onPointerMove={handlePointerMove}
            onPointerUp={endInteraction}
            className="absolute top-0 right-0 h-3 w-3 cursor-nesw-resize"
          />
          <div
            onPointerDown={startResize('sw')}
            onPointerMove={handlePointerMove}
            onPointerUp={endInteraction}
            className="absolute bottom-0 left-0 h-3 w-3 cursor-nesw-resize"
          />
          <div
            data-resize-handle="se"
            onPointerDown={startResize('se')}
            onPointerMove={handlePointerMove}
            onPointerUp={endInteraction}
            className="absolute bottom-0 right-0 h-3.5 w-3.5 cursor-nwse-resize"
          />
        </>
      )}
    </div>
  );
};
