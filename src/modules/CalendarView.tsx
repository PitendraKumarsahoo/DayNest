import React, { useMemo, useState } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit3,
  MapPin,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { authFetch } from '../lib/firebase';
import { formatDateTime, toLocalDateTimeInput } from '../lib/format';
import { MODULE_ACCENTS } from '../lib/moduleTheme';
import type { CalendarEvent, Task } from '../types';
import { ConfirmDialog } from '../components/ConfirmDialog';
import {
  PageHeaderCard,
  inputBaseCls,
  labelBaseCls,
  secondaryBtnCls,
  tintedSurfaceCls,
} from '../components/ui/Primitives';

interface CalendarViewProps {
  events: CalendarEvent[];
  tasks: Task[];
  timezone: string;
  onRefresh: () => Promise<void>;
  onToast: (type: 'success' | 'error', message: string) => void;
}

type CalMode = 'month' | 'week' | 'day';

function sameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export const CalendarView: React.FC<CalendarViewProps> = ({
  events,
  tasks,
  timezone,
  onRefresh,
  onToast,
}) => {
  const accent = MODULE_ACCENTS.calendar;
  const [mode, setMode] = useState<CalMode>('month');
  const [cursor, setCursor] = useState<Date>(() => new Date());
  const [selectedDay, setSelectedDay] = useState<Date>(() => new Date());
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CalendarEvent | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CalendarEvent | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    title: '',
    description: '',
    startAt: toLocalDateTimeInput(),
    endAt: '',
    location: '',
    reminderAt: '',
  });

  const openCreate = (day?: Date) => {
    const d = day ? new Date(day) : new Date(selectedDay);
    d.setHours(9, 0, 0, 0);
    setEditing(null);
    setForm({
      title: '',
      description: '',
      startAt: toLocalDateTimeInput(d.toISOString()),
      endAt: '',
      location: '',
      reminderAt: '',
    });
    setModalOpen(true);
  };

  const openEdit = (ev: CalendarEvent) => {
    setEditing(ev);
    setForm({
      title: ev.title,
      description: ev.description ?? '',
      startAt: toLocalDateTimeInput(ev.startAt),
      endAt: ev.endAt ? toLocalDateTimeInput(ev.endAt) : '',
      location: ev.location ?? '',
      reminderAt: ev.reminderAt ? toLocalDateTimeInput(ev.reminderAt) : '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.startAt) {
      onToast('error', 'Event title and start time are required.');
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        title: form.title.trim(),
        description: form.description.trim() || null,
        startAt: new Date(form.startAt).toISOString(),
        endAt: form.endAt ? new Date(form.endAt).toISOString() : null,
        location: form.location.trim() || null,
        reminderAt: form.reminderAt ? new Date(form.reminderAt).toISOString() : null,
      };
      const res = await authFetch(
        editing ? `/api/events/${editing.id}` : '/api/events',
        {
          method: editing ? 'PATCH' : 'POST',
          body: JSON.stringify(payload),
        },
      );
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to save event');
      }
      await onRefresh();
      setModalOpen(false);
      onToast('success', editing ? 'Event updated.' : 'Event added to calendar.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Unable to save event.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSubmitting(true);
    try {
      const res = await authFetch(`/api/events/${deleteTarget.id}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error('Failed to delete event');
      await onRefresh();
      setDeleteTarget(null);
      onToast('success', 'Event deleted.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to delete event.');
    } finally {
      setSubmitting(false);
    }
  };

  const monthDays = useMemo(() => {
    const start = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
    const startDay = start.getDay();
    const gridStart = new Date(start);
    gridStart.setDate(start.getDate() - startDay);
    return Array.from({ length: 42 }, (_, idx) => {
      const d = new Date(gridStart);
      d.setDate(gridStart.getDate() + idx);
      return d;
    });
  }, [cursor]);

  const weekDays = useMemo(() => {
    const start = new Date(cursor);
    start.setDate(cursor.getDate() - cursor.getDay());
    return Array.from({ length: 7 }, (_, idx) => {
      const d = new Date(start);
      d.setDate(start.getDate() + idx);
      return d;
    });
  }, [cursor]);

  const stepPeriod = (dir: -1 | 1) => {
    const next = new Date(cursor);
    if (mode === 'month') next.setMonth(cursor.getMonth() + dir);
    else if (mode === 'week') next.setDate(cursor.getDate() + 7 * dir);
    else next.setDate(cursor.getDate() + dir);
    setCursor(next);
    if (mode === 'day') setSelectedDay(next);
  };

  const dayEvents = (d: Date) =>
    events.filter((ev) => sameDay(new Date(ev.startAt), d));
  const dayTasks = (d: Date) =>
    tasks.filter((t) => t.dueAt && sameDay(new Date(t.dueAt), d));

  const headerTitle =
    mode === 'month'
      ? cursor.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
      : mode === 'week'
        ? `Week of ${weekDays[0].toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`
        : cursor.toLocaleDateString('en-IN', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          });

  const selectedEvents = dayEvents(selectedDay);
  const selectedTasks = dayTasks(selectedDay);

  return (
    <div className="space-y-6">
      <PageHeaderCard
        icon={<CalendarIcon className="h-5 w-5" />}
        headerGradientCls={accent.headerGradient}
        title="Calendar"
        subtitle="Schedule events, appointments, reminders, and view task due dates across views."
        actions={
          <button
            type="button"
            onClick={() => openCreate()}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-[15px] font-semibold text-[#171A3A] shadow-lg hover:bg-[#EDE2FF] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="h-5 w-5 text-[#7C3AED]" />
            <span>New Event</span>
          </button>
        }
      />

      {/* Controls */}
      <div className={`${tintedSurfaceCls.violet} p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4`}>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => stepPeriod(-1)}
            className="rounded-xl border border-[#9B72FF]/30 bg-white/75 dark:bg-[#1B2745] p-2.5 text-[#4C1D95] dark:text-slate-200 hover:bg-white dark:hover:bg-[#25335A] cursor-pointer"
            aria-label="Previous"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              const today = new Date();
              setCursor(today);
              setSelectedDay(today);
            }}
            className="rounded-xl border border-[#9B72FF]/30 bg-white/75 dark:bg-[#1B2745] px-4 py-2 text-[14px] font-semibold text-[#4C1D95] dark:text-slate-200 hover:bg-white dark:hover:bg-[#25335A] cursor-pointer"
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => stepPeriod(1)}
            className="rounded-xl border border-[#9B72FF]/30 bg-white/75 dark:bg-[#1B2745] p-2.5 text-[#4C1D95] dark:text-slate-200 hover:bg-white dark:hover:bg-[#25335A] cursor-pointer"
            aria-label="Next"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <h2 className="ml-2 font-heading text-[19px] sm:text-[21px] font-semibold text-[#1C103A] dark:text-white">
            {headerTitle}
          </h2>
        </div>

        <div className="flex items-center gap-1 rounded-xl bg-white/65 dark:bg-[#0B1023] p-1 border border-[#9B72FF]/20">
          {(['month', 'week', 'day'] as CalMode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`rounded-lg px-3.5 py-2 text-[14px] font-semibold capitalize cursor-pointer transition-all ${
                mode === m
                  ? 'dn-calendar-gradient text-white shadow-xs'
                  : 'text-[#4C1D95] dark:text-slate-300 hover:bg-[#EDE2FF] dark:hover:bg-[#1B2745]'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {/* Calendar Views + Day Detail */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className={`lg:col-span-2 ${tintedSurfaceCls.violet} p-5 sm:p-6`}>
          {mode === 'month' && (
            <div>
              <div className="grid grid-cols-7 text-center text-[13.5px] font-semibold text-[#5B21B6] dark:text-[#C4B5FD] pb-2.5">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                  <div key={d}>{d}</div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {monthDays.map((day) => {
                  const inMonth = day.getMonth() === cursor.getMonth();
                  const isToday = sameDay(day, new Date());
                  const isSel = sameDay(day, selectedDay);
                  const evs = dayEvents(day);
                  const tks = dayTasks(day);
                  return (
                    <button
                      key={day.toISOString()}
                      type="button"
                      onClick={() => setSelectedDay(day)}
                      className={`min-h-[84px] rounded-xl border p-2 text-left flex flex-col justify-between transition-all cursor-pointer ${
                        isSel
                          ? 'border-[#7C3AED] dark:border-[#F47BAE] bg-gradient-to-br from-white via-[#F5E8FF] to-[#FFE2F0] dark:from-[#2C1E58] dark:to-[#3A1949] shadow-sm'
                          : 'border-white/60 dark:border-[#9B72FF]/15 bg-white/60 dark:bg-[#1B2745]/75 hover:bg-white/90 dark:hover:bg-[#232F56]'
                      } ${!inMonth ? 'opacity-40' : ''}`}
                    >
                      <span
                        className={`text-[14px] font-mono font-bold ${
                          isToday
                            ? 'text-[#DB2777] dark:text-[#F47BAE] underline underline-offset-4'
                            : 'text-[#1C103A] dark:text-slate-100'
                        }`}
                      >
                        {day.getDate()}
                      </span>
                      <div className="space-y-1 overflow-hidden">
                        {evs.slice(0, 2).map((e) => (
                          <p
                            key={e.id}
                            className="truncate rounded bg-gradient-to-r from-[#7C3AED]/18 to-[#EC4899]/18 dark:from-[#9B72FF]/35 dark:to-[#F47BAE]/30 px-1.5 py-0.5 text-[12px] font-semibold text-[#6D28D9] dark:text-[#FBCFE8]"
                          >
                            {e.title}
                          </p>
                        ))}
                        {tks.length > 0 && evs.length < 2 && (
                          <p className="truncate text-[12px] text-[#2563EB] dark:text-[#93C5FD] font-semibold">
                            {tks.length} {tks.length === 1 ? 'task' : 'tasks'}
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {mode === 'week' && (
            <div className="grid grid-cols-1 sm:grid-cols-7 gap-2.5">
              {weekDays.map((day) => {
                const evs = dayEvents(day);
                const isSel = sameDay(day, selectedDay);
                return (
                  <button
                    key={day.toISOString()}
                    type="button"
                    onClick={() => setSelectedDay(day)}
                    className={`min-h-[172px] rounded-xl border p-3.5 text-left flex flex-col cursor-pointer transition-all ${
                      isSel
                        ? 'border-[#7C3AED] dark:border-[#F47BAE] bg-gradient-to-br from-white via-[#F5E8FF] to-[#FFE2F0] dark:from-[#2C1E58] dark:to-[#3A1949]'
                        : 'border-white/60 dark:border-[#9B72FF]/15 bg-white/60 dark:bg-[#1B2745]/75 hover:bg-white/90 dark:hover:bg-[#232F56]'
                    }`}
                  >
                    <p className="text-[14px] font-semibold text-[#5B21B6] dark:text-[#C4B5FD]">
                      {day.toLocaleDateString('en-IN', { weekday: 'short' })}
                    </p>
                    <p className="text-[18px] font-mono font-bold text-[#1C103A] dark:text-white">
                      {day.getDate()}
                    </p>
                    <div className="mt-2.5 space-y-1.5">
                      {evs.map((e) => (
                        <div
                          key={e.id}
                          className="rounded bg-[#7C3AED]/15 dark:bg-[#9B72FF]/30 px-2 py-1 text-[12.5px] font-semibold text-[#5B21B6] dark:text-[#FBCFE8]"
                        >
                          <p className="truncate">{e.title}</p>
                        </div>
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {mode === 'day' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <p className="font-heading text-[18px] font-semibold text-[#1C103A] dark:text-slate-100">
                  Day Timeline · {selectedDay.toLocaleDateString('en-IN', { dateStyle: 'full' })}
                </p>
                <button
                  type="button"
                  onClick={() => openCreate(selectedDay)}
                  className="text-[14px] font-semibold text-[#7C3AED] dark:text-[#F47BAE] hover:underline cursor-pointer whitespace-nowrap"
                >
                  + Add on this day
                </button>
              </div>
              {dayEvents(selectedDay).length === 0 && dayTasks(selectedDay).length === 0 ? (
                <p className="py-12 text-center text-[15px] text-[#4C1D95]/75 dark:text-slate-300">
                  Nothing scheduled for this day.
                </p>
              ) : (
                <div className="space-y-3">
                  {dayEvents(selectedDay).map((ev) => (
                    <div
                      key={ev.id}
                      className="rounded-xl border border-white/65 dark:border-[#9B72FF]/20 bg-white/75 dark:bg-[#1B2745]/85 p-4 flex items-start justify-between gap-4"
                    >
                      <div>
                        <p className="text-[15px] sm:text-base font-semibold text-[#1C103A] dark:text-white">
                          {ev.title}
                        </p>
                        <p className="mt-1 text-[13.5px] sm:text-[14px] text-slate-600 dark:text-slate-300 font-mono tabular-nums">
                          {formatDateTime(ev.startAt, timezone)}
                          {ev.location ? ` · ${ev.location}` : ''}
                        </p>
                        {ev.description && (
                          <p className="mt-1.5 text-[14px] text-slate-600 dark:text-slate-300 leading-relaxed">
                            {ev.description}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(ev)}
                          className="rounded-lg p-1.5 text-slate-600 dark:text-slate-300 hover:bg-[#EDE2FF] dark:hover:bg-[#141D36]"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(ev)}
                          className="rounded-lg p-1.5 text-slate-600 dark:text-slate-300 hover:text-[#BE185D]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Selected Day Agenda Sidebar — Pink/Rose Tinted */}
        <div className={`${tintedSurfaceCls.pink} p-6 flex flex-col justify-between`}>
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl dn-calendar-gradient text-white shadow-xs shrink-0">
                  <CalendarIcon className="h-5 w-5" />
                </span>
                <h3 className="font-heading text-[18px] font-semibold text-[#310B1F] dark:text-white">
                  {selectedDay.toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => openCreate(selectedDay)}
                className="text-[14px] font-semibold text-[#BE185D] dark:text-[#F47BAE] hover:underline cursor-pointer whitespace-nowrap"
              >
                + Event
              </button>
            </div>

            <div className="mt-5 space-y-3">
              {selectedEvents.length === 0 && selectedTasks.length === 0 ? (
                <p className="text-[14px] text-[#831843]/80 dark:text-slate-300">
                  No events or due tasks on this date.
                </p>
              ) : (
                <>
                  {selectedEvents.map((ev) => (
                    <div
                      key={ev.id}
                      className="rounded-xl border border-white/65 dark:border-[#F47BAE]/20 bg-white/75 dark:bg-[#1B2745]/85 p-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-[15px] sm:text-base font-semibold text-[#310B1F] dark:text-white">
                          {ev.title}
                        </p>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEdit(ev)}
                            className="p-1.5 text-slate-500 hover:text-[#171A3A] dark:hover:text-white cursor-pointer"
                            aria-label="Edit event"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(ev)}
                            className="p-1.5 text-slate-500 hover:text-[#BE185D] cursor-pointer"
                            aria-label="Delete event"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                      <p className="mt-1.5 flex items-center gap-1.5 text-[13.5px] sm:text-[14px] text-slate-600 dark:text-slate-300 font-mono tabular-nums">
                        <Clock className="h-3.5 w-3.5 text-[#7C3AED] dark:text-[#F47BAE]" />
                        <span>{formatDateTime(ev.startAt, timezone)}</span>
                      </p>
                      {ev.location && (
                        <p className="mt-1 flex items-center gap-1.5 text-[13.5px] sm:text-[14px] text-slate-600 dark:text-slate-300">
                          <MapPin className="h-3.5 w-3.5 text-[#DB2777]" />
                          <span>{ev.location}</span>
                        </p>
                      )}
                      {ev.description && (
                        <p className="mt-2 text-[14px] text-slate-600 dark:text-slate-300 leading-relaxed">
                          {ev.description}
                        </p>
                      )}
                    </div>
                  ))}

                  {selectedTasks.map((t) => (
                    <div
                      key={t.id}
                      className="rounded-xl border border-[#4385FF]/25 bg-[#DCE8FF]/85 dark:bg-[#141D36] p-3.5"
                    >
                      <p className="text-[14px] font-semibold text-[#1E3A8A] dark:text-slate-100">
                        Task due: {t.title}
                      </p>
                      <p className="mt-1 text-[13px] text-[#1E3A8A]/85 dark:text-slate-300 capitalize">
                        {t.priority} priority · {t.status.replace('_', ' ')}
                      </p>
                    </div>
                  ))}
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Event Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#080D1D]/75 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleSave}
            className="dn-modal-enter w-full max-w-lg rounded-2xl border border-[#9B72FF]/30 bg-[#EEF0FF] dark:bg-[#141D36] p-6 sm:p-7 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-[19px] sm:text-[20px] font-semibold text-[#171A3A] dark:text-white">
                {editing ? 'Edit Event' : 'New Calendar Event'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-[#EDE2FF] dark:hover:bg-[#1B2745]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div>
              <label className={labelBaseCls}>Event Title</label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm((s) => ({ ...s, title: e.target.value }))}
                placeholder="Parent-teacher meeting"
                className={inputBaseCls}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelBaseCls}>Start Date &amp; Time</label>
                <input
                  type="datetime-local"
                  required
                  value={form.startAt}
                  onChange={(e) => setForm((s) => ({ ...s, startAt: e.target.value }))}
                  className={inputBaseCls}
                />
              </div>
              <div>
                <label className={labelBaseCls}>End Date &amp; Time (optional)</label>
                <input
                  type="datetime-local"
                  value={form.endAt}
                  onChange={(e) => setForm((s) => ({ ...s, endAt: e.target.value }))}
                  className={inputBaseCls}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelBaseCls}>Location</label>
                <input
                  type="text"
                  value={form.location}
                  onChange={(e) => setForm((s) => ({ ...s, location: e.target.value }))}
                  placeholder="Indiranagar, Bengaluru"
                  className={inputBaseCls}
                />
              </div>
              <div>
                <label className={labelBaseCls}>Reminder Time</label>
                <input
                  type="datetime-local"
                  value={form.reminderAt}
                  onChange={(e) => setForm((s) => ({ ...s, reminderAt: e.target.value }))}
                  className={inputBaseCls}
                />
              </div>
            </div>

            <div>
              <label className={labelBaseCls}>Description</label>
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) => setForm((s) => ({ ...s, description: e.target.value }))}
                placeholder="Notes or agenda..."
                className={inputBaseCls}
              />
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
                {submitting ? 'Saving...' : editing ? 'Save Changes' : 'Create Event'}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete event"
        message={`Delete "${deleteTarget?.title ?? ''}" from your calendar?`}
        loading={submitting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
