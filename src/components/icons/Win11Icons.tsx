import React from 'react';
import type { AppId } from '../../types/os';

interface IconProps {
  className?: string;
}

export const Win11FolderIcon: React.FC<IconProps> = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M2 5.5C2 4.39543 2.89543 3.5 4 3.5H8.58579C9.11622 3.5 9.62493 3.71071 10 4.08579L11.4142 5.5H20C21.1046 5.5 22 6.39543 22 7.5V9H2V5.5Z"
      fill="#E5A00D"
    />
    <rect x="2" y="7.5" width="20" height="13" rx="2" fill="#FFCA28" />
    <path
      d="M2 9.5C2 8.39543 2.89543 7.5 4 7.5H20C21.1046 7.5 22 8.39543 22 9.5V10.5H2V9.5Z"
      fill="#FFE082"
      fillOpacity="0.65"
    />
  </svg>
);

export const Win11ExplorerIcon: React.FC<IconProps> = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M2 5.5C2 4.39543 2.89543 3.5 4 3.5H8.58579C9.11622 3.5 9.62493 3.71071 10 4.08579L11.4142 5.5H20C21.1046 5.5 22 6.39543 22 7.5V9H2V5.5Z"
      fill="#D98A00"
    />
    <rect x="2" y="7.5" width="20" height="13" rx="2" fill="#FFC83D" />
    <rect x="2" y="13.5" width="20" height="3.5" fill="#F5B301" fillOpacity="0.45" />
    {/* Windows 11 Explorer blue stand clasp */}
    <path
      d="M7 15.5C7 14.9477 7.44772 14.5 8 14.5H16C16.5523 14.5 17 14.9477 17 15.5V20.5H7V15.5Z"
      fill="#0078D4"
    />
    <rect x="8.5" y="15.8" width="7" height="1.2" rx="0.6" fill="#60CDFF" />
  </svg>
);

export const Win11DocumentIcon: React.FC<IconProps> = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M5 2.5C4.17157 2.5 3.5 3.17157 3.5 4V20C3.5 20.8284 4.17157 21.5 5 21.5H19C19.8284 21.5 20.5 20.8284 20.5 20V8L15 2.5H5Z"
      fill="#E8F3FC"
    />
    <path d="M15 2.5V6.5C15 7.32843 15.6716 8 16.5 8H20.5L15 2.5Z" fill="#7CC4FA" />
    <rect x="6.5" y="10.5" width="11" height="1.8" rx="0.9" fill="#0078D4" />
    <rect x="6.5" y="14" width="11" height="1.8" rx="0.9" fill="#2B88D8" />
    <rect x="6.5" y="17.5" width="7.5" height="1.8" rx="0.9" fill="#50A0E8" />
  </svg>
);

export const Win11TerminalIcon: React.FC<IconProps> = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <rect x="2" y="3.5" width="20" height="17" rx="2.5" fill="#1F242B" />
    <path
      d="M2 6C2 4.61929 3.11929 3.5 4.5 3.5H19.5C20.8807 3.5 22 4.61929 22 6V8H2V6Z"
      fill="#3B424C"
    />
    <rect x="4.5" y="5.1" width="3" height="1.3" rx="0.65" fill="#60CDFF" />
    <path
      d="M6.2 11.2L9.8 14L6.2 16.8"
      stroke="#FFFFFF"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <rect x="11.5" y="15.8" width="5.5" height="1.9" rx="0.95" fill="#60CDFF" />
  </svg>
);

export const Win11SettingsIcon: React.FC<IconProps> = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M10.3 2.3C10.5 1.8 11 1.5 11.5 1.5H12.5C13 1.5 13.5 1.8 13.7 2.3L14.2 3.9C14.7 4.1 15.2 4.3 15.6 4.6L17.2 4C17.7 3.8 18.2 3.9 18.6 4.3L19.3 5C19.7 5.4 19.8 5.9 19.6 6.4L19 8C19.3 8.4 19.5 8.9 19.7 9.4L21.3 9.9C21.8 10.1 22.1 10.6 22.1 11.1V12.1C22.1 12.6 21.8 13.1 21.3 13.3L19.7 13.8C19.5 14.3 19.3 14.8 19 15.2L19.6 16.8C19.8 17.3 19.7 17.8 19.3 18.2L18.6 18.9C18.2 19.3 17.7 19.4 17.2 19.2L15.6 18.6C15.2 18.9 14.7 19.1 14.2 19.3L13.7 20.9C13.5 21.4 13 21.7 12.5 21.7H11.5C11 21.7 10.5 21.4 10.3 20.9L9.8 19.3C9.3 19.1 8.8 18.9 8.4 18.6L6.8 19.2C6.3 19.4 5.8 19.3 5.4 18.9L4.7 18.2C4.3 17.8 4.2 17.3 4.4 16.8L5 15.2C4.7 14.8 4.5 14.3 4.3 13.8L2.7 13.3C2.2 13.1 1.9 12.6 1.9 12.1V11.1C1.9 10.6 2.2 10.1 2.7 9.9L4.3 9.4C4.5 8.9 4.7 8.4 5 8L4.4 6.4C4.2 5.9 4.3 5.4 4.7 5L5.4 4.3C5.8 3.9 6.3 3.8 6.8 4L8.4 4.6C8.8 4.3 9.3 4.1 9.8 3.9L10.3 2.3Z"
      fill="#76879B"
    />
    <circle cx="12" cy="11.6" r="4.2" fill="#DCE5F0" />
    <circle cx="12" cy="11.6" r="2.1" fill="#0078D4" />
  </svg>
);

