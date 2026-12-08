import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  FileCode2,
  Globe,
  Home,
  Lock,
  Plus,
  RotateCw,
  Search,
  Star,
  WifiOff,
  X,
} from 'lucide-react';
import { useOS } from '../../context/OSContext';
import { vfs } from '../../services/vfs';
import { Win11BrowserIcon } from '../icons/Win11Icons';

const BOOKMARKS_KEY = 'webos_browser_bookmarks_v1';

interface BookmarkItem {
  title: string;
  url: string;
}

const DEFAULT_BOOKMARKS: BookmarkItem[] = [
  { title: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Special:Random' },
  { title: 'Bing', url: 'https://www.bing.com' },
  { title: 'OpenStreetMap', url: 'https://www.openstreetmap.org/export/embed.html' },
  { title: 'Internet Archive', url: 'https://archive.org' },
];

const SPEED_DIAL = [
  {
    title: 'Wikipedia',
    subtitle: 'Free Encyclopedia',
    url: 'https://en.wikipedia.org/wiki/Main_Page',
    color: 'from-slate-600 to-slate-800',
  },
  {
    title: 'Bing Search',
    subtitle: 'Web Search',
    url: 'https://www.bing.com',
    color: 'from-sky-500 to-blue-700',
  },
  {
    title: 'OpenStreetMap',
    subtitle: 'Interactive World Map',
    url: 'https://www.openstreetmap.org/export/embed.html',
    color: 'from-emerald-500 to-teal-700',
  },
  {
    title: 'Internet Archive',
    subtitle: 'Digital Library',
    url: 'https://archive.org',
    color: 'from-amber-500 to-orange-700',
  },
];

interface BrowserTab {
  id: string;
  title: string;
  history: string[];
  historyIndex: number;
  reloadKey: number;
}

function normalizeUrlInput(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed || trimmed === 'about:newtab') return 'about:newtab';
  if (trimmed.startsWith('vfs://')) return trimmed;

  // Convert YouTube links to embeddable URLs
  const ytMatch =
    trimmed.match(/youtube\.com\/watch\?v=([a-zA-Z0-9_-]+)/) ||
    trimmed.match(/youtu\.be\/([a-zA-Z0-9_-]+)/);
  if (ytMatch?.[1]) {
    return `https://www.youtube.com/embed/${ytMatch[1]}`;
  }

  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)+([/:?#].*)?$/.test(trimmed)) {
    return `https://${trimmed}`;
  }

  return `https://www.bing.com/search?q=${encodeURIComponent(trimmed)}`;
}

