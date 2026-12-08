import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ExternalLink,
  FileCode2,
  Globe,
  Home,
  Loader2,
  Lock,
  MonitorPlay,
  Plus,
  RotateCw,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  WifiOff,
  X,
} from 'lucide-react';
import { useOS } from '../../context/OSContext';
import { runMarkdownAssist } from '../../services/aiAgent';
import { vfs } from '../../services/vfs';
import { Win11BrowserIcon } from '../icons/Win11Icons';

const BOOKMARKS_KEY = 'webos_browser_bookmarks_v1';
const STREAM_WS_URL =
  ((import.meta.env.VITE_BROWSER_WS_URL as string | undefined) ?? '').trim() ||
  'ws://localhost:4173';

type BrowserViewMode = 'live' | 'proxy' | 'direct' | 'reader';

interface BookmarkItem {
  title: string;
  url: string;
}

const DEFAULT_BOOKMARKS: BookmarkItem[] = [
  { title: 'YouTube', url: 'https://www.youtube.com' },
  { title: 'Google', url: 'https://www.google.com' },
  { title: 'GitHub', url: 'https://github.com/KumnegerB/Web-OS' },
  { title: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Main_Page' },
];

const SPEED_DIAL = [
  {
    title: 'YouTube',
    subtitle: 'Videos & Music',
    url: 'https://www.youtube.com',
    color: 'from-rose-500 to-red-700',
  },
  {
    title: 'Google',
    subtitle: 'Web Search',
    url: 'https://www.google.com',
    color: 'from-blue-500 to-indigo-600',
  },
  {
    title: 'GitHub',
    subtitle: 'Web-OS Repository',
    url: 'https://github.com/KumnegerB/Web-OS',
    color: 'from-slate-700 to-slate-950',
  },
  {
    title: 'Wikipedia',
    subtitle: 'Free Encyclopedia',
    url: 'https://en.wikipedia.org/wiki/Main_Page',
    color: 'from-slate-500 to-slate-700',
  },
];

interface BrowserTab {
  id: string;
  title: string;
  history: string[];
  historyIndex: number;
  reloadKey: number;
}

function normalizeUrlInput(raw: string, mode: BrowserViewMode): string {
  const trimmed = raw.trim();
  if (!trimmed || trimmed === 'about:newtab') return 'about:newtab';
  if (trimmed.startsWith('vfs://')) return trimmed;

  if (mode !== 'live') {
    const ytMatch =
      trimmed.match(/youtube\.com\/watch\?v=([a-zA-Z0-9_-]+)/) ||
      trimmed.match(/youtu\.be\/([a-zA-Z0-9_-]+)/);
    if (ytMatch?.[1]) {
      return `https://www.youtube.com/embed/${ytMatch[1]}`;
    }
  }

  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)+([/:?#].*)?$/.test(trimmed)) {
    return `https://${trimmed}`;
  }

  return mode === 'live'
    ? `https://www.google.com/search?q=${encodeURIComponent(trimmed)}`
    : `https://html.duckduckgo.com/html/?q=${encodeURIComponent(trimmed)}`;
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

function isEmbedDirectOnly(url: string): boolean {
  return (
    url.includes('youtube.com/embed/') ||
    url.includes('openstreetmap.org/export/embed')
  );
}

function createTab(initialUrl = 'about:newtab', mode: BrowserViewMode = 'live'): BrowserTab {
  const normalized = normalizeUrlInput(initialUrl, mode);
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
  const {
    nodes,
    isNetworkAvailable,
    setWifiEnabled,
    effectiveApiKey,
    settings,
  } = useOS();

  const [viewMode, setViewMode] = useState<BrowserViewMode>('live');
  const [tabs, setTabs] = useState<BrowserTab[]>(() => [
    createTab(initialUrl || 'about:newtab', 'live'),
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

  // Live Chromium Stream State
  const [streamStatus, setStreamStatus] = useState<
    'disconnected' | 'connecting' | 'ready' | 'error'
  >('disconnected');
  const [streamFrame, setStreamFrame] = useState<string | null>(null);
  const [streamError, setStreamError] = useState<string | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const liveContainerRef = useRef<HTMLDivElement>(null);
  const liveViewportSizeRef = useRef({ width: 960, height: 540 });
  const pendingLiveUrlRef = useRef<string | null>(null);

  // Reader Mode State
  const [readerLoading, setReaderLoading] = useState(false);
  const [readerData, setReaderData] = useState<{
    title: string;
    url: string;
    text: string;
  } | null>(null);
  const [readerError, setReaderError] = useState<string | null>(null);
  const [summaryBusy, setSummaryBusy] = useState(false);
  const [summaryText, setSummaryText] = useState<string | null>(null);

  const iframeRef = useRef<HTMLIFrameElement>(null);

  const activeTab = tabs.find((t) => t.id === activeTabId) ?? tabs[0];
  const currentUrl = activeTab.history[activeTab.historyIndex] ?? 'about:newtab';

  const effectiveMode: BrowserViewMode = isEmbedDirectOnly(currentUrl)
    ? 'direct'
    : viewMode;

  const vfsHtmlFiles = useMemo(
    () =>
      nodes
        .filter((n) => n.type === 'file' && /\.html?$/i.test(n.name))
        .sort((a, b) => a.path.localeCompare(b.path)),
    [nodes],
  );

  useEffect(() => {
    setAddressInput(currentUrl === 'about:newtab' ? '' : currentUrl);
    setSummaryText(null);
  }, [activeTabId, currentUrl]);

  useEffect(() => {
    try {
      localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(bookmarks));
    } catch {
      // Ignore quota errors
    }
  }, [bookmarks]);

  const sendStream = useCallback((payload: Record<string, unknown>) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  }, []);

  const navigate = useCallback(
    (rawInput: string) => {
      const nextUrl = normalizeUrlInput(rawInput, viewMode);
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
    },
    [activeTab.id, viewMode],
  );

  // Connect & stream headless Chromium when in Live mode on an external http(s) URL
  const shouldStreamLive =
    effectiveMode === 'live' &&
    currentUrl !== 'about:newtab' &&
    !currentUrl.startsWith('vfs://') &&
    isNetworkAvailable;

  useEffect(() => {
    if (!shouldStreamLive) {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      setStreamStatus('disconnected');
      setStreamFrame(null);
      return;
    }

    if (wsRef.current && wsRef.current.readyState <= WebSocket.OPEN) {
      return;
    }

    setStreamStatus('connecting');
    setStreamError(null);
    const ws = new WebSocket(STREAM_WS_URL);
    wsRef.current = ws;

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(String(event.data)) as {
          type?: string;
          data?: string;
          url?: string;
          title?: string;
          error?: string;
        };

        if (msg.type === 'ready') {
          setStreamStatus('ready');
          const { width, height } = liveViewportSizeRef.current;
          ws.send(JSON.stringify({ type: 'resize', width, height }));
          if (pendingLiveUrlRef.current) {
            ws.send(JSON.stringify({ type: 'navigate', url: pendingLiveUrlRef.current }));
          }
        } else if (msg.type === 'frame' && msg.data) {
          setStreamFrame(`data:image/jpeg;base64,${msg.data}`);
        } else if (msg.type === 'meta' && msg.url) {
          const cleanTitle = msg.title?.trim() || deriveTitle(msg.url);
          setAddressInput(msg.url);
          setTabs((prev) =>
            prev.map((t) =>
              t.id === activeTabId ? { ...t, title: cleanTitle.slice(0, 48) } : t,
            ),
          );
        } else if (msg.type === 'error') {
          setStreamError(msg.error || 'Stream error');
        }
      } catch {
        // Ignore malformed frames
      }
    };

    ws.onerror = () => {
      setStreamStatus('error');
      setStreamError(
        'Live Chromium stream server is not running on ws://localhost:4173.',
      );
    };

    ws.onclose = () => {
      wsRef.current = null;
      setStreamStatus((prev) => (prev === 'error' ? 'error' : 'disconnected'));
    };

    return () => {
      ws.close();
      wsRef.current = null;
    };
  }, [shouldStreamLive, activeTabId]);

  // Send navigate command whenever currentUrl or reloadKey changes in Live mode
  useEffect(() => {
    if (!shouldStreamLive) return;
    pendingLiveUrlRef.current = currentUrl;
    if (wsRef.current?.readyState === WebSocket.OPEN && streamStatus === 'ready') {
      wsRef.current.send(JSON.stringify({ type: 'navigate', url: currentUrl }));
    }
  }, [shouldStreamLive, currentUrl, activeTab.reloadKey, streamStatus]);

  // Keep remote Chromium viewport sized to the WebOS Browser container
  useEffect(() => {
    const el = liveContainerRef.current;
    if (!el || !shouldStreamLive) return;

    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (!rect) return;
      const width = Math.max(320, Math.round(rect.width));
      const height = Math.max(240, Math.round(rect.height));
      liveViewportSizeRef.current = { width, height };
      sendStream({ type: 'resize', width, height });
    });

    ro.observe(el);
    return () => ro.disconnect();
  }, [shouldStreamLive, sendStream]);

  // Listen for navigation & title updates from Proxy iframe bridge
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (!iframeRef.current || e.source !== iframeRef.current.contentWindow) return;
      const data = e.data as { type?: string; url?: string; title?: string } | null;
      if (!data) return;

      if (data.type === 'webos-browser-navigate' && typeof data.url === 'string') {
        navigate(data.url);
      } else if (
        data.type === 'webos-browser-title' &&
        typeof data.title === 'string' &&
        data.title.trim()
      ) {
        const cleanTitle = data.title.trim().slice(0, 48);
        setTabs((prev) =>
          prev.map((t) => (t.id === activeTab.id ? { ...t, title: cleanTitle } : t)),
        );
      }
    };

    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [activeTab.id, navigate]);

  // Fetch Reader Mode content
  useEffect(() => {
    if (
      effectiveMode !== 'reader' ||
      currentUrl === 'about:newtab' ||
      currentUrl.startsWith('vfs://') ||
      !isNetworkAvailable
    ) {
      return;
    }

    let cancelled = false;
    setReaderLoading(true);
    setReaderError(null);
    setReaderData(null);

    fetch(`/api/proxy?mode=reader&url=${encodeURIComponent(currentUrl)}`)
      .then((r) => r.json())
      .then((d: { ok?: boolean; title?: string; url?: string; text?: string; error?: string }) => {
        if (cancelled) return;
        if (!d.ok) {
          setReaderError(d.error || 'Failed to load Reader view');
        } else {
          setReaderData({
            title: d.title || currentUrl,
            url: d.url || currentUrl,
            text: d.text || '',
          });
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setReaderError(err instanceof Error ? err.message : 'Failed to load Reader view');
        }
      })
      .finally(() => {
        if (!cancelled) setReaderLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [effectiveMode, currentUrl, activeTab.reloadKey, isNetworkAvailable]);

  const handleSummarizePage = async () => {
    if (!readerData || summaryBusy || !isNetworkAvailable) return;
    setSummaryBusy(true);
    try {
      const summary = await runMarkdownAssist({
        content: readerData.text.slice(0, 14000),
        instruction:
          'Summarize this webpage in 4-6 concise bullet points covering the key takeaways.',
        apiKey: effectiveApiKey,
        model: settings.model,
      });
      setSummaryText(summary);
    } catch (err) {
      setSummaryText(
        `Summary failed: ${err instanceof Error ? err.message : String(err)}`,
      );
    } finally {
      setSummaryBusy(false);
    }
  };

  const goBack = () => {
    if (effectiveMode === 'live' && wsRef.current?.readyState === WebSocket.OPEN) {
      sendStream({ type: 'back' });
      return;
    }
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
    if (effectiveMode === 'live' && wsRef.current?.readyState === WebSocket.OPEN) {
      sendStream({ type: 'forward' });
      return;
    }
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
    if (effectiveMode === 'live' && wsRef.current?.readyState === WebSocket.OPEN) {
      sendStream({ type: 'reload' });
      return;
    }
    setTabs((prev) =>
      prev.map((t) =>
        t.id === activeTab.id ? { ...t, reloadKey: t.reloadKey + 1 } : t,
      ),
    );
  };

  const addTab = (url = 'about:newtab') => {
    const next = createTab(url, viewMode);
    setTabs((prev) => [...prev, next]);
    setActiveTabId(next.id);
  };

  const closeTab = (id: string) => {
    if (tabs.length <= 1) {
      const fresh = createTab('about:newtab', viewMode);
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

  const mapPointerCoords = (e: React.MouseEvent | React.WheelEvent) => {
    const el = liveContainerRef.current;
    if (!el) return { x: 0, y: 0 };
    const rect = el.getBoundingClientRect();
    const { width, height } = liveViewportSizeRef.current;
    const x = Math.round(((e.clientX - rect.left) / Math.max(1, rect.width)) * width);
    const y = Math.round(((e.clientY - rect.top) / Math.max(1, rect.height)) * height);
    return { x, y };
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

  const iframeSrc =
    effectiveMode === 'proxy'
      ? `/api/proxy?url=${encodeURIComponent(currentUrl)}`
      : currentUrl;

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
                className={`group flex h-8 min-w-[110px] max-w-[190px] items-center justify-between gap-2 rounded-t-lg px-2.5 cursor-pointer transition-colors ${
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
      <div className="flex flex-wrap items-center gap-1.5 bg-white dark:bg-[#2b2b2b] px-2.5 py-1.5 border-b border-black/8 dark:border-white/8">
        <button
          type="button"
          disabled={effectiveMode !== 'live' && activeTab.historyIndex <= 0}
          onClick={goBack}
          title="Back"
          className="rounded-md p-1.5 hover:bg-black/6 dark:hover:bg-white/10 disabled:opacity-35"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          disabled={
            effectiveMode !== 'live' &&
            activeTab.historyIndex >= activeTab.history.length - 1
          }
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
          className="flex flex-1 min-w-[180px] items-center gap-2 rounded-full border border-black/10 dark:border-white/12 bg-[#f3f3f3] dark:bg-[#1e1e1e] px-3 py-1 focus-within:ring-1 focus-within:ring-[#0067c0]"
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
            placeholder="Search Google or enter any URL (youtube.com, github.com, ...)"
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

        {/* Live / Proxy / Direct / Reader Mode Switcher */}
        <div className="flex rounded-md border border-black/10 dark:border-white/12 overflow-hidden text-[11px] shrink-0">
          <button
            type="button"
            title="Live Mode: real headless Chromium stream (supports YouTube, Google, GitHub, SPAs)"
            onClick={() => setViewMode('live')}
            className={`flex items-center gap-1 px-2 py-1 font-medium ${
              effectiveMode === 'live'
                ? 'bg-[#0067c0] text-white'
                : 'hover:bg-black/5 dark:hover:bg-white/10'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                streamStatus === 'ready'
                  ? 'bg-emerald-400'
                  : effectiveMode === 'live'
                    ? 'bg-white/80'
                    : 'bg-slate-400'
              }`}
            />
            <MonitorPlay className="h-3 w-3" />
            <span className="hidden md:inline">Live</span>
          </button>
          <button
            type="button"
            title="Proxy Mode: lightweight HTTP proxy"
            onClick={() => setViewMode('proxy')}
            className={`flex items-center gap-1 px-2 py-1 font-medium ${
              effectiveMode === 'proxy'
                ? 'bg-[#0067c0] text-white'
                : 'hover:bg-black/5 dark:hover:bg-white/10'
            }`}
          >
            <ShieldCheck className="h-3 w-3" />
            <span className="hidden lg:inline">Proxy</span>
          </button>
          <button
            type="button"
            title="Direct Mode: direct iframe"
            onClick={() => setViewMode('direct')}
            className={`flex items-center gap-1 px-2 py-1 font-medium ${
              effectiveMode === 'direct'
                ? 'bg-[#0067c0] text-white'
                : 'hover:bg-black/5 dark:hover:bg-white/10'
            }`}
          >
            <Globe className="h-3 w-3" />
            <span className="hidden lg:inline">Direct</span>
          </button>
          <button
            type="button"
            title="Reader Mode: clean distraction-free article view with AI summarize"
            onClick={() => setViewMode('reader')}
            className={`flex items-center gap-1 px-2 py-1 font-medium ${
              effectiveMode === 'reader'
                ? 'bg-[#0067c0] text-white'
                : 'hover:bg-black/5 dark:hover:bg-white/10'
            }`}
          >
            <BookOpen className="h-3 w-3" />
            <span className="hidden lg:inline">Reader</span>
          </button>
        </div>

        {currentUrl.startsWith('http') && (
          <a
            href={currentUrl}
            target="_blank"
            rel="noopener noreferrer"
            title="Open in external browser tab"
            className="flex items-center gap-1 rounded-md border border-black/10 dark:border-white/12 px-2 py-1 text-[11px] font-medium hover:bg-black/5 dark:hover:bg-white/10 shrink-0"
          >
            <ExternalLink className="h-3 w-3 text-[#0067c0] dark:text-[#60cdff]" />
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
                  Powered by <strong>Live Headless Chromium Stream</strong> — browse YouTube, Google, GitHub, or local{' '}
                  <code className="font-mono">vfs://</code> HTML sites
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
                  placeholder="Search Google or enter any URL..."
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
        ) : effectiveMode === 'live' ? (
          <div
            ref={liveContainerRef}
            tabIndex={0}
            onMouseMove={(e) => {
              const { x, y } = mapPointerCoords(e);
              sendStream({ type: 'mousemove', x, y });
            }}
            onMouseDown={(e) => {
              e.currentTarget.focus();
              const { x, y } = mapPointerCoords(e);
              const button = e.button === 2 ? 'right' : e.button === 1 ? 'middle' : 'left';
              sendStream({ type: 'mousedown', x, y, button });
            }}
            onMouseUp={(e) => {
              const { x, y } = mapPointerCoords(e);
              const button = e.button === 2 ? 'right' : e.button === 1 ? 'middle' : 'left';
              sendStream({ type: 'mouseup', x, y, button });
            }}
            onWheel={(e) => {
              sendStream({ type: 'wheel', deltaX: e.deltaX, deltaY: e.deltaY });
            }}
            onKeyDown={(e) => {
              if (e.metaKey || e.ctrlKey) return;
              e.preventDefault();
              if (e.key.length === 1) {
                sendStream({ type: 'insertText', text: e.key });
              } else {
                sendStream({ type: 'keydown', key: e.key });
              }
            }}
            onKeyUp={(e) => {
              if (e.metaKey || e.ctrlKey || e.key.length === 1) return;
              sendStream({ type: 'keyup', key: e.key });
            }}
            onContextMenu={(e) => e.preventDefault()}
            className="relative h-full w-full bg-[#0f172a] focus:outline-none select-none overflow-hidden"
          >
            {streamStatus === 'error' ? (
              <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center text-slate-200">
                <div className="text-sm font-semibold text-rose-400">
                  Live Browser Stream Unavailable
                </div>
                <p className="max-w-md text-[11px] text-slate-400">
                  {streamError} Run <code className="font-mono text-sky-300">npm run dev:browser</code> in a terminal, or switch to Proxy / Reader mode.
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setViewMode('proxy')}
                    className="rounded-md bg-[#0067c0] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#005a9e]"
                  >
                    Switch to Proxy Mode
                  </button>
                </div>
              </div>
            ) : streamFrame ? (
              <img
                src={streamFrame}
                alt={activeTab.title}
                draggable={false}
                className="h-full w-full object-fill select-none"
              />
            ) : (
              <div className="flex h-full items-center justify-center gap-2 text-slate-300">
                <Loader2 className="h-4 w-4 animate-spin text-[#60cdff]" />
                <span>Starting live Chromium session...</span>
              </div>
            )}
          </div>
        ) : effectiveMode === 'reader' ? (
          <div className="h-full w-full overflow-y-auto p-6 bg-[#faf9f5] dark:bg-[#1a1a1a] text-slate-900 dark:text-slate-100">
            <div className="mx-auto max-w-2xl space-y-4">
              {readerLoading ? (
                <div className="flex items-center gap-2 py-12 justify-center text-slate-500">
                  <Loader2 className="h-4 w-4 animate-spin text-[#0067c0]" />
                  <span>Extracting readable content...</span>
                </div>
              ) : readerError ? (
                <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-4 text-rose-500">
                  {readerError}
                </div>
              ) : readerData ? (
                <>
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-black/10 dark:border-white/10 pb-3">
                    <div className="min-w-0 flex-1">
                      <h1 className="text-xl font-bold leading-snug">{readerData.title}</h1>
                      <div className="mt-1 truncate text-[11px] text-slate-500 dark:text-slate-400">
                        {readerData.url}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={summaryBusy}
                      onClick={handleSummarizePage}
                      className="flex items-center gap-1.5 rounded-md bg-[#0067c0] px-3 py-1.5 text-[11px] font-medium text-white hover:bg-[#005a9e] disabled:opacity-50 shrink-0"
                    >
                      {summaryBusy ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="h-3.5 w-3.5" />
                      )}
                      <span>{summaryBusy ? 'Summarizing...' : 'Summarize with AI'}</span>
                    </button>
                  </div>

                  {summaryText && (
                    <div className="rounded-lg border border-[#0067c0]/30 bg-[#0067c0]/8 dark:bg-[#60cdff]/10 p-4 text-xs leading-relaxed whitespace-pre-wrap">
                      <div className="mb-1.5 font-semibold text-[#0067c0] dark:text-[#60cdff]">
                        AI Page Summary
                      </div>
                      {summaryText}
                    </div>
                  )}

                  <div className="space-y-3 text-sm leading-relaxed whitespace-pre-wrap text-slate-800 dark:text-slate-200">
                    {readerData.text}
                  </div>
                </>
              ) : null}
            </div>
          </div>
        ) : (
          <iframe
            ref={iframeRef}
            key={`${activeTab.id}-${activeTab.reloadKey}-${effectiveMode}-${currentUrl}`}
            title={activeTab.title}
            src={iframeSrc}
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
            className="h-full w-full border-0 bg-white"
          />
        )}
      </div>
    </div>
  );
};
