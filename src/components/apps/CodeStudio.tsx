import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Code2,
  Eye,
  FilePlus,
  Loader2,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { useOS } from '../../context/OSContext';
import { runMarkdownAssist } from '../../services/aiAgent';
import { vfs } from '../../services/vfs';
import { Win11DocumentIcon } from '../icons/Win11Icons';

interface CodeStudioProps {
  initialFilePath?: string;
}

export const CodeStudio: React.FC<CodeStudioProps> = ({ initialFilePath }) => {
  const { nodes, effectiveApiKey, settings, isNetworkAvailable } = useOS();

  const editableFiles = useMemo(
    () =>
      nodes
        .filter((n) => n.type === 'file' && !n.name.endsWith('.png') && !n.name.endsWith('.jpg'))
        .sort((a, b) => a.path.localeCompare(b.path)),
    [nodes],
  );

  const [activePath, setActivePath] = useState(
    initialFilePath || editableFiles[0]?.path || '/Desktop/Welcome.md',
  );
  const [content, setContent] = useState('');
  const [saveState, setSaveState] = useState<'saved' | 'saving'>('saved');
  const [showPreview, setShowPreview] = useState(false);
  const [showAI, setShowAI] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [undoCode, setUndoCode] = useState<string | null>(null);

  const saveTimerRef = useRef<number | null>(null);
  const localEditRef = useRef(false);

  useEffect(() => {
    if (initialFilePath) setActivePath(initialFilePath);
  }, [initialFilePath]);

  useEffect(() => {
    if (localEditRef.current) {
      localEditRef.current = false;
      return;
    }
    const node = vfs.stat(activePath);
    if (node && node.type === 'file') {
      setContent(node.content ?? '');
    }
  }, [activePath, nodes]);

  const handleCodeChange = (next: string) => {
    setContent(next);
    setSaveState('saving');
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(async () => {
      localEditRef.current = true;
      await vfs.writeFile(activePath, next);
      setSaveState('saved');
    }, 350);
  };

  const handleNewHtmlFile = async () => {
    const stamp = new Date().toISOString().slice(11, 19).replace(/:/g, '');
    const nextPath = `/Documents/page-${stamp}.html`;
    const boilerplate = `<!doctype html>
<html>
<head>
  <style>
    body { font-family: system-ui; padding: 2rem; background: #0f172a; color: #f8fafc; }
    h1 { color: #60cdff; }
  </style>
</head>
<body>
  <h1>Hello from Code Studio</h1>
  <p>Edit this HTML file and toggle Preview to see live updates.</p>
</body>
</html>`;
    await vfs.writeFile(nextPath, boilerplate);
    setActivePath(nextPath);
    setShowPreview(true);
  };

  const handleAskAI = async (instruction: string) => {
    const trimmed = instruction.trim();
    if (!trimmed || aiBusy) return;
    if (!isNetworkAvailable) {
      setAiError('No internet connection. Turn on Wi-Fi in Quick Settings.');
      return;
    }
    setAiBusy(true);
    setAiError(null);
    try {
      setUndoCode(content);
      const updated = await runMarkdownAssist({
        content,
        instruction: `Treat this as source code (${activePath}). ${trimmed} Return ONLY the updated file content without markdown fences.`,
        apiKey: effectiveApiKey,
        model: settings.model,
      });
      localEditRef.current = true;
      setContent(updated);
      await vfs.writeFile(activePath, updated);
      setSaveState('saved');
      setShowAI(false);
      setAiPrompt('');
    } catch (err) {
      setAiError(err instanceof Error ? err.message : String(err));
    } finally {
      setAiBusy(false);
    }
  };

  const lineCount = Math.max(1, content.split('\n').length);
  const isHtml = activePath.toLowerCase().endsWith('.html');

  return (
    <div className="flex h-full w-full text-xs">
      {/* Left Explorer (desktop) */}
      <aside className="hidden sm:flex w-48 shrink-0 border-r border-black/8 dark:border-white/10 bg-[#f3f3f3]/75 dark:bg-[#1b1b1b]/80 flex-col">
        <div className="flex items-center justify-between px-3 py-2 border-b border-black/8 dark:border-white/10">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Explorer
          </span>
          <button
            type="button"
            onClick={handleNewHtmlFile}
            title="New HTML file in /Documents"
            className="rounded p-1 hover:bg-black/8 dark:hover:bg-white/10"
          >
            <FilePlus className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-1.5 space-y-0.5">
          {editableFiles.map((f) => {
            const active = f.path === activePath;
            return (
              <button
                key={f.path}
                type="button"
                onClick={() => setActivePath(f.path)}
                className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left transition-colors ${
                  active
                    ? 'bg-[#0067c0]/15 text-[#0067c0] dark:text-[#60cdff] font-medium'
                    : 'hover:bg-black/5 dark:hover:bg-white/6 text-slate-700 dark:text-slate-300'
                }`}
              >
                <Win11DocumentIcon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{f.name}</span>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Main Editor */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/8 dark:border-white/10 px-3 py-1.5 bg-[#f9f9f9]/80 dark:bg-[#252525]/80">
          <div className="flex items-center gap-2 min-w-0">
            <Code2 className="h-3.5 w-3.5 text-[#0067c0] dark:text-[#60cdff] shrink-0" />
            <span className="truncate font-mono text-[11px] font-medium">{activePath}</span>
            <span className="flex items-center gap-1 text-[10px] text-slate-400">
              {saveState === 'saving' ? (
                <>
                  <Loader2 className="h-3 w-3 animate-spin" />
                  <span>Saving</span>
                </>
              ) : (
                <>
                  <Check className="h-3 w-3 text-emerald-500" />
                  <span>Saved</span>
                </>
              )}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {undoCode !== null && (
              <button
                type="button"
                onClick={() => {
                  handleCodeChange(undoCode);
                  setUndoCode(null);
                }}
                className="flex items-center gap-1 rounded-md border border-black/10 dark:border-white/15 px-2 py-1 text-[11px] hover:bg-black/5 dark:hover:bg-white/10"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Undo</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowAI((p) => !p)}
              className="flex items-center gap-1 rounded-md bg-[#0067c0] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#005a9e]"
            >
              <Sparkles className="h-3 w-3" />
              <span>Ask AI</span>
            </button>
            {isHtml && (
              <button
                type="button"
                onClick={() => setShowPreview((p) => !p)}
                className={`flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-medium ${
                  showPreview
                    ? 'border-[#0067c0] bg-[#0067c0]/15 text-[#0067c0] dark:text-[#60cdff]'
                    : 'border-black/10 dark:border-white/15 hover:bg-black/5 dark:hover:bg-white/10'
                }`}
              >
                <Eye className="h-3 w-3" />
                <span>Preview</span>
              </button>
            )}
          </div>
        </div>

        {/* AI Inline Prompt */}
        {showAI && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleAskAI(aiPrompt);
            }}
            className="flex items-center gap-2 border-b border-black/8 dark:border-white/10 bg-[#0067c0]/6 px-3 py-2"
          >
            <input
              type="text"
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              placeholder="Ask AI to refactor, add comments, or fix bugs in this file..."
              autoFocus
              className="flex-1 rounded-md border border-black/10 dark:border-white/15 bg-white dark:bg-[#1a1a1a] px-2.5 py-1 text-xs focus:outline-none"
            />
            <button
              type="submit"
              disabled={aiBusy || !aiPrompt.trim()}
              className="flex items-center gap-1 rounded-md bg-[#0067c0] px-3 py-1 text-xs font-medium text-white disabled:opacity-50"
            >
              {aiBusy && <Loader2 className="h-3 w-3 animate-spin" />}
              <span>Apply</span>
            </button>
            {aiError && <span className="text-[11px] text-rose-500">{aiError}</span>}
          </form>
        )}

        {/* Editor + Optional HTML Live Preview */}
        <div className="flex flex-1 min-h-0">
          <div
            className={`flex flex-1 min-w-0 bg-[#1e1e1e] text-slate-100 font-mono text-xs overflow-auto ${
              showPreview && isHtml ? 'w-1/2 border-r border-white/10' : 'w-full'
            }`}
          >
            <div className="select-none py-3 px-2.5 text-right text-[11px] leading-relaxed text-slate-500 bg-[#181818] border-r border-white/5">
              {Array.from({ length: lineCount }, (_, i) => (
                <div key={i}>{i + 1}</div>
              ))}
            </div>
            <textarea
              value={content}
              onChange={(e) => handleCodeChange(e.target.value)}
              spellCheck={false}
              className="flex-1 resize-none bg-transparent p-3 font-mono text-xs leading-relaxed text-slate-100 focus:outline-none"
            />
          </div>

          {showPreview && isHtml && (
            <iframe
              title="HTML Preview"
              sandbox="allow-scripts"
              srcDoc={content}
              className="w-1/2 h-full border-0 bg-white"
            />
          )}
        </div>
      </div>
    </div>
  );
};
