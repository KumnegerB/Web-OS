import React, { useEffect, useState } from 'react';
import { Flag, Globe, Pause, Play, RotateCcw, Timer } from 'lucide-react';

type ClockTab = 'focus' | 'stopwatch' | 'world';
type FocusPreset = 'focus' | 'short' | 'long';

const PRESET_SECONDS: Record<FocusPreset, number> = {
  focus: 25 * 60,
  short: 5 * 60,
  long: 15 * 60,
};

const WORLD_CITIES = [
  { name: 'Local Time', tz: undefined },
  { name: 'New York', tz: 'America/New_York' },
  { name: 'London', tz: 'Europe/London' },
  { name: 'Tokyo', tz: 'Asia/Tokyo' },
  { name: 'Sydney', tz: 'Australia/Sydney' },
];

export const ClockApp: React.FC = () => {
  const [tab, setTab] = useState<ClockTab>('focus');

  // Focus Timer
  const [preset, setPreset] = useState<FocusPreset>('focus');
  const [secondsLeft, setSecondsLeft] = useState(PRESET_SECONDS.focus);
  const [focusRunning, setFocusRunning] = useState(false);

  // Stopwatch
  const [swMs, setSwMs] = useState(0);
  const [swRunning, setSwRunning] = useState(false);
  const [laps, setLaps] = useState<number[]>([]);

  // World Clock
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    if (!focusRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setFocusRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [focusRunning]);

  useEffect(() => {
    if (!swRunning) return;
    const start = Date.now() - swMs;
    const id = window.setInterval(() => {
      setSwMs(Date.now() - start);
    }, 45);
    return () => window.clearInterval(id);
  }, [swRunning]);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const selectPreset = (next: FocusPreset) => {
    setFocusRunning(false);
    setPreset(next);
    setSecondsLeft(PRESET_SECONDS[next]);
  };

  const total = PRESET_SECONDS[preset];
  const progress = total > 0 ? secondsLeft / total : 0;
  const radius = 68;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  const formatSw = (ms: number) => {
    const m = String(Math.floor(ms / 60000)).padStart(2, '0');
    const s = String(Math.floor((ms % 60000) / 1000)).padStart(2, '0');
    const cs = String(Math.floor((ms % 1000) / 10)).padStart(2, '0');
    return `${m}:${s}.${cs}`;
  };

  return (
    <div className="flex h-full w-full flex-col sm:flex-row text-xs">
      {/* Sidebar */}
      <aside className="w-full sm:w-36 shrink-0 border-b sm:border-b-0 sm:border-r border-black/8 dark:border-white/10 bg-[#f3f3f3]/75 dark:bg-[#1b1b1b]/75 p-2 flex flex-row sm:flex-col gap-1 sm:space-y-1 overflow-x-auto">
        {[
          { id: 'focus' as const, label: 'Focus', icon: <Timer className="h-4 w-4" /> },
          { id: 'stopwatch' as const, label: 'Stopwatch', icon: <Flag className="h-4 w-4" /> },
          { id: 'world' as const, label: 'World Clock', icon: <Globe className="h-4 w-4" /> },
        ].map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`relative flex shrink-0 sm:w-full items-center gap-2 rounded-md px-2.5 py-2 text-left font-medium transition-colors ${
                active
                  ? 'bg-black/6 dark:bg-white/10 text-slate-900 dark:text-white'
                  : 'hover:bg-black/4 dark:hover:bg-white/5 text-slate-600 dark:text-slate-300'
              }`}
            >
              {active && (
                <span className="hidden sm:block absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-full bg-[#0067c0] dark:bg-[#60cdff]" />
              )}
              <span className={active ? 'text-[#0067c0] dark:text-[#60cdff]' : ''}>
                {item.icon}
              </span>
              <span>{item.label}</span>
            </button>
          );
        })}
      </aside>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto p-5 flex flex-col items-center justify-center">
        {tab === 'focus' && (
          <div className="flex flex-col items-center space-y-5">
            <div className="flex rounded-lg border border-black/10 dark:border-white/12 overflow-hidden">
              {(
                [
                  { id: 'focus', label: 'Focus (25m)' },
                  { id: 'short', label: 'Short Break (5m)' },
                  { id: 'long', label: 'Long Break (15m)' },
                ] as const
              ).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => selectPreset(p.id)}
                  className={`px-3 py-1.5 text-[11px] font-medium ${
                    preset === p.id
                      ? 'bg-[#0067c0] text-white'
                      : 'hover:bg-black/5 dark:hover:bg-white/10'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="relative flex items-center justify-center">
              <svg width="164" height="164" className="-rotate-90">
                <circle
                  cx="82"
                  cy="82"
                  r={radius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="8"
                  className="text-black/8 dark:text-white/10"
                />
                <circle
                  cx="82"
                  cy="82"
                  r={radius}
                  fill="none"
                  stroke="#0078d4"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                  className="transition-all duration-300"
                />
              </svg>
              <div className="absolute text-3xl font-semibold tabular-nums">
                {mins}:{secs}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setFocusRunning((r) => !r)}
                className="flex items-center gap-1.5 rounded-lg bg-[#0067c0] px-4 py-2 font-medium text-white hover:bg-[#005a9e]"
              >
                {focusRunning ? (
                  <>
                    <Pause className="h-4 w-4" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4" />
                    <span>Start</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => selectPreset(preset)}
                className="rounded-lg border border-black/10 dark:border-white/15 p-2 hover:bg-black/5 dark:hover:bg-white/10"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {tab === 'stopwatch' && (
          <div className="w-full max-w-xs flex flex-col items-center space-y-4">
            <div className="text-4xl font-semibold tabular-nums">{formatSw(swMs)}</div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSwRunning((r) => !r)}
                className="flex items-center gap-1.5 rounded-lg bg-[#0067c0] px-4 py-2 font-medium text-white hover:bg-[#005a9e]"
              >
                {swRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                <span>{swRunning ? 'Pause' : 'Start'}</span>
              </button>
              <button
                type="button"
                disabled={!swRunning}
                onClick={() => setLaps((prev) => [swMs, ...prev])}
                className="rounded-lg border border-black/10 dark:border-white/15 px-3 py-2 font-medium disabled:opacity-40 hover:bg-black/5 dark:hover:bg-white/10"
              >
                Lap
              </button>
              <button
                type="button"
                onClick={() => {
                  setSwRunning(false);
                  setSwMs(0);
                  setLaps([]);
                }}
                className="rounded-lg border border-black/10 dark:border-white/15 p-2 hover:bg-black/5 dark:hover:bg-white/10"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>

            {laps.length > 0 && (
              <div className="w-full max-h-36 overflow-y-auto rounded-lg border border-black/8 dark:border-white/10 bg-white/70 dark:bg-[#2b2b2b]/70 divide-y divide-black/6 dark:divide-white/8">
                {laps.map((lap, idx) => (
                  <div key={idx} className="flex justify-between px-3 py-1.5 font-mono">
                    <span className="text-slate-400">Lap {laps.length - idx}</span>
                    <span>{formatSw(lap)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'world' && (
          <div className="w-full space-y-2">
            {WORLD_CITIES.map((city) => {
              const t = now.toLocaleTimeString([], {
                timeZone: city.tz,
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
              });
              const d = now.toLocaleDateString([], {
                timeZone: city.tz,
                weekday: 'short',
                month: 'short',
                day: 'numeric',
              });
              return (
                <div
                  key={city.name}
                  className="flex items-center justify-between rounded-lg border border-black/8 dark:border-white/10 bg-white/80 dark:bg-[#2b2b2b]/80 px-4 py-2.5"
                >
                  <div>
                    <div className="font-semibold">{city.name}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">{d}</div>
                  </div>
                  <div className="text-lg font-semibold tabular-nums">{t}</div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
