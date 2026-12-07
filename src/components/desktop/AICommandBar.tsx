import React, { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  AlertCircle,
  ArrowUp,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Copy,
  Loader2,
  Settings,
  SquarePen,
  Wrench,
  X,
} from 'lucide-react';
import { useOS } from '../../context/OSContext';
import { runAgentPrompt, type ChatHistoryItem } from '../../services/aiAgent';
import type { AgentStep, GeminiModel } from '../../types/os';
import { Win11AIIcon } from '../icons/Win11Icons';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  steps?: AgentStep[];
  error?: string;
  isStreaming?: boolean;
}

const SUGGESTION_CHIPS = [
  {
    label: 'Create launch checklist',
    prompt:
      'Create a file at /Notes/launch-plan.md with a 3-step launch checklist and open it',
  },
  {
    label: 'Build Pomodoro mini-app',
    prompt: 'Create a Pomodoro timer mini-app',
  },
  {
    label: 'Summarize Welcome.md',
    prompt: 'List all files in /Desktop and summarize Welcome.md',
  },
  {
    label: 'Explore workspace',
    prompt: 'List all folders and files in / and give me a quick overview',
  },
];

const MODEL_OPTIONS: { id: GeminiModel; label: string }[] = [
  { id: 'gemini-flash-lite-latest', label: 'Gemini Flash Lite (Free)' },
  { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash Lite' },
  { id: 'gemini-4-hydrogen', label: 'Gemini 4 Hydrogen' },
  { id: 'gemini-4-neon', label: 'Gemini 4 Neon' },
];

const FluentAIBadge: React.FC<{ size?: 'sm' | 'md' | 'lg'; spinning?: boolean }> = ({
  size = 'md',
  spinning = false,
}) => {
  const iconClass =
    size === 'lg'
      ? 'h-16 w-16 drop-shadow-md'
      : size === 'sm'
        ? 'h-7 w-7 drop-shadow-sm'
        : 'h-5 w-5';

  return (
    <div className={`flex shrink-0 items-center justify-center ${spinning ? 'animate-pulse' : ''}`}>
      <Win11AIIcon className={iconClass} />
    </div>
  );
};

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export const AICommandBar: React.FC = () => {
  const {
    isCommandBarOpen,
    setCommandBarOpen,
    effectiveApiKey,
    settings,
    updateSettings,
    openApp,
    openFile,
    isNetworkAvailable,
  } = useOS();

  const [prompt, setPrompt] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [expandedTools, setExpandedTools] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isCommandBarOpen) {
      setTimeout(() => textareaRef.current?.focus(), 40);
    }
  }, [isCommandBarOpen]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isRunning]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  }, [prompt]);

  if (!isCommandBarOpen) return null;

  const hasMessages = messages.length > 0;

  const handleNewChat = () => {
    if (isRunning) return;
    setMessages([]);
    setExpandedTools({});
    setPrompt('');
    setTimeout(() => textareaRef.current?.focus(), 20);
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1800);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const handleSubmit = async (customPrompt?: string) => {
    const text = (customPrompt ?? prompt).trim();
    if (!text || isRunning) return;

    if (!isNetworkAvailable) {
      const userMsgId = `msg-u-${Date.now()}`;
      const assistantMsgId = `msg-a-${Date.now() + 1}`;
      setPrompt('');
      setMessages((prev) => [
        ...prev,
        { id: userMsgId, role: 'user', text },
        {
          id: assistantMsgId,
          role: 'assistant',
          text: '',
          error:
            'No internet connection. Turn on Wi-Fi in Quick Settings (bottom-right tray) to use the AI Assistant.',
        },
      ]);
      return;
    }

    const history: ChatHistoryItem[] = messages
      .filter((m) => !m.error && m.text.trim().length > 0)
      .map((m) => ({
        role: m.role === 'user' ? 'user' : 'model',
        text: m.text,
      }));

    const userMsgId = `msg-u-${Date.now()}`;
    const assistantMsgId = `msg-a-${Date.now() + 1}`;

    setPrompt('');
    setIsRunning(true);
    setExpandedTools((prev) => ({ ...prev, [assistantMsgId]: true }));

    setMessages((prev) => [
      ...prev,
      { id: userMsgId, role: 'user', text },
      { id: assistantMsgId, role: 'assistant', text: '', steps: [], isStreaming: true },
    ]);

    try {
      const answer = await runAgentPrompt({
        prompt: text,
        history,
        apiKey: effectiveApiKey,
        model: settings.model,
        actions: { openApp, openFile },
        onStep: (incomingStep) => {
          setMessages((prev) =>
            prev.map((m) => {
              if (m.id !== assistantMsgId) return m;
              const currentSteps = m.steps ?? [];
              const idx = currentSteps.findIndex((s) => s.id === incomingStep.id);
              const nextSteps =
                idx >= 0
                  ? currentSteps.map((s, i) => (i === idx ? incomingStep : s))
                  : [...currentSteps, incomingStep];
              return { ...m, steps: nextSteps };
            }),
          );
        },
      });

      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantMsgId ? { ...m, text: answer, isStreaming: false } : m,
        ),
      );
    } catch (err) {
      const errorText = err instanceof Error ? err.message : String(err);
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantMsgId
            ? { ...m, error: errorText, isStreaming: false }
            : m,
        ),
      );
    } finally {
      setIsRunning(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const renderComposer = (compact = false) => (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        handleSubmit();
      }}
      className={`rounded-xl border border-black/10 dark:border-white/10 border-b-2 focus-within:border-b-[#0067c0] dark:focus-within:border-b-[#60cdff] bg-white/90 dark:bg-[#2b2b2b]/90 shadow-sm transition-colors ${
        compact ? 'p-3' : 'p-3.5'
      }`}
    >
      <textarea
        ref={textareaRef}
        data-ai-input="true"
        rows={compact ? 1 : 2}
        value={prompt}
        onChange={(e) => setPrompt(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Ask WebOS AI to manage files, open apps, or build a mini-app..."
        className="w-full resize-none bg-transparent text-sm leading-relaxed text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none"
      />

      <div className="mt-2 flex items-center justify-between gap-2 pt-1">
        <div className="flex items-center gap-2">
          <select
            value={settings.model}
            onChange={(e) => updateSettings({ model: e.target.value as GeminiModel })}
            aria-label="Select AI model"
            className="rounded-md border border-black/8 dark:border-white/10 bg-[#f3f3f3] dark:bg-[#1e1e1e] px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 focus:outline-none cursor-pointer transition-colors"
          >
            {MODEL_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>

          <span className="hidden sm:inline text-[11px] text-slate-400 dark:text-slate-500">
            Enter to send · Shift+Enter for newline
          </span>
        </div>

        <button
          type="submit"
          disabled={isRunning || !prompt.trim()}
          aria-label="Send message"
          className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0067c0] text-white shadow-sm hover:bg-[#005a9e] disabled:opacity-35 disabled:hover:bg-[#0067c0] transition-all cursor-pointer"
        >
          {isRunning ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <ArrowUp className="h-4 w-4" />
          )}
        </button>
      </div>
    </form>
  );

  return (
    <div
      data-ai-command-bar="true"
      onClick={() => setCommandBarOpen(false)}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/45 backdrop-blur-sm p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`flex w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-black/12 dark:border-white/12 bg-[#f3f3f3]/92 dark:bg-[#202020]/90 backdrop-blur-2xl text-slate-900 dark:text-slate-100 shadow-[0_24px_60px_rgba(0,0,0,0.45)] transition-all ${
          hasMessages ? 'h-[min(82vh,720px)]' : 'min-h-[400px] max-h-[82vh]'
        }`}
      >
        {/* Windows 11 Header */}
        <header className="flex shrink-0 items-center justify-between pl-4 border-b border-black/8 dark:border-white/10 bg-[#f9f9f9]/70 dark:bg-[#1c1c1c]/70 h-10">
          <div className="flex items-center gap-2.5">
            <FluentAIBadge size="md" />
            <span className="text-xs font-semibold">WebOS AI Assistant</span>
          </div>

          <div className="flex h-full items-center">
            {!effectiveApiKey && (
              <button
                type="button"
                onClick={() => {
                  setCommandBarOpen(false);
                  openApp('settings');
                }}
                className="mr-2 flex items-center gap-1 rounded-md bg-[#0067c0]/12 dark:bg-[#60cdff]/15 px-2.5 py-1 text-[11px] font-medium text-[#0067c0] dark:text-[#60cdff] hover:bg-[#0067c0]/20 transition-colors"
              >
                <Settings className="h-3 w-3" />
                <span>Add API Key</span>
              </button>
            )}

            {hasMessages && (
              <button
                type="button"
                onClick={handleNewChat}
                disabled={isRunning}
                title="New chat"
                className="mr-1 flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-black/6 dark:hover:bg-white/10 disabled:opacity-40 transition-colors"
              >
                <SquarePen className="h-3.5 w-3.5" />
                <span>New chat</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setCommandBarOpen(false)}
              aria-label="Close AI Command Bar"
              className="flex h-full w-11 items-center justify-center text-slate-600 hover:bg-[#c42b1c] hover:text-white dark:text-slate-300 dark:hover:bg-[#c42b1c] dark:hover:text-white transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Empty State */}
        {!hasMessages ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 py-8">
            <div className="w-full max-w-xl space-y-6">
              <div className="flex flex-col items-center text-center space-y-2.5">
                <FluentAIBadge size="lg" />
                <h2 className="text-xl font-semibold tracking-tight">
                  {getGreeting()}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Manage files, launch apps, or generate custom React mini-apps in your VFS.
                </p>
              </div>

              {renderComposer(false)}

              <div className="flex flex-wrap items-center justify-center gap-2">
                {SUGGESTION_CHIPS.map((chip) => (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={() => handleSubmit(chip.prompt)}
                    className="rounded-lg border border-black/8 dark:border-white/10 bg-white/80 dark:bg-[#2b2b2b]/80 px-3 py-1.5 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:border-[#0067c0]/50 dark:hover:border-[#60cdff]/50 hover:bg-white dark:hover:bg-[#333333] transition-colors cursor-pointer"
                  >
                    {chip.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Conversation Stream */}
            <div
              ref={scrollRef}
              className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-5"
            >
              {messages.map((msg) => {
                if (msg.role === 'user') {
                  return (
                    <div key={msg.id} className="flex justify-end">
                      <div className="max-w-[82%] rounded-xl rounded-tr-xs bg-[#0067c0] px-4 py-2.5 text-sm leading-relaxed text-white shadow-sm whitespace-pre-wrap">
                        {msg.text}
                      </div>
                    </div>
                  );
                }

                const steps = msg.steps ?? [];
                const activeTool = steps.find((s) => s.status === 'running');
                const isToolsOpen = expandedTools[msg.id] ?? false;

                return (
                  <div key={msg.id} className="flex items-start gap-3">
                    <FluentAIBadge size="sm" spinning={msg.isStreaming} />

                    <div className="min-w-0 flex-1 space-y-3">
                      {msg.isStreaming && (
                        <div className="flex items-center gap-2 py-1 text-xs font-medium">
                          <span className="claude-thinking-text">
                            {activeTool
                              ? `Running ${activeTool.toolName ?? 'tool'}...`
                              : 'Thinking...'}
                          </span>
                        </div>
                      )}

                      {/* Collapsible Tool Execution Accordion */}
                      {steps.length > 0 && (
                        <div
                          data-ai-tool-log="true"
                          className="rounded-lg border border-black/8 dark:border-white/10 bg-white/80 dark:bg-[#2b2b2b]/80 overflow-hidden"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedTools((prev) => ({
                                ...prev,
                                [msg.id]: !isToolsOpen,
                              }))
                            }
                            className="flex w-full items-center justify-between px-3 py-2 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-black/4 dark:hover:bg-white/5 transition-colors"
                          >
                            <div className="flex items-center gap-2">
                              <Wrench className="h-3.5 w-3.5 text-[#0067c0] dark:text-[#60cdff]" />
                              <span>
                                {msg.isStreaming
                                  ? `Executing tools (${steps.length})`
                                  : `Used ${steps.length} tool${steps.length === 1 ? '' : 's'}`}
                              </span>
                            </div>
                            {isToolsOpen ? (
                              <ChevronDown className="h-3.5 w-3.5" />
                            ) : (
                              <ChevronRight className="h-3.5 w-3.5" />
                            )}
                          </button>

                          {isToolsOpen && (
                            <div className="border-t border-black/8 dark:border-white/10 divide-y divide-black/6 dark:divide-white/8">
                              {steps.map((step) => (
                                <div
                                  key={step.id}
                                  className="flex items-start gap-2.5 px-3 py-2 text-xs"
                                >
                                  {step.status === 'running' && (
                                    <Loader2 className="mt-0.5 h-3.5 w-3.5 shrink-0 animate-spin text-[#0067c0] dark:text-[#60cdff]" />
                                  )}
                                  {step.status === 'success' && (
                                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                                  )}
                                  {step.status === 'error' && (
                                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-500" />
                                  )}

                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-2 font-mono text-[11px] font-semibold text-[#0067c0] dark:text-[#60cdff]">
                                      <span>{step.toolName ?? step.type}</span>
                                      {step.args && (
                                        <span className="truncate font-normal text-slate-500 dark:text-slate-400">
                                          {JSON.stringify(step.args)}
                                        </span>
                                      )}
                                    </div>
                                    {step.result && (
                                      <div className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-300 break-words">
                                        {step.result}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      {msg.error && (
                        <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-600 dark:text-rose-300 break-words space-y-2">
                          <div className="whitespace-pre-wrap break-all">{msg.error}</div>
                          <button
                            type="button"
                            onClick={() => {
                              setCommandBarOpen(false);
                              openApp('settings');
                            }}
                            className="inline-flex items-center gap-1.5 rounded-md bg-rose-500/20 px-2.5 py-1 text-[11px] font-semibold text-rose-700 dark:text-rose-200 hover:bg-rose-500/30 transition-colors"
                          >
                            <Settings className="h-3 w-3" />
                            <span>Switch Model in Settings</span>
                          </button>
                        </div>
                      )}

                      {msg.text && (
                        <div className="space-y-1.5">
                          <div
                            data-ai-reply="true"
                            className="markdown-body rounded-xl border border-black/6 dark:border-white/8 bg-white/80 dark:bg-[#2b2b2b]/80 px-4 py-3 text-sm leading-relaxed text-slate-900 dark:text-slate-100"
                          >
                            <ReactMarkdown remarkPlugins={[remarkGfm]}>
                              {msg.text}
                            </ReactMarkdown>
                          </div>

                          {!msg.isStreaming && (
                            <div className="flex items-center gap-2 pt-0.5">
                              <button
                                type="button"
                                onClick={() => handleCopy(msg.id, msg.text)}
                                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-slate-500 dark:text-slate-400 hover:bg-black/5 dark:hover:bg-white/5 hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
                              >
                                {copiedId === msg.id ? (
                                  <>
                                    <Check className="h-3 w-3 text-emerald-500" />
                                    <span>Copied</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="h-3 w-3" />
                                    <span>Copy</span>
                                  </>
                                )}
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Bottom Composer */}
            <div className="shrink-0 px-4 sm:px-6 pb-4 pt-2 border-t border-black/8 dark:border-white/10 bg-[#f9f9f9]/70 dark:bg-[#1c1c1c]/70">
              {renderComposer(true)}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
