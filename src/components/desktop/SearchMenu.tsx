import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  FolderOpen,
  Search,
  Settings,
  Sparkles,
} from 'lucide-react';
import { useOS } from '../../context/OSContext';
import { getParentPath } from '../../services/vfs';
import {
  Win11AIIcon,
  Win11AppIcon,
  Win11DocumentIcon,
  Win11FolderIcon,
  Win11MiniAppIcon,
} from '../icons/Win11Icons';

type SearchCategory = 'all' | 'apps' | 'files' | 'settings';

interface SearchResult {
  id: string;
  category: 'apps' | 'files' | 'settings';
  title: string;
  subtitle: string;
  badge: string;
  snippet?: string;
  score: number;
  icon: React.ReactNode;
  largeIcon: React.ReactNode;
  onExecute: () => void;
  secondaryAction?: {
    label: string;
    onExecute: () => void;
  };
}

function extractSnippet(content: string, query: string): string | undefined {
  const idx = content.toLowerCase().indexOf(query.toLowerCase());
  if (idx < 0) return undefined;
  const start = Math.max(0, idx - 32);
  const end = Math.min(content.length, idx + query.length + 72);
  const prefix = start > 0 ? '...' : '';
  const suffix = end < content.length ? '...' : '';
  return prefix + content.slice(start, end).replace(/\s+/g, ' ').trim() + suffix;
}

