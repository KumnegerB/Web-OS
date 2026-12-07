import { get, set } from 'idb-keyval';
import type { MiniAppManifest, VFSNode } from '../types/os';

const VFS_STORAGE_KEY = 'webos_vfs_v1';

export function normalizePath(rawPath: string): string {
  const trimmed = rawPath.trim().replace(/\\/g, '/');
  if (!trimmed || trimmed === '/') return '/';
  const parts = trimmed.split('/').filter((p) => p.length > 0 && p !== '.');
  const resolved: string[] = [];
  for (const part of parts) {
    if (part === '..') {
      resolved.pop();
    } else {
      resolved.push(part);
    }
  }
  return '/' + resolved.join('/');
}

export function getParentPath(path: string): string {
  const norm = normalizePath(path);
  if (norm === '/') return '/';
  const idx = norm.lastIndexOf('/');
  return idx <= 0 ? '/' : norm.slice(0, idx);
}

export function getBaseName(path: string): string {
  const norm = normalizePath(path);
  if (norm === '/') return '/';
  const idx = norm.lastIndexOf('/');
  return norm.slice(idx + 1);
}

export function resolvePath(cwd: string, target: string): string {
  if (!target || target.trim() === '') return normalizePath(cwd);
  if (target.startsWith('/')) return normalizePath(target);
  const base = normalizePath(cwd);
  return normalizePath(base === '/' ? `/${target}` : `${base}/${target}`);
}

const WELCOME_MARKDOWN = `# Welcome to WebOS

An AI-native desktop workspace running entirely in your browser with persistent IndexedDB storage.

## Quick Shortcuts
- **\`Cmd / Ctrl + K\`** — Toggle the floating **AI Command Bar** from anywhere
- **Double-click** any desktop icon or file in File Explorer to open it
- **Drag** window titlebars to move, and **drag any edge/corner** to resize

## Built-In Apps
1. **File Explorer** — Browse \`/Desktop\`, \`/Documents\`, \`/Notes\`, and \`/Apps\`. Create, rename, and delete files or folders.
2. **Markdown Studio** — Edit Markdown with live split preview, auto-save, and an **Ask AI** assistant.
3. **Terminal** — Run \`ls\`, \`cd\`, \`cat\`, \`mkdir\`, \`touch\`, \`rm\`, \`mv\`, \`echo\`, or \`ai <prompt>\`.
4. **Settings** — Configure your Gemini API key, switch between \`gemini-4-hydrogen\` and \`gemini-4-neon\`, and toggle Dark/Light themes.

## Try Self-Generating Mini-Apps
Open the AI Command Bar (\`Cmd/Ctrl + K\`) and ask:
- *"Create a Pomodoro timer mini-app"*
- *"Create a file at /Notes/roadmap.md with a Q1 product checklist and open it"*
`;

function createDefaultSeed(): Record<string, VFSNode> {
  const now = Date.now();
  return {
    '/': {
      path: '/',
      name: '/',
      type: 'folder',
      createdAt: now,
      updatedAt: now,
    },
    '/Desktop': {
      path: '/Desktop',
      name: 'Desktop',
      type: 'folder',
      createdAt: now,
      updatedAt: now,
    },
    '/Desktop/Welcome.md': {
      path: '/Desktop/Welcome.md',
      name: 'Welcome.md',
      type: 'file',
      content: WELCOME_MARKDOWN,
      createdAt: now,
      updatedAt: now,
    },
    '/Documents': {
      path: '/Documents',
      name: 'Documents',
      type: 'folder',
      createdAt: now,
      updatedAt: now,
    },
    '/Notes': {
      path: '/Notes',
      name: 'Notes',
      type: 'folder',
      createdAt: now,
      updatedAt: now,
    },
    '/Apps': {
      path: '/Apps',
      name: 'Apps',
      type: 'folder',
      createdAt: now,
      updatedAt: now,
    },
    '/Pictures': {
      path: '/Pictures',
      name: 'Pictures',
      type: 'folder',
      createdAt: now,
      updatedAt: now,
    },
  };
}

type VFSListener = () => void;

class VirtualFileSystem {
  private nodes: Record<string, VFSNode> = {};
  private initialized = false;
  private initPromise: Promise<void> | null = null;
  private listeners = new Set<VFSListener>();

  async init(): Promise<void> {
    if (this.initialized) return;
    if (this.initPromise) return this.initPromise;

    this.initPromise = (async () => {
      const saved = await get<Record<string, VFSNode>>(VFS_STORAGE_KEY);
      if (saved && typeof saved === 'object' && saved['/']) {
        this.nodes = saved;
        if (!this.nodes['/Pictures']) {
          const now = Date.now();
          this.nodes['/Pictures'] = {
            path: '/Pictures',
            name: 'Pictures',
            type: 'folder',
            createdAt: now,
            updatedAt: now,
          };
          await set(VFS_STORAGE_KEY, this.nodes);
        }
      } else {
        this.nodes = createDefaultSeed();
        await set(VFS_STORAGE_KEY, this.nodes);
      }
      this.initialized = true;
      this.notify();
    })();

    return this.initPromise;
  }

