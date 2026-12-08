import React, { useEffect, useState } from 'react';
import {
  Battery,
  BatteryCharging,
  BatteryLow,
  Moon,
  Search,
  Sun,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useOS } from '../../context/OSContext';
import type { AppId } from '../../types/os';
import { Win11AIIcon, Win11AppIcon } from '../icons/Win11Icons';

const Win11StartLogo: React.FC<{ className?: string }> = ({ className = 'h-5 w-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="win11Blue" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#60cdff" />
        <stop offset="100%" stopColor="#0067c0" />
      </linearGradient>
    </defs>
    <rect x="2" y="2" width="9.2" height="9.2" rx="1.2" fill="url(#win11Blue)" />
    <rect x="12.8" y="2" width="9.2" height="9.2" rx="1.2" fill="url(#win11Blue)" />
    <rect x="2" y="12.8" width="9.2" height="9.2" rx="1.2" fill="url(#win11Blue)" />
    <rect x="12.8" y="12.8" width="9.2" height="9.2" rx="1.2" fill="url(#win11Blue)" />
  </svg>
);

function getAppGlyph(appId: AppId, sizeClass = 'h-5 w-5') {
  return <Win11AppIcon appId={appId} className={sizeClass} />;
}

export const Taskbar: React.FC = () => {
  const {
    windows,
    activeWindowId,
    focusWindow,
    minimizeWindow,
    openApp,
    settings,
    updateSettings,
    isStartMenuOpen,
    setStartMenuOpen,
    isSearchOpen,
    setSearchOpen,
    setCommandBarOpen,
    activeTrayFlyout,
    setActiveTrayFlyout,
    isNetworkAvailable,
    isMuted,
    volume,
    battery,
  } = useOS();

  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const timeStr = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  const dateStr = now.toLocaleDateString([], {
    month: 'numeric',
    day: 'numeric',
    year: 'numeric',
  });

  const pinnedApps: { id: AppId; label: string }[] = [
    { id: 'file-explorer', label: 'File Explorer' },
    { id: 'browser', label: 'Browser' },
    { id: 'code-studio', label: 'Code Studio' },
    { id: 'markdown-studio', label: 'Markdown Studio' },
    { id: 'terminal', label: 'Terminal' },
    { id: 'settings', label: 'Settings' },
  ];

  const handlePinnedClick = (appId: AppId) => {
    const matching = windows.filter((w) => w.appId === appId);
    if (matching.length === 0) {
      openApp(appId);
      return;
    }
    const activeMatch = matching.find((w) => w.id === activeWindowId && !w.isMinimized);
    if (activeMatch) {
      minimizeWindow(activeMatch.id);
    } else {
      const top = matching[matching.length - 1];
      focusWindow(top.id);
    }
  };

  const pinnedIds = new Set(pinnedApps.map((p) => p.id));
  const extraWindows = windows.filter((w) => !pinnedIds.has(w.appId));

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 grid h-12 grid-cols-[auto_1fr_auto] sm:grid-cols-[1fr_auto_1fr] items-center px-2 sm:px-3 border-t border-black/10 dark:border-white/10 bg-[#f3f3f3]/80 dark:bg-[#202020]/75 backdrop-blur-2xl text-slate-900 dark:text-slate-100">
      {/* Left: AI Assistant Trigger */}
      <div className="flex items-center">
        <button
          type="button"
          data-ai-trigger="true"
          onClick={() => {
            setStartMenuOpen(false);
            setSearchOpen(false);
            setActiveTrayFlyout('none');
            setCommandBarOpen(true);
          }}
          className="flex items-center gap-2 rounded-md px-2 sm:px-2.5 py-1.5 text-[11px] font-medium hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
          title="Open AI Assistant (Ctrl+K)"
        >
          <Win11AIIcon className="h-5 w-5 sm:h-4 sm:w-4" />
          <span className="hidden sm:inline text-slate-700 dark:text-slate-200">
            AI Assistant
          </span>
          <kbd className="hidden lg:inline-block rounded px-1.5 py-0.5 text-[10px] font-mono bg-black/5 dark:bg-white/10 text-slate-500 dark:text-slate-300">
            Ctrl+K
          </kbd>
        </button>
      </div>

      {/* Center: Start, OS Search Pill, Centered App Icons */}
      <div className="flex items-center justify-center gap-1">
        {/* Start Button */}
        <button
          type="button"
          data-start-button="true"
          data-os-flyout-trigger="true"
          title="Start"
          onClick={(e) => {
            e.stopPropagation();
            setSearchOpen(false);
            setActiveTrayFlyout('none');
            setStartMenuOpen((prev) => !prev);
          }}
          className={`flex h-10 w-10 items-center justify-center rounded-md transition-all ${
            isStartMenuOpen
              ? 'bg-white/70 dark:bg-white/15 shadow-sm'
              : 'hover:bg-white/60 dark:hover:bg-white/10 active:scale-95'
          }`}
        >
          <Win11StartLogo className="h-5 w-5" />
        </button>

        {/* Windows 11 Whole-OS Search Pill */}
        <button
          type="button"
          data-search-trigger="true"
          data-os-flyout-trigger="true"
          onClick={(e) => {
            e.stopPropagation();
            setStartMenuOpen(false);
            setActiveTrayFlyout('none');
            setSearchOpen((prev) => !prev);
          }}
          className={`flex h-8 w-28 sm:w-48 items-center gap-2 rounded-full border border-black/10 dark:border-white/12 px-2.5 sm:px-3 text-xs transition-colors shadow-2xs mx-0.5 ${
            isSearchOpen
              ? 'bg-white dark:bg-white/20 text-slate-900 dark:text-white'
              : 'bg-white/80 dark:bg-white/10 text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-white/15'
          }`}
        >
          <Search className="h-3.5 w-3.5 text-[#0067c0] dark:text-[#60cdff] shrink-0" />
          <span className="truncate">Search</span>
        </button>

        {/* Pinned Core Apps (hidden on narrow phones; open via Start/Search) */}
        {pinnedApps.map((app) => {
          const matching = windows.filter((w) => w.appId === app.id);
          const isOpen = matching.length > 0;
          const isActive = matching.some((w) => w.id === activeWindowId && !w.isMinimized);

          return (
            <button
              key={app.id}
              type="button"
              title={app.label}
              onClick={() => handlePinnedClick(app.id)}
              className={`relative ${
                isOpen ? 'flex' : 'hidden sm:flex'
              } h-10 w-9 sm:w-10 items-center justify-center rounded-md transition-all ${
                isActive
                  ? 'bg-white/75 dark:bg-white/12 shadow-2xs'
                  : 'hover:bg-white/60 dark:hover:bg-white/10 active:scale-95'
              }`}
            >
              {getAppGlyph(app.id)}
              {isOpen && (
                <span
                  className={`absolute bottom-0.5 rounded-full transition-all ${
                    isActive
                      ? 'h-[3px] w-4 bg-[#0067c0] dark:bg-[#60cdff]'
                      : 'h-[3px] w-1.5 bg-slate-500/70 dark:bg-slate-400/70'
                  }`}
                />
              )}
            </button>
          );
        })}

        {/* Other Running Apps & Mini-Apps */}
        {extraWindows.map((w) => {
          const isActive = activeWindowId === w.id && !w.isMinimized;
          return (
            <button
              key={w.id}
              type="button"
              title={w.title}
              onClick={() => {
                if (w.isMinimized) focusWindow(w.id);
                else if (activeWindowId === w.id) minimizeWindow(w.id);
                else focusWindow(w.id);
              }}
              className={`relative flex h-10 w-10 items-center justify-center rounded-md transition-all ${
                isActive
                  ? 'bg-white/75 dark:bg-white/12 shadow-2xs'
                  : 'hover:bg-white/60 dark:hover:bg-white/10 active:scale-95'
              }`}
            >
              {getAppGlyph(w.appId)}
              <span
                className={`absolute bottom-0.5 rounded-full transition-all ${
                  isActive
                    ? 'h-[3px] w-4 bg-[#0067c0] dark:bg-[#60cdff]'
                    : 'h-[3px] w-1.5 bg-slate-500/70 dark:bg-slate-400/70'
                }`}
              />
            </button>
          );
        })}
      </div>

      {/* Right: Windows 11 System Tray & Clock */}
      <div className="flex items-center justify-end gap-1">
        <button
          type="button"
          data-os-flyout-trigger="true"
          title="Quick Settings (Wi-Fi, Volume, Brightness)"
          onClick={(e) => {
            e.stopPropagation();
            setStartMenuOpen(false);
            setSearchOpen(false);
            setActiveTrayFlyout((prev) =>
              prev === 'quick-settings' ? 'none' : 'quick-settings',
            );
          }}
          className={`flex items-center gap-1.5 rounded-md px-2 py-1.5 transition-colors ${
            activeTrayFlyout === 'quick-settings'
              ? 'bg-black/10 dark:bg-white/15'
              : 'hover:bg-black/5 dark:hover:bg-white/10'
          }`}
        >
          {isNetworkAvailable ? (
            <Wifi className="h-3.5 w-3.5 text-slate-700 dark:text-slate-200" />
          ) : (
            <WifiOff className="h-3.5 w-3.5 text-rose-500" />
          )}
          {isMuted || volume === 0 ? (
            <VolumeX className="h-3.5 w-3.5 text-rose-500" />
          ) : (
            <Volume2 className="h-3.5 w-3.5 text-slate-700 dark:text-slate-200" />
          )}
          {battery && (
            <span className="flex items-center gap-1 pl-0.5 text-[11px] font-medium tabular-nums text-slate-700 dark:text-slate-200">
              {battery.charging ? (
                <BatteryCharging className="h-3.5 w-3.5 text-emerald-500" />
              ) : battery.level <= 20 ? (
                <BatteryLow className="h-3.5 w-3.5 text-rose-500" />
              ) : (
                <Battery className="h-3.5 w-3.5 text-slate-700 dark:text-slate-200" />
              )}
              <span className="hidden sm:inline">{battery.level}%</span>
            </span>
          )}
        </button>

        <button
          type="button"
          title={`Switch to ${settings.theme === 'dark' ? 'Light' : 'Dark'} mode`}
          onClick={() =>
            updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })
          }
          className="flex h-8 w-8 items-center justify-center rounded-md hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
        >
          {settings.theme === 'dark' ? (
            <Sun className="h-4 w-4 text-amber-400" />
          ) : (
            <Moon className="h-4 w-4 text-slate-700" />
          )}
        </button>

        <button
          type="button"
          data-os-flyout-trigger="true"
          title="Calendar & Clock"
          onClick={(e) => {
            e.stopPropagation();
            setStartMenuOpen(false);
            setSearchOpen(false);
            setActiveTrayFlyout((prev) => (prev === 'calendar' ? 'none' : 'calendar'));
          }}
          className={`flex flex-col items-end leading-tight rounded-md px-2 py-1 transition-colors text-[11px] ${
            activeTrayFlyout === 'calendar'
              ? 'bg-black/10 dark:bg-white/15'
              : 'hover:bg-black/5 dark:hover:bg-white/10'
          }`}
        >
          <span className="font-medium tabular-nums">{timeStr}</span>
          <span className="text-[10px] text-slate-600 dark:text-slate-400 tabular-nums">
            {dateStr}
          </span>
        </button>
      </div>
    </div>
  );
};
