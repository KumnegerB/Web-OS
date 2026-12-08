export type AppId =
  | 'file-explorer'
  | 'markdown-studio'
  | 'terminal'
  | 'settings'
  | 'mini-app'
  | 'code-studio'
  | 'task-manager'
  | 'calculator'
  | 'paint'
  | 'photos'
  | 'clock'
  | 'tasks'
  | 'minesweeper'
  | 'game-2048'
  | 'snake'
  | 'browser';

export type GeminiModel =
  | 'gemini-flash-lite-latest'
  | 'gemini-3.5-flash-lite'
  | 'gemini-4-hydrogen'
  | 'gemini-4-neon';

export type ThemeMode = 'dark' | 'light';

export interface VFSNode {
  path: string;
  name: string;
  type: 'file' | 'folder';
  content?: string;
  createdAt: number;
  updatedAt: number;
}

export interface MiniAppManifest {
  name: string;
  description: string;
  reactCode: string;
  createdAt: number;
  filePath: string;
}

export interface WindowProps {
  filePath?: string;
  miniAppPath?: string;
  initialPath?: string;
  url?: string;
}

export interface WindowState {
  id: string;
  appId: AppId;
  title: string;
  x: number;
  y: number;
  width: number;
  height: number;
  minWidth: number;
  minHeight: number;
  zIndex: number;
  isMinimized: boolean;
  isMaximized: boolean;
  props?: WindowProps;
}

export interface OSSettings {
  apiKey: string;
  model: GeminiModel;
  theme: ThemeMode;
  customWallpaper?: string;
}

export interface AgentStep {
  id: string;
  type: 'tool_call' | 'info' | 'error';
  toolName?: string;
  args?: Record<string, unknown>;
  result?: string;
  status: 'running' | 'success' | 'error';
  timestamp: number;
}
