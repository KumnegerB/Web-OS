import {
  GoogleGenAI,
  Type,
  type Content,
  type FunctionDeclaration,
} from '@google/genai';
import type { AgentStep, AppId, GeminiModel, WindowProps } from '../types/os';
import { normalizePath, vfs } from './vfs';

export interface AgentOSActions {
  openApp: (appId: AppId, props?: WindowProps) => void;
  openFile: (filePath: string) => void;
}

const VALID_APP_IDS: AppId[] = [
  'file-explorer',
  'markdown-studio',
  'terminal',
  'settings',
  'mini-app',
  'code-studio',
  'task-manager',
  'calculator',
  'paint',
  'photos',
  'clock',
  'tasks',
  'minesweeper',
  'game-2048',
  'snake',
  'browser',
];

const functionDeclarations: FunctionDeclaration[] = [
  {
    name: 'list_files',
    description:
      'List all files and folders inside a virtual file system directory path (e.g., "/", "/Desktop", "/Notes", "/Apps").',
    parameters: {
      type: Type.OBJECT,
      properties: {
        path: {
          type: Type.STRING,
          description: 'The directory path to list, starting with "/".',
        },
      },
      required: ['path'],
    },
  },
  {
    name: 'read_file',
    description: 'Read the full text content of a file from the virtual file system.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        path: {
          type: Type.STRING,
          description: 'The absolute file path, e.g., "/Desktop/Welcome.md".',
        },
      },
      required: ['path'],
    },
  },
  {
    name: 'write_file',
    description:
      'Create or overwrite a file at the specified path in the virtual file system. Missing parent folders are created automatically.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        path: {
          type: Type.STRING,
          description: 'The absolute file path, e.g., "/Notes/plan.md".',
        },
        content: {
          type: Type.STRING,
          description: 'The complete text content to write to the file.',
        },
      },
      required: ['path', 'content'],
    },
  },
  {
    name: 'delete_file',
    description: 'Delete a file or folder from the virtual file system.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        path: {
          type: Type.STRING,
          description: 'The absolute path to delete.',
        },
      },
      required: ['path'],
    },
  },
  {
    name: 'open_app',
    description:
      'Open a built-in WebOS app or an installed mini-app. Optionally pass filePath to open a specific file or folder.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        appId: {
          type: Type.STRING,
          description:
            'App identifier: "file-explorer", "markdown-studio", "code-studio", "terminal", "settings", "task-manager", "calculator", "paint", "photos", "clock", "tasks", "minesweeper", "game-2048", "snake", "browser", or "mini-app".',
        },
        filePath: {
          type: Type.STRING,
          description:
            'Optional path to open: a folder for file-explorer, a markdown/text file for markdown-studio, or an /Apps/<name>.app file for mini-app.',
        },
      },
      required: ['appId'],
    },
  },
  {
    name: 'create_mini_app',
    description:
      'Create and install a self-contained React/HTML mini-app into /Apps/<name>.app so it appears on the Desktop and Start Menu. Provide a clean, interactive React component named App (using React hooks like React.useState, React.useEffect, and Tailwind CSS utility classes) OR a complete standalone HTML document.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        name: {
          type: Type.STRING,
          description: 'Human-readable name of the mini-app, e.g., "Pomodoro Timer".',
        },
        description: {
          type: Type.STRING,
          description: 'Short description of what the mini-app does.',
        },
        reactCode: {
          type: Type.STRING,
          description:
            'Self-contained React JSX code defining `function App() { ... }` (using `React.useState`, `React.useEffect`, Tailwind CSS classes, no external imports) or a full HTML document.',
        },
      },
      required: ['name', 'description', 'reactCode'],
    },
  },
];

function slugifyAppName(name: string): string {
  const slug = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || `mini-app-${Date.now()}`;
}

