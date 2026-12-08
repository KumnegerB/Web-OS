import React, { useEffect, useState } from 'react';
import { Power, User } from 'lucide-react';
import { useOS } from '../../context/OSContext';

const Win11Spinner: React.FC<{ size?: number }> = ({ size = 36 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 44 44"
    fill="none"
    aria-hidden="true"
  >
    <circle
      cx="22"
      cy="22"
      r="18"
      stroke="currentColor"
      strokeWidth="3.2"
      strokeLinecap="round"
      className="win11-spinner-circle text-white"
    />
  </svg>
);

const Win11BootLogo: React.FC = () => (
  <svg viewBox="0 0 88 88" className="h-20 w-20" aria-hidden="true">
    <defs>
      <linearGradient id="win11BootGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#60CDFF" />
        <stop offset="100%" stopColor="#0067C0" />
      </linearGradient>
    </defs>
    <rect x="4" y="4" width="38" height="38" rx="3" fill="url(#win11BootGrad)" />
    <rect x="46" y="4" width="38" height="38" rx="3" fill="url(#win11BootGrad)" />
    <rect x="4" y="46" width="38" height="38" rx="3" fill="url(#win11BootGrad)" />
    <rect x="46" y="46" width="38" height="38" rx="3" fill="url(#win11BootGrad)" />
  </svg>
);

export const PowerScreens: React.FC = () => {
  const { powerState, signInOS, bootOS, settings } = useOS();
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    if (powerState !== 'locked') return;
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, [powerState]);

  useEffect(() => {
    if (powerState !== 'locked') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        signInOS();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [powerState, signInOS]);

  if (powerState === 'running') return null;

  if (powerState === 'booting') {
    return (
      <div className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-black text-white select-none">
        <div className="flex flex-col items-center gap-14">
          <Win11BootLogo />
          <Win11Spinner size={38} />
        </div>
      </div>
    );
  }

  if (powerState === 'restarting' || powerState === 'shutting-down') {
    return (
      <div className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-[#061124]/95 backdrop-blur-2xl text-white select-none">
        <div className="flex flex-col items-center gap-5">
          <Win11Spinner size={42} />
          <div className="text-lg font-light tracking-wide">
            {powerState === 'restarting' ? 'Restarting...' : 'Shutting down...'}
          </div>
        </div>
      </div>
    );
  }

  if (powerState === 'off') {
    return (
      <div className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-black text-slate-300 select-none p-6 text-center">
        <div className="space-y-4">
          <button
            type="button"
            onClick={bootOS}
            className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white hover:bg-[#0067c0] hover:border-[#0067c0] transition-all cursor-pointer shadow-lg"
            title="Power On WebOS"
          >
            <Power className="h-7 w-7" />
          </button>
          <div className="text-sm font-medium text-white">WebOS is shut down</div>
          <p className="max-w-xs text-[11px] text-slate-400">
            Your browser prevented closing this tab automatically. You can close this tab safely, or click the power button to boot back up.
          </p>
        </div>
      </div>
    );
  }

  // Lock / Sign-In Screen
  const wallpaperSrc =
    settings.customWallpaper ||
    (settings.theme === 'dark' ? '/wallpaper-dark.jpg' : '/wallpaper.jpg');

  const timeStr = now.toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });
  const dateStr = now.toLocaleDateString([], {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div
      onClick={signInOS}
      className="fixed inset-0 z-[9999] flex flex-col items-center justify-between py-14 px-6 text-white select-none cursor-pointer overflow-hidden"
    >
      <img
        src={wallpaperSrc}
        alt=""
        draggable={false}
        className="pointer-events-none absolute inset-0 h-full w-full object-cover scale-105 blur-md"
      />
      <div className="pointer-events-none absolute inset-0 bg-black/35" />

      {/* Top Clock & Date */}
      <div className="relative z-10 flex flex-col items-center text-center drop-shadow-lg">
        <div className="text-6xl sm:text-7xl font-semibold tracking-tight tabular-nums">
          {timeStr}
        </div>
        <div className="mt-2 text-base sm:text-lg font-medium text-white/90">
          {dateStr}
        </div>
      </div>

      {/* Bottom Sign-In Card */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative z-10 flex flex-col items-center gap-3.5"
      >
        <div className="flex h-24 w-24 items-center justify-center rounded-full bg-[#0067c0]/90 border-2 border-white/30 shadow-2xl">
          <User className="h-11 w-11 text-white" />
        </div>
        <div className="text-xl font-semibold drop-shadow">WebOS User</div>
        <button
          type="button"
          onClick={signInOS}
          className="rounded-md bg-white/20 hover:bg-white/30 backdrop-blur-md border border-white/25 px-8 py-2 text-xs font-semibold text-white shadow-lg transition-all cursor-pointer"
        >
          Sign in
        </button>
        <div className="text-[11px] text-white/70">
          Click Sign in or press Enter
        </div>
      </div>
    </div>
  );
};
