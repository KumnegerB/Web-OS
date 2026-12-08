import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { getBaseName, vfs } from '../services/vfs';
import type {
  AppId,
  GeminiModel,
  MiniAppManifest,
  OSSettings,
  VFSNode,
  WindowProps,
  WindowState,
} from '../types/os';

const SETTINGS_STORAGE_KEY = 'webos_settings_v1';

const DEFAULT_SETTINGS: OSSettings = {
  apiKey: '',
  model: 'gemini-flash-lite-latest',
  theme: 'dark',
};

const APP_DEFAULTS: Record<
  AppId,
  { title: string; width: number; height: number; minWidth: number; minHeight: number }
> = {
  'file-explorer': {
    title: 'File Explorer',
    width: 780,
    height: 520,
    minWidth: 480,
    minHeight: 340,
  },
  'markdown-studio': {
    title: 'Markdown Studio',
    width: 840,
    height: 560,
    minWidth: 460,
    minHeight: 360,
  },
  terminal: {
    title: 'Terminal',
    width: 760,
    height: 480,
    minWidth: 460,
    minHeight: 300,
  },
  settings: {
    title: 'Settings',
    width: 780,
    height: 560,
    minWidth: 560,
    minHeight: 420,
  },
  'mini-app': {
    title: 'Mini App',
    width: 540,
    height: 480,
    minWidth: 320,
    minHeight: 260,
  },
  'code-studio': {
    title: 'Code Studio',
    width: 900,
    height: 580,
    minWidth: 540,
    minHeight: 380,
  },
  'task-manager': {
    title: 'Task Manager',
    width: 680,
    height: 480,
    minWidth: 460,
    minHeight: 340,
  },
  calculator: {
    title: 'Calculator',
    width: 340,
    height: 510,
    minWidth: 300,
    minHeight: 420,
  },
  paint: {
    title: 'Paint',
    width: 780,
    height: 540,
    minWidth: 480,
    minHeight: 360,
  },
  photos: {
    title: 'Photos',
    width: 760,
    height: 520,
    minWidth: 460,
    minHeight: 340,
  },
  clock: {
    title: 'Clock',
    width: 540,
    height: 460,
    minWidth: 400,
    minHeight: 360,
  },
  tasks: {
    title: 'Tasks',
    width: 760,
    height: 520,
    minWidth: 480,
    minHeight: 360,
  },
  minesweeper: {
    title: 'Minesweeper',
    width: 460,
    height: 530,
    minWidth: 360,
    minHeight: 420,
  },
  'game-2048': {
    title: '2048',
    width: 400,
    height: 530,
    minWidth: 340,
    minHeight: 440,
  },
  snake: {
    title: 'Snake',
    width: 450,
    height: 540,
    minWidth: 360,
    minHeight: 440,
  },
  browser: {
    title: 'Browser',
    width: 960,
    height: 620,
    minWidth: 520,
    minHeight: 380,
  },
};

const VALID_MODELS: GeminiModel[] = [
  'gemini-flash-lite-latest',
  'gemini-3.5-flash-lite',
  'gemini-4-hydrogen',
  'gemini-4-neon',
];