export async function executeToolCall(
  name: string,
  args: Record<string, unknown>,
  actions: AgentOSActions,
): Promise<Record<string, unknown>> {
  try {
    switch (name) {
      case 'list_files': {
        const target = normalizePath(String(args.path ?? '/'));
        const items = vfs.list(target).map((n) => ({
          name: n.name,
          path: n.path,
          type: n.type,
          updatedAt: n.updatedAt,
        }));
        return { ok: true, path: target, count: items.length, items };
      }

      case 'read_file': {
        const target = normalizePath(String(args.path ?? ''));
        const content = vfs.readFile(target);
        return { ok: true, path: target, content };
      }

      case 'write_file': {
        const target = normalizePath(String(args.path ?? ''));
        const content = String(args.content ?? '');
        const node = await vfs.writeFile(target, content);
        return { ok: true, path: node.path, bytes: content.length };
      }

      case 'delete_file': {
        const target = normalizePath(String(args.path ?? ''));
        await vfs.deleteNode(target);
        return { ok: true, deleted: target };
      }

      case 'open_app': {
        const rawAppId = String(args.appId ?? '').trim() as AppId;
        const filePath = args.filePath ? normalizePath(String(args.filePath)) : undefined;

        if (!VALID_APP_IDS.includes(rawAppId)) {
          return {
            ok: false,
            error: `Invalid appId "${rawAppId}". Expected one of: ${VALID_APP_IDS.join(', ')}`,
          };
        }

        if (rawAppId === 'file-explorer') {
          actions.openApp('file-explorer', { initialPath: filePath ?? '/' });
        } else if (rawAppId === 'markdown-studio' || rawAppId === 'code-studio' || rawAppId === 'photos') {
          actions.openApp(rawAppId, { filePath });
        } else if (rawAppId === 'browser') {
          actions.openApp('browser', { url: filePath });
        } else if (rawAppId === 'mini-app') {
          actions.openApp('mini-app', { miniAppPath: filePath });
        } else {
          actions.openApp(rawAppId);
        }

        return { ok: true, opened: rawAppId, filePath };
      }

      case 'create_mini_app': {
        const name = String(args.name ?? 'Custom Mini App').trim();
        const description = String(args.description ?? 'AI-generated mini-app').trim();
        const reactCode = String(args.reactCode ?? '').trim();

        if (!reactCode) {
          return { ok: false, error: 'reactCode cannot be empty' };
        }

        const slug = slugifyAppName(name);
        const filePath = `/Apps/${slug}.app`;
        const manifest = {
          name,
          description,
          reactCode,
          createdAt: Date.now(),
        };

        await vfs.writeFile(filePath, JSON.stringify(manifest, null, 2));
        actions.openApp('mini-app', { miniAppPath: filePath });

        return {
          ok: true,
          name,
          filePath,
          message: `Installed "${name}" at ${filePath} and launched it.`,
        };
      }

      default:
        return { ok: false, error: `Unknown tool: ${name}` };
    }
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

const SYSTEM_INSTRUCTION = `You are the WebOS AI Kernel Agent operating inside a browser-based desktop environment with a persistent virtual file system (VFS).
You have direct tool access to list, read, write, and delete files in the VFS, open built-in apps ("file-explorer", "markdown-studio", "terminal", "settings", "mini-app"), and create self-contained React/HTML mini-apps in /Apps/<slug>.app.

Guidelines:
- Always use tools when the user asks to inspect, create, edit, organize, or open files or apps.
- Standard VFS folders: /Desktop, /Documents, /Notes, /Apps.
- When creating a markdown or text file and the user asks to open it (or it's helpful to show it), call write_file and then open_app("markdown-studio", filePath).
- When creating a mini-app with create_mini_app, write clean, self-contained React JSX defining \`function App() { ... }\` using \`React.useState\`, \`React.useEffect\`, etc., styled with Tailwind CSS classes (no import/export statements).
- Be concise and factual in your final response, referencing exact file paths and actions taken.`;

function formatToolSummary(result: Record<string, unknown>): string {
  if (result.ok === false) {
    return String(result.error ?? 'Tool failed');
  }
  if (typeof result.message === 'string') return result.message;
  if (typeof result.bytes === 'number') {
    return `Wrote ${result.bytes} chars to ${String(result.path)}`;
  }
  if (typeof result.count === 'number') {
    return `Listed ${result.count} items in ${String(result.path)}`;
  }
  if (typeof result.content === 'string') {
    return `Read ${result.content.length} chars from ${String(result.path)}`;
  }
  if (typeof result.deleted === 'string') {
    return `Deleted ${result.deleted}`;
  }
  if (typeof result.opened === 'string') {
    return result.filePath
      ? `Opened ${result.opened} (${String(result.filePath)})`
      : `Opened ${result.opened}`;
  }
  return 'Completed';
}

export interface ChatHistoryItem {
  role: 'user' | 'model';
  text: string;
}

export interface RunAgentParams {
  prompt: string;
  history?: ChatHistoryItem[];
  apiKey: string;
  model: GeminiModel;
  actions: AgentOSActions;
  onStep: (step: AgentStep) => void;
}

export async function runAgentPrompt({
  prompt,
  history = [],
  apiKey,
  model,
  actions,
  onStep,
}: RunAgentParams): Promise<string> {
  const trimmedKey = apiKey.trim();
  if (!trimmedKey) {
    const step: AgentStep = {
      id: `step-${Date.now()}`,
      type: 'error',
      status: 'error',
      result: 'No Gemini API key configured. Open Settings to add your API key.',
      timestamp: Date.now(),
    };
    onStep(step);
    return 'No Gemini API key is configured. Please open Settings and add your Gemini API key to run the AI agent.';
  }

  const ai = new GoogleGenAI({ apiKey: trimmedKey });
  const contents: Content[] = [
    ...history
      .filter((h) => h.text.trim().length > 0)
      .map((h) => ({
        role: h.role,
        parts: [{ text: h.text }],
      })),
    {
      role: 'user',
      parts: [{ text: prompt }],
    },
  ];

  const MAX_TURNS = 10;
  for (let turn = 0; turn < MAX_TURNS; turn++) {
    const response = await ai.models.generateContent({
      model,
      contents,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        tools: [{ functionDeclarations }],
      },
    });

    const modelContent = response.candidates?.[0]?.content;
    if (modelContent) {
      contents.push(modelContent);
    }

    const calls = response.functionCalls;
    if (!calls || calls.length === 0) {
      return response.text?.trim() || 'Done.';
    }

    const functionResponseParts = [];
    for (let i = 0; i < calls.length; i++) {
      const call = calls[i];
      const toolName = call.name ?? 'unknown_tool';
      const args = (call.args ?? {}) as Record<string, unknown>;
      const stepId = `step-${Date.now()}-${turn}-${i}`;

      onStep({
        id: stepId,
        type: 'tool_call',
        toolName,
        args,
        status: 'running',
        timestamp: Date.now(),
      });

      const result = await executeToolCall(toolName, args, actions);

      onStep({
        id: stepId,
        type: 'tool_call',
        toolName,
        args,
        result: formatToolSummary(result),
        status: result.ok === false ? 'error' : 'success',
        timestamp: Date.now(),
      });

      functionResponseParts.push({
        functionResponse: {
          name: toolName,
          response: result,
        },
      });
    }

    contents.push({
      role: 'user',
      parts: functionResponseParts,
    });
  }

  return 'Reached maximum tool-calling steps. Check the execution log for completed actions.';
}

export async function runMarkdownAssist(params: {
  content: string;
  instruction: string;
  apiKey: string;
  model: GeminiModel;
}): Promise<string> {
  const { content, instruction, apiKey, model } = params;
  const trimmedKey = apiKey.trim();
  if (!trimmedKey) {
    throw new Error('No Gemini API key configured. Add one in Settings first.');
  }

  const ai = new GoogleGenAI({ apiKey: trimmedKey });
  const response = await ai.models.generateContent({
    model,
    contents: `You are an expert Markdown editor assistant inside WebOS Markdown Studio.
Apply the user's instruction to the Markdown document below and return ONLY the resulting Markdown content (no surrounding code fences or commentary).

Instruction: ${instruction}

Document:
${content}`,
  });

  const text = response.text?.trim();
  if (!text) {
    throw new Error('Model returned empty content.');
  }
  return text;
}
