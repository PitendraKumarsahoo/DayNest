import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  CheckSquare,
  Circle,
  Clock,
  Edit3,
  ListTodo,
  Plus,
  Repeat,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { authFetch } from '../lib/firebase';
import { formatDateTime, toLocalDateTimeInput } from '../lib/format';
import { MODULE_ACCENTS } from '../lib/moduleTheme';
import type { Task, TaskPriority, TaskRecurrence, TaskStatus } from '../types';
import { ConfirmDialog } from '../components/ConfirmDialog';
import {
  EmptyStateCard,
  PageHeaderCard,
  ProgressTrack,
  compactInputCls,
  inputBaseCls,
  labelBaseCls,
  secondaryBtnCls,
  surfaceCardCls,
  tintedSurfaceCls,
} from '../components/ui/Primitives';

interface TasksViewProps {
  tasks: Task[];
  timezone: string;
  onRefresh: () => Promise<void>;
  onToast: (type: 'success' | 'error', message: string) => void;
}

export const TasksView: React.FC<TasksViewProps> = ({
  tasks,
  timezone,
  onRefresh,
  onToast,
}) => {
  const accent = MODULE_ACCENTS.tasks;
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | TaskStatus>('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | TaskPriority>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Task | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState<{
    title: string;
    description: string;
    priority: TaskPriority;
    status: TaskStatus;
    dueAt: string;
    recurrence: TaskRecurrence;
  }>({
    title: '',
    description: '',
    priority: 'medium',
    status: 'pending',
    dueAt: '',
    recurrence: 'none',
  });

  const openCreate = () => {
    setEditing(null);
    setForm({
      title: '',
      description: '',
      priority: 'medium',
      status: 'pending',
      dueAt: '',
      recurrence: 'none',
    });
    setModalOpen(true);
  };

  const openEdit = (task: Task) => {
    setEditing(task);
    setForm({
      title: task.title,
      description: task.description ?? '',
      priority: task.priority,
      status: task.status,
      dueAt: task.dueAt ? toLocalDateTimeInput(task.dueAt) : '',
      recurrence: task.recurrence,
    });
    setModalOpen(true);
  };

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks.filter((t) => {
      if (statusFilter !== 'all' && t.status !== statusFilter) return false;
      if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
      if (
        q &&
        !t.title.toLowerCase().includes(q) &&
        !(t.description ?? '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [tasks, search, statusFilter, priorityFilter]);

  const pendingCount = tasks.filter((t) => t.status === 'pending').length;
  const inProgressCount = tasks.filter((t) => t.status === 'in_progress').length;
  const completedCount = tasks.filter((t) => t.status === 'completed').length;
  const pct = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      onToast('error', 'Task title is required.');
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        title: form.title.trim(),
        description: form.description.trim() || null,
        priority: form.priority,
        status: form.status,
        dueAt: form.dueAt ? new Date(form.dueAt).toISOString() : null,
        recurrence: form.recurrence,
      };
      const res = await authFetch(
        editing ? `/api/tasks/${editing.id}` : '/api/tasks',
        {
          method: editing ? 'PATCH' : 'POST',
          body: JSON.stringify(payload),
        },
      );
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to save task');
      }
      await onRefresh();
      setModalOpen(false);
      onToast('success', editing ? 'Task updated.' : 'Task created.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Unable to save task.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (task: Task, nextStatus: TaskStatus) => {
    try {
      const res = await authFetch(`/api/tasks/${task.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) throw new Error('Failed to update task status');
      await onRefresh();
      if (nextStatus === 'completed' && task.recurrence !== 'none') {
        onToast('success', `Task completed and next ${task.recurrence} occurrence scheduled.`);
      }
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to update status.');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSubmitting(true);
    try {
      const res = await authFetch(`/api/tasks/${deleteTarget.id}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error('Failed to delete task');
      await onRefresh();
      setDeleteTarget(null);
      onToast('success', 'Task deleted.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to delete task.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeaderCard
        icon={<CheckSquare className="h-5 w-5" />}
        headerGradientCls={accent.headerGradient}
        title="Tasks"
        subtitle={
          <span className="font-mono tabular-nums">
            {completedCount} of {tasks.length} completed ({pct}%) · Organize priorities &amp; routines
          </span>
        }
        actions={
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-[15px] font-semibold text-[#171A3A] shadow-lg hover:bg-[#EEF0FF] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="h-5 w-5 text-[#4F46E5]" />
            <span>New Task</span>
          </button>
        }
      />

      {/* Colorful Status Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
        <div className={`${tintedSurfaceCls.blue} p-5 sm:p-6 min-h-[126px] flex flex-col justify-between`}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[16px] sm:text-[17px] font-semibold text-[#1E3A8A] dark:text-[#93C5FD]">
              Total Tasks
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#2563EB]/12 dark:bg-[#4385FF]/15 text-[#2563EB] dark:text-[#4385FF]">
              <ListTodo className="h-5 w-5" />
            </span>
          </div>
          <p className="mt-3 font-mono text-[30px] font-bold leading-none text-[#0F172A] dark:text-white tabular-nums">
            {tasks.length}
          </p>
        </div>

        <div className={`${tintedSurfaceCls.amber} p-5 sm:p-6 min-h-[126px] flex flex-col justify-between`}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[16px] sm:text-[17px] font-semibold text-[#7C3A06] dark:text-[#FFBC55]">
              Pending
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#D97706]/12 dark:bg-[#FFBC55]/15 text-[#D97706] dark:text-[#FFBC55]">
              <Circle className="h-5 w-5" />
            </span>
          </div>
          <p className="mt-3 font-mono text-[30px] font-bold leading-none text-[#2D1D06] dark:text-white tabular-nums">
            {pendingCount}
          </p>
        </div>

        <div className={`${tintedSurfaceCls.violet} p-5 sm:p-6 min-h-[126px] flex flex-col justify-between`}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[16px] sm:text-[17px] font-semibold text-[#4C1D95] dark:text-[#C4B5FD]">
              In Progress
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#7C3AED]/12 dark:bg-[#9B72FF]/15 text-[#7C3AED] dark:text-[#9B72FF]">
              <Clock className="h-5 w-5" />
            </span>
          </div>
          <p className="mt-3 font-mono text-[30px] font-bold leading-none text-[#1C103A] dark:text-white tabular-nums">
            {inProgressCount}
          </p>
        </div>

        <div className={`${tintedSurfaceCls.teal} p-5 sm:p-6 min-h-[126px] flex flex-col justify-between`}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[16px] sm:text-[17px] font-semibold text-[#0F5147] dark:text-[#21C9AC]">
              Completed
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0D9488]/12 dark:bg-[#21C9AC]/15 text-[#0D9488] dark:text-[#21C9AC]">
              <CheckCircle2 className="h-5 w-5" />
            </span>
          </div>
          <p className="mt-3 font-mono text-[30px] font-bold leading-none text-[#0A2622] dark:text-white tabular-nums">
            {completedCount}
          </p>
        </div>
      </div>

      {tasks.length > 0 && (
        <div className={`${tintedSurfaceCls.blue} p-5 space-y-2.5`}>
          <div className="flex items-center justify-between text-[14px]">
            <span className="font-semibold text-[#1E3A8A] dark:text-slate-200">
              Overall Completion
            </span>
            <span className="font-mono font-bold text-[#2563EB] dark:text-[#9B72FF] tabular-nums">
              {pct}%
            </span>
          </div>
          <ProgressTrack
            value={pct}
            barCls="dn-brand-gradient"
            trackCls="bg-white/75 dark:bg-[#1B2745]"
            heightCls="h-2.5"
          />
        </div>
      )}

      {/* Filters */}
      <div className={`${surfaceCardCls} p-4 sm:p-5 flex flex-col md:flex-row items-stretch md:items-center gap-3`}>
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#4F46E5] dark:text-[#9B72FF]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tasks by title or notes..."
            className={`${compactInputCls} pl-10 py-2.5 text-[15px]`}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1 rounded-xl bg-[#DCE8FF] dark:bg-[#0B1023] p-1">
            {(['all', 'pending', 'in_progress', 'completed'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-lg px-3 py-2 text-[14px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  statusFilter === st
                    ? 'dn-brand-gradient text-white shadow-xs'
                    : 'text-[#1E3A8A] dark:text-slate-300 hover:bg-white/50 dark:hover:bg-[#1B2745]'
                }`}
              >
                {st === 'all'
                  ? 'All'
                  : st === 'in_progress'
                    ? 'In Progress'
                    : st.charAt(0).toUpperCase() + st.slice(1)}
              </button>
            ))}
          </div>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as 'all' | TaskPriority)}
            aria-label="Filter by priority"
            className="rounded-xl border border-indigo-200 dark:border-[#4385FF]/25 bg-[#F7F8FF] dark:bg-[#1B2745] px-3.5 py-2.5 text-[14px] font-semibold text-[#171A3A] dark:text-slate-200 focus:outline-none"
          >
            <option value="all">All Priorities</option>
            <option value="high">High Priority</option>
            <option value="medium">Medium Priority</option>
            <option value="low">Low Priority</option>
          </select>
        </div>
      </div>

      {/* Tasks List */}
      {filteredTasks.length === 0 ? (
        <EmptyStateCard
          surfaceCls={tintedSurfaceCls.blue}
          icon={<CheckSquare className="h-6 w-6" />}
          iconContainerCls="dn-brand-gradient text-white"
          title={tasks.length === 0 ? 'No tasks created yet' : 'No tasks match your current filters'}
          description={
            tasks.length === 0
              ? 'Create your first task to organize your daily priorities and recurring schedules.'
              : 'Try clearing your search or status filter.'
          }
          action={
            tasks.length === 0 ? (
              <button
                type="button"
                onClick={openCreate}
                className={`inline-flex items-center gap-2 rounded-xl px-5 py-3 text-[15px] font-semibold cursor-pointer ${accent.buttonCls}`}
              >
                <Plus className="h-5 w-5" />
                <span>Create First Task</span>
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className={`${tintedSurfaceCls.blue} p-5 sm:p-6 space-y-3`}>
          {filteredTasks.map((task) => {
            const done = task.status === 'completed';
            return (
              <div
                key={task.id}
                className="rounded-xl border border-white/65 dark:border-[#4385FF]/18 bg-white/75 dark:bg-[#1B2745]/85 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-white dark:hover:bg-[#223055] transition-colors"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <button
                    type="button"
                    onClick={() =>
                      handleStatusChange(task, done ? 'pending' : 'completed')
                    }
                    className="mt-0.5 shrink-0 cursor-pointer"
                    aria-label={done ? 'Mark task pending' : 'Mark task complete'}
                  >
                    {done ? (
                      <CheckCircle2 className="h-5 w-5 text-[#0D9488] dark:text-[#21C9AC]" />
                    ) : (
                      <Circle className="h-5 w-5 text-[#3B7BFF] hover:text-[#7C3AED] transition-colors" />
                    )}
                  </button>
                  <div className="min-w-0">
                    <p
                      className={`text-[16px] font-semibold leading-snug ${
                        done
                          ? 'line-through text-slate-400 dark:text-slate-500'
                          : 'text-[#0F172A] dark:text-white'
                      }`}
                    >
                      {task.title}
                    </p>
                    {task.description && (
                      <p className="mt-1.5 text-[14px] text-slate-600 dark:text-slate-300 leading-relaxed">
                        {task.description}
                      </p>
                    )}
                    <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13.5px] sm:text-[14px] text-slate-600 dark:text-slate-400">
                      <span
                        className={`font-semibold capitalize ${
                          task.priority === 'high'
                            ? 'text-[#BE185D] dark:text-[#F47BAE]'
                            : task.priority === 'medium'
                              ? 'text-[#C26D08] dark:text-[#FFBC55]'
                              : 'text-[#2563EB] dark:text-[#93C5FD]'
                        }`}
                      >
                        {task.priority} priority
                      </span>
                      {task.dueAt && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>Due {formatDateTime(task.dueAt, timezone)}</span>
                        </>
                      )}
                      {task.recurrence !== 'none' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 capitalize text-[#7C3AED] dark:text-[#9B72FF] font-semibold">
                            <Repeat className="h-3.5 w-3.5" />
                            {task.recurrence}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                  <select
                    value={task.status}
                    onChange={(e) =>
                      handleStatusChange(task, e.target.value as TaskStatus)
                    }
                    aria-label="Task status"
                    className="rounded-xl border border-indigo-200 dark:border-[#4385FF]/25 bg-[#EEF0FF] dark:bg-[#141D36] px-3 py-2 text-[14px] font-semibold text-[#171A3A] dark:text-slate-200"
                  >
                    <option value="pending">Pending</option>
                    <option value="in_progress">In Progress</option>
                    <option value="completed">Completed</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => openEdit(task)}
                    className="rounded-lg p-2 text-slate-600 dark:text-slate-300 hover:bg-[#DCE8FF] dark:hover:bg-[#141D36] cursor-pointer"
                    aria-label="Edit task"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(task)}
                    className="rounded-lg p-2 text-slate-600 dark:text-slate-300 hover:bg-[#FFE2F0] dark:hover:bg-[#281734] hover:text-[#BE185D] dark:hover:text-[#F47BAE] cursor-pointer"
                    aria-label="Delete task"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#080D1D]/75 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleSave}
            className="dn-modal-enter w-full max-w-lg rounded-2xl border border-indigo-200 dark:border-[#4385FF]/25 bg-[#EEF0FF] dark:bg-[#141D36] p-6 sm:p-7 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-[19px] sm:text-[20px] font-semibold text-[#171A3A] dark:text-white">
                {editing ? 'Edit Task' : 'New Task'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-[#DCE8FF] dark:hover:bg-[#1B2745]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div>
              <label className={labelBaseCls}>Title</label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm((s) => ({ ...s, title: e.target.value }))}
                placeholder="Pay electricity bill"
                className={inputBaseCls}
              />
            </div>

            <div>
              <label className={labelBaseCls}>Description</label>
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) => setForm((s) => ({ ...s, description: e.target.value }))}
                placeholder="Optional details or checklist notes..."
                className={inputBaseCls}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelBaseCls}>Priority</label>
                <select
                  value={form.priority}
                  onChange={(e) =>
                    setForm((s) => ({ ...s, priority: e.target.value as TaskPriority }))
                  }
                  className={inputBaseCls}
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
              <div>
                <label className={labelBaseCls}>Status</label>
                <select
                  value={form.status}
                  onChange={(e) =>
                    setForm((s) => ({ ...s, status: e.target.value as TaskStatus }))
                  }
                  className={inputBaseCls}
                >
                  <option value="pending">Pending</option>
                  <option value="in_progress">In Progress</option>
                  <option value="completed">Completed</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelBaseCls}>Due Date &amp; Time</label>
                <input
                  type="datetime-local"
                  value={form.dueAt}
                  onChange={(e) => setForm((s) => ({ ...s, dueAt: e.target.value }))}
                  className={inputBaseCls}
                />
              </div>
              <div>
                <label className={labelBaseCls}>Recurrence</label>
                <select
                  value={form.recurrence}
                  onChange={(e) =>
                    setForm((s) => ({ ...s, recurrence: e.target.value as TaskRecurrence }))
                  }
                  className={inputBaseCls}
                >
                  <option value="none">Does not repeat</option>
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                </select>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className={secondaryBtnCls}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className={`rounded-xl px-5 py-2.5 text-[15px] font-semibold cursor-pointer disabled:opacity-60 ${accent.buttonCls}`}
              >
                {submitting ? 'Saving...' : editing ? 'Save Changes' : 'Create Task'}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete task"
        message={`Remove "${deleteTarget?.title ?? ''}" permanently?`}
        loading={submitting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
