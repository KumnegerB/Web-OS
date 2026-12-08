import React, { useMemo, useState } from 'react';
import {
  ArrowUp,
  Check,
  ChevronRight,
  FilePlus,
  FolderPlus,
  Pencil,
  Trash2,
  X,
} from 'lucide-react';
import { useOS } from '../../context/OSContext';
import { getParentPath, normalizePath, vfs } from '../../services/vfs';
import {
  Win11AppIcon,
  Win11DocumentIcon,
  Win11FolderIcon,
  Win11MiniAppIcon,
} from '../icons/Win11Icons';

interface FileExplorerProps {
  initialPath?: string;
}

export const FileExplorer: React.FC<FileExplorerProps> = ({ initialPath = '/Desktop' }) => {
  const { nodes, openFile } = useOS();
  const [currentPath, setCurrentPath] = useState(() => normalizePath(initialPath));
  const [selectedPath, setSelectedPath] = useState<string | null>(null);
  const [creatingType, setCreatingType] = useState<'file' | 'folder' | null>(null);
  const [newName, setNewName] = useState('');
  const [renamingPath, setRenamingPath] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const items = useMemo(() => {
    const target = normalizePath(currentPath);
    return nodes
      .filter((n) => n.path !== '/' && getParentPath(n.path) === target)
      .sort((a, b) => {
        if (a.type !== b.type) return a.type === 'folder' ? -1 : 1;
        return a.name.localeCompare(b.name);
      });
  }, [nodes, currentPath]);

  const breadcrumbs = useMemo(() => {
    if (currentPath === '/') return [{ label: 'Root', path: '/' }];
    const parts = currentPath.split('/').filter(Boolean);
    const crumbs = [{ label: 'Root', path: '/' }];
    let acc = '';
    for (const part of parts) {
      acc += '/' + part;
      crumbs.push({ label: part, path: acc });
    }
    return crumbs;
  }, [currentPath]);

  const bookmarks = [
    { label: 'Desktop', path: '/Desktop' },
    { label: 'Documents', path: '/Documents' },
    { label: 'Notes', path: '/Notes' },
    { label: 'Pictures', path: '/Pictures' },
    { label: 'Apps', path: '/Apps' },
    { label: 'Root (/)', path: '/' },
  ];

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed || !creatingType) return;
    setErrorMsg(null);
    const target =
      currentPath === '/' ? `/${trimmed}` : `${currentPath}/${trimmed}`;
    try {
      if (creatingType === 'folder') {
        await vfs.mkdir(target);
      } else {
        await vfs.writeFile(target, '');
      }
      setCreatingType(null);
      setNewName('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    }
  };

  const handleRename = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = renameValue.trim();
    if (!trimmed || !renamingPath) return;
    setErrorMsg(null);
    const parent = getParentPath(renamingPath);
    const nextPath = parent === '/' ? `/${trimmed}` : `${parent}/${trimmed}`;
    try {
      await vfs.renameNode(renamingPath, nextPath);
      setRenamingPath(null);
      setRenameValue('');
      setSelectedPath(nextPath);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    }
  };

  const handleDelete = async (path: string) => {
    setErrorMsg(null);
    try {
      await vfs.deleteNode(path);
      if (selectedPath === path) setSelectedPath(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    }
  };

  const handleOpenItem = (path: string, type: 'file' | 'folder') => {
    if (type === 'folder') {
      setCurrentPath(path);
      setSelectedPath(null);
    } else {
      openFile(path);
    }
  };

  return (
    <div className="flex h-full w-full flex-col sm:flex-row text-xs">
      {/* Sidebar (Horizontal pills on mobile, left sidebar on sm+) */}
      <aside className="w-full sm:w-44 shrink-0 border-b sm:border-b-0 sm:border-r border-black/8 dark:border-white/8 bg-[#f3f3f3]/70 dark:bg-[#1b1b1b]/60 p-2 flex flex-row sm:flex-col gap-1 sm:gap-0.5 overflow-x-auto">
        <div className="hidden sm:block px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Quick access
        </div>
        {bookmarks.map((bm) => {
          const active = currentPath === bm.path;
          return (
            <button
              key={bm.path}
              type="button"
              onClick={() => {
                setCurrentPath(bm.path);
                setSelectedPath(null);
              }}
              className={`relative flex shrink-0 items-center gap-2 rounded-md px-2.5 py-1.5 text-left font-medium transition-colors ${
                active
                  ? 'bg-black/6 dark:bg-white/8 text-slate-900 dark:text-white'
                  : 'hover:bg-black/4 dark:hover:bg-white/5 text-slate-700 dark:text-slate-300'
              }`}
            >
              {active && (
                <span className="hidden sm:block absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-full bg-[#0067c0] dark:bg-[#60cdff]" />
              )}
              <Win11FolderIcon className="h-4 w-4 shrink-0" />
              <span className="truncate">{bm.label}</span>
            </button>
          );
        })}
      </aside>

      {/* Main Pane */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-white/10 px-3 py-2">
          <div className="flex items-center gap-1 min-w-0">
            <button
              type="button"
              disabled={currentPath === '/'}
              onClick={() => setCurrentPath(getParentPath(currentPath))}
              title="Up one level"
              className="rounded-md p-1.5 hover:bg-slate-200/70 dark:hover:bg-white/10 disabled:opacity-35"
            >
              <ArrowUp className="h-3.5 w-3.5" />
            </button>
            <div className="flex items-center gap-0.5 overflow-x-auto text-[11px]">
              {breadcrumbs.map((crumb, idx) => (
                <React.Fragment key={crumb.path}>
                  {idx > 0 && <ChevronRight className="h-3 w-3 text-slate-400 shrink-0" />}
                  <button
                    type="button"
                    onClick={() => setCurrentPath(crumb.path)}
                    className="rounded px-1.5 py-0.5 hover:bg-slate-200/70 dark:hover:bg-white/10 font-medium whitespace-nowrap"
                  >
                    {crumb.label}
                  </button>
                </React.Fragment>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setCreatingType('file');
                setNewName('');
              }}
              className="flex items-center gap-1 rounded-md bg-[#0067c0] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#005a9e] transition-colors"
            >
              <FilePlus className="h-3.5 w-3.5" />
              <span>New File</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setCreatingType('folder');
                setNewName('');
              }}
              className="flex items-center gap-1 rounded-lg border border-slate-300 dark:border-white/15 px-2.5 py-1 text-[11px] font-medium hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
            >
              <FolderPlus className="h-3.5 w-3.5" />
              <span>New Folder</span>
            </button>
          </div>
        </div>

        {/* Inline Create Bar */}
        {creatingType && (
          <form
            onSubmit={handleCreate}
            className="flex items-center gap-2 border-b border-slate-200 dark:border-white/10 bg-indigo-500/5 px-3 py-2"
          >
            <span className="text-[11px] font-medium text-indigo-500">
              New {creatingType}:
            </span>
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder={creatingType === 'file' ? 'notes.md' : 'NewFolder'}
              autoFocus
              className="flex-1 rounded-md border border-slate-300 dark:border-white/15 bg-white dark:bg-slate-800 px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
            <button
              type="submit"
              className="rounded-md bg-indigo-600 p-1 text-white hover:bg-indigo-500"
            >
              <Check className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setCreatingType(null)}
              className="rounded-md p-1 text-slate-400 hover:bg-slate-200 dark:hover:bg-white/10"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </form>
        )}

        {errorMsg && (
          <div className="bg-rose-500/10 px-3 py-1.5 text-[11px] text-rose-500">
            {errorMsg}
          </div>
        )}

        {/* File List */}
        <div className="flex-1 overflow-y-auto p-2">
          {items.length === 0 ? (
            <div className="flex h-full items-center justify-center text-slate-400">
              This folder is empty
            </div>
          ) : (
            <div className="space-y-1">
              {items.map((node) => {
                const isSelected = selectedPath === node.path;
                const isRenaming = renamingPath === node.path;
                return (
                  <div
                    key={node.path}
                    onClick={() => setSelectedPath(node.path)}
                    onDoubleClick={() => handleOpenItem(node.path, node.type)}
                    className={`group flex items-center justify-between rounded-lg px-2.5 py-2 cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-indigo-500/15 ring-1 ring-indigo-500/40'
                        : 'hover:bg-slate-100 dark:hover:bg-white/5'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      {node.type === 'folder' ? (
                        <Win11FolderIcon className="h-4 w-4 shrink-0" />
                      ) : node.name.endsWith('.app') ? (
                        <Win11MiniAppIcon className="h-4 w-4 shrink-0" />
                      ) : /\.(png|jpe?g|webp|gif)$/i.test(node.name) ? (
                        <Win11AppIcon appId="photos" className="h-4 w-4 shrink-0" />
                      ) : /\.(html|css|jsx?|tsx?|json)$/i.test(node.name) ? (
                        <Win11AppIcon appId="code-studio" className="h-4 w-4 shrink-0" />
                      ) : (
                        <Win11DocumentIcon className="h-4 w-4 shrink-0" />
                      )}

                      {isRenaming ? (
                        <form
                          onSubmit={handleRename}
                          onClick={(e) => e.stopPropagation()}
                          className="flex items-center gap-1 flex-1"
                        >
                          <input
                            type="text"
                            value={renameValue}
                            onChange={(e) => setRenameValue(e.target.value)}
                            autoFocus
                            className="flex-1 rounded border border-indigo-500 bg-white dark:bg-slate-800 px-1.5 py-0.5 text-xs focus:outline-none"
                          />
                          <button
                            type="submit"
                            className="rounded bg-indigo-600 p-1 text-white"
                          >
                            <Check className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setRenamingPath(null)}
                            className="rounded p-1 text-slate-400"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </form>
                      ) : (
                        <span className="truncate font-medium">{node.name}</span>
                      )}
                    </div>

                    {!isRenaming && (
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          type="button"
                          title="Rename"
                          onClick={(e) => {
                            e.stopPropagation();
                            setRenamingPath(node.path);
                            setRenameValue(node.name);
                          }}
                          className="rounded p-1 text-slate-400 hover:bg-slate-200 dark:hover:bg-white/10 hover:text-slate-700 dark:hover:text-slate-200"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Delete"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDelete(node.path);
                          }}
                          className="rounded p-1 text-slate-400 hover:bg-rose-500/15 hover:text-rose-500"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
