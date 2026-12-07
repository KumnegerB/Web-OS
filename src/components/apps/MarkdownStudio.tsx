import React, { useEffect, useMemo, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  Check,
  Columns2,
  Eye,
  FilePlus,
  Loader2,
  Pencil,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { useOS } from '../../context/OSContext';
import { runMarkdownAssist } from '../../services/aiAgent';
import { vfs } from '../../services/vfs';

interface MarkdownStudioProps {
  initialFilePath?: string;
}

export const MarkdownStudio: React.FC<MarkdownStudioProps> = ({
  initialFilePath,
}) => {
  const { nodes, effectiveApiKey, settings, isNetworkAvailable } = useOS();
  const [activePath, setActivePath] = useState(
    initialFilePath ?? '/Desktop/Welcome.md',
  );
  const [content, setContent] = useState('');
  const [viewMode, setViewMode] = useState<'split' | 'edit' | 'preview'>(
    initialFilePath ? 'preview' : 'split',
  );
  const [saveState, setSaveState] = useState<'saved' | 'saving'>('saved');
  const [showAI, setShowAI] = useState(false);
  const [aiInstruction, setAiInstruction] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [undoContent, setUndoContent] = useState<string | null>(null);

  const saveTimerRef = useRef<number | null>(null);
  const localEditRef = useRef(false);

  const markdownFiles = useMemo(
    () =>
      nodes
        .filter((n) => n.type === 'file' && !n.name.endsWith('.app'))
        .sort((a, b) => a.path.localeCompare(b.path)),
    [nodes],
  );

  // Sync from VFS when activePath changes or file is modified externally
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

  useEffect(() => {
    if (initialFilePath) {
      setActivePath(initialFilePath);
      setViewMode('preview');
    }
  }, [initialFilePath]);

  const handleContentChange = (next: string) => {
    setContent(next);
    setSaveState('saving');
    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
    }
    saveTimerRef.current = window.setTimeout(async () => {
      localEditRef.current = true;
      await vfs.writeFile(activePath, next);
      setSaveState('saved');
    }, 350);
  };

  const handleNewFile = async () => {
    const stamp = new Date().toISOString().slice(11, 19).replace(/:/g, '');
    const nextPath = `/Notes/note-${stamp}.md`;
    await vfs.writeFile(nextPath, `# New Note\n\nStart writing...\n`);
    setActivePath(nextPath);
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
      setUndoContent(content);
      const updated = await runMarkdownAssist({
        content,
        instruction: trimmed,
        apiKey: effectiveApiKey,
        model: settings.model,
      });
      localEditRef.current = true;
      setContent(updated);
      await vfs.writeFile(activePath, updated);
      setSaveState('saved');
      setShowAI(false);
      setAiInstruction('');
    } catch (err) {
      setAiError(err instanceof Error ? err.message : String(err));
    } finally {
      setAiBusy(false);
    }
  };

  return (
    <div className="flex h-full w-full flex-col text-xs">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-white/10 px-3 py-2 bg-slate-50/70 dark:bg-slate-950/40">
        <div className="flex items-center gap-2 min-w-0">
          <select
            value={activePath}
            onChange={(e) => setActivePath(e.target.value)}
            className="max-w-[220px] truncate rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-800 px-2 py-1 text-xs font-medium focus:outline-none"
          >
            {markdownFiles.map((f) => (
              <option key={f.path} value={f.path}>
                {f.path}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleNewFile}
            title="New Markdown file in /Notes"
            className="flex items-center gap-1 rounded-lg border border-slate-300 dark:border-white/15 px-2 py-1 hover:bg-slate-200/70 dark:hover:bg-white/10"
          >
            <FilePlus className="h-3.5 w-3.5" />
            <span>New</span>
          </button>

          <span className="flex items-center gap-1 text-[11px] text-slate-400">
            {saveState === 'saving' ? (
              <>
                <Loader2 className="h-3 w-3 animate-spin" />
                <span>Saving...</span>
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
          {undoContent !== null && (
            <button
              type="button"
              onClick={() => {
                handleContentChange(undoContent);
                setUndoContent(null);
              }}
              className="flex items-center gap-1 rounded-lg border border-slate-300 dark:border-white/15 px-2 py-1 text-[11px] hover:bg-slate-200/70 dark:hover:bg-white/10"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Undo AI</span>
            </button>
          )}

          {viewMode === 'preview' && (
            <button
              type="button"
              onClick={() => setViewMode('split')}
              className="flex items-center gap-1 rounded-md bg-[#0067c0] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#005a9e] transition-colors"
            >
              <Pencil className="h-3 w-3" />
              <span>Edit</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowAI((prev) => !prev)}
            className="flex items-center gap-1 rounded-md border border-black/10 dark:border-white/15 bg-black/4 dark:bg-white/8 px-2.5 py-1 text-[11px] font-medium hover:bg-black/8 dark:hover:bg-white/14 transition-colors"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#0067c0] dark:text-[#60cdff]" />
            <span>Ask AI</span>
          </button>

          <div className="flex rounded-md border border-black/10 dark:border-white/15 overflow-hidden">
            <button
              type="button"
              onClick={() => setViewMode('edit')}
              title="Edit only"
              className={`px-2 py-1 ${
                viewMode === 'edit'
                  ? 'bg-[#0067c0] text-white'
                  : 'hover:bg-black/5 dark:hover:bg-white/10'
              }`}
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('split')}
              title="Split view"
              className={`px-2 py-1 ${
                viewMode === 'split'
                  ? 'bg-[#0067c0] text-white'
                  : 'hover:bg-black/5 dark:hover:bg-white/10'
              }`}
            >
              <Columns2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('preview')}
              title="Preview only"
              className={`px-2 py-1 ${
                viewMode === 'preview'
                  ? 'bg-[#0067c0] text-white'
                  : 'hover:bg-black/5 dark:hover:bg-white/10'
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Ask AI Bar */}
      {showAI && (
        <div className="border-b border-slate-200 dark:border-white/10 bg-indigo-500/5 px-3 py-2.5 space-y-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {['Summarize concisely', 'Fix grammar & polish formatting', 'Expand with action items'].map(
              (preset) => (
                <button
                  key={preset}
                  type="button"
                  disabled={aiBusy}
                  onClick={() => handleAskAI(preset)}
                  className="rounded-lg border border-indigo-400/30 bg-indigo-500/10 px-2.5 py-1 text-[11px] font-medium text-indigo-600 dark:text-indigo-300 hover:bg-indigo-500/20 disabled:opacity-50"
                >
                  {preset}
                </button>
              ),
            )}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleAskAI(aiInstruction);
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={aiInstruction}
              onChange={(e) => setAiInstruction(e.target.value)}
              placeholder="Custom edit instruction (e.g., Convert into a table)..."
              className="flex-1 rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
            <button
              type="submit"
              disabled={aiBusy || !aiInstruction.trim()}
              className="flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
            >
              {aiBusy && <Loader2 className="h-3 w-3 animate-spin" />}
              <span>Apply</span>
            </button>
          </form>
          {aiError && <div className="text-[11px] text-rose-500">{aiError}</div>}
        </div>
      )}

      {/* Editor & Preview Panes */}
      <div className="flex flex-1 min-h-0">
        {(viewMode === 'edit' || viewMode === 'split') && (
          <textarea
            value={content}
            onChange={(e) => handleContentChange(e.target.value)}
            spellCheck={false}
            placeholder="Write Markdown here..."
            className={`${
              viewMode === 'split'
                ? 'w-1/2 border-r border-slate-200 dark:border-white/10'
                : 'w-full'
            } h-full resize-none bg-transparent p-4 font-mono text-xs leading-relaxed focus:outline-none`}
          />
        )}

        {(viewMode === 'preview' || viewMode === 'split') && (
          <div
            className={`${
              viewMode === 'split' ? 'w-1/2 p-5' : 'w-full p-6'
            } h-full overflow-y-auto`}
          >
            <div
              className={`markdown-body ${
                viewMode === 'preview' ? 'mx-auto max-w-3xl' : ''
              }`}
            >
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