export const Win11MiniAppIcon: React.FC<IconProps> = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="miniAppGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#A855F7" />
        <stop offset="100%" stopColor="#EC4899" />
      </linearGradient>
    </defs>
    <rect x="2.5" y="2.5" width="19" height="19" rx="5" fill="url(#miniAppGrad)" />
    <path
      d="M12 6L13.5 10.5L18 12L13.5 13.5L12 18L10.5 13.5L6 12L10.5 10.5L12 6Z"
      fill="#FFFFFF"
    />
  </svg>
);

export const Win11AIIcon: React.FC<IconProps> = ({ className = 'h-6 w-6' }) => (
  <img
    src="/ai-logo.png"
    alt="WebOS AI"
    draggable={false}
    className={`${className} object-contain select-none`}
  />
);

export const Win11CodeIcon: React.FC<IconProps> = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <rect x="2" y="2.5" width="20" height="19" rx="4" fill="#0F2942" />
    <path
      d="M16.5 5.2L19.5 6.6V17.4L16.5 18.8L8.2 12L16.5 5.2Z"
      fill="#007ACC"
    />
    <path
      d="M5.2 8.2L16.5 18.8L19.5 17.4L6.8 6.8L5.2 8.2Z"
      fill="#29A8FF"
    />
    <path
      d="M5.2 15.8L16.5 5.2L19.5 6.6L6.8 17.2L5.2 15.8Z"
      fill="#60CDFF"
    />
  </svg>
);

export const Win11TaskManagerIcon: React.FC<IconProps> = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <rect x="2" y="3.5" width="20" height="15" rx="2.5" fill="#1D2633" />
    <rect x="3.5" y="5" width="17" height="11.5" rx="1.2" fill="#0D1724" />
    <path
      d="M4.5 12H7.5L9.5 7.5L12 14.5L14.2 9.5L16.2 12H19.5"
      stroke="#38BDF8"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <rect x="9" y="19" width="6" height="1.8" rx="0.9" fill="#64748B" />
  </svg>
);

export const Win11CalculatorIcon: React.FC<IconProps> = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <rect x="4" y="2" width="16" height="20" rx="3" fill="#324254" />
    <rect x="6.5" y="4.5" width="11" height="4" rx="1" fill="#A9D6F5" />
    <rect x="6.5" y="10.5" width="2.8" height="2.4" rx="0.6" fill="#D2DCE6" />
    <rect x="10.6" y="10.5" width="2.8" height="2.4" rx="0.6" fill="#D2DCE6" />
    <rect x="14.7" y="10.5" width="2.8" height="2.4" rx="0.6" fill="#D2DCE6" />
    <rect x="6.5" y="14" width="2.8" height="2.4" rx="0.6" fill="#D2DCE6" />
    <rect x="10.6" y="14" width="2.8" height="2.4" rx="0.6" fill="#D2DCE6" />
    <rect x="6.5" y="17.5" width="2.8" height="2.4" rx="0.6" fill="#D2DCE6" />
    <rect x="10.6" y="17.5" width="2.8" height="2.4" rx="0.6" fill="#D2DCE6" />
    <rect x="14.7" y="14" width="2.8" height="5.9" rx="0.8" fill="#0078D4" />
  </svg>
);

export const Win11PaintIcon: React.FC<IconProps> = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M12 2.5C6.75 2.5 2.5 6.5 2.5 11.5C2.5 16.5 6.75 20.5 12 20.5C13.6 20.5 14.8 19.3 14.5 17.8C14.3 16.9 15 16 15.9 16H17.8C19.9 16 21.5 14.3 21.5 12.2C21.5 6.9 17.25 2.5 12 2.5Z"
      fill="#F3D9B1"
    />
    <circle cx="7.5" cy="9.5" r="1.7" fill="#EF4444" />
    <circle cx="11.5" cy="6.8" r="1.7" fill="#F59E0B" />
    <circle cx="16.2" cy="8.5" r="1.7" fill="#10B981" />
    <circle cx="7.8" cy="14" r="1.7" fill="#3B82F6" />
    <circle cx="17.2" cy="12.5" r="1.5" fill="#8B5CF6" />
  </svg>
);

export const Win11PhotosIcon: React.FC<IconProps> = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <rect x="2.5" y="3.5" width="19" height="17" rx="3" fill="#38BDF8" />
    <circle cx="16.5" cy="8.2" r="2.2" fill="#FDE047" />
    <path d="M2.5 16.5L8.2 10.5L13.2 15.8L16.2 12.8L21.5 18V17.5C21.5 19.1569 20.1569 20.5 18.5 20.5H5.5C3.84315 20.5 2.5 19.1569 2.5 17.5V16.5Z" fill="#0284C7" />
    <path d="M2.5 17.2L8.2 11.4L14.5 18.5L2.5 18.5V17.2Z" fill="#0369A1" />
  </svg>
);