function loadInitialSettings(): OSSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<OSSettings> & {
      migratedFreeTierModel?: boolean;
    };
    const isValidModel =
      typeof parsed.model === 'string' &&
      VALID_MODELS.includes(parsed.model as GeminiModel);

    let model: GeminiModel = isValidModel
      ? (parsed.model as GeminiModel)
      : DEFAULT_SETTINGS.model;

    if (!parsed.migratedFreeTierModel && model === 'gemini-4-neon') {
      model = 'gemini-flash-lite-latest';
    }

    return {
      apiKey: typeof parsed.apiKey === 'string' ? parsed.apiKey : '',
      model,
      theme: parsed.theme === 'light' || parsed.theme === 'dark' ? parsed.theme : 'dark',
      customWallpaper:
        typeof parsed.customWallpaper === 'string' ? parsed.customWallpaper : undefined,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export type PowerState =
  | 'booting'
  | 'locked'
  | 'running'
  | 'restarting'
  | 'shutting-down'
  | 'off';

interface OSContextValue {
  vfsReady: boolean;
  nodes: VFSNode[];
  miniApps: MiniAppManifest[];
  windows: WindowState[];
  activeWindowId: string | null;
  settings: OSSettings;
  effectiveApiKey: string;
  hasEnvApiKey: boolean;
  updateSettings: (patch: Partial<OSSettings>) => void;
  openApp: (appId: AppId, props?: WindowProps) => void;
  openFile: (filePath: string) => void;
  closeWindow: (id: string) => void;
  focusWindow: (id: string) => void;
  minimizeWindow: (id: string) => void;
  toggleMaximizeWindow: (id: string) => void;
  updateWindowBounds: (
    id: string,
    bounds: Partial<Pick<WindowState, 'x' | 'y' | 'width' | 'height'>>,
  ) => void;
  isCommandBarOpen: boolean;
  setCommandBarOpen: React.Dispatch<React.SetStateAction<boolean>>;
  isStartMenuOpen: boolean;
  setStartMenuOpen: React.Dispatch<React.SetStateAction<boolean>>;
  isSearchOpen: boolean;
  setSearchOpen: React.Dispatch<React.SetStateAction<boolean>>;
  activeTrayFlyout: 'none' | 'quick-settings' | 'calendar';
  setActiveTrayFlyout: React.Dispatch<
    React.SetStateAction<'none' | 'quick-settings' | 'calendar'>
  >;
  brightness: number;
  setBrightness: React.Dispatch<React.SetStateAction<number>>;
  nightLight: boolean;
  setNightLight: React.Dispatch<React.SetStateAction<boolean>>;
  volume: number;
  setVolume: React.Dispatch<React.SetStateAction<number>>;
  isMuted: boolean;
  setIsMuted: React.Dispatch<React.SetStateAction<boolean>>;
  wifiEnabled: boolean;
  setWifiEnabled: React.Dispatch<React.SetStateAction<boolean>>;
  battery: { level: number; charging: boolean } | null;
  networkInfo: {
    online: boolean;
    effectiveType?: string;
    downlink?: number;
    rtt?: number;
  };
  isNetworkAvailable: boolean;
  powerState: PowerState;
  signInOS: () => void;
  lockOS: () => void;
  restartOS: () => void;
  shutdownOS: () => void;
  bootOS: () => void;
}

interface BatteryManagerLike extends EventTarget {
  charging: boolean;
  level: number;
}

interface NetworkInformationLike extends EventTarget {
  effectiveType?: string;
  downlink?: number;
  rtt?: number;
}

const OSContext = createContext<OSContextValue | null>(null);

export const OSProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [vfsReady, setVfsReady] = useState(false);
  const [nodes, setNodes] = useState<VFSNode[]>([]);
  const [miniApps, setMiniApps] = useState<MiniAppManifest[]>([]);
  const [windows, setWindows] = useState<WindowState[]>([]);
  const [activeWindowId, setActiveWindowId] = useState<string | null>(null);
  const [settings, setSettings] = useState<OSSettings>(loadInitialSettings);
  const [isCommandBarOpen, setCommandBarOpen] = useState(false);
  const [isStartMenuOpen, setStartMenuOpen] = useState(false);
  const [isSearchOpen, setSearchOpen] = useState(false);
  const [activeTrayFlyout, setActiveTrayFlyout] = useState<
    'none' | 'quick-settings' | 'calendar'
  >('none');
  const [brightness, setBrightness] = useState(100);
  const [nightLight, setNightLight] = useState(false);
  const [volume, setVolume] = useState(75);
  const [isMuted, setIsMuted] = useState(false);
  const [wifiEnabled, setWifiEnabled] = useState(true);
  const [powerState, setPowerState] = useState<PowerState>('booting');
  const [battery, setBattery] = useState<{ level: number; charging: boolean } | null>(
    null,
  );
  const [networkInfo, setNetworkInfo] = useState<{
    online: boolean;
    effectiveType?: string;
    downlink?: number;
    rtt?: number;
  }>(() => ({
    online: typeof navigator !== 'undefined' ? navigator.onLine : true,
  }));

  useEffect(() => {
    const nav = navigator as Navigator & {
      connection?: NetworkInformationLike;
    };
    const syncNetwork = () => {
      const conn = nav.connection;
      setNetworkInfo({
        online: navigator.onLine,
        effectiveType: conn?.effectiveType,
        downlink: conn?.downlink,
        rtt: conn?.rtt,
      });
    };
    syncNetwork();
    window.addEventListener('online', syncNetwork);
    window.addEventListener('offline', syncNetwork);
    nav.connection?.addEventListener('change', syncNetwork);
    return () => {
      window.removeEventListener('online', syncNetwork);
      window.removeEventListener('offline', syncNetwork);
      nav.connection?.removeEventListener('change', syncNetwork);
    };
  }, []);

  // Windows 11 Boot -> Lock -> Sign In / Restart / Shutdown lifecycle
  useEffect(() => {
    if (powerState === 'booting' && vfsReady) {
      const id = window.setTimeout(() => setPowerState('locked'), 1600);
      return () => window.clearTimeout(id);
    }
    if (powerState === 'restarting') {
      const id = window.setTimeout(() => {
        setWindows([]);
        setActiveWindowId(null);
        setPowerState('booting');
      }, 1500);
      return () => window.clearTimeout(id);
    }
    if (powerState === 'shutting-down') {
      const id = window.setTimeout(() => {
        try {
          window.open('', '_self');
          window.close();
        } catch {
          // Ignore if browser blocks script-closing user-opened tabs
        }
        setPowerState('off');
      }, 1900);
      return () => window.clearTimeout(id);
    }
  }, [powerState, vfsReady]);

  const signInOS = useCallback(() => {
    setPowerState('running');
  }, []);

  const lockOS = useCallback(() => {
    setStartMenuOpen(false);
    setSearchOpen(false);
    setActiveTrayFlyout('none');
    setCommandBarOpen(false);
    setPowerState('locked');
  }, []);

  const restartOS = useCallback(() => {
    setStartMenuOpen(false);
    setSearchOpen(false);
    setActiveTrayFlyout('none');
    setCommandBarOpen(false);
    setPowerState('restarting');
  }, []);

  const shutdownOS = useCallback(() => {
    setStartMenuOpen(false);
    setSearchOpen(false);
    setActiveTrayFlyout('none');
    setCommandBarOpen(false);
    setPowerState('shutting-down');
  }, []);

  const bootOS = useCallback(() => {
    setWindows([]);
    setActiveWindowId(null);
    setPowerState('booting');
  }, []);

  const isNetworkAvailable = wifiEnabled && networkInfo.online;

  useEffect(() => {
    let manager: BatteryManagerLike | null = null;
    const syncBattery = () => {
      if (!manager) return;
      setBattery({
        level: Math.round(manager.level * 100),
        charging: manager.charging,
      });
    };

    const nav = navigator as Navigator & {
      getBattery?: () => Promise<BatteryManagerLike>;
    };
    if (typeof nav.getBattery === 'function') {
      nav
        .getBattery()
        .then((bm) => {
          manager = bm;
          syncBattery();
          bm.addEventListener('levelchange', syncBattery);
          bm.addEventListener('chargingchange', syncBattery);
        })
        .catch(() => {
          // Ignore if blocked by browser privacy policy
        });
    }

    return () => {
      if (manager) {
        manager.removeEventListener('levelchange', syncBattery);
        manager.removeEventListener('chargingchange', syncBattery);
      }
    };
  }, []);

  const zCounterRef = useRef(10);
  const cascadeRef = useRef(0);

  const envApiKey = ((import.meta.env.VITE_GEMINI_API_KEY as string | undefined) ?? '').trim();
  const hasEnvApiKey = envApiKey.length > 0;
  const effectiveApiKey = settings.apiKey.trim() || envApiKey;

  useEffect(() => {
    const sync = () => {
      setNodes(vfs.getAllNodes());
      setMiniApps(vfs.getMiniApps());
    };

    const unsubscribe = vfs.subscribe(sync);
    vfs.init().then(() => {
      sync();
      setVfsReady(true);
    });

    return unsubscribe;
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        SETTINGS_STORAGE_KEY,
        JSON.stringify({ ...settings, migratedFreeTierModel: true }),
      );
    } catch {
      // Ignore storage quota errors
    }
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [settings]);

  const updateSettings = useCallback((patch: Partial<OSSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const focusWindow = useCallback((id: string) => {
    zCounterRef.current += 1;
    const nextZ = zCounterRef.current;
    setWindows((prev) =>
      prev.map((w) => (w.id === id ? { ...w, zIndex: nextZ, isMinimized: false } : w)),
    );
    setActiveWindowId(id);
  }, []);

  const openApp = useCallback((appId: AppId, props?: WindowProps) => {
    setStartMenuOpen(false);
    setSearchOpen(false);
    setActiveTrayFlyout('none');
    zCounterRef.current += 1;
    const nextZ = zCounterRef.current;

    setWindows((prev) => {
      // Singleton windows
      if (
        appId === 'settings' ||
        appId === 'task-manager' ||
        appId === 'clock' ||
        appId === 'tasks'
      ) {
        const existing = prev.find((w) => w.appId === appId);
        if (existing) {
          setActiveWindowId(existing.id);
          return prev.map((w) =>
            w.id === existing.id ? { ...w, zIndex: nextZ, isMinimized: false } : w,
          );
        }
      }

      // Reuse existing Markdown Studio if opening the exact same filePath
      if (appId === 'markdown-studio' && props?.filePath) {
        const existing = prev.find(
          (w) => w.appId === 'markdown-studio' && w.props?.filePath === props.filePath,
        );
        if (existing) {
          setActiveWindowId(existing.id);
          return prev.map((w) =>
            w.id === existing.id ? { ...w, zIndex: nextZ, isMinimized: false } : w,
          );
        }
      }

      // Reuse existing Mini App window for the same miniAppPath
      if (appId === 'mini-app' && props?.miniAppPath) {
        const existing = prev.find(
          (w) => w.appId === 'mini-app' && w.props?.miniAppPath === props.miniAppPath,
        );
        if (existing) {
          setActiveWindowId(existing.id);
          return prev.map((w) =>
            w.id === existing.id ? { ...w, zIndex: nextZ, isMinimized: false } : w,
          );
        }
      }

      const defaults = APP_DEFAULTS[appId];
      const isMobile = window.innerWidth < 640;
      const step = (cascadeRef.current % 7) * 28;
      cascadeRef.current += 1;

      const maxW = Math.max(280, window.innerWidth - (isMobile ? 0 : 40));
      const maxH = Math.max(260, window.innerHeight - (isMobile ? 48 : 90));
      const width = isMobile ? window.innerWidth : Math.min(defaults.width, maxW);
      const height = isMobile
        ? window.innerHeight - 48
        : Math.min(defaults.height, maxH);
      const x = isMobile
        ? 0
        : Math.max(16, Math.min(96 + step, window.innerWidth - width - 16));
      const y = isMobile
        ? 0
        : Math.max(16, Math.min(48 + step, window.innerHeight - height - 64));

      let title = defaults.title;
      if (appId === 'markdown-studio' && props?.filePath) {
        title = `${getBaseName(props.filePath)} — Markdown Studio`;
      } else if (appId === 'code-studio' && props?.filePath) {
        title = `${getBaseName(props.filePath)} — Code Studio`;
      } else if (appId === 'photos' && props?.filePath) {
        title = `${getBaseName(props.filePath)} — Photos`;
      } else if (appId === 'mini-app' && props?.miniAppPath) {
        const app = vfs.getMiniApps().find((m) => m.filePath === props.miniAppPath);
        title = app ? app.name : getBaseName(props.miniAppPath);
      }

      const id = `win-${appId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const nextWindow: WindowState = {
        id,
        appId,
        title,
        x,
        y,
        width,
        height,
        minWidth: defaults.minWidth,
        minHeight: defaults.minHeight,
        zIndex: nextZ,
        isMinimized: false,
        isMaximized: false,
        props,
      };

      setActiveWindowId(id);
      return [...prev, nextWindow];
    });
  }, []);

  const openFile = useCallback(
    (filePath: string) => {
      const node = vfs.stat(filePath);
      if (!node) return;
      const lower = node.name.toLowerCase();
      if (node.type === 'folder') {
        openApp('file-explorer', { initialPath: node.path });
      } else if (lower.endsWith('.app')) {
        openApp('mini-app', { miniAppPath: node.path });
      } else if (
        lower.endsWith('.png') ||
        lower.endsWith('.jpg') ||
        lower.endsWith('.jpeg') ||
        lower.endsWith('.webp') ||
        lower.endsWith('.gif')
      ) {
        openApp('photos', { filePath: node.path });
      } else if (
        lower.endsWith('.html') ||
        lower.endsWith('.css') ||
        lower.endsWith('.js') ||
        lower.endsWith('.ts') ||
        lower.endsWith('.tsx') ||
        lower.endsWith('.jsx') ||
        lower.endsWith('.json')
      ) {
        openApp('code-studio', { filePath: node.path });
      } else {
        openApp('markdown-studio', { filePath: node.path });
      }
    },
    [openApp],
  );

  const closeWindow = useCallback((id: string) => {
    setWindows((prev) => {
      const remaining = prev.filter((w) => w.id !== id);
      setActiveWindowId((curr) => {
        if (curr !== id) return curr;
        const visible = remaining.filter((w) => !w.isMinimized);
        if (visible.length === 0) return null;
        return visible.reduce((top, w) => (w.zIndex > top.zIndex ? w : top)).id;
      });
      return remaining;
    });
  }, []);

  const minimizeWindow = useCallback((id: string) => {
    setWindows((prev) =>
      prev.map((w) => (w.id === id ? { ...w, isMinimized: true } : w)),
    );
    setActiveWindowId((curr) => (curr === id ? null : curr));
  }, []);

  const toggleMaximizeWindow = useCallback((id: string) => {
    zCounterRef.current += 1;
    const nextZ = zCounterRef.current;
    setWindows((prev) =>
      prev.map((w) =>
        w.id === id ? { ...w, isMaximized: !w.isMaximized, zIndex: nextZ } : w,
      ),
    );
    setActiveWindowId(id);
  }, []);

  const updateWindowBounds = useCallback(
    (id: string, bounds: Partial<Pick<WindowState, 'x' | 'y' | 'width' | 'height'>>) => {
      setWindows((prev) => prev.map((w) => (w.id === id ? { ...w, ...bounds } : w)));
    },
    [],
  );

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandBarOpen((prev) => !prev);
        setStartMenuOpen(false);
        setSearchOpen(false);
        setActiveTrayFlyout('none');
      } else if (e.key === 'Escape') {
        setCommandBarOpen(false);
        setStartMenuOpen(false);
        setSearchOpen(false);
        setActiveTrayFlyout('none');
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    const handleGlobalPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (
        target.closest('[data-os-flyout="true"]') ||
        target.closest('[data-os-flyout-trigger="true"]')
      ) {
        return;
      }
      setStartMenuOpen(false);
      setSearchOpen(false);
      setActiveTrayFlyout('none');
    };

    const handleWindowBlur = () => {
      setStartMenuOpen(false);
      setSearchOpen(false);
      setActiveTrayFlyout('none');
    };

    document.addEventListener('pointerdown', handleGlobalPointerDown, true);
    window.addEventListener('blur', handleWindowBlur);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('pointerdown', handleGlobalPointerDown, true);
      window.removeEventListener('blur', handleWindowBlur);
    };
  }, []);

  const value = useMemo<OSContextValue>(
    () => ({
      vfsReady,
      nodes,
      miniApps,
      windows,
      activeWindowId,
      settings,
      effectiveApiKey,
      hasEnvApiKey,
      updateSettings,
      openApp,
      openFile,
      closeWindow,
      focusWindow,
      minimizeWindow,
      toggleMaximizeWindow,
      updateWindowBounds,
      isCommandBarOpen,
      setCommandBarOpen,
      isStartMenuOpen,
      setStartMenuOpen,
      isSearchOpen,
      setSearchOpen,
      activeTrayFlyout,
      setActiveTrayFlyout,
      brightness,
      setBrightness,
      nightLight,
      setNightLight,
      volume,
      setVolume,
      isMuted,
      setIsMuted,
      wifiEnabled,
      setWifiEnabled,
      battery,
      networkInfo,
      isNetworkAvailable,
      powerState,
      signInOS,
      lockOS,
      restartOS,
      shutdownOS,
      bootOS,
    }),
    [
      vfsReady,
      nodes,
      miniApps,
      windows,
      activeWindowId,
      settings,
      effectiveApiKey,
      hasEnvApiKey,
      updateSettings,
      openApp,
      openFile,
      closeWindow,
      focusWindow,
      minimizeWindow,
      toggleMaximizeWindow,
      updateWindowBounds,
      isCommandBarOpen,
      isStartMenuOpen,
      isSearchOpen,
      activeTrayFlyout,
      brightness,
      nightLight,
      volume,
      isMuted,
      wifiEnabled,
      battery,
      networkInfo,
      isNetworkAvailable,
      powerState,
      signInOS,
      lockOS,
      restartOS,
      shutdownOS,
      bootOS,
    ],
  );

  return <OSContext.Provider value={value}>{children}</OSContext.Provider>;
};

export function useOS(): OSContextValue {
  const ctx = useContext(OSContext);
  if (!ctx) throw new Error('useOS must be used inside OSProvider');
  return ctx;
}