  subscribe(listener: VFSListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify(): void {
    for (const listener of this.listeners) {
      listener();
    }
  }

  private async persist(): Promise<void> {
    this.nodes = { ...this.nodes };
    await set(VFS_STORAGE_KEY, this.nodes);
    this.notify();
  }

  stat(path: string): VFSNode | undefined {
    return this.nodes[normalizePath(path)];
  }

  list(path: string): VFSNode[] {
    const norm = normalizePath(path);
    const target = this.nodes[norm];
    if (!target || target.type !== 'folder') {
      throw new Error(`Directory not found: ${norm}`);
    }
    const children: VFSNode[] = [];
    for (const node of Object.values(this.nodes)) {
      if (node.path === '/') continue;
      if (getParentPath(node.path) === norm) {
        children.push(node);
      }
    }
    return children.sort((a, b) => {
      if (a.type !== b.type) return a.type === 'folder' ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
  }

  readFile(path: string): string {
    const norm = normalizePath(path);
    const node = this.nodes[norm];
    if (!node) throw new Error(`File not found: ${norm}`);
    if (node.type !== 'file') throw new Error(`Path is a folder, not a file: ${norm}`);
    return node.content ?? '';
  }

  private ensureParentFolders(path: string, now: number): void {
    const norm = normalizePath(path);
    const parts = norm.split('/').filter(Boolean);
    let current = '';
    for (let i = 0; i < parts.length - 1; i++) {
      current += '/' + parts[i];
      if (!this.nodes[current]) {
        this.nodes[current] = {
          path: current,
          name: parts[i],
          type: 'folder',
          createdAt: now,
          updatedAt: now,
        };
      } else if (this.nodes[current].type !== 'folder') {
        throw new Error(`Parent path is a file, not a folder: ${current}`);
      }
    }
  }

  async writeFile(path: string, content: string): Promise<VFSNode> {
    const norm = normalizePath(path);
    if (norm === '/') throw new Error('Cannot write to root directory');
    const now = Date.now();
    this.ensureParentFolders(norm, now);
    const existing = this.nodes[norm];
    if (existing && existing.type === 'folder') {
      throw new Error(`Cannot overwrite folder with file: ${norm}`);
    }
    const node: VFSNode = {
      path: norm,
      name: getBaseName(norm),
      type: 'file',
      content,
      createdAt: existing ? existing.createdAt : now,
      updatedAt: now,
    };
    this.nodes[norm] = node;
    await this.persist();
    return node;
  }

  async mkdir(path: string): Promise<VFSNode> {
    const norm = normalizePath(path);
    if (norm === '/') return this.nodes['/'];
    const now = Date.now();
    this.ensureParentFolders(norm, now);
    const existing = this.nodes[norm];
    if (existing) {
      if (existing.type === 'file') {
        throw new Error(`A file already exists at: ${norm}`);
      }
      return existing;
    }
    const folder: VFSNode = {
      path: norm,
      name: getBaseName(norm),
      type: 'folder',
      createdAt: now,
      updatedAt: now,
    };
    this.nodes[norm] = folder;
    await this.persist();
    return folder;
  }

  async deleteNode(path: string): Promise<void> {
    const norm = normalizePath(path);
    if (norm === '/') throw new Error('Cannot delete root directory');
    const target = this.nodes[norm];
    if (!target) throw new Error(`Path not found: ${norm}`);

    if (target.type === 'folder') {
      const prefix = `${norm}/`;
      for (const key of Object.keys(this.nodes)) {
        if (key === norm || key.startsWith(prefix)) {
          delete this.nodes[key];
        }
      }
    } else {
      delete this.nodes[norm];
    }
    await this.persist();
  }

  async renameNode(oldPath: string, newPath: string): Promise<VFSNode> {
    const from = normalizePath(oldPath);
    const to = normalizePath(newPath);
    if (from === '/' || to === '/') throw new Error('Cannot rename root directory');
    if (from === to) return this.nodes[from];

    const target = this.nodes[from];
    if (!target) throw new Error(`Source not found: ${from}`);
    if (this.nodes[to]) throw new Error(`Destination already exists: ${to}`);

    const now = Date.now();
    this.ensureParentFolders(to, now);

    if (target.type === 'folder') {
      const prefix = `${from}/`;
      if (to.startsWith(prefix)) {
        throw new Error('Cannot move a folder into itself');
      }
      const entries = Object.entries(this.nodes).filter(
        ([key]) => key === from || key.startsWith(prefix),
      );
      for (const [key, node] of entries) {
        delete this.nodes[key];
        const updatedPath = key === from ? to : to + key.slice(from.length);
        this.nodes[updatedPath] = {
          ...node,
          path: updatedPath,
          name: getBaseName(updatedPath),
          updatedAt: now,
        };
      }
    } else {
      delete this.nodes[from];
      this.nodes[to] = {
        ...target,
        path: to,
        name: getBaseName(to),
        updatedAt: now,
      };
    }

    await this.persist();
    return this.nodes[to];
  }

  getAllNodes(): VFSNode[] {
    return Object.values(this.nodes);
  }

  getMiniApps(): MiniAppManifest[] {
    const apps: MiniAppManifest[] = [];
    for (const node of Object.values(this.nodes)) {
      if (
        node.type === 'file' &&
        getParentPath(node.path) === '/Apps' &&
        node.name.endsWith('.app')
      ) {
        try {
          const parsed = JSON.parse(node.content ?? '{}') as Partial<MiniAppManifest>;
          if (parsed.name && parsed.reactCode) {
            apps.push({
              name: parsed.name,
              description: parsed.description ?? 'AI-generated mini-app',
              reactCode: parsed.reactCode,
              createdAt: parsed.createdAt ?? node.createdAt,
              filePath: node.path,
            });
          }
        } catch {
          // Ignore malformed .app files
        }
      }
    }
    return apps.sort((a, b) => a.name.localeCompare(b.name));
  }

  async resetToDefaults(): Promise<void> {
    this.nodes = createDefaultSeed();
    await this.persist();
  }
}

export const vfs = new VirtualFileSystem();
