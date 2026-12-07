import React, { useEffect, useRef, useState } from 'react';
import { Minus, Plus, Terminal as TerminalIcon, X } from 'lucide-react';
import { useOS } from '../../context/OSContext';
import { runAgentPrompt } from '../../services/aiAgent';
import { getBaseName, normalizePath, resolvePath, vfs } from '../../services/vfs';
import type { AppId } from '../../types/os';

interface TerminalLine {
  id: string;
  kind: 'input' | 'output' | 'error' | 'ai' | 'info';
  text: string;
}

interface TerminalTab {
  id: string;
  title: string;
  cwd: string;
  lines: TerminalLine[];
  history: string[];
  historyIdx: number;
  busy: boolean;
}

type TermTheme = 'campbell' | 'onedark' | 'matrix';

const TERM_THEMES: Record<
  TermTheme,
  { label: string; bg: string; bar: string; text: string; prompt: string; accent: string }
> = {
  campbell: {
    label: 'Campbell',
    bg: 'bg-[#0c0c0c]',
    bar: 'bg-[#1f1f1f]',
    text: 'text-[#cccccc]',
    prompt: 'text-[#16c60c]',
    accent: 'text-[#61d6d6]',
  },
  onedark: {
    label: 'One Dark',
    bg: 'bg-[#1e2127]',
    bar: 'bg-[#282c34]',
    text: 'text-[#abb2bf]',
    prompt: 'text-[#98c379]',
    accent: 'text-[#61afef]',
  },
  matrix: {
    label: 'Matrix',
    bg: 'bg-[#050a05]',
    bar: 'bg-[#0b150b]',
    text: 'text-[#86efac]',
    prompt: 'text-[#22c55e]',
    accent: 'text-[#4ade80]',
  },
};

const ALL_COMMANDS = [
  'ls',
  'cd',
  'pwd',
  'tree',
  'cat',
  'head',
  'tail',
  'wc',
  'stat',
  'mkdir',
  'touch',
  'cp',
  'mv',
  'rm',
  'echo',
  'grep',
  'find',
  'open',
  'ps',
  'kill',
  'theme',
  'neofetch',
  'history',
  'date',
  'whoami',
  'ai',
  'clear',
  'help',
];

const APP_IDS: AppId[] = [
  'file-explorer',
  'markdown-studio',
  'code-studio',
  'terminal',
  'task-manager',
  'calculator',
  'paint',
  'photos',
  'clock',
  'tasks',
  'settings',
];

