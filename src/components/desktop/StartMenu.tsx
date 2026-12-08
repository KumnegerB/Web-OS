import React, { useEffect, useMemo, useState } from 'react';
import { Lock, Moon, Power, RotateCcw, Search, Settings, Sun, User } from 'lucide-react';
import { useOS } from '../../context/OSContext';
import {
  Win11AIIcon,
  Win11AppIcon,
  Win11DocumentIcon,
  Win11FolderIcon,
  Win11MiniAppIcon,
} from '../icons/Win11Icons';

export const StartMenu: React.FC = () => {
  const {
    isStartMenuOpen,
    setStartMenuOpen,
    openApp,
    openFile,
    miniApps,
    nodes,
    settings,
    updateSettings,
    setCommandBarOpen,
    lockOS,
    restartOS,
    shutdownOS,
  } = useOS();
  const [query, setQuery] = useState('');
  const [showPowerMenu, setShowPowerMenu] = useState(false);

  useEffect(() => {
    if (!isStartMenuOpen) setShowPowerMenu(false);
  }, [isStartMenuOpen]);

  const builtInApps = useMemo(
    () => [
      {
        id: 'file-explorer' as const,
        name: 'File Explorer',
        icon: <Win11AppIcon appId="file-explorer" className="h-7 w-7" />,
      },
      {
        id: 'browser' as const,
        name: 'Browser',
        icon: <Win11AppIcon appId="browser" className="h-7 w-7" />,
      },
      {
        id: 'code-studio' as const,
        name: 'Code Studio',
        icon: <Win11AppIcon appId="code-studio" className="h-7 w-7" />,
      },
      {
        id: 'markdown-studio' as const,
        name: 'Markdown Studio',
        icon: <Win11AppIcon appId="markdown-studio" className="h-7 w-7" />,
      },
      {
        id: 'terminal' as const,
        name: 'Terminal',
        icon: <Win11AppIcon appId="terminal" className="h-7 w-7" />,
      },
      {
        id: 'task-manager' as const,
        name: 'Task Manager',
        icon: <Win11AppIcon appId="task-manager" className="h-7 w-7" />,
      },
      {
        id: 'calculator' as const,
        name: 'Calculator',
        icon: <Win11AppIcon appId="calculator" className="h-7 w-7" />,
      },
      {
        id: 'paint' as const,
        name: 'Paint',
        icon: <Win11AppIcon appId="paint" className="h-7 w-7" />,
      },
      {
        id: 'photos' as const,
        name: 'Photos',
        icon: <Win11AppIcon appId="photos" className="h-7 w-7" />,
      },
      {
        id: 'clock' as const,
        name: 'Clock',
        icon: <Win11AppIcon appId="clock" className="h-7 w-7" />,
      },
      {
        id: 'tasks' as const,
        name: 'Tasks',
        icon: <Win11AppIcon appId="tasks" className="h-7 w-7" />,
      },
      {
        id: 'minesweeper' as const,
        name: 'Minesweeper',
        icon: <Win11AppIcon appId="minesweeper" className="h-7 w-7" />,
      },
      {
        id: 'game-2048' as const,
        name: '2048',
        icon: <Win11AppIcon appId="game-2048" className="h-7 w-7" />,
      },
      {
        id: 'snake' as const,
        name: 'Snake',
        icon: <Win11AppIcon appId="snake" className="h-7 w-7" />,
      },
      {
        id: 'settings' as const,
        name: 'Settings',
        icon: <Win11AppIcon appId="settings" className="h-7 w-7" />,
      },
    ],
    [],
  );

  const recentFiles = useMemo(() => {
    return nodes
      .filter((n) => n.type === 'file' && !n.name.endsWith('.app'))
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .slice(0, 4);
  }, [nodes]);

  if (!isStartMenuOpen) return null;

  const q = query.trim().toLowerCase();
  const filteredBuiltIn = builtInApps.filter((a) => a.name.toLowerCase().includes(q));
  const filteredMini = miniApps.filter(
    (m) =>
      m.name.toLowerCase().includes(q) || m.description.toLowerCase().includes(q),
  );

  const quickFolders = ['/Desktop', '/Documents', '/Notes', '/Pictures', '/Apps'];

  return (
    <div
      data-start-menu="true"
      data-os-flyout="true"
      onClick={(e) => e.stopPropagation()}
      className="fixed bottom-[56px] left-1/2 -translate-x-1/2 z-50 w-[calc(100vw-16px)] sm:w-[560px] max-h-[calc(100vh-72px)] flex flex-col overflow-hidden rounded-xl border border-black/12 dark:border-white/12 bg-[#f3f3f3]/92 dark:bg-[#242424]/90 backdrop-blur-2xl shadow-2xl text-slate-900 dark:text-slate-100"
    >
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
        {/* Windows 11 Search Input */}
        <div className="relative">
          <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-[#0067c0] dark:text-[#60cdff]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search for apps, files, and settings"
            autoFocus
            className="w-full rounded-full border border-black/10 dark:border-white/10 border-b-2 border-b-[#0067c0] dark:border-b-[#60cdff] bg-white dark:bg-[#1a1a1a] pl-10 pr-4 py-2 text-xs focus:outline-none"
          />
        </div>

        {/* Pinned Apps Grid */}
        <div>
          <div className="mb-2.5 flex items-center justify-between px-1">
            <span className="text-xs font-semibold">Pinned</span>
            <button
              type="button"
              onClick={() => {
                setStartMenuOpen(false);
                setCommandBarOpen(true);
              }}
              className="rounded-md bg-black/5 dark:bg-white/10 px-2.5 py-1 text-[11px] font-medium hover:bg-black/10 dark:hover:bg-white/15 transition-colors"
            >
              + Create Mini-App with AI
            </button>
          </div>

          <div className="max-h-48 overflow-y-auto pr-1 grid grid-cols-3 sm:grid-cols-5 gap-1.5">
            {filteredBuiltIn.map((app) => (
              <button
                key={app.id}
                type="button"
                onClick={() => openApp(app.id)}
                className="flex flex-col items-center gap-1.5 rounded-lg p-2.5 text-center hover:bg-white/70 dark:hover:bg-white/10 transition-colors"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-black/5 dark:bg-white/5">
                  {app.icon}
                </div>
                <span className="line-clamp-1 text-[11px] font-medium">{app.name}</span>
              </button>
            ))}

            <button
              type="button"
              onClick={() => {
                setStartMenuOpen(false);
                setCommandBarOpen(true);
              }}
              className="flex flex-col items-center gap-1.5 rounded-lg p-2.5 text-center hover:bg-white/70 dark:hover:bg-white/10 transition-colors"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-lg">
                <Win11AIIcon className="h-7 w-7" />
              </div>
              <span className="line-clamp-1 text-[11px] font-medium">Ask AI</span>
            </button>

            {filteredMini.map((app) => (
              <button
                key={app.filePath}
                type="button"
                onClick={() => openApp('mini-app', { miniAppPath: app.filePath })}
                title={app.description}
                className="flex flex-col items-center gap-1.5 rounded-lg p-2.5 text-center hover:bg-white/70 dark:hover:bg-white/10 transition-colors"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-lg">
                  <Win11MiniAppIcon className="h-7 w-7" />
                </div>
                <span className="line-clamp-1 text-[11px] font-medium">{app.name}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Recommended Files & Quick Folders */}
        <div>
          <div className="mb-2 px-1 text-xs font-semibold">Recommended</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {recentFiles.map((file) => (
              <button
                key={file.path}
                type="button"
                onClick={() => openFile(file.path)}
                className="flex items-center gap-2.5 rounded-lg p-2 text-left hover:bg-white/70 dark:hover:bg-white/10 transition-colors"
              >
                <Win11DocumentIcon className="h-5 w-5 shrink-0" />
                <div className="min-w-0">
                  <div className="truncate text-[11px] font-medium">{file.name}</div>
                  <div className="truncate text-[10px] text-slate-500 dark:text-slate-400">
                    {file.path}
                  </div>
                </div>
              </button>
            ))}
          </div>

          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {quickFolders.map((folder) => (
              <button
                key={folder}
                type="button"
                onClick={() => openApp('file-explorer', { initialPath: folder })}
                className="flex items-center gap-1.5 rounded-md bg-black/5 dark:bg-white/8 px-2.5 py-1 text-[11px] font-medium hover:bg-black/10 dark:hover:bg-white/15 transition-colors"
              >
                <Win11FolderIcon className="h-3.5 w-3.5 shrink-0" />
                <span>{folder}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Windows 11 Start Footer */}
      <div className="flex items-center justify-between border-t border-black/10 dark:border-white/10 bg-black/5 dark:bg-black/25 px-6 py-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0067c0] text-white">
            <User className="h-4 w-4" />
          </div>
          <span className="text-xs font-medium">WebOS User</span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            title="Toggle Theme"
            onClick={() =>
              updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })
            }
            className="rounded-md p-2 hover:bg-black/10 dark:hover:bg-white/10 transition-colors"
          >
            {settings.theme === 'dark' ? (
              <Sun className="h-4 w-4 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4 text-slate-700" />
            )}
          </button>
          <button
            type="button"
            title="Settings"
            onClick={() => openApp('settings')}
            className="rounded-md p-2 hover:bg-black/10 dark:hover:bg-white/10 transition-colors"
          >
            <Settings className="h-4 w-4" />
          </button>

          <div className="relative">
            {showPowerMenu && (
              <div className="absolute bottom-10 right-0 w-40 overflow-hidden rounded-lg border border-black/12 dark:border-white/12 bg-white/95 dark:bg-[#2c2c2c]/95 backdrop-blur-xl shadow-xl py-1 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setShowPowerMenu(false);
                    lockOS();
                  }}
                  className="flex w-full items-center gap-2.5 px-3 py-2 text-left hover:bg-black/6 dark:hover:bg-white/10"
                >
                  <Lock className="h-3.5 w-3.5" />
                  <span>Lock</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowPowerMenu(false);
                    restartOS();
                  }}
                  className="flex w-full items-center gap-2.5 px-3 py-2 text-left hover:bg-black/6 dark:hover:bg-white/10"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Restart</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowPowerMenu(false);
                    shutdownOS();
                  }}
                  className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-rose-600 dark:text-rose-400 hover:bg-rose-500/10"
                >
                  <Power className="h-3.5 w-3.5" />
                  <span>Shut down</span>
                </button>
              </div>
            )}
            <button
              type="button"
              title="Power"
              onClick={() => setShowPowerMenu((p) => !p)}
              className={`rounded-md p-2 transition-colors ${
                showPowerMenu
                  ? 'bg-black/10 dark:bg-white/15'
                  : 'hover:bg-black/10 dark:hover:bg-white/10'
              }`}
            >
              <Power className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
