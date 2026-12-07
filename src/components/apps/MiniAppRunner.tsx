import React, { useMemo, useState } from 'react';
import { Code2, RefreshCw, Sparkles } from 'lucide-react';
import { useOS } from '../../context/OSContext';
import type { MiniAppManifest } from '../../types/os';

interface MiniAppRunnerProps {
  miniAppPath?: string;
}

function buildMiniAppSrcDoc(code: string, theme: 'dark' | 'light'): string {
  const trimmed = code.trim();
  if (trimmed.startsWith('<!DOCTYPE') || trimmed.startsWith('<html')) {
    return trimmed;
  }

  // Strip ES module import/export lines so Babel UMD can execute cleanly in browser
  const cleanedCode = trimmed
    .replace(/^\s*import\s+.*?;\s*$/gm, '')
    .replace(/export\s+default\s+/g, '');

  const isDark = theme === 'dark';

  return `<!doctype html>
<html lang="en" class="${isDark ? 'dark' : ''}">
<head>
  <meta charset="UTF-8" />
  <script src="https://cdn.tailwindcss.com"></script>
  <script crossorigin src="https://unpkg.com/react@18/umd/react.production.min.js"></script>
  <script crossorigin src="https://unpkg.com/react-dom@18/umd/react-dom.production.min.js"></script>
  <script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>
  <style>
    html, body, #root { margin: 0; padding: 0; height: 100%; width: 100%; }
    body {
      font-family: Inter, system-ui, -apple-system, sans-serif;
      background: ${isDark ? '#0f172a' : '#f8fafc'};
      color: ${isDark ? '#f1f5f9' : '#0f172a'};
    }
  </style>
</head>
<body>
  <div id="root"></div>
  <script type="text/babel">
    const { useState, useEffect, useRef, useMemo, useCallback } = React;

    class ErrorBoundary extends React.Component {
      constructor(props) {
        super(props);
        this.state = { error: null };
      }
      static getDerivedStateFromError(error) {
        return { error };
      }
      render() {
        if (this.state.error) {
          return (
            <div className="p-4 text-xs text-rose-400 font-mono">
              Mini-App Error: {String(this.state.error)}
            </div>
          );
        }
        return this.props.children;
      }
    }

    ${cleanedCode}

    const rootEl = document.getElementById('root');
    const root = ReactDOM.createRoot(rootEl);
    root.render(
      <ErrorBoundary>
        {typeof App !== 'undefined' ? <App /> : <div className="p-4 text-xs">No App component found.</div>}
      </ErrorBoundary>
    );
  </script>
</body>
</html>`;
}

export const MiniAppRunner: React.FC<MiniAppRunnerProps> = ({ miniAppPath }) => {
  const { miniApps, settings } = useOS();
  const [reloadKey, setReloadKey] = useState(0);
  const [showCode, setShowCode] = useState(false);

  const manifest: MiniAppManifest | undefined = useMemo(
    () => miniApps.find((m) => m.filePath === miniAppPath),
    [miniApps, miniAppPath],
  );

  const srcDoc = useMemo(() => {
    if (!manifest) return '';
    return buildMiniAppSrcDoc(manifest.reactCode, settings.theme);
  }, [manifest, settings.theme]);

  if (!manifest) {
    return (
      <div className="flex h-full items-center justify-center p-6 text-xs text-slate-400">
        Mini-app not found at {miniAppPath ?? '(unknown)'}.
      </div>
    );
  }

  return (
    <div className="flex h-full w-full flex-col">
      <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-slate-950/40 px-3 py-1.5 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <Sparkles className="h-3.5 w-3.5 text-fuchsia-400 shrink-0" />
          <span className="truncate font-semibold">{manifest.name}</span>
          <span className="hidden sm:inline truncate text-[11px] text-slate-400">
            — {manifest.description}
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setShowCode((prev) => !prev)}
            className={`flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium ${
              showCode
                ? 'bg-indigo-600 text-white'
                : 'hover:bg-slate-200/70 dark:hover:bg-white/10'
            }`}
          >
            <Code2 className="h-3.5 w-3.5" />
            <span>Code</span>
          </button>
          <button
            type="button"
            onClick={() => setReloadKey((k) => k + 1)}
            title="Reload Mini-App"
            className="rounded-md p-1 hover:bg-slate-200/70 dark:hover:bg-white/10"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {showCode ? (
        <pre className="flex-1 overflow-auto bg-slate-950 p-4 font-mono text-xs text-slate-200">
          {manifest.reactCode}
        </pre>
      ) : (
        <iframe
          key={`${manifest.filePath}-${reloadKey}`}
          title={manifest.name}
          sandbox="allow-scripts"
          srcDoc={srcDoc}
          className="h-full w-full flex-1 border-0 bg-transparent"
        />
      )}
    </div>
  );
};