function createTab(index: number): TerminalTab {
  return {
    id: `tab-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: `WebOS Shell ${index}`,
    cwd: '/Desktop',
    lines: [
      {
        id: `banner-${Date.now()}`,
        kind: 'info',
        text: 'WebOS Windows Terminal v2.0 — Tab to autocomplete · Ctrl+L to clear · "help" for commands · "ai <prompt>" for Gemini.',
      },
    ],
    history: [],
    historyIdx: -1,
    busy: false,
  };
}

function buildTreeLines(dirPath: string, prefix = ''): string[] {
  const children = vfs.list(dirPath);
  const out: string[] = [];
  children.forEach((child, idx) => {
    const isLast = idx === children.length - 1;
    const branch = isLast ? '└── ' : '├── ';
    const label = child.type === 'folder' ? `${child.name}/` : child.name;
    out.push(`${prefix}${branch}${label}`);
    if (child.type === 'folder') {
      out.push(...buildTreeLines(child.path, prefix + (isLast ? '    ' : '│   ')));
    }
  });
  return out;
}

export const TerminalApp: React.FC = () => {
  const {
    effectiveApiKey,
    settings,
    updateSettings,
    openApp,
    openFile,
    windows,
    closeWindow,
    nodes,
    miniApps,
    isNetworkAvailable,
  } = useOS();

  const [tabs, setTabs] = useState<TerminalTab[]>(() => [createTab(1)]);
  const [activeTabId, setActiveTabId] = useState<string>(() => tabs[0].id);
  const [input, setInput] = useState('');
  const [termTheme, setTermTheme] = useState<TermTheme>('campbell');
  const [fontSize, setFontSize] = useState(12);

  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const activeTab = tabs.find((t) => t.id === activeTabId) ?? tabs[0];
  const themeStyle = TERM_THEMES[termTheme];

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeTab.lines.length, activeTabId]);

  const updateTab = (tabId: string, updater: (t: TerminalTab) => TerminalTab) => {
    setTabs((prev) => prev.map((t) => (t.id === tabId ? updater(t) : t)));
  };

  const appendLine = (tabId: string, kind: TerminalLine['kind'], text: string) => {
    updateTab(tabId, (t) => ({
      ...t,
      lines: [
        ...t.lines,
        {
          id: `l-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          kind,
          text,
        },
      ],
    }));
  };

  const addTab = () => {
    const next = createTab(tabs.length + 1);
    setTabs((prev) => [...prev, next]);
    setActiveTabId(next.id);
    setInput('');
    setTimeout(() => inputRef.current?.focus(), 20);
  };

  const removeTab = (tabId: string) => {
    if (tabs.length <= 1) return;
    const remaining = tabs.filter((t) => t.id !== tabId);
    setTabs(remaining);
    if (activeTabId === tabId) {
      setActiveTabId(remaining[remaining.length - 1].id);
    }
  };

  const executeSingleCommand = async (
    tabId: string,
    cwdSnapshot: string,
    rawCmd: string,
  ): Promise<string> => {
    const trimmed = rawCmd.trim();
    if (!trimmed) return cwdSnapshot;

    // Handle `ai <prompt>`
    if (trimmed === 'ai' || trimmed.startsWith('ai ')) {
      const prompt = trimmed.slice(2).trim();
      if (!prompt) {
        appendLine(tabId, 'error', 'Usage: ai <natural-language request>');
        return cwdSnapshot;
      }
      if (!isNetworkAvailable) {
        appendLine(
          tabId,
          'error',
          'No internet connection. Turn on Wi-Fi in Quick Settings to run ai commands.',
        );
        return cwdSnapshot;
      }
      updateTab(tabId, (t) => ({ ...t, busy: true }));
      try {
        const reply = await runAgentPrompt({
          prompt,
          apiKey: effectiveApiKey,
          model: settings.model,
          actions: { openApp, openFile },
          onStep: (step) => {
            if (step.status === 'running') return;
            appendLine(
              tabId,
              step.status === 'error' ? 'error' : 'ai',
              `[${step.toolName ?? step.type}] ${step.result ?? ''}`,
            );
          },
        });
        appendLine(tabId, 'ai', reply);
      } catch (err) {
        appendLine(tabId, 'error', err instanceof Error ? err.message : String(err));
      } finally {
        updateTab(tabId, (t) => ({ ...t, busy: false }));
      }
      return cwdSnapshot;
    }

    // Handle `echo ... >> file` or `echo ... > file`
    const appendIdx = trimmed.indexOf('>>');
    const writeIdx = trimmed.indexOf('>');
    if (trimmed.startsWith('echo ') && (appendIdx > 0 || writeIdx > 0)) {
      const isAppend = appendIdx > 0;
      const idx = isAppend ? appendIdx : writeIdx;
      const textPart = trimmed.slice(5, idx).trim().replace(/^["']|["']$/g, '');
      const targetPart = trimmed.slice(idx + (isAppend ? 2 : 1)).trim();
      if (!targetPart) {
        appendLine(tabId, 'error', 'Missing target file after redirection');
        return cwdSnapshot;
      }
      const target = resolvePath(cwdSnapshot, targetPart);
      let nextContent = textPart;
      if (isAppend && vfs.stat(target)?.type === 'file') {
        const existing = vfs.readFile(target);
        nextContent = existing ? `${existing}\n${textPart}` : textPart;
      }
      await vfs.writeFile(target, nextContent);
      appendLine(tabId, 'output', `${isAppend ? 'Appended to' : 'Wrote'} ${target}`);
      return cwdSnapshot;
    }

    const parts = trimmed.match(/(?:[^\s"']+|"[^"]*"|'[^']*')+/g) ?? [];
    const cmd = (parts[0] ?? '').toLowerCase();
    const args = parts.slice(1).map((a) => a.replace(/^["']|["']$/g, ''));

    switch (cmd) {
      case 'help':
        appendLine(
          tabId,
          'output',
          [
            'Filesystem:',
            '  ls [-l] [path]     List directory (use -l for sizes & dates)',
            '  cd [path|~]        Change directory',
            '  pwd                Print working directory',
            '  tree [path]        Display recursive directory tree',
            '  cat / head / tail  Read full, first 10, or last 10 lines',
            '  wc <file>          Count lines, words, and chars',
            '  stat <path>        Show node metadata',
            '  mkdir / touch      Create folder or empty file',
            '  cp / mv / rm [-r]  Copy, move/rename, or delete',
            '  echo <txt> [>|>>]  Print or write/append to file',
            'Search & OS:',
            '  grep <pat> [path]  Search text in file or recursively across VFS',
            '  find [path] [pat]  Find files/folders matching pattern',
            '  open <file|appId>  Launch built-in app or open VFS file',
            '  ps / kill <id>     List or close running windows',
            '  theme [dark|light] Switch OS theme',
            '  neofetch           Show WebOS system info',
            '  history / clear    Show command history or clear screen',
            'AI Agent:',
            '  ai <prompt>        Execute natural-language OS task via Gemini',
          ].join('\n'),
        );
        break;

      case 'clear':
        updateTab(tabId, (t) => ({ ...t, lines: [] }));
        break;

      case 'pwd':
        appendLine(tabId, 'output', cwdSnapshot);
        break;

      case 'date':
        appendLine(tabId, 'output', new Date().toString());
        break;

      case 'whoami':
        appendLine(tabId, 'output', 'webos-user@webos-11');
        break;

      case 'history':
        appendLine(
          tabId,
          'output',
          activeTab.history.length === 0
            ? '(no history)'
            : [...activeTab.history]
                .reverse()
                .map((h, i) => `${String(i + 1).padStart(3, ' ')}  ${h}`)
                .join('\n'),
        );
        break;

      case 'ls': {
        const longFmt = args.includes('-l') || args.includes('-la');
        const pathArg = args.find((a) => !a.startsWith('-')) ?? '.';
        const target = resolvePath(cwdSnapshot, pathArg);
        const items = vfs.list(target);
        if (items.length === 0) {
          appendLine(tabId, 'output', '(empty)');
        } else if (longFmt) {
          const rows = items.map((n) => {
            const typeFlag = n.type === 'folder' ? 'd' : '-';
            const size = n.type === 'folder' ? '   -' : String(n.content?.length ?? 0).padStart(6, ' ');
            const time = new Date(n.updatedAt).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            });
            return `${typeFlag}rwxr-xr-x  ${size}  ${time}  ${n.name}${
              n.type === 'folder' ? '/' : ''
            }`;
          });
          appendLine(tabId, 'output', rows.join('\n'));
        } else {
          appendLine(
            tabId,
            'output',
            items.map((n) => (n.type === 'folder' ? `${n.name}/` : n.name)).join('   '),
          );
        }
        break;
      }

      case 'tree': {
        const target = resolvePath(cwdSnapshot, args[0] ?? '.');
        const lines = [target, ...buildTreeLines(target)];
        appendLine(tabId, 'output', lines.join('\n'));
        break;
      }

      case 'cd': {
        const raw = args[0];
        const target =
          !raw || raw === '~' ? '/Desktop' : resolvePath(cwdSnapshot, raw);
        const stat = vfs.stat(normalizePath(target));
        if (!stat || stat.type !== 'folder') {
          appendLine(tabId, 'error', `cd: no such directory: ${raw ?? ''}`);
          return cwdSnapshot;
        }
        updateTab(tabId, (t) => ({ ...t, cwd: stat.path }));
        return stat.path;
      }

      case 'cat': {
        if (!args[0]) {
          appendLine(tabId, 'error', 'Usage: cat <file>');
          break;
        }
        appendLine(tabId, 'output', vfs.readFile(resolvePath(cwdSnapshot, args[0])));
        break;
      }

      case 'head':
      case 'tail': {
        const nIdx = args.indexOf('-n');
        const count = nIdx >= 0 ? Math.max(1, Number(args[nIdx + 1]) || 10) : 10;
        const fileArg = args.find((a, i) => !a.startsWith('-') && i !== nIdx + 1);
        if (!fileArg) {
          appendLine(tabId, 'error', `Usage: ${cmd} [-n count] <file>`);
          break;
        }
        const fileLines = vfs.readFile(resolvePath(cwdSnapshot, fileArg)).split('\n');
        const sliced = cmd === 'head' ? fileLines.slice(0, count) : fileLines.slice(-count);
        appendLine(tabId, 'output', sliced.join('\n'));
        break;
      }

      case 'wc': {
        if (!args[0]) {
          appendLine(tabId, 'error', 'Usage: wc <file>');
          break;
        }
        const text = vfs.readFile(resolvePath(cwdSnapshot, args[0]));
        const linesCount = text === '' ? 0 : text.split('\n').length;
        const wordsCount = text.trim() === '' ? 0 : text.trim().split(/\s+/).length;
        appendLine(
          tabId,
          'output',
          `  ${linesCount} lines  ${wordsCount} words  ${text.length} chars  ${args[0]}`,
        );
        break;
      }

      case 'stat': {
        const target = resolvePath(cwdSnapshot, args[0] ?? '.');
        const node = vfs.stat(target);
        if (!node) {
          appendLine(tabId, 'error', `stat: path not found: ${target}`);
          break;
        }
        appendLine(
          tabId,
          'output',
          [
            `Path:     ${node.path}`,
            `Type:     ${node.type}`,
            `Size:     ${node.type === 'file' ? `${node.content?.length ?? 0} chars` : '-'}`,
            `Created:  ${new Date(node.createdAt).toLocaleString()}`,
            `Modified: ${new Date(node.updatedAt).toLocaleString()}`,
          ].join('\n'),
        );
        break;
      }

      case 'mkdir': {
        if (!args[0]) {
          appendLine(tabId, 'error', 'Usage: mkdir <dir>');
          break;
        }
        const target = resolvePath(cwdSnapshot, args[0]);
        await vfs.mkdir(target);
        appendLine(tabId, 'output', `Created folder ${target}`);
        break;
      }

      case 'touch': {
        if (!args[0]) {
          appendLine(tabId, 'error', 'Usage: touch <file>');
          break;
        }
        const target = resolvePath(cwdSnapshot, args[0]);
        if (!vfs.stat(target)) await vfs.writeFile(target, '');
        appendLine(tabId, 'output', `Touched ${target}`);
        break;
      }

      case 'cp': {
        if (!args[0] || !args[1]) {
          appendLine(tabId, 'error', 'Usage: cp <source-file> <destination>');
          break;
        }
        const src = resolvePath(cwdSnapshot, args[0]);
        let dst = resolvePath(cwdSnapshot, args[1]);
        const dstStat = vfs.stat(dst);
        if (dstStat?.type === 'folder') {
          dst = dst === '/' ? `/${getBaseName(src)}` : `${dst}/${getBaseName(src)}`;
        }
        const content = vfs.readFile(src);
        await vfs.writeFile(dst, content);
        appendLine(tabId, 'output', `Copied ${src} -> ${dst}`);
        break;
      }

      case 'mv': {
        if (!args[0] || !args[1]) {
          appendLine(tabId, 'error', 'Usage: mv <source> <destination>');
          break;
        }
        const from = resolvePath(cwdSnapshot, args[0]);
        const to = resolvePath(cwdSnapshot, args[1]);
        await vfs.renameNode(from, to);
        appendLine(tabId, 'output', `Moved ${from} -> ${to}`);
        break;
      }

      case 'rm': {
        const filtered = args.filter((a) => a !== '-r' && a !== '-rf');
        if (!filtered[0]) {
          appendLine(tabId, 'error', 'Usage: rm [-r] <path>');
          break;
        }
        const target = resolvePath(cwdSnapshot, filtered[0]);
        await vfs.deleteNode(target);
        appendLine(tabId, 'output', `Removed ${target}`);
        break;
      }

      case 'echo':
        appendLine(tabId, 'output', args.join(' '));
        break;

      case 'grep': {
        if (!args[0]) {
          appendLine(tabId, 'error', 'Usage: grep <pattern> [path]');
          break;
        }
        const pattern = args[0].toLowerCase();
        const scope = args[1] ? resolvePath(cwdSnapshot, args[1]) : cwdSnapshot;
        const scopeNode = vfs.stat(scope);
        const filesToSearch =
          scopeNode?.type === 'file'
            ? [scopeNode]
            : nodes.filter(
                (n) =>
                  n.type === 'file' &&
                  (scope === '/' || n.path === scope || n.path.startsWith(`${scope}/`)),
              );
        const hits: string[] = [];
        for (const f of filesToSearch) {
          const linesArr = (f.content ?? '').split('\n');
          linesArr.forEach((line, idx) => {
            if (line.toLowerCase().includes(pattern)) {
              hits.push(`${f.path}:${idx + 1}: ${line.trim()}`);
            }
          });
        }
        appendLine(tabId, 'output', hits.length > 0 ? hits.join('\n') : '(no matches)');
        break;
      }

      case 'find': {
        const base = args[0] && args[0].startsWith('/') ? args[0] : cwdSnapshot;
        const pat = (args[0] && !args[0].startsWith('/') ? args[0] : args[1] ?? '').toLowerCase();
        const matches = nodes
          .filter(
            (n) =>
              n.path !== '/' &&
              (base === '/' || n.path.startsWith(`${base}/`) || n.path === base) &&
              (!pat || n.name.toLowerCase().includes(pat)),
          )
          .map((n) => n.path)
          .sort();
        appendLine(tabId, 'output', matches.length > 0 ? matches.join('\n') : '(none)');
        break;
      }

      case 'open': {
        if (!args[0]) {
          appendLine(tabId, 'error', 'Usage: open <file|folder|appId>');
          break;
        }
        if (APP_IDS.includes(args[0] as AppId)) {
          openApp(args[0] as AppId);
          appendLine(tabId, 'output', `Launched ${args[0]}`);
        } else {
          const target = resolvePath(cwdSnapshot, args[0]);
          if (!vfs.stat(target)) {
            appendLine(tabId, 'error', `Not found: ${target}`);
          } else {
            openFile(target);
            appendLine(tabId, 'output', `Opened ${target}`);
          }
        }
        break;
      }

      case 'ps': {
        const rows = windows.map(
          (w) =>
            `${w.appId.padEnd(16, ' ')}  ${(w.isMinimized ? 'minimized' : 'active').padEnd(10, ' ')}  ${w.title}`,
        );
        appendLine(
          tabId,
          'output',
          rows.length > 0 ? `APP_ID            STATE       TITLE\n${rows.join('\n')}` : '(no windows)',
        );
        break;
      }

      case 'kill': {
        if (!args[0]) {
          appendLine(tabId, 'error', 'Usage: kill <appId|windowId>');
          break;
        }
        const match = windows.find((w) => w.id === args[0] || w.appId === args[0]);
        if (!match) {
          appendLine(tabId, 'error', `No window matching "${args[0]}"`);
        } else {
          closeWindow(match.id);
          appendLine(tabId, 'output', `Closed ${match.title}`);
        }
        break;
      }

      case 'theme': {
        const mode = args[0]?.toLowerCase();
        if (mode === 'dark' || mode === 'light') {
          updateSettings({ theme: mode });
          appendLine(tabId, 'output', `Switched OS theme to ${mode}`);
        } else {
          appendLine(tabId, 'output', `Current OS theme: ${settings.theme} (use "theme dark|light")`);
        }
        break;
      }

      case 'neofetch': {
        const totalChars = nodes.reduce((acc, n) => acc + (n.content?.length ?? 0), 0);
        appendLine(
          tabId,
          'info',
          [
            '   ▄████▄  ▄████▄    webos-user@webos-11',
            '   ██████  ██████    -------------------',
            `   ██████  ██████    OS:      WebOS 11 (Fluent UI)`,
            `   ▀▀▀▀▀▀  ▀▀▀▀▀▀    Shell:   WebOS Shell v2.0`,
            `   ▄████▄  ▄████▄    Theme:   ${settings.theme}`,
            `   ██████  ██████    Model:   ${settings.model}`,
            `   ██████  ██████    VFS:     ${nodes.length} nodes (${(totalChars / 1024).toFixed(1)} KB)`,
            `   ▀▀▀▀▀▀  ▀▀▀▀▀▀    Apps:    ${windows.length} open / ${miniApps.length} mini-apps`,
          ].join('\n'),
        );
        break;
      }

      default:
        appendLine(tabId, 'error', `Command not found: ${cmd}. Type "help" for commands.`);
    }
    return cwdSnapshot;
  };

  const handleRunLine = async (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    const tabId = activeTab.id;

    appendLine(tabId, 'input', `webos:${activeTab.cwd}$ ${trimmed}`);
    updateTab(tabId, (t) => ({
      ...t,
      history: [trimmed, ...t.history.slice(0, 49)],
      historyIdx: -1,
    }));

    // Support semicolon chaining unless it's an `ai` prompt
    const segments =
      trimmed === 'ai' || trimmed.startsWith('ai ')
        ? [trimmed]
        : trimmed.split(';').map((s) => s.trim()).filter(Boolean);

    let currentCwd = activeTab.cwd;
    for (const seg of segments) {
      try {
        currentCwd = await executeSingleCommand(tabId, currentCwd, seg);
      } catch (err) {
        appendLine(tabId, 'error', err instanceof Error ? err.message : String(err));
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.ctrlKey && e.key.toLowerCase() === 'l') {
      e.preventDefault();
      updateTab(activeTab.id, (t) => ({ ...t, lines: [] }));
      return;
    }

    if (e.ctrlKey && e.key.toLowerCase() === 'c') {
      e.preventDefault();
      appendLine(activeTab.id, 'input', `webos:${activeTab.cwd}$ ${input}^C`);
      setInput('');
      return;
    }

    if (e.key === 'Tab') {
      e.preventDefault();
      const parts = input.split(/\s+/);
      if (parts.length <= 1) {
        const prefix = (parts[0] ?? '').toLowerCase();
        const match = ALL_COMMANDS.find((c) => c.startsWith(prefix));
        if (match) setInput(match + ' ');
      } else {
        const last = parts[parts.length - 1];
        try {
          const items = vfs.list(activeTab.cwd);
          const match = items.find((n) =>
            n.name.toLowerCase().startsWith(last.toLowerCase()),
          );
          if (match) {
            parts[parts.length - 1] =
              match.type === 'folder' ? `${match.name}/` : match.name;
            setInput(parts.join(' '));
          }
        } catch {
          // Ignore invalid cwd
        }
      }
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (activeTab.history.length === 0) return;
      const nextIdx = Math.min(activeTab.history.length - 1, activeTab.historyIdx + 1);
      updateTab(activeTab.id, (t) => ({ ...t, historyIdx: nextIdx }));
      setInput(activeTab.history[nextIdx]);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (activeTab.historyIdx <= 0) {
        updateTab(activeTab.id, (t) => ({ ...t, historyIdx: -1 }));
        setInput('');
      } else {
        const nextIdx = activeTab.historyIdx - 1;
        updateTab(activeTab.id, (t) => ({ ...t, historyIdx: nextIdx }));
        setInput(activeTab.history[nextIdx]);
      }
    }
  };

  return (
    <div
      onClick={() => inputRef.current?.focus()}
      className={`flex h-full w-full flex-col font-mono select-text ${themeStyle.bg} ${themeStyle.text}`}
    >
      {/* Windows Terminal Multi-Tab Strip */}
      <div
        className={`flex items-center justify-between gap-2 border-b border-white/10 px-2 pt-1.5 ${themeStyle.bar}`}
      >
        <div className="flex items-center gap-1 overflow-x-auto">
          {tabs.map((tab) => {
            const isActive = tab.id === activeTab.id;
            return (
              <div
                key={tab.id}
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveTabId(tab.id);
                  setTimeout(() => inputRef.current?.focus(), 20);
                }}
                className={`group flex items-center gap-2 rounded-t-md px-3 py-1.5 text-[11px] cursor-pointer transition-colors ${
                  isActive
                    ? `${themeStyle.bg} text-white border-t border-x border-white/10 font-medium`
                    : 'text-slate-400 hover:bg-white/6 hover:text-slate-200'
                }`}
              >
                <TerminalIcon className={`h-3 w-3 ${themeStyle.accent}`} />
                <span className="truncate max-w-[110px]">{tab.title}</span>
                {tabs.length > 1 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      removeTab(tab.id);
                    }}
                    className="rounded p-0.5 opacity-60 hover:bg-white/15 hover:opacity-100"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>
            );
          })}

          <button
            type="button"
            title="New Tab"
            onClick={(e) => {
              e.stopPropagation();
              addTab();
            }}
            className="mb-1 rounded-md p-1 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Theme & Font Size Controls */}
        <div
          onClick={(e) => e.stopPropagation()}
          className="mb-1 flex items-center gap-1.5 text-[10px]"
        >
          <select
            value={termTheme}
            onChange={(e) => setTermTheme(e.target.value as TermTheme)}
            className="rounded bg-white/10 px-2 py-0.5 text-slate-200 focus:outline-none cursor-pointer"
          >
            {Object.entries(TERM_THEMES).map(([k, v]) => (
              <option key={k} value={k} className="bg-slate-900">
                {v.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            title="Decrease font size"
            onClick={() => setFontSize((s) => Math.max(11, s - 1))}
            className="rounded p-1 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <Minus className="h-3 w-3" />
          </button>
          <span className="tabular-nums text-slate-400">{fontSize}px</span>
          <button
            type="button"
            title="Increase font size"
            onClick={() => setFontSize((s) => Math.min(16, s + 1))}
            className="rounded p-1 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <Plus className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* Output & Inline Prompt */}
      <div className="flex-1 overflow-y-auto p-3 space-y-1.5" style={{ fontSize }}>
        {activeTab.lines.map((line) => (
          <pre
            key={line.id}
            className={`whitespace-pre-wrap break-words font-mono leading-relaxed ${
              line.kind === 'input'
                ? `${themeStyle.prompt} font-semibold`
                : line.kind === 'error'
                  ? 'text-rose-400'
                  : line.kind === 'ai'
                    ? 'text-sky-300'
                    : line.kind === 'info'
                      ? themeStyle.accent
                      : themeStyle.text
            }`}
          >
            {line.text}
          </pre>
        ))}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            const current = input;
            setInput('');
            handleRunLine(current);
          }}
          className="flex items-center gap-2 leading-relaxed"
        >
          <span className={`shrink-0 font-semibold ${themeStyle.prompt}`}>
            webos:{activeTab.cwd}$
          </span>
          <input
            ref={inputRef}
            type="text"
            value={input}
            disabled={activeTab.busy}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            autoFocus
            placeholder={activeTab.busy ? 'AI agent running...' : ''}
            className="flex-1 bg-transparent text-inherit focus:outline-none placeholder:text-slate-500"
          />
        </form>

        <div ref={bottomRef} />
      </div>
    </div>
  );
};