export const SearchMenu: React.FC = () => {
  const {
    isSearchOpen,
    setSearchOpen,
    nodes,
    miniApps,
    openApp,
    openFile,
    settings,
    updateSettings,
    setCommandBarOpen,
  } = useOS();

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<SearchCategory>('all');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isSearchOpen) {
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [isSearchOpen]);

  const allItems = useMemo<SearchResult[]>(() => {
    const q = query.trim().toLowerCase();
    const results: SearchResult[] = [];

    // 1. Built-In Apps
    const builtIn: {
      id:
        | 'file-explorer'
        | 'markdown-studio'
        | 'terminal'
        | 'settings'
        | 'code-studio'
        | 'task-manager'
        | 'calculator'
        | 'paint'
        | 'photos'
        | 'clock'
        | 'tasks'
        | 'minesweeper'
        | 'game-2048'
        | 'snake'
        | 'browser';
      title: string;
      subtitle: string;
      keywords: string;
    }[] = [
      {
        id: 'file-explorer',
        title: 'File Explorer',
        subtitle: 'Browse folders, files, and apps',
        keywords: 'files folders directory explorer documents desktop notes pictures',
      },
      {
        id: 'browser',
        title: 'Browser',
        subtitle: 'Edge-style web browser with tabs, bookmarks & vfs://',
        keywords: 'browser edge web internet chrome url surf wikipedia bing youtube',
      },
      {
        id: 'code-studio',
        title: 'Code Studio',
        subtitle: 'Edit HTML, CSS, JS, TS & JSON with live preview',
        keywords: 'code ide vscode editor html css js ts json preview',
      },
      {
        id: 'markdown-studio',
        title: 'Markdown Studio',
        subtitle: 'Edit & preview Markdown documents with AI',
        keywords: 'markdown editor notes md text document write preview',
      },
      {
        id: 'terminal',
        title: 'Terminal',
        subtitle: 'Interactive WebOS CLI shell',
        keywords: 'terminal shell cli cmd bash console command ls cd',
      },
      {
        id: 'task-manager',
        title: 'Task Manager',
        subtitle: 'Monitor running apps & IndexedDB VFS storage',
        keywords: 'task manager monitor processes performance cpu memory storage',
      },
      {
        id: 'calculator',
        title: 'Calculator',
        subtitle: 'Standard & scientific calculator with history',
        keywords: 'calculator calc math arithmetic scientific sin cos',
      },
      {
        id: 'paint',
        title: 'Paint',
        subtitle: 'Draw & save artwork to /Pictures',
        keywords: 'paint draw canvas sketch brush art pictures',
      },
      {
        id: 'photos',
        title: 'Photos',
        subtitle: 'View images & set desktop wallpaper',
        keywords: 'photos gallery images pictures viewer wallpaper',
      },
      {
        id: 'clock',
        title: 'Clock',
        subtitle: 'Focus Pomodoro timer, stopwatch & world clock',
        keywords: 'clock timer pomodoro focus stopwatch world time',
      },
      {
        id: 'tasks',
        title: 'Tasks',
        subtitle: 'Persistent Kanban & to-do board (/Notes/tasks.json)',
        keywords: 'tasks todo kanban board checklist productivity notes',
      },
      {
        id: 'minesweeper',
        title: 'Minesweeper',
        subtitle: 'Classic mine-clearing puzzle game',
        keywords: 'minesweeper game puzzle mines bomb classic windows',
      },
      {
        id: 'game-2048',
        title: '2048',
        subtitle: 'Sliding number tile puzzle game',
        keywords: '2048 game puzzle tiles numbers arcade',
      },
      {
        id: 'snake',
        title: 'Snake',
        subtitle: 'Classic arcade snake game',
        keywords: 'snake game arcade retro canvas',
      },
      {
        id: 'settings',
        title: 'Settings',
        subtitle: 'API key, Gemini model & appearance',
        keywords: 'settings config api key gemini theme dark light model reset',
      },
    ];

    for (const app of builtIn) {
      let score = 0;
      if (!q) {
        score = 80;
      } else if (app.title.toLowerCase().startsWith(q)) {
        score = 100;
      } else if (app.title.toLowerCase().includes(q)) {
        score = 85;
      } else if (app.keywords.includes(q)) {
        score = 60;
      }
      if (score > 0) {
        results.push({
          id: `app-${app.id}`,
          category: 'apps',
          title: app.title,
          subtitle: app.subtitle,
          badge: 'App',
          score,
          icon: <Win11AppIcon appId={app.id} className="h-5 w-5" />,
          largeIcon: <Win11AppIcon appId={app.id} className="h-12 w-12" />,
          onExecute: () => {
            setSearchOpen(false);
            openApp(app.id);
          },
        });
      }
    }

    // 2. AI-Generated Mini-Apps
    for (const mini of miniApps) {
      let score = 0;
      if (!q) {
        score = 75;
      } else if (mini.name.toLowerCase().startsWith(q)) {
        score = 98;
      } else if (mini.name.toLowerCase().includes(q)) {
        score = 82;
      } else if (
        mini.description.toLowerCase().includes(q) ||
        mini.filePath.toLowerCase().includes(q)
      ) {
        score = 65;
      }
      if (score > 0) {
        results.push({
          id: `mini-${mini.filePath}`,
          category: 'apps',
          title: mini.name,
          subtitle: mini.description,
          badge: 'Mini-App',
          score,
          icon: <Win11MiniAppIcon className="h-5 w-5" />,
          largeIcon: <Win11MiniAppIcon className="h-12 w-12" />,
          onExecute: () => {
            setSearchOpen(false);
            openApp('mini-app', { miniAppPath: mini.filePath });
          },
        });
      }
    }

    // 3. VFS Files & Folders (name, path, and full-text content)
    for (const node of nodes) {
      if (node.path === '/' || node.name.endsWith('.app')) continue;
      let score = 0;
      let snippet: string | undefined;

      if (!q) {
        if (node.type === 'file') score = 50;
      } else {
        const nameMatch = node.name.toLowerCase().includes(q);
        const pathMatch = node.path.toLowerCase().includes(q);
        const contentMatch =
          node.type === 'file' && node.content
            ? node.content.toLowerCase().includes(q)
            : false;

        if (node.name.toLowerCase().startsWith(q)) score = 95;
        else if (nameMatch) score = 80;
        else if (pathMatch) score = 65;
        else if (contentMatch) score = 55;

        if (contentMatch && node.content) {
          snippet = extractSnippet(node.content, q);
        }
      }

      if (score > 0) {
        const isFolder = node.type === 'folder';
        results.push({
          id: `vfs-${node.path}`,
          category: 'files',
          title: node.name,
          subtitle: node.path,
          badge: isFolder ? 'Folder' : 'File',
          snippet,
          score,
          icon: isFolder ? (
            <Win11FolderIcon className="h-5 w-5" />
          ) : (
            <Win11DocumentIcon className="h-5 w-5" />
          ),
          largeIcon: isFolder ? (
            <Win11FolderIcon className="h-12 w-12" />
          ) : (
            <Win11DocumentIcon className="h-12 w-12" />
          ),
          onExecute: () => {
            setSearchOpen(false);
            openFile(node.path);
          },
          secondaryAction: !isFolder
            ? {
                label: 'Open folder',
                onExecute: () => {
                  setSearchOpen(false);
                  openApp('file-explorer', { initialPath: getParentPath(node.path) });
                },
              }
            : undefined,
        });
      }
    }

    // 4. System Settings & Quick Actions
    const actions: {
      id: string;
      title: string;
      subtitle: string;
      keywords: string;
      isAI?: boolean;
      run: () => void;
    }[] = [
      {
        id: 'ask-ai',
        title: q ? `Ask WebOS AI: "${query.trim()}"` : 'Open WebOS AI Assistant',
        subtitle: 'Run natural-language commands & build mini-apps (Ctrl+K)',
        keywords: 'ai assistant copilot ask gemini generate create',
        isAI: true,
        run: () => {
          setSearchOpen(false);
          setCommandBarOpen(true);
        },
      },
      {
        id: 'toggle-theme',
        title:
          settings.theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode',
        subtitle: `Currently using ${settings.theme === 'dark' ? 'Dark' : 'Light'} theme`,
        keywords: 'theme dark light appearance mode wallpaper',
        run: () => {
          updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' });
          setSearchOpen(false);
        },
      },
      {
        id: 'api-key',
        title: 'Configure Gemini API Key',
        subtitle: 'Open Settings to manage your API key & AI model',
        keywords: 'api key gemini token model hydrogen neon flash lite',
        run: () => {
          setSearchOpen(false);
          openApp('settings');
        },
      },
    ];

    for (const act of actions) {
      let score = 0;
      if (!q) {
        score = act.isAI ? 70 : 40;
      } else if (
        act.title.toLowerCase().includes(q) ||
        act.keywords.includes(q)
      ) {
        score = 68;
      } else if (act.isAI) {
        // Always offer "Ask WebOS AI" as a helpful fallback when typing
        score = 25;
      }
      if (score > 0) {
        results.push({
          id: `act-${act.id}`,
          category: 'settings',
          title: act.title,
          subtitle: act.subtitle,
          badge: act.isAI ? 'AI' : 'Setting',
          score,
          icon: act.isAI ? (
            <Win11AIIcon className="h-5 w-5" />
          ) : (
            <Win11AppIcon appId="settings" className="h-5 w-5" />
          ),
          largeIcon: act.isAI ? (
            <Win11AIIcon className="h-12 w-12" />
          ) : (
            <Win11AppIcon appId="settings" className="h-12 w-12" />
          ),
          onExecute: act.run,
        });
      }
    }

    const filtered =
      category === 'all' ? results : results.filter((r) => r.category === category);

    return filtered.sort((a, b) => b.score - a.score);
  }, [
    query,
    category,
    nodes,
    miniApps,
    settings.theme,
    openApp,
    openFile,
    updateSettings,
    setCommandBarOpen,
    setSearchOpen,
  ]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query, category]);

  if (!isSearchOpen) return null;

  const activeItem = allItems[selectedIndex] ?? allItems[0];

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (allItems.length > 0) {
        setSelectedIndex((prev) => (prev + 1) % allItems.length);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (allItems.length > 0) {
        setSelectedIndex((prev) => (prev - 1 + allItems.length) % allItems.length);
      }
    } else if (e.key === 'Enter' && activeItem) {
      e.preventDefault();
      activeItem.onExecute();
    }
  };

  const tabs: { id: SearchCategory; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'apps', label: 'Apps' },
    { id: 'files', label: 'Files' },
    { id: 'settings', label: 'Settings' },
  ];

  return (
    <div
      data-search-menu="true"
      data-os-flyout="true"
      onClick={(e) => e.stopPropagation()}
      className="fixed bottom-[58px] left-1/2 -translate-x-1/2 z-50 flex h-[500px] max-h-[calc(100vh-84px)] w-[680px] max-w-[calc(100vw-24px)] flex-col overflow-hidden rounded-xl border border-black/12 dark:border-white/12 bg-[#f3f3f3]/94 dark:bg-[#242424]/92 backdrop-blur-2xl shadow-2xl text-slate-900 dark:text-slate-100"
    >
      {/* Top Search Bar + Category Tabs */}
      <div className="p-4 pb-3 border-b border-black/8 dark:border-white/10 space-y-3">
        <div className="relative">
          <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-[#0067c0] dark:text-[#60cdff]" />
          <input
            ref={inputRef}
            data-os-search-input="true"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type here to search apps, files, file contents, and settings"
            className="w-full rounded-full border border-black/10 dark:border-white/10 border-b-2 border-b-[#0067c0] dark:border-b-[#60cdff] bg-white dark:bg-[#1a1a1a] pl-10 pr-4 py-2 text-xs focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1.5">
          {tabs.map((tab) => {
            const active = category === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategory(tab.id)}
                className={`rounded-full px-3 py-1 text-[11px] font-medium transition-colors ${
                  active
                    ? 'bg-[#0067c0] text-white'
                    : 'bg-black/5 dark:bg-white/8 text-slate-600 dark:text-slate-300 hover:bg-black/10 dark:hover:bg-white/14'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Two-Column Results & Preview */}
      <div className="flex flex-1 min-h-0">
        {/* Left: Results List */}
        <div className="w-full sm:w-[56%] overflow-y-auto p-2.5 space-y-1 border-r border-black/6 dark:border-white/8">
          <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {query.trim() ? 'Best matches' : 'Top apps & recent files'}
          </div>

          {allItems.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
              No matching results found.
            </div>
          ) : (
            allItems.map((item, idx) => {
              const isSelected = idx === selectedIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setSelectedIndex(idx)}
                  onClick={() => item.onExecute()}
                  className={`flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition-colors ${
                    isSelected
                      ? 'bg-[#0067c0]/12 dark:bg-white/12 ring-1 ring-[#0067c0]/30 dark:ring-white/15'
                      : 'hover:bg-black/4 dark:hover:bg-white/6'
                  }`}
                >
                  <div className="shrink-0">{item.icon}</div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-medium">{item.title}</div>
                    <div className="truncate text-[10px] text-slate-500 dark:text-slate-400">
                      {item.snippet ?? item.subtitle}
                    </div>
                  </div>
                  <span className="shrink-0 rounded bg-black/5 dark:bg-white/10 px-1.5 py-0.5 text-[10px] text-slate-500 dark:text-slate-300">
                    {item.badge}
                  </span>
                </button>
              );
            })
          )}
        </div>

        {/* Right: Preview Card */}
        <div className="hidden sm:flex flex-1 flex-col justify-between p-5 bg-white/45 dark:bg-[#1b1b1b]/55">
          {activeItem ? (
            <>
              <div className="space-y-4">
                <div className="flex flex-col items-center text-center pt-3 space-y-2.5">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-black/4 dark:bg-white/6 shadow-sm">
                    {activeItem.largeIcon}
                  </div>
                  <div className="w-full">
                    <div className="truncate text-sm font-semibold">
                      {activeItem.title}
                    </div>
                    <div className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                      {activeItem.subtitle}
                    </div>
                  </div>
                </div>

                {activeItem.snippet && (
                  <div className="rounded-lg border border-black/8 dark:border-white/10 bg-white/80 dark:bg-[#262626] p-3 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                    <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Content match
                    </div>
                    {activeItem.snippet}
                  </div>
                )}
              </div>

              <div className="space-y-1.5 pt-4 border-t border-black/8 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => activeItem.onExecute()}
                  className="flex w-full items-center justify-between rounded-lg bg-[#0067c0] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#005a9e] transition-colors"
                >
                  <span>Open</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>

                {activeItem.secondaryAction && (
                  <button
                    type="button"
                    onClick={() => activeItem.secondaryAction?.onExecute()}
                    className="flex w-full items-center gap-2 rounded-lg bg-black/5 dark:bg-white/8 px-3.5 py-2 text-xs font-medium hover:bg-black/10 dark:hover:bg-white/12 transition-colors"
                  >
                    <FolderOpen className="h-3.5 w-3.5 text-amber-400" />
                    <span>{activeItem.secondaryAction.label}</span>
                  </button>
                )}
              </div>
            </>
          ) : (
            <div className="flex h-full flex-col items-center justify-center text-center text-xs text-slate-400 space-y-2">
              <Sparkles className="h-6 w-6 text-[#0067c0] dark:text-[#60cdff]" />
              <span>Search across all WebOS apps, files, and settings</span>
              <button
                type="button"
                onClick={() => {
                  setSearchOpen(false);
                  openApp('settings');
                }}
                className="inline-flex items-center gap-1 text-[11px] text-[#0067c0] dark:text-[#60cdff] hover:underline"
              >
                <Settings className="h-3 w-3" />
                <span>Open Settings</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
