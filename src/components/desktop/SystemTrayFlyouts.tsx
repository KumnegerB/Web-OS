import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  Battery,
  BatteryCharging,
  BatteryLow,
  ChevronLeft,
  ChevronRight,
  Clock,
  Globe,
  Moon,
  Settings,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useOS } from '../../context/OSContext';

function playVolumeChime(volume: number) {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 587.33;
    gain.gain.value = Math.max(0.01, (volume / 100) * 0.08);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.07);
    setTimeout(() => ctx.close(), 120);
  } catch {
    // Ignore audio context restrictions
  }
}

export const SystemTrayFlyouts: React.FC = () => {
  const {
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
    networkInfo,
    isNetworkAvailable,
    settings,
    updateSettings,
    openApp,
    setCommandBarOpen,
    battery,
  } = useOS();

  const [wifiDetailsOpen, setWifiDetailsOpen] = useState(false);
  const [pingResult, setPingResult] = useState<string | null>(null);
  const [pinging, setPinging] = useState(false);

  const [calMonth, setCalMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  const calendarDays = useMemo(() => {
    const year = calMonth.getFullYear();
    const month = calMonth.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: (number | null)[] = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
    return cells;
  }, [calMonth]);

  if (activeTrayFlyout === 'none') return null;

  const runPingTest = async () => {
    if (!isNetworkAvailable) {
      setPingResult('Offline (Wi-Fi disabled)');
      return;
    }
    setPinging(true);
    const start = performance.now();
    try {
      await fetch(`${window.location.origin}/?ping=${Date.now()}`, {
        cache: 'no-store',
      });
      const ms = Math.max(1, Math.round(performance.now() - start));
      setPingResult(`${ms} ms`);
    } catch {
      setPingResult('Unreachable');
    } finally {
      setPinging(false);
    }
  };

  if (activeTrayFlyout === 'quick-settings') {
    const secondaryTiles = [
      {
        label: 'Night Light',
        active: nightLight,
        icon: <Sun className="h-4 w-4" />,
        onClick: () => setNightLight((v) => !v),
      },
      {
        label: settings.theme === 'dark' ? 'Dark Mode' : 'Light Mode',
        active: settings.theme === 'dark',
        icon: <Moon className="h-4 w-4" />,
        onClick: () =>
          updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' }),
      },
      {
        label: 'AI Assistant',
        active: false,
        icon: <Sparkles className="h-4 w-4" />,
        onClick: () => {
          setActiveTrayFlyout('none');
          setCommandBarOpen(true);
        },
      },
      {
        label: 'Focus Timer',
        active: false,
        icon: <Clock className="h-4 w-4" />,
        onClick: () => openApp('clock'),
      },
      {
        label: 'All Settings',
        active: false,
        icon: <Settings className="h-4 w-4" />,
        onClick: () => openApp('settings'),
      },
    ];

    return (
      <div
        data-os-flyout="true"
        onClick={(e) => e.stopPropagation()}
        className="fixed bottom-[58px] right-3 z-50 w-80 overflow-hidden rounded-xl border border-black/12 dark:border-white/12 bg-[#f3f3f3]/94 dark:bg-[#242424]/92 backdrop-blur-2xl shadow-2xl text-slate-900 dark:text-slate-100"
      >
        {wifiDetailsOpen ? (
          <div className="p-4 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setWifiDetailsOpen(false)}
                className="flex items-center gap-1.5 rounded-md px-1.5 py-1 hover:bg-black/6 dark:hover:bg-white/10 font-semibold"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Wi-Fi & Network</span>
              </button>

              <button
                type="button"
                onClick={() => setWifiEnabled((v) => !v)}
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold transition-colors ${
                  wifiEnabled
                    ? 'bg-[#0067c0] text-white'
                    : 'bg-black/10 dark:bg-white/15 text-slate-600 dark:text-slate-300'
                }`}
              >
                {wifiEnabled ? 'On' : 'Off'}
              </button>
            </div>

            <div className="rounded-lg border border-black/8 dark:border-white/10 bg-white/80 dark:bg-[#2d2d2d]/85 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-semibold">
                  {isNetworkAvailable ? (
                    <Wifi className="h-4 w-4 text-[#0067c0] dark:text-[#60cdff]" />
                  ) : (
                    <WifiOff className="h-4 w-4 text-rose-500" />
                  )}
                  <span>Host Network</span>
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                    isNetworkAvailable
                      ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                      : 'bg-rose-500/15 text-rose-600 dark:text-rose-300'
                  }`}
                >
                  {isNetworkAvailable
                    ? 'Connected'
                    : !wifiEnabled
                      ? 'WebOS Offline'
                      : 'No Internet'}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-1 text-[10px] text-slate-500 dark:text-slate-400">
                <div>
                  <div>Type</div>
                  <div className="font-mono font-semibold text-slate-800 dark:text-slate-200 uppercase">
                    {networkInfo.effectiveType ?? 'N/A'}
                  </div>
                </div>
                <div>
                  <div>Downlink</div>
                  <div className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                    {networkInfo.downlink !== undefined ? `${networkInfo.downlink} Mbps` : 'N/A'}
                  </div>
                </div>
                <div>
                  <div>RTT</div>
                  <div className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                    {networkInfo.rtt !== undefined ? `${networkInfo.rtt} ms` : 'N/A'}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-black/8 dark:border-white/10 bg-white/70 dark:bg-[#2d2d2d]/70 px-3 py-2">
              <div className="flex items-center gap-1.5">
                <Activity className="h-3.5 w-3.5 text-[#0067c0] dark:text-[#60cdff]" />
                <span>{pingResult ? `Ping: ${pingResult}` : 'Latency check'}</span>
              </div>
              <button
                type="button"
                disabled={pinging}
                onClick={runPingTest}
                className="rounded-md bg-[#0067c0] px-2.5 py-1 text-[10px] font-medium text-white hover:bg-[#005a9e] disabled:opacity-50"
              >
                {pinging ? 'Testing...' : 'Test Ping'}
              </button>
            </div>

            <p className="text-[10px] leading-relaxed text-slate-500 dark:text-slate-400">
              Turning Wi-Fi off puts WebOS into offline mode and blocks AI API requests until re-enabled.
            </p>
          </div>
        ) : (
          <div className="p-4 space-y-4">
            {/* 3x2 Quick Toggle Tiles (Wi-Fi Split Tile + 5 Quick Tiles) */}
            <div className="grid grid-cols-3 gap-2">
              <div className="flex flex-col items-center gap-1.5 text-center">
                <div
                  className={`flex h-11 w-full overflow-hidden rounded-lg border transition-colors ${
                    isNetworkAvailable
                      ? 'bg-[#0067c0] border-[#0067c0] text-white'
                      : 'bg-white/80 dark:bg-[#323232]/85 border-black/8 dark:border-white/8'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setWifiEnabled((v) => !v)}
                    title={wifiEnabled ? 'Turn Wi-Fi off' : 'Turn Wi-Fi on'}
                    className="flex flex-1 items-center justify-center hover:bg-black/10 transition-colors"
                  >
                    {isNetworkAvailable ? (
                      <Wifi className="h-4 w-4" />
                    ) : (
                      <WifiOff className="h-4 w-4 text-rose-500" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setWifiDetailsOpen(true)}
                    title="Network details"
                    className={`flex w-6 items-center justify-center border-l hover:bg-black/10 transition-colors ${
                      isNetworkAvailable
                        ? 'border-white/25'
                        : 'border-black/10 dark:border-white/10'
                    }`}
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
                <span className="line-clamp-1 text-[10px] font-medium text-slate-700 dark:text-slate-300">
                  {isNetworkAvailable
                    ? `Wi-Fi${networkInfo.effectiveType ? ` · ${networkInfo.effectiveType.toUpperCase()}` : ''}`
                    : !wifiEnabled
                      ? 'Wi-Fi Off'
                      : 'Offline'}
                </span>
              </div>

              {secondaryTiles.map((tile) => (
                <button
                  key={tile.label}
                  type="button"
                  onClick={tile.onClick}
                  className="flex flex-col items-center gap-1.5 text-center group"
                >
                  <div
                    className={`flex h-11 w-full items-center justify-center rounded-lg border transition-colors ${
                      tile.active
                        ? 'bg-[#0067c0] border-[#0067c0] text-white'
                        : 'bg-white/80 dark:bg-[#323232]/85 border-black/8 dark:border-white/8 hover:bg-white dark:hover:bg-[#3c3c3c]'
                    }`}
                  >
                    {tile.icon}
                  </div>
                  <span className="line-clamp-1 text-[10px] font-medium text-slate-700 dark:text-slate-300">
                    {tile.label}
                  </span>
                </button>
              ))}
            </div>

            {/* Brightness Slider */}
            <div className="flex items-center gap-3 pt-1">
              <Sun className="h-4 w-4 text-slate-500 dark:text-slate-300 shrink-0" />
              <input
                type="range"
                min={35}
                max={100}
                value={brightness}
                onChange={(e) => setBrightness(Number(e.target.value))}
                aria-label="Screen brightness"
                className="flex-1 accent-[#0067c0] cursor-pointer"
              />
              <span className="w-8 text-right text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                {brightness}%
              </span>
            </div>

            {/* Volume Slider */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setIsMuted((m) => !m)}
                title={isMuted ? 'Unmute' : 'Mute'}
                className="rounded p-1 hover:bg-black/6 dark:hover:bg-white/10"
              >
                {isMuted || volume === 0 ? (
                  <VolumeX className="h-4 w-4 text-rose-500 shrink-0" />
                ) : (
                  <Volume2 className="h-4 w-4 text-slate-500 dark:text-slate-300 shrink-0" />
                )}
              </button>
              <input
                type="range"
                min={0}
                max={100}
                value={isMuted ? 0 : volume}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setIsMuted(v === 0);
                  setVolume(v);
                }}
                onMouseUp={() => {
                  if (!isMuted && volume > 0) playVolumeChime(volume);
                }}
                aria-label="System volume"
                className="flex-1 accent-[#0067c0] cursor-pointer"
              />
              <span className="w-8 text-right text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                {isMuted ? 0 : volume}%
              </span>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-black/8 dark:border-white/10 bg-black/4 dark:bg-black/20 px-4 py-2.5 text-[11px]">
          <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
            {battery ? (
              <>
                {battery.charging ? (
                  <BatteryCharging className="h-4 w-4 text-emerald-500" />
                ) : battery.level <= 20 ? (
                  <BatteryLow className="h-4 w-4 text-rose-500" />
                ) : (
                  <Battery className="h-4 w-4 text-slate-500 dark:text-slate-300" />
                )}
                <span>
                  {battery.level}% ·{' '}
                  {battery.charging
                    ? battery.level === 100
                      ? 'Plugged in'
                      : 'Charging'
                    : 'On battery'}
                </span>
              </>
            ) : (
              <>
                <Globe
                  className={`h-3.5 w-3.5 ${
                    isNetworkAvailable ? 'text-emerald-500' : 'text-rose-500'
                  }`}
                />
                <span>{isNetworkAvailable ? 'Online' : 'Offline'} · WebOS 11</span>
              </>
            )}
          </div>
          <button
            type="button"
            onClick={() => openApp('settings')}
            className="rounded p-1 hover:bg-black/8 dark:hover:bg-white/10"
            title="Open Settings"
          >
            <Settings className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    );
  }

  // Calendar Flyout
  const today = new Date();
  const isCurrentMonth =
    calMonth.getFullYear() === today.getFullYear() &&
    calMonth.getMonth() === today.getMonth();
  const monthLabel = calMonth.toLocaleDateString([], {
    month: 'long',
    year: 'numeric',
  });
  const fullDateLabel = today.toLocaleDateString([], {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div
      data-os-flyout="true"
      onClick={(e) => e.stopPropagation()}
      className="fixed bottom-[58px] right-3 z-50 w-80 overflow-hidden rounded-xl border border-black/12 dark:border-white/12 bg-[#f3f3f3]/94 dark:bg-[#242424]/92 backdrop-blur-2xl shadow-2xl text-slate-900 dark:text-slate-100"
    >
      <div className="p-4 space-y-3">
        <div className="flex items-center justify-between border-b border-black/8 dark:border-white/10 pb-2.5">
          <div>
            <div className="text-sm font-semibold">{fullDateLabel}</div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              {today.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              setCalMonth(new Date(today.getFullYear(), today.getMonth(), 1))
            }
            className="rounded-md bg-black/5 dark:bg-white/10 px-2 py-1 text-[10px] font-medium hover:bg-black/10 dark:hover:bg-white/15"
          >
            Today
          </button>
        </div>

        {/* Month Navigation */}
        <div className="flex items-center justify-between px-1">
          <span className="text-xs font-semibold">{monthLabel}</span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() =>
                setCalMonth((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1))
              }
              className="rounded p-1 hover:bg-black/6 dark:hover:bg-white/10"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() =>
                setCalMonth((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1))
              }
              className="rounded p-1 hover:bg-black/6 dark:hover:bg-white/10"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Day Headers */}
        <div className="grid grid-cols-7 text-center text-[10px] font-semibold text-slate-400">
          {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
            <div key={d} className="py-1">
              {d}
            </div>
          ))}
        </div>

        {/* Day Grid */}
        <div className="grid grid-cols-7 gap-1 text-center text-xs">
          {calendarDays.map((day, idx) => {
            if (!day) return <div key={`empty-${idx}`} />;
            const isToday = isCurrentMonth && day === today.getDate();
            return (
              <div
                key={day}
                className={`flex h-8 items-center justify-center rounded-full tabular-nums ${
                  isToday
                    ? 'bg-[#0067c0] font-semibold text-white'
                    : 'hover:bg-black/6 dark:hover:bg-white/10'
                }`}
              >
                {day}
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-black/8 dark:border-white/10 bg-black/4 dark:bg-black/20 px-4 py-2.5 text-[11px]">
        <span className="text-slate-500 dark:text-slate-400">Focus & World Clock</span>
        <button
          type="button"
          onClick={() => openApp('clock')}
          className="font-medium text-[#0067c0] dark:text-[#60cdff] hover:underline"
        >
          Open Clock
        </button>
      </div>
    </div>
  );
};
