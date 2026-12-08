import React from 'react';
import { useOS } from '../../context/OSContext';
import { Game2048App } from '../apps/games/Game2048App';
import { MinesweeperApp } from '../apps/games/MinesweeperApp';
import { SnakeApp } from '../apps/games/SnakeApp';
import { BrowserApp } from '../apps/BrowserApp';
import { CalculatorApp } from '../apps/CalculatorApp';
import { ClockApp } from '../apps/ClockApp';
import { CodeStudio } from '../apps/CodeStudio';
import { FileExplorer } from '../apps/FileExplorer';
import { MarkdownStudio } from '../apps/MarkdownStudio';
import { MiniAppRunner } from '../apps/MiniAppRunner';
import { PaintApp } from '../apps/PaintApp';
import { PhotosApp } from '../apps/PhotosApp';
import { SettingsApp } from '../apps/SettingsApp';
import { TaskManagerApp } from '../apps/TaskManagerApp';
import { TasksApp } from '../apps/TasksApp';
import { TerminalApp } from '../apps/TerminalApp';
import { AICommandBar } from './AICommandBar';
import { DesktopIcons } from './DesktopIcons';
import { PowerScreens } from './PowerScreens';
import { SearchMenu } from './SearchMenu';
import { StartMenu } from './StartMenu';
import { SystemTrayFlyouts } from './SystemTrayFlyouts';
import { Taskbar } from './Taskbar';
import { WindowFrame } from './WindowFrame';

export const Desktop: React.FC = () => {
  const { windows, vfsReady, settings, brightness, nightLight } = useOS();

  if (!vfsReady) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-[#0a1224] text-slate-200 text-sm">
        Starting WebOS...
      </div>
    );
  }

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#d7e8fb] dark:bg-[#0a1224]">
      {/* Desktop Wallpapers (Custom / Day / Starry Night Crossfade) */}
      {settings.customWallpaper ? (
        <img
          src={settings.customWallpaper}
          alt=""
          draggable={false}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center select-none"
        />
      ) : (
        <>
          <img
            src="/wallpaper.jpg"
            alt=""
            draggable={false}
            className={`pointer-events-none absolute inset-0 h-full w-full object-cover object-center select-none transition-opacity duration-500 ${
              settings.theme === 'dark' ? 'opacity-0' : 'opacity-100'
            }`}
          />
          <img
            src="/wallpaper-dark.jpg"
            alt=""
            draggable={false}
            className={`pointer-events-none absolute inset-0 h-full w-full object-cover object-center select-none transition-opacity duration-500 ${
              settings.theme === 'dark' ? 'opacity-100' : 'opacity-0'
            }`}
          />
        </>
      )}

      {/* Desktop Icons */}
      <DesktopIcons />

      {/* Open Windows */}
      {windows.map((win) => (
        <WindowFrame key={win.id} win={win}>
          {win.appId === 'file-explorer' && (
            <FileExplorer initialPath={win.props?.initialPath} />
          )}
          {win.appId === 'markdown-studio' && (
            <MarkdownStudio initialFilePath={win.props?.filePath} />
          )}
          {win.appId === 'terminal' && <TerminalApp />}
          {win.appId === 'settings' && <SettingsApp />}
          {win.appId === 'code-studio' && (
            <CodeStudio initialFilePath={win.props?.filePath} />
          )}
          {win.appId === 'task-manager' && <TaskManagerApp />}
          {win.appId === 'calculator' && <CalculatorApp />}
          {win.appId === 'paint' && <PaintApp />}
          {win.appId === 'photos' && (
            <PhotosApp initialFilePath={win.props?.filePath} />
          )}
          {win.appId === 'clock' && <ClockApp />}
          {win.appId === 'tasks' && <TasksApp />}
          {win.appId === 'minesweeper' && <MinesweeperApp />}
          {win.appId === 'game-2048' && <Game2048App />}
          {win.appId === 'snake' && <SnakeApp />}
          {win.appId === 'browser' && <BrowserApp initialUrl={win.props?.url} />}
          {win.appId === 'mini-app' && (
            <MiniAppRunner miniAppPath={win.props?.miniAppPath} />
          )}
        </WindowFrame>
      ))}

      {/* Start Menu, Search Menu, System Tray Flyouts, Taskbar, and AI Command Bar */}
      <StartMenu />
      <SearchMenu />
      <SystemTrayFlyouts />
      <Taskbar />
      <AICommandBar />

      {/* Screen Brightness & Night Light Overlays */}
      {brightness < 100 && (
        <div
          className="pointer-events-none fixed inset-0 z-[200] bg-black transition-opacity duration-150"
          style={{ opacity: Math.max(0, (100 - brightness) / 100) }}
        />
      )}
      {nightLight && (
        <div className="pointer-events-none fixed inset-0 z-[201] bg-amber-500/15 mix-blend-multiply transition-opacity duration-300" />
      )}

      {/* Boot, Lock, Restart & Shutdown Screens */}
      <PowerScreens />
    </div>
  );
};