function deriveTitle(url: string): string {
  if (url === 'about:newtab') return 'New Tab';
  if (url.startsWith('vfs://')) {
    const parts = url.slice(6).split('/').filter(Boolean);
    return parts[parts.length - 1] || 'Local File';
  }
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

function createTab(initialUrl = 'about:newtab'): BrowserTab {
  const normalized = normalizeUrlInput(initialUrl);
  return {
    id: `btab-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: deriveTitle(normalized),
    history: [normalized],
    historyIndex: 0,
    reloadKey: 0,
  };
}

interface BrowserAppProps {
  initialUrl?: string;
}

export const BrowserApp: React.FC<BrowserAppProps> = ({ initialUrl }) => {
  const { nodes, isNetworkAvailable, setWifiEnabled } = useOS();

  const [tabs, setTabs] = useState<BrowserTab[]>(() => [
    createTab(initialUrl || 'about:newtab'),
  ]);
  const [activeTabId, setActiveTabId] = useState<string>(() => tabs[0].id);
  const [addressInput, setAddressInput] = useState(() =>
    tabs[0].history[0] === 'about:newtab' ? '' : tabs[0].history[0],
  );
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>(() => {
    try {
      const saved = localStorage.getItem(BOOKMARKS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore invalid localStorage
    }
    return DEFAULT_BOOKMARKS;
  });

  const activeTab = tabs.find((t) => t.id === activeTabId) ?? tabs[0];
  const currentUrl = activeTab.history[activeTab.historyIndex] ?? 'about:newtab';

  const vfsHtmlFiles = useMemo(
    () =>
      nodes
        .filter((n) => n.type === 'file' && /\.html?$/i.test(n.name))
        .sort((a, b) => a.path.localeCompare(b.path)),
    [nodes],
  );

  useEffect(() => {
    setAddressInput(currentUrl === 'about:newtab' ? '' : currentUrl);
  }, [activeTabId, currentUrl]);

  useEffect(() => {
    try {
      localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(bookmarks));
    } catch {
      // Ignore quota errors
    }
  }, [bookmarks]);

  const navigate = (rawInput: string) => {
    const nextUrl = normalizeUrlInput(rawInput);
    const title = deriveTitle(nextUrl);
    setTabs((prev) =>
      prev.map((t) => {
        if (t.id !== activeTab.id) return t;
        const sliced = t.history.slice(0, t.historyIndex + 1);
        return {
          ...t,
          title,
          history: [...sliced, nextUrl],
          historyIndex: sliced.length,
        };
      }),
    );
    setAddressInput(nextUrl === 'about:newtab' ? '' : nextUrl);
  };

  const goBack = () => {
    if (activeTab.historyIndex <= 0) return;
    setTabs((prev) =>
      prev.map((t) => {
        if (t.id !== activeTab.id) return t;
        const nextIdx = t.historyIndex - 1;
        return { ...t, historyIndex: nextIdx, title: deriveTitle(t.history[nextIdx]) };
      }),
    );
  };

  const goForward = () => {
    if (activeTab.historyIndex >= activeTab.history.length - 1) return;
    setTabs((prev) =>
      prev.map((t) => {
        if (t.id !== activeTab.id) return t;
        const nextIdx = t.historyIndex + 1;
        return { ...t, historyIndex: nextIdx, title: deriveTitle(t.history[nextIdx]) };
      }),
    );
  };

  const reload = () => {
    setTabs((prev) =>
      prev.map((t) =>
        t.id === activeTab.id ? { ...t, reloadKey: t.reloadKey + 1 } : t,
      ),
    );
  };

  const addTab = (url = 'about:newtab') => {
    const next = createTab(url);
    setTabs((prev) => [...prev, next]);
    setActiveTabId(next.id);
  };

  const closeTab = (id: string) => {
    if (tabs.length <= 1) {
      const fresh = createTab('about:newtab');
      setTabs([fresh]);
      setActiveTabId(fresh.id);
      return;
    }
    const remaining = tabs.filter((t) => t.id !== id);
    setTabs(remaining);
    if (activeTabId === id) {
      setActiveTabId(remaining[remaining.length - 1].id);
    }
  };

  const isBookmarked =
    currentUrl !== 'about:newtab' && bookmarks.some((b) => b.url === currentUrl);

  const toggleBookmark = () => {
    if (currentUrl === 'about:newtab') return;
    if (isBookmarked) {
      setBookmarks((prev) => prev.filter((b) => b.url !== currentUrl));
    } else {
      setBookmarks((prev) => [
        ...prev,
        { title: deriveTitle(currentUrl), url: currentUrl },
      ]);
    }
  };

  const isLocalVfs = currentUrl.startsWith('vfs://');
  const vfsHtmlContent = useMemo(() => {
    if (!isLocalVfs) return null;
    const path = currentUrl.slice(6);
    const node = vfs.stat(path);
    if (!node || node.type !== 'file') return null;
    return node.content ?? '';
  }, [isLocalVfs, currentUrl, nodes]);

  return (
    <div className="flex h-full w-full flex-col text-xs">
      {/* Edge Tab Strip */}
      <div className="flex items-center gap-1 bg-[#e8e8e8]/90 dark:bg-[#191919]/95 px-2 pt-1.5 border-b border-black/8 dark:border-white/8">
        <div className="flex flex-1 items-center gap-1 overflow-x-auto">
          {tabs.map((tab) => {
            const active = tab.id === activeTab.id;
            return (
              <div
                key={tab.id}
                onClick={() => setActiveTabId(tab.id)}
                className={`group flex h-8 min-w-[110px] max-w-[180px] items-center justify-between gap-2 rounded-t-lg px-2.5 cursor-pointer transition-colors ${
                  active
                    ? 'bg-white dark:bg-[#2b2b2b] text-slate-900 dark:text-slate-100 font-medium shadow-2xs'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-black/5 dark:hover:bg-white/6'
                }`}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <Globe className="h-3.5 w-3.5 text-[#0067c0] dark:text-[#60cdff] shrink-0" />
                  <span className="truncate text-[11px]">{tab.title}</span>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    closeTab(tab.id);
                  }}
                  className="rounded p-0.5 opacity-60 hover:bg-black/10 dark:hover:bg-white/15 hover:opacity-100"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            );
          })}

          <button
            type="button"
            onClick={() => addTab()}
            title="New Tab"
            className="mb-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md hover:bg-black/8 dark:hover:bg-white/10"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Navigation Toolbar & Omnibox */}
      <div className="flex items-center gap-1.5 bg-white dark:bg-[#2b2b2b] px-2.5 py-1.5 border-b border-black/8 dark:border-white/8">
        <button
          type="button"
          disabled={activeTab.historyIndex <= 0}
          onClick={goBack}
          title="Back"
          className="rounded-md p-1.5 hover:bg-black/6 dark:hover:bg-white/10 disabled:opacity-35"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          disabled={activeTab.historyIndex >= activeTab.history.length - 1}
          onClick={goForward}
          title="Forward"
          className="rounded-md p-1.5 hover:bg-black/6 dark:hover:bg-white/10 disabled:opacity-35"
        >
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={reload}
          title="Reload"
          className="rounded-md p-1.5 hover:bg-black/6 dark:hover:bg-white/10"
        >
          <RotateCw className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => navigate('about:newtab')}
          title="Home"
          className="rounded-md p-1.5 hover:bg-black/6 dark:hover:bg-white/10"
        >
          <Home className="h-3.5 w-3.5" />
        </button>

        {/* Address Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            navigate(addressInput);
          }}
          className="flex flex-1 items-center gap-2 rounded-full border border-black/10 dark:border-white/12 bg-[#f3f3f3] dark:bg-[#1e1e1e] px-3 py-1 focus-within:ring-1 focus-within:ring-[#0067c0]"
        >
          {currentUrl.startsWith('https://') ? (
            <Lock className="h-3 w-3 text-emerald-500 shrink-0" />
          ) : (
            <Search className="h-3 w-3 text-slate-400 shrink-0" />
          )}
          <input
            type="text"
            value={addressInput}
            onChange={(e) => setAddressInput(e.target.value)}
            placeholder="Search Bing or enter a URL (e.g. wikipedia.org, vfs:///...)"
            className="flex-1 bg-transparent text-xs focus:outline-none"
          />
          {currentUrl !== 'about:newtab' && (
            <button
              type="button"
              onClick={toggleBookmark}
              title={isBookmarked ? 'Remove bookmark' : 'Bookmark this page'}
              className="rounded p-0.5 hover:bg-black/8 dark:hover:bg-white/10"
            >
              <Star
                className={`h-3.5 w-3.5 ${
                  isBookmarked ? 'fill-amber-400 text-amber-400' : 'text-slate-400'
                }`}
              />
            </button>
          )}
        </form>

        {currentUrl.startsWith('http') && (
          <a
            href={currentUrl}
            target="_blank"
            rel="noopener noreferrer"
            title="If a site refuses iframe embedding, open it in an external tab"
            className="flex items-center gap-1 rounded-md border border-black/10 dark:border-white/12 px-2.5 py-1 text-[11px] font-medium hover:bg-black/5 dark:hover:bg-white/10 shrink-0"
          >
            <ExternalLink className="h-3 w-3 text-[#0067c0] dark:text-[#60cdff]" />
            <span className="hidden sm:inline">Open Externally</span>
          </a>
        )}
      </div>

      {/* Bookmarks Bar */}
      <div className="flex items-center gap-1 overflow-x-auto bg-[#f9f9f9] dark:bg-[#242424] px-3 py-1 border-b border-black/8 dark:border-white/8">
        {bookmarks.map((bm) => (
          <button
            key={bm.url}
            type="button"
            onClick={() => navigate(bm.url)}
            className="flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] text-slate-600 dark:text-slate-300 hover:bg-black/6 dark:hover:bg-white/10 shrink-0"
          >
            <Globe className="h-3 w-3 text-[#0067c0] dark:text-[#60cdff]" />
            <span>{bm.title}</span>
          </button>
        ))}
      </div>

      {/* Viewport */}
      <div className="relative flex-1 min-h-0 bg-white dark:bg-[#1a1a1a] overflow-hidden">
        {currentUrl === 'about:newtab' ? (
          <div className="h-full w-full overflow-y-auto p-6 bg-gradient-to-b from-[#f3f7fc] to-white dark:from-[#1b2230] dark:to-[#161616]">
            <div className="mx-auto max-w-2xl space-y-7 pt-6">
              <div className="flex flex-col items-center text-center space-y-2">
                <Win11BrowserIcon className="h-12 w-12 drop-shadow-md" />
                <h1 className="text-xl font-semibold tracking-tight">WebOS Browser</h1>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Browse embed-friendly sites, play YouTube links, or preview local{' '}
                  <code className="font-mono">vfs://</code> HTML pages
                </p>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  navigate(addressInput);
                }}
                className="flex items-center gap-2 rounded-full border border-black/10 dark:border-white/12 bg-white dark:bg-[#262626] px-4 py-2.5 shadow-md focus-within:ring-2 focus-within:ring-[#0067c0]"
              >
                <Search className="h-4 w-4 text-[#0067c0] dark:text-[#60cdff]" />
                <input
                  type="text"
                  value={addressInput}
                  onChange={(e) => setAddressInput(e.target.value)}
                  placeholder="Search Bing or paste a URL..."
                  className="flex-1 bg-transparent text-xs focus:outline-none"
                />
              </form>

              {/* Speed Dial */}
              <div className="space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Speed Dial
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {SPEED_DIAL.map((item) => (
                    <button
                      key={item.url}
                      type="button"
                      onClick={() => navigate(item.url)}
                      className="group flex flex-col items-start gap-2 rounded-xl border border-black/8 dark:border-white/10 bg-white/85 dark:bg-[#262626]/85 p-3 text-left hover:border-[#0067c0]/50 shadow-2xs transition-all"
                    >
                      <div
                        className={`flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br ${item.color} text-white font-bold text-sm`}
                      >
                        {item.title[0]}
                      </div>
                      <div>
                        <div className="font-semibold text-xs">{item.title}</div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400">
                          {item.subtitle}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Local VFS HTML Files */}
              {vfsHtmlFiles.length > 0 && (
                <div className="space-y-2">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Local VFS HTML Sites
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {vfsHtmlFiles.map((f) => (
                      <button
                        key={f.path}
                        type="button"
                        onClick={() => navigate(`vfs://${f.path}`)}
                        className="flex items-center gap-2.5 rounded-lg border border-black/8 dark:border-white/10 bg-white/80 dark:bg-[#262626]/80 px-3 py-2 text-left hover:border-[#0067c0]/50"
                      >
                        <FileCode2 className="h-4 w-4 text-[#0067c0] dark:text-[#60cdff] shrink-0" />
                        <div className="min-w-0">
                          <div className="truncate font-medium">{f.name}</div>
                          <div className="truncate text-[10px] text-slate-400">
                            vfs://{f.path}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : isLocalVfs ? (
          vfsHtmlContent !== null ? (
            <iframe
              key={`${activeTab.id}-${activeTab.reloadKey}-${currentUrl}`}
              title={activeTab.title}
              sandbox="allow-scripts"
              srcDoc={vfsHtmlContent}
              className="h-full w-full border-0 bg-white"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-slate-400">
              VFS file not found: {currentUrl}
            </div>
          )
        ) : !isNetworkAvailable ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-rose-500/12">
              <WifiOff className="h-7 w-7 text-rose-500" />
            </div>
            <div className="text-base font-semibold">No internet connection</div>
            <p className="max-w-sm text-[11px] text-slate-500 dark:text-slate-400">
              WebOS Wi-Fi is currently turned off or your host device is offline.
            </p>
            <button
              type="button"
              onClick={() => setWifiEnabled(true)}
              className="rounded-md bg-[#0067c0] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#005a9e]"
            >
              Turn on Wi-Fi
            </button>
          </div>
        ) : (
          <iframe
            key={`${activeTab.id}-${activeTab.reloadKey}-${currentUrl}`}
            title={activeTab.title}
            src={currentUrl}
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
            className="h-full w-full border-0 bg-white"
          />
        )}
      </div>
    </div>
  );
};
