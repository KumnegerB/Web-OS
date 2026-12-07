import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Plus, Trash2 } from 'lucide-react';
import { useOS } from '../../context/OSContext';
import { vfs } from '../../services/vfs';

type TaskColumn = 'todo' | 'in_progress' | 'done';

interface TaskItem {
  id: string;
  title: string;
  priority: 'low' | 'medium' | 'high';
  status: TaskColumn;
}

const TASKS_FILE = '/Notes/tasks.json';

const DEFAULT_TASKS: TaskItem[] = [
  {
    id: 't-1',
    title: 'Explore WebOS AI Assistant (Ctrl+K)',
    priority: 'high',
    status: 'todo',
  },
  {
    id: 't-2',
    title: 'Create a custom mini-app in /Apps',
    priority: 'medium',
    status: 'in_progress',
  },
  {
    id: 't-3',
    title: 'Boot persistent IndexedDB VFS',
    priority: 'low',
    status: 'done',
  },
];

export const TasksApp: React.FC = () => {
  const { nodes } = useOS();
  const [tasks, setTasks] = useState<TaskItem[]>(DEFAULT_TASKS);
  const [newTitle, setNewTitle] = useState('');
  const [priority, setPriority] = useState<TaskItem['priority']>('medium');

  useEffect(() => {
    const node = vfs.stat(TASKS_FILE);
    if (!node) {
      vfs.writeFile(TASKS_FILE, JSON.stringify(DEFAULT_TASKS, null, 2));
      setTasks(DEFAULT_TASKS);
      return;
    }
    try {
      const parsed = JSON.parse(node.content ?? '[]');
      if (Array.isArray(parsed)) setTasks(parsed);
    } catch {
      // Keep current state if malformed
    }
  }, [nodes]);

  const persist = async (next: TaskItem[]) => {
    setTasks(next);
    await vfs.writeFile(TASKS_FILE, JSON.stringify(next, null, 2));
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = newTitle.trim();
    if (!title) return;
    const item: TaskItem = {
      id: `t-${Date.now()}`,
      title,
      priority,
      status: 'todo',
    };
    setNewTitle('');
    await persist([item, ...tasks]);
  };

  const moveTask = async (id: string, status: TaskColumn) => {
    await persist(tasks.map((t) => (t.id === id ? { ...t, status } : t)));
  };

  const deleteTask = async (id: string) => {
    await persist(tasks.filter((t) => t.id !== id));
  };

  const columns: { id: TaskColumn; label: string }[] = [
    { id: 'todo', label: 'To Do' },
    { id: 'in_progress', label: 'In Progress' },
    { id: 'done', label: 'Done' },
  ];

  const priorityBadge = (p: TaskItem['priority']) => {
    if (p === 'high') return 'bg-rose-500/15 text-rose-600 dark:text-rose-300';
    if (p === 'medium') return 'bg-amber-500/15 text-amber-600 dark:text-amber-300';
    return 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300';
  };

  return (
    <div className="flex h-full w-full flex-col p-4 gap-3 text-xs">
      {/* Add Task Bar */}
      <form onSubmit={handleAdd} className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          placeholder="Add a task (saved to /Notes/tasks.json)..."
          className="flex-1 min-w-[200px] rounded-md border border-black/10 dark:border-white/15 bg-white dark:bg-[#1a1a1a] px-3 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-[#0067c0]"
        />
        <select
          value={priority}
          onChange={(e) => setPriority(e.target.value as TaskItem['priority'])}
          className="rounded-md border border-black/10 dark:border-white/15 bg-white dark:bg-[#1a1a1a] px-2.5 py-1.5 text-xs"
        >
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
        </select>
        <button
          type="submit"
          className="flex items-center gap-1 rounded-md bg-[#0067c0] px-3 py-1.5 font-medium text-white hover:bg-[#005a9e]"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Add Task</span>
        </button>
      </form>

      {/* Kanban Columns */}
      <div className="grid flex-1 min-h-0 grid-cols-1 sm:grid-cols-3 gap-3">
        {columns.map((col) => {
          const colTasks = tasks.filter((t) => t.status === col.id);
          return (
            <div
              key={col.id}
              className="flex flex-col rounded-lg border border-black/8 dark:border-white/10 bg-[#f3f3f3]/70 dark:bg-[#1b1b1b]/70 p-2.5 min-h-0"
            >
              <div className="mb-2 flex items-center justify-between px-1">
                <span className="font-semibold">{col.label}</span>
                <span className="rounded-full bg-black/8 dark:bg-white/10 px-2 py-0.5 text-[10px]">
                  {colTasks.length}
                </span>
              </div>

              <div className="flex-1 overflow-y-auto space-y-2">
                {colTasks.map((t) => (
                  <div
                    key={t.id}
                    className="rounded-md border border-black/8 dark:border-white/10 bg-white dark:bg-[#2b2b2b] p-2.5 space-y-2 shadow-2xs"
                  >
                    <div className="font-medium leading-snug">{t.title}</div>
                    <div className="flex items-center justify-between">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-medium capitalize ${priorityBadge(
                          t.priority,
                        )}`}
                      >
                        {t.priority}
                      </span>

                      <div className="flex items-center gap-1">
                        {col.id !== 'todo' && (
                          <button
                            type="button"
                            title="Move left"
                            onClick={() =>
                              moveTask(t.id, col.id === 'done' ? 'in_progress' : 'todo')
                            }
                            className="rounded p-1 hover:bg-black/6 dark:hover:bg-white/10"
                          >
                            <ArrowLeft className="h-3 w-3" />
                          </button>
                        )}
                        {col.id !== 'done' && (
                          <button
                            type="button"
                            title="Move right"
                            onClick={() =>
                              moveTask(t.id, col.id === 'todo' ? 'in_progress' : 'done')
                            }
                            className="rounded p-1 hover:bg-black/6 dark:hover:bg-white/10"
                          >
                            <ArrowRight className="h-3 w-3" />
                          </button>
                        )}
                        <button
                          type="button"
                          title="Delete"
                          onClick={() => deleteTask(t.id)}
                          className="rounded p-1 text-rose-500 hover:bg-rose-500/15"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
