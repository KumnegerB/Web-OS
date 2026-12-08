import React, { useMemo } from 'react';
import { useOS } from '../../context/OSContext';
import { getParentPath } from '../../services/vfs';
import {
  Win11AppIcon,
  Win11DocumentIcon,
  Win11FolderIcon,
  Win11MiniAppIcon,
} from '../icons/Win11Icons';

export const DesktopIcons: React.FC = () => {
  const {
    nodes,
    miniApps,
    openApp,
    openFile,
    setStartMenuOpen,
    setSearchOpen,
    setActiveTrayFlyout,
  } = useOS();

  const desktopFiles = useMemo(() => {
    return nodes
      .filter((n) => n.path !== '/' && getParentPath(n.path) === '/Desktop')
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [nodes]);

  const coreApps = [
    { id: 'file-explorer' as const, label: 'File Explorer' },
    { id: 'browser' as const, label: 'Browser' },
    { id: 'markdown-studio' as const, label: 'Markdown Studio' },
    { id: 'terminal' as const, label: 'Terminal' },
    { id: 'settings' as const, label: 'Settings' },
  ];

  return (
    <div
      className="relative z-0 grid grid-cols-3 sm:grid-flow-col sm:grid-cols-none sm:grid-rows-[repeat(auto-fill,90px)] gap-1.5 p-3 max-h-[calc(100vh-48px)] sm:h-[calc(100vh-48px)] w-full sm:w-fit overflow-y-auto sm:overflow-visible content-start items-start justify-items-center sm:justify-items-start"
      onClick={() => {
        setStartMenuOpen(false);
        setSearchOpen(false);
        setActiveTrayFlyout('none');
      }}
    >
      {coreApps.map((app) => (
        <button
          key={app.id}
          type="button"
          onClick={() => {
            if (window.innerWidth < 640) openApp(app.id);
          }}
          onDoubleClick={() => openApp(app.id)}
          className="group flex w-full sm:w-22 flex-col items-center gap-1 rounded-md p-2 text-center border border-transparent hover:bg-white/15 hover:border-white/15 focus:bg-white/20 focus:border-white/25 focus:outline-none transition-colors"
        >
          <div className="flex h-10 w-10 items-center justify-center group-hover:scale-105 transition-transform drop-shadow-md">
            <Win11AppIcon appId={app.id} className="h-9 w-9" />
          </div>
          <span className="line-clamp-2 text-[11px] font-normal text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
            {app.label}
          </span>
        </button>
      ))}

      {desktopFiles.map((node) => (
        <button
          key={node.path}
          type="button"
          onClick={() => {
            if (window.innerWidth < 640) openFile(node.path);
          }}
          onDoubleClick={() => openFile(node.path)}
          className="group flex w-full sm:w-22 flex-col items-center gap-1 rounded-md p-2 text-center border border-transparent hover:bg-white/15 hover:border-white/15 focus:bg-white/20 focus:border-white/25 focus:outline-none transition-colors"
        >
          <div className="flex h-10 w-10 items-center justify-center group-hover:scale-105 transition-transform drop-shadow-md">
            {node.type === 'folder' ? (
              <Win11FolderIcon className="h-9 w-9" />
            ) : (
              <Win11DocumentIcon className="h-9 w-9" />
            )}
          </div>
          <span className="line-clamp-2 text-[11px] font-normal text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
            {node.name}
          </span>
        </button>
      ))}

      {miniApps.map((app) => (
        <button
          key={app.filePath}
          type="button"
          onClick={() => {
            if (window.innerWidth < 640) {
              openApp('mini-app', { miniAppPath: app.filePath });
            }
          }}
          onDoubleClick={() => openApp('mini-app', { miniAppPath: app.filePath })}
          className="group flex w-full sm:w-22 flex-col items-center gap-1 rounded-md p-2 text-center border border-transparent hover:bg-white/15 hover:border-white/15 focus:bg-white/20 focus:border-white/25 focus:outline-none transition-colors"
        >
          <div className="flex h-10 w-10 items-center justify-center group-hover:scale-105 transition-transform drop-shadow-md">
            <Win11MiniAppIcon className="h-9 w-9" />
          </div>
          <span className="line-clamp-2 text-[11px] font-normal text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
            {app.name}
          </span>
        </button>
      ))}
    </div>
  );
};