export const Win11ClockIcon: React.FC<IconProps> = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="9.5" fill="#0078D4" />
    <circle cx="12" cy="12" r="7.2" fill="#E8F4FD" />
    <path
      d="M12 7.2V12L15.4 14"
      stroke="#005A9E"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="12" cy="12" r="1.2" fill="#005A9E" />
  </svg>
);

export const Win11TasksIcon: React.FC<IconProps> = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <rect x="3" y="3" width="18" height="18" rx="4" fill="#0078D4" />
    <path
      d="M7.5 12.2L10.5 15.2L16.8 8.8"
      stroke="#FFFFFF"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const Win11MinesweeperIcon: React.FC<IconProps> = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <rect x="2.5" y="2.5" width="19" height="19" rx="4" fill="#334155" />
    <path
      d="M12 5.2V18.8M5.2 12H18.8M7.2 7.2L16.8 16.8M16.8 7.2L7.2 16.8"
      stroke="#94A3B8"
      strokeWidth="2"
      strokeLinecap="round"
    />
    <circle cx="12" cy="12" r="4.8" fill="#0F172A" />
    <circle cx="10.4" cy="10.4" r="1.4" fill="#EF4444" />
  </svg>
);

export const Win11Game2048Icon: React.FC<IconProps> = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <rect x="2.5" y="2.5" width="19" height="19" rx="4.5" fill="#F59E0B" />
    <text
      x="12"
      y="14.5"
      textAnchor="middle"
      fill="#FFFFFF"
      fontSize="7.2"
      fontWeight="700"
      fontFamily="system-ui, sans-serif"
    >
      2048
    </text>
  </svg>
);

export const Win11SnakeIcon: React.FC<IconProps> = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <rect x="2.5" y="2.5" width="19" height="19" rx="4.5" fill="#14532D" />
    <path
      d="M6.5 16.5H13.5C15.1569 16.5 16.5 15.1569 16.5 13.5V10.5C16.5 8.84315 15.1569 7.5 13.5 7.5H9.5"
      stroke="#4ADE80"
      strokeWidth="3.2"
      strokeLinecap="round"
    />
    <circle cx="9.2" cy="7.5" r="1" fill="#052E16" />
    <circle cx="17.5" cy="17.5" r="2" fill="#EF4444" />
  </svg>
);

export const Win11BrowserIcon: React.FC<IconProps> = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="edgeSwirl" x1="3" y1="3" x2="21" y2="21" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#38BDF8" />
        <stop offset="55%" stopColor="#0078D4" />
        <stop offset="100%" stopColor="#0F4C81" />
      </linearGradient>
      <linearGradient id="edgeWave" x1="4" y1="5" x2="20" y2="15" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#67E8F9" />
        <stop offset="100%" stopColor="#38BDF8" />
      </linearGradient>
    </defs>
    <circle cx="12" cy="12" r="9.5" fill="url(#edgeSwirl)" />
    <path
      d="M5.2 9.5C7 5.8 11.2 4.2 15.2 5.4C18.5 6.4 20.5 9.3 20.4 12.2C18.2 10.6 15.2 10.4 12.6 11.6C10.5 12.6 9.5 14.5 10 16.5C7.1 15.5 4.2 12.8 5.2 9.5Z"
      fill="url(#edgeWave)"
    />
    <circle cx="12.5" cy="13.5" r="3.4" fill="#E0F2FE" />
  </svg>
);

export const Win11AppIcon: React.FC<{ appId: AppId; className?: string }> = ({
  appId,
  className = 'h-5 w-5',
}) => {
  switch (appId) {
    case 'file-explorer':
      return <Win11ExplorerIcon className={className} />;
    case 'markdown-studio':
      return <Win11DocumentIcon className={className} />;
    case 'terminal':
      return <Win11TerminalIcon className={className} />;
    case 'settings':
      return <Win11SettingsIcon className={className} />;
    case 'mini-app':
      return <Win11MiniAppIcon className={className} />;
    case 'code-studio':
      return <Win11CodeIcon className={className} />;
    case 'task-manager':
      return <Win11TaskManagerIcon className={className} />;
    case 'calculator':
      return <Win11CalculatorIcon className={className} />;
    case 'paint':
      return <Win11PaintIcon className={className} />;
    case 'photos':
      return <Win11PhotosIcon className={className} />;
    case 'clock':
      return <Win11ClockIcon className={className} />;
    case 'tasks':
      return <Win11TasksIcon className={className} />;
    case 'minesweeper':
      return <Win11MinesweeperIcon className={className} />;
    case 'game-2048':
      return <Win11Game2048Icon className={className} />;
    case 'snake':
      return <Win11SnakeIcon className={className} />;
    case 'browser':
      return <Win11BrowserIcon className={className} />;
  }
};
