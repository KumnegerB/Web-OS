import React, { useMemo, useState } from 'react';
import { Activity, Cpu, HardDrive, Layers, XCircle } from 'lucide-react';
import { useOS } from '../../context/OSContext';
import { Win11AppIcon } from '../icons/Win11Icons';

export const TaskManagerApp: React.FC = () => {
  const { windows, activeWindowId, focusWindow, closeWindow, nodes, miniApps } = useOS();
  const [tab, setTab] = useState<'processes' | 'performance'>('processes');

  const stats = useMemo(() => {
    let totalBytes = 0;
    let fileCount = 0;
    let folderCount = 0;
    const byRoot: Record<string, number> = {};

    for (const n of nodes) {
      if (n.type === 'folder') {
        folderCount += 1;
      } else {
        fileCount += 1;
        const size = n.content ? n.content.length : 0;
        totalBytes += size;
        const top = '/' + (n.path.split('/').filter(Boolean)[0] ?? '');
        byRoot[top] = (byRoot[top] ?? 0) + size;
      }
    }
    return { totalBytes, fileCount, folderCount, byRoot };
  }, [nodes]);

  return (
    <div className="flex h-full w-full flex-col sm:flex-row text-xs">
      {/* Left Navigation */}
      <aside className="w-full sm:w-40 shrink-0 border-b sm:border-b-0 sm:border-r border-black/8 dark:border-white/10 bg-[#f3f3f3]/75 dark:bg-[#1b1b1b]/75 p-2 flex flex-row sm:flex-col gap-1 sm:space-y-1">
        <button
          type="button"
          onClick={() => setTab('processes')}
          className={`relative flex shrink-0 sm:w-full items-center gap-2 rounded-md px-2.5 py-2 text-left font-medium transition-colors ${
            tab === 'processes'
              ? 'bg-black/6 dark:bg-white/10 text-slate-900 dark:text-white'
              : 'hover:bg-black/4 dark:hover:bg-white/5 text-slate-600 dark:text-slate-300'
          }`}
        >
          {tab === 'processes' && (
            <span className="hidden sm:block absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-full bg-[#0067c0] dark:bg-[#60cdff]" />
          )}
          <Layers className="h-4 w-4 text-[#0067c0] dark:text-[#60cdff]" />
          <span>Processes</span>
        </button>

        <button
          type="button"
          onClick={() => setTab('performance')}
          className={`relative flex shrink-0 sm:w-full items-center gap-2 rounded-md px-2.5 py-2 text-left font-medium transition-colors ${
            tab === 'performance'
              ? 'bg-black/6 dark:bg-white/10 text-slate-900 dark:text-white'
              : 'hover:bg-black/4 dark:hover:bg-white/5 text-slate-600 dark:text-slate-300'
          }`}
        >
          {tab === 'performance' && (
            <span className="hidden sm:block absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-full bg-[#0067c0] dark:bg-[#60cdff]" />
          )}
          <Activity className="h-4 w-4 text-emerald-500" />
          <span>Performance</span>
        </button>
      </aside>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4">
        {tab === 'processes' ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Running Apps ({windows.length})</h2>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Click Focus or End Task to manage windows
              </span>
            </div>

            <div className="overflow-hidden rounded-lg border border-black/8 dark:border-white/10 bg-white/80 dark:bg-[#2b2b2b]/80">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-black/8 dark:border-white/10 text-[11px] text-slate-500 dark:text-slate-400">
                    <th className="px-3 py-2 font-medium">Name</th>
                    <th className="px-3 py-2 font-medium">App ID</th>
                    <th className="px-3 py-2 font-medium">Status</th>
                    <th className="px-3 py-2 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/6 dark:divide-white/8">
                  {windows.map((w) => {
                    const isActive = w.id === activeWindowId && !w.isMinimized;
                    return (
                      <tr key={w.id} className="hover:bg-black/3 dark:hover:bg-white/5">
                        <td className="px-3 py-2">
                          <div className="flex items-center gap-2 font-medium">
                            <Win11AppIcon appId={w.appId} className="h-4 w-4 shrink-0" />
                            <span className="truncate max-w-[180px]">{w.title}</span>
                          </div>
                        </td>
                        <td className="px-3 py-2 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                          {w.appId}
                        </td>
                        <td className="px-3 py-2">
                          <span
                            className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-medium ${
                              isActive
                                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                                : w.isMinimized
                                  ? 'bg-amber-500/15 text-amber-600 dark:text-amber-300'
                                  : 'bg-slate-500/15 text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {isActive ? 'Active' : w.isMinimized ? 'Minimized' : 'Background'}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-right space-x-1.5">
                          <button
                            type="button"
                            onClick={() => focusWindow(w.id)}
                            className="rounded-md bg-black/5 dark:bg-white/10 px-2 py-1 text-[11px] hover:bg-black/10 dark:hover:bg-white/15"
                          >
                            Focus
                          </button>
                          <button
                            type="button"
                            onClick={() => closeWindow(w.id)}
                            className="inline-flex items-center gap-1 rounded-md bg-rose-500/15 px-2 py-1 text-[11px] font-medium text-rose-600 dark:text-rose-300 hover:bg-rose-500/25"
                          >
                            <XCircle className="h-3 w-3" />
                            <span>End</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <h2 className="text-sm font-semibold">System & IndexedDB VFS</h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-lg border border-black/8 dark:border-white/10 bg-white/80 dark:bg-[#2b2b2b]/80 p-3.5">
                <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                  <Cpu className="h-4 w-4 text-[#0067c0] dark:text-[#60cdff]" />
                  <span>Open Windows</span>
                </div>
                <div className="mt-2 text-2xl font-semibold tabular-nums">
                  {windows.length}
                </div>
              </div>

              <div className="rounded-lg border border-black/8 dark:border-white/10 bg-white/80 dark:bg-[#2b2b2b]/80 p-3.5">
                <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                  <HardDrive className="h-4 w-4 text-amber-400" />
                  <span>VFS Nodes</span>
                </div>
                <div className="mt-2 text-2xl font-semibold tabular-nums">
                  {stats.fileCount} files / {stats.folderCount} folders
                </div>
              </div>

              <div className="rounded-lg border border-black/8 dark:border-white/10 bg-white/80 dark:bg-[#2b2b2b]/80 p-3.5">
                <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                  <Activity className="h-4 w-4 text-emerald-500" />
                  <span>VFS Size</span>
                </div>
                <div className="mt-2 text-2xl font-semibold tabular-nums">
                  {(stats.totalBytes / 1024).toFixed(1)} KB
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-black/8 dark:border-white/10 bg-white/80 dark:bg-[#2b2b2b]/80 p-4 space-y-2.5">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span>Storage by Root Directory</span>
                <span className="text-[11px] font-normal text-slate-400">
                  {miniApps.length} installed mini-app(s)
                </span>
              </div>
              {Object.entries(stats.byRoot).map(([dir, bytes]) => {
                const pct =
                  stats.totalBytes > 0
                    ? Math.max(4, Math.round((bytes / stats.totalBytes) * 100))
                    : 0;
                return (
                  <div key={dir} className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="font-mono">{dir}</span>
                      <span className="text-slate-500 dark:text-slate-400">
                        {bytes} chars
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-black/8 dark:bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#0067c0] dark:bg-[#60cdff]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
