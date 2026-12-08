import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  HardDrive,
  ImagePlus,
  Info,
  KeyRound,
  Monitor,
  Moon,
  Palette,
  RotateCcw,
  Sparkles,
  Sun,
  User,
} from 'lucide-react';
import { useOS } from '../../context/OSContext';
import { vfs } from '../../services/vfs';
import type { GeminiModel } from '../../types/os';

type SettingsTab = 'personalization' | 'ai' | 'storage' | 'device' | 'about';

function getWebGLRenderer(): string {
  try {
    const canvas = document.createElement('canvas');
    const gl =
      canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
    if (!gl || !(gl instanceof WebGLRenderingContext)) return 'Unavailable';
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    if (dbg) {
      return String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || 'WebGL');
    }
    return String(gl.getParameter(gl.RENDERER) || 'WebGL');
  } catch {
    return 'Unavailable';
  }
}

export const SettingsApp: React.FC = () => {
  const {
    settings,
    updateSettings,
    hasEnvApiKey,
    nodes,
    miniApps,
    battery,
    networkInfo,
    isNetworkAvailable,
  } = useOS();
  const [tab, setTab] = useState<SettingsTab>('personalization');
  const [apiKeyInput, setApiKeyInput] = useState(settings.apiKey);
  const [showKey, setShowKey] = useState(false);
  const [savedToast, setSavedToast] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetDone, setResetDone] = useState(false);
  const wallpaperInputRef = useRef<HTMLInputElement>(null);
  const [storageQuota, setStorageQuota] = useState<{
    usageMB: string;
    quotaGB: string;
  } | null>(null);

  const gpuName = useMemo(() => getWebGLRenderer(), []);

  useEffect(() => {
    if (navigator.storage?.estimate) {
      navigator.storage
        .estimate()
        .then(({ usage, quota }) => {
          if (usage !== undefined && quota !== undefined) {
            setStorageQuota({
              usageMB: (usage / (1024 * 1024)).toFixed(2),
              quotaGB: (quota / (1024 * 1024 * 1024)).toFixed(1),
            });
          }
        })
        .catch(() => {});
    }
  }, []);

  const vfsWallpapers = useMemo(
    () =>
      nodes.filter(
        (n) =>
          n.type === 'file' &&
          /\.(png|jpe?g|webp|gif)$/i.test(n.name) &&
          Boolean(n.content),
      ),
    [nodes],
  );

  const handleUploadWallpaper = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result ?? '');
      if (!dataUrl) return;
      await vfs.writeFile(`/Pictures/${file.name}`, dataUrl);
      updateSettings({ customWallpaper: dataUrl });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const storageStats = useMemo(() => {
    let bytes = 0;
    let files = 0;
    let folders = 0;
    for (const n of nodes) {
      if (n.type === 'folder') folders += 1;
      else {
        files += 1;
        bytes += n.content ? n.content.length : 0;
      }
    }
    return { bytes, files, folders };
  }, [nodes]);

  const handleSaveKey = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({ apiKey: apiKeyInput.trim() });
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2000);
  };

  const handleResetVFS = async () => {
    if (!confirmReset) {
      setConfirmReset(true);
      setTimeout(() => setConfirmReset(false), 4000);
      return;
    }
    await vfs.resetToDefaults();
    setConfirmReset(false);
    setResetDone(true);
    setTimeout(() => setResetDone(false), 2500);
  };

  const navItems: { id: SettingsTab; label: string; icon: React.ReactNode }[] = [
    {
      id: 'personalization',
      label: 'Personalization',
      icon: <Palette className="h-4 w-4" />,
    },
    {
      id: 'ai',
      label: 'AI & Models',
      icon: <Sparkles className="h-4 w-4" />,
    },
    {
      id: 'storage',
      label: 'Storage',
      icon: <HardDrive className="h-4 w-4" />,
    },
    {
      id: 'device',
      label: 'Device',
      icon: <Monitor className="h-4 w-4" />,
    },
    {
      id: 'about',
      label: 'About',
      icon: <Info className="h-4 w-4" />,
    },
  ];

  const models: {
    id: GeminiModel;
    label: string;
    tier: string;
    desc: string;
  }[] = [
    {
      id: 'gemini-flash-lite-latest',
      label: 'gemini-flash-lite-latest',
      tier: 'Free Tier · Recommended',
      desc: 'Fast, low-latency model for daily OS commands, file edits, and mini-apps.',
    },
    {
      id: 'gemini-3.5-flash-lite',
      label: 'gemini-3.5-flash-lite',
      tier: 'Free Tier',
      desc: 'Lightweight reasoning and structured tool calling.',
    },
    {
      id: 'gemini-4-hydrogen',
      label: 'gemini-4-hydrogen',
      tier: 'Standard',
      desc: 'Higher-capability model for complex generation tasks.',
    },
    {
      id: 'gemini-4-neon',
      label: 'gemini-4-neon',
      tier: 'Paid Tier',
      desc: 'Flagship model (requires paid Gemini API quota).',
    },
  ];

  return (
    <div className="flex h-full w-full flex-col sm:flex-row text-xs">
      {/* Windows 11 Left Navigation Sidebar (horizontal strip on mobile) */}
      <aside className="w-full sm:w-52 shrink-0 border-b sm:border-b-0 sm:border-r border-black/8 dark:border-white/8 bg-[#f3f3f3]/75 dark:bg-[#1b1b1b]/75 p-2 sm:p-3 flex flex-row sm:flex-col gap-2 sm:gap-4 overflow-x-auto">
        {/* User Account Header */}
        <div className="hidden sm:flex items-center gap-3 px-2 py-1.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#0067c0] text-white shadow-sm">
            <User className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="truncate text-xs font-semibold">WebOS User</div>
            <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
              Local Account
            </div>
          </div>
        </div>

        {/* Category Links */}
        <nav className="flex flex-row sm:flex-col gap-1 sm:space-y-1">
          {navItems.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`relative flex shrink-0 sm:w-full items-center gap-2 sm:gap-3 rounded-md px-3 py-2 text-left font-medium transition-colors ${
                  active
                    ? 'bg-black/6 dark:bg-white/10 text-slate-900 dark:text-white'
                    : 'hover:bg-black/4 dark:hover:bg-white/6 text-slate-600 dark:text-slate-300'
                }`}
              >
                {active && (
                  <span className="hidden sm:block absolute left-0 top-2 bottom-2 w-[3px] rounded-full bg-[#0067c0] dark:bg-[#60cdff]" />
                )}
                <span className={active ? 'text-[#0067c0] dark:text-[#60cdff]' : ''}>
                  {item.icon}
                </span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Right Content Area */}
      <main className="flex-1 overflow-y-auto p-4 sm:p-6">
        <div className="mx-auto max-w-2xl space-y-5">
          {tab === 'personalization' && (
            <>
              <div>
                <h1 className="text-xl font-semibold tracking-tight">Personalization</h1>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  Choose your desktop theme and background wallpaper
                </p>
              </div>

              {/* Theme & Wallpaper Cards */}
              <div className="rounded-lg border border-black/8 dark:border-white/8 bg-white/85 dark:bg-[#2b2b2b]/85 p-4 space-y-3">
                <div className="text-xs font-semibold">Select a theme to apply</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => updateSettings({ theme: 'light' })}
                    className={`group overflow-hidden rounded-lg border-2 text-left transition-all ${
                      settings.theme === 'light'
                        ? 'border-[#0067c0] dark:border-[#60cdff]'
                        : 'border-black/10 dark:border-white/10 hover:border-black/25 dark:hover:border-white/25'
                    }`}
                  >
                    <div className="relative h-24 w-full overflow-hidden bg-[#d7e8fb]">
                      <img
                        src="/wallpaper.jpg"
                        alt="Light theme preview"
                        className="h-full w-full object-cover"
                      />
                      <div className="absolute bottom-2 left-3 right-3 h-4 rounded bg-white/85 shadow-sm" />
                    </div>
                    <div className="flex items-center justify-between px-3 py-2 bg-white dark:bg-[#242424]">
                      <span className="flex items-center gap-1.5 font-medium">
                        <Sun className="h-3.5 w-3.5 text-amber-500" />
                        <span>Light</span>
                      </span>
                      {settings.theme === 'light' && (
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#0067c0] dark:text-[#60cdff]" />
                      )}
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => updateSettings({ theme: 'dark' })}
                    className={`group overflow-hidden rounded-lg border-2 text-left transition-all ${
                      settings.theme === 'dark'
                        ? 'border-[#0067c0] dark:border-[#60cdff]'
                        : 'border-black/10 dark:border-white/10 hover:border-black/25 dark:hover:border-white/25'
                    }`}
                  >
                    <div className="relative h-24 w-full overflow-hidden bg-[#0a1224]">
                      <img
                        src="/wallpaper-dark.jpg"
                        alt="Dark theme preview"
                        className="h-full w-full object-cover"
                      />
                      <div className="absolute bottom-2 left-3 right-3 h-4 rounded bg-[#202020]/85 shadow-sm" />
                    </div>
                    <div className="flex items-center justify-between px-3 py-2 bg-white dark:bg-[#242424]">
                      <span className="flex items-center gap-1.5 font-medium">
                        <Moon className="h-3.5 w-3.5 text-[#60cdff]" />
                        <span>Dark</span>
                      </span>
                      {settings.theme === 'dark' && (
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#0067c0] dark:text-[#60cdff]" />
                      )}
                    </div>
                  </button>
                </div>
              </div>

              {/* Desktop Wallpaper Selector */}
              <div className="rounded-lg border border-black/8 dark:border-white/8 bg-white/85 dark:bg-[#2b2b2b]/85 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold">Desktop wallpaper</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      Choose a built-in mountain wallpaper, Auto theme-sync, or a photo
                    </div>
                  </div>
                  <input
                    ref={wallpaperInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleUploadWallpaper}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => wallpaperInputRef.current?.click()}
                    className="flex items-center gap-1.5 rounded-md border border-black/10 dark:border-white/15 bg-black/4 dark:bg-white/8 px-2.5 py-1.5 text-[11px] font-medium hover:bg-black/8 dark:hover:bg-white/14 transition-colors"
                  >
                    <ImagePlus className="h-3.5 w-3.5 text-[#0067c0] dark:text-[#60cdff]" />
                    <span>Browse photos</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {/* Auto (Day / Night) */}
                  <button
                    type="button"
                    onClick={() => updateSettings({ customWallpaper: undefined })}
                    className={`group relative overflow-hidden rounded-lg border-2 text-left transition-all ${
                      !settings.customWallpaper
                        ? 'border-[#0067c0] dark:border-[#60cdff]'
                        : 'border-black/10 dark:border-white/10 hover:border-black/25 dark:hover:border-white/25'
                    }`}
                  >
                    <div className="relative h-16 w-full overflow-hidden flex">
                      <img
                        src="/wallpaper.jpg"
                        alt="Day"
                        className="h-full w-1/2 object-cover"
                      />
                      <img
                        src="/wallpaper-dark.jpg"
                        alt="Night"
                        className="h-full w-1/2 object-cover"
                      />
                    </div>
                    <div className="flex items-center justify-between px-2 py-1.5 bg-white dark:bg-[#242424]">
                      <span className="truncate text-[10px] font-medium">Auto (Day/Night)</span>
                      {!settings.customWallpaper && (
                        <CheckCircle2 className="h-3 w-3 shrink-0 text-[#0067c0] dark:text-[#60cdff]" />
                      )}
                    </div>
                  </button>

                  {/* Alpine Peak (Day) */}
                  <button
                    type="button"
                    onClick={() => updateSettings({ customWallpaper: '/wallpaper.jpg' })}
                    className={`group relative overflow-hidden rounded-lg border-2 text-left transition-all ${
                      settings.customWallpaper === '/wallpaper.jpg'
                        ? 'border-[#0067c0] dark:border-[#60cdff]'
                        : 'border-black/10 dark:border-white/10 hover:border-black/25 dark:hover:border-white/25'
                    }`}
                  >
                    <div className="h-16 w-full overflow-hidden">
                      <img
                        src="/wallpaper.jpg"
                        alt="Alpine Peak Day"
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="flex items-center justify-between px-2 py-1.5 bg-white dark:bg-[#242424]">
                      <span className="truncate text-[10px] font-medium">Alpine Peak</span>
                      {settings.customWallpaper === '/wallpaper.jpg' && (
                        <CheckCircle2 className="h-3 w-3 shrink-0 text-[#0067c0] dark:text-[#60cdff]" />
                      )}
                    </div>
                  </button>

                  {/* Starry Peak (Night) */}
                  <button
                    type="button"
                    onClick={() =>
                      updateSettings({ customWallpaper: '/wallpaper-dark.jpg' })
                    }
                    className={`group relative overflow-hidden rounded-lg border-2 text-left transition-all ${
                      settings.customWallpaper === '/wallpaper-dark.jpg'
                        ? 'border-[#0067c0] dark:border-[#60cdff]'
                        : 'border-black/10 dark:border-white/10 hover:border-black/25 dark:hover:border-white/25'
                    }`}
                  >
                    <div className="h-16 w-full overflow-hidden">
                      <img
                        src="/wallpaper-dark.jpg"
                        alt="Starry Peak Night"
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="flex items-center justify-between px-2 py-1.5 bg-white dark:bg-[#242424]">
                      <span className="truncate text-[10px] font-medium">Starry Peak</span>
                      {settings.customWallpaper === '/wallpaper-dark.jpg' && (
                        <CheckCircle2 className="h-3 w-3 shrink-0 text-[#0067c0] dark:text-[#60cdff]" />
                      )}
                    </div>
                  </button>

                  {/* Saved VFS Pictures */}
                  {vfsWallpapers.map((img) => {
                    const active = settings.customWallpaper === img.content;
                    return (
                      <button
                        key={img.path}
                        type="button"
                        onClick={() =>
                          updateSettings({ customWallpaper: img.content ?? '' })
                        }
                        className={`group relative overflow-hidden rounded-lg border-2 text-left transition-all ${
                          active
                            ? 'border-[#0067c0] dark:border-[#60cdff]'
                            : 'border-black/10 dark:border-white/10 hover:border-black/25 dark:hover:border-white/25'
                        }`}
                      >
                        <div className="h-16 w-full overflow-hidden">
                          <img
                            src={img.content}
                            alt={img.name}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="flex items-center justify-between px-2 py-1.5 bg-white dark:bg-[#242424]">
                          <span className="truncate text-[10px] font-medium">{img.name}</span>
                          {active && (
                            <CheckCircle2 className="h-3 w-3 shrink-0 text-[#0067c0] dark:text-[#60cdff]" />
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {tab === 'ai' && (
            <>
              <div>
                <h1 className="text-xl font-semibold tracking-tight">AI & Models</h1>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  Manage your Gemini API key and default model for WebOS AI
                </p>
              </div>

              {/* API Key Card */}
              <div className="rounded-lg border border-black/8 dark:border-white/8 bg-white/85 dark:bg-[#2b2b2b]/85 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-semibold">
                    <KeyRound className="h-4 w-4 text-[#0067c0] dark:text-[#60cdff]" />
                    <span>Gemini API Key</span>
                  </div>
                  {hasEnvApiKey && (
                    <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-300">
                      VITE_GEMINI_API_KEY Active
                    </span>
                  )}
                </div>

                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Saved in browser <code className="font-mono">localStorage</code>. Overrides{' '}
                  <code className="font-mono">VITE_GEMINI_API_KEY</code> when set.
                </p>

                <form onSubmit={handleSaveKey} className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <input
                      type={showKey ? 'text' : 'password'}
                      value={apiKeyInput}
                      onChange={(e) => setApiKeyInput(e.target.value)}
                      placeholder={
                        hasEnvApiKey
                          ? 'Using VITE_GEMINI_API_KEY (enter key here to override)'
                          : 'Enter your Gemini API key...'
                      }
                      className="w-full rounded-md border border-black/12 dark:border-white/15 bg-[#f9f9f9] dark:bg-[#1a1a1a] pl-3 pr-9 py-2 text-xs font-mono focus:outline-none focus:ring-1 focus:ring-[#0067c0]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowKey((prev) => !prev)}
                      className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    >
                      {showKey ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                  <button
                    type="submit"
                    className="rounded-md bg-[#0067c0] px-3.5 py-2 font-medium text-white hover:bg-[#005a9e]"
                  >
                    Save
                  </button>
                  {settings.apiKey && (
                    <button
                      type="button"
                      onClick={() => {
                        setApiKeyInput('');
                        updateSettings({ apiKey: '' });
                      }}
                      className="rounded-md border border-black/12 dark:border-white/15 px-3 py-2 font-medium hover:bg-black/5 dark:hover:bg-white/10"
                    >
                      Clear
                    </button>
                  )}
                </form>

                {savedToast && (
                  <div className="flex items-center gap-1.5 text-[11px] text-emerald-500">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>API key saved to localStorage.</span>
                  </div>
                )}
              </div>

              {/* Model List */}
              <div className="rounded-lg border border-black/8 dark:border-white/8 bg-white/85 dark:bg-[#2b2b2b]/85 divide-y divide-black/6 dark:divide-white/8 overflow-hidden">
                {models.map((m) => {
                  const active = settings.model === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => updateSettings({ model: m.id })}
                      className={`flex w-full items-center justify-between gap-4 px-4 py-3 text-left transition-colors ${
                        active
                          ? 'bg-[#0067c0]/8 dark:bg-[#60cdff]/10'
                          : 'hover:bg-black/3 dark:hover:bg-white/5'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-semibold">{m.label}</span>
                          <span className="rounded-full bg-black/6 dark:bg-white/10 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:text-slate-300">
                            {m.tier}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                          {m.desc}
                        </div>
                      </div>
                      <div
                        className={`h-4 w-4 shrink-0 rounded-full border-2 flex items-center justify-center ${
                          active
                            ? 'border-[#0067c0] dark:border-[#60cdff]'
                            : 'border-slate-400/60'
                        }`}
                      >
                        {active && (
                          <span className="h-2 w-2 rounded-full bg-[#0067c0] dark:bg-[#60cdff]" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {tab === 'storage' && (
            <>
              <div>
                <h1 className="text-xl font-semibold tracking-tight">Storage</h1>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  Persistent IndexedDB Virtual File System (webos_vfs_v1)
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="rounded-lg border border-black/8 dark:border-white/8 bg-white/85 dark:bg-[#2b2b2b]/85 p-3.5">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">Files</div>
                  <div className="mt-1 text-xl font-semibold tabular-nums">
                    {storageStats.files}
                  </div>
                </div>
                <div className="rounded-lg border border-black/8 dark:border-white/8 bg-white/85 dark:bg-[#2b2b2b]/85 p-3.5">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">Folders</div>
                  <div className="mt-1 text-xl font-semibold tabular-nums">
                    {storageStats.folders}
                  </div>
                </div>
                <div className="rounded-lg border border-black/8 dark:border-white/8 bg-white/85 dark:bg-[#2b2b2b]/85 p-3.5">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Installed Mini-Apps
                  </div>
                  <div className="mt-1 text-xl font-semibold tabular-nums">
                    {miniApps.length}
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-black/8 dark:border-white/8 bg-white/85 dark:bg-[#2b2b2b]/85 p-4 space-y-2">
                <div className="flex justify-between text-xs font-medium">
                  <span>Used Space</span>
                  <span className="tabular-nums">
                    {(storageStats.bytes / 1024).toFixed(2)} KB
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-black/8 dark:bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#0067c0] dark:bg-[#60cdff]"
                    style={{
                      width: `${Math.min(100, Math.max(4, storageStats.bytes / 1024))}%`,
                    }}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between rounded-lg border border-black/8 dark:border-white/8 bg-white/85 dark:bg-[#2b2b2b]/85 p-4">
                <div>
                  <div className="font-semibold">Reset Virtual File System</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Restores default folders and /Desktop/Welcome.md.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleResetVFS}
                  className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 font-semibold transition-colors ${
                    confirmReset
                      ? 'bg-rose-600 text-white hover:bg-rose-500'
                      : 'border border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-300 hover:bg-rose-500/20'
                  }`}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>
                    {resetDone
                      ? 'Reset Complete'
                      : confirmReset
                        ? 'Click again to confirm'
                        : 'Reset VFS'}
                  </span>
                </button>
              </div>
            </>
          )}

          {tab === 'device' && (
            <>
              <div>
                <h1 className="text-xl font-semibold tracking-tight">Device</h1>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  Live hardware, display, network, and browser telemetry
                </p>
              </div>

              <div className="rounded-lg border border-black/8 dark:border-white/8 bg-white/85 dark:bg-[#2b2b2b]/85 divide-y divide-black/6 dark:divide-white/8">
                {(() => {
                  const navExt = navigator as Navigator & {
                    deviceMemory?: number;
                    userAgentData?: { platform?: string; brands?: { brand: string; version: string }[] };
                  };
                  const platform =
                    navExt.userAgentData?.platform || navigator.platform || 'Unknown';
                  const tz =
                    Intl.DateTimeFormat().resolvedOptions().timeZone || 'Unknown';
                  const rows: [string, string][] = [
                    [
                      'Processor (Logical Cores)',
                      navigator.hardwareConcurrency
                        ? `${navigator.hardwareConcurrency} threads`
                        : 'Unavailable',
                    ],
                    [
                      'Memory (RAM)',
                      navExt.deviceMemory ? `${navExt.deviceMemory} GB` : 'Not exposed by browser',
                    ],
                    ['Graphics (GPU)', gpuName],
                    [
                      'Display',
                      `${window.screen.width} × ${window.screen.height} (${window.devicePixelRatio}x DPR) · Viewport ${window.innerWidth} × ${window.innerHeight}`,
                    ],
                    ['Platform', platform],
                    [
                      'Network',
                      isNetworkAvailable
                        ? `Connected${networkInfo.effectiveType ? ` (${networkInfo.effectiveType.toUpperCase()})` : ''}${networkInfo.downlink !== undefined ? ` · ${networkInfo.downlink} Mbps` : ''}${networkInfo.rtt !== undefined ? ` · ${networkInfo.rtt} ms RTT` : ''}`
                        : 'Offline',
                    ],
                    [
                      'Battery',
                      battery
                        ? `${battery.level}% (${battery.charging ? 'Charging / Plugged in' : 'On battery'})`
                        : 'Not exposed by browser',
                    ],
                    ['Locale & Timezone', `${navigator.language} · ${tz}`],
                    [
                      'Browser Storage Quota',
                      storageQuota
                        ? `${storageQuota.usageMB} MB used of ${storageQuota.quotaGB} GB`
                        : 'Unavailable',
                    ],
                  ];

                  return rows.map(([label, val]) => (
                    <div
                      key={label}
                      className="flex items-center justify-between gap-4 px-4 py-3"
                    >
                      <span className="shrink-0 text-slate-500 dark:text-slate-400">
                        {label}
                      </span>
                      <span className="font-medium text-right break-all">{val}</span>
                    </div>
                  ));
                })()}
              </div>
            </>
          )}

          {tab === 'about' && (
            <>
              <div>
                <h1 className="text-xl font-semibold tracking-tight">About WebOS</h1>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  System specifications and keyboard shortcuts
                </p>
              </div>

              <div className="rounded-lg border border-black/8 dark:border-white/8 bg-white/85 dark:bg-[#2b2b2b]/85 divide-y divide-black/6 dark:divide-white/8">
                {[
                  ['Edition', 'WebOS 11 AI-Native Desktop'],
                  ['Architecture', 'React 19 + TypeScript + Vite + Tailwind CSS v4'],
                  ['File System', 'IndexedDB (idb-keyval)'],
                  ['AI Kernel', '@google/genai with 6 OS function declarations'],
                  ['Shortcuts', 'Ctrl/Cmd + K (AI Assistant) · Esc (Close overlays)'],
                ].map(([label, val]) => (
                  <div key={label} className="flex items-center justify-between px-4 py-3">
                    <span className="text-slate-500 dark:text-slate-400">{label}</span>
                    <span className="font-medium text-right">{val}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
};
