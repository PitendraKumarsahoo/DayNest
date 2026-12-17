import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Bell,
  Calendar,
  CheckCircle2,
  Circle,
  FileText,
  IndianRupee,
  Plus,
  ShoppingCart,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  formatDateTime,
  formatMoney,
  formatShortDate,
  getTimeGreeting,
} from '../lib/format';
import type {
  AppSection,
  DashboardBootstrap,
  Profile,
  Task,
} from '../types';
import { ProgressTrack, tintedSurfaceCls } from '../components/ui/Primitives';

interface MyDayViewProps {
  profile: Profile;
  data: DashboardBootstrap;
  loading: boolean;
  onNavigate: (section: AppSection) => void;
  onOpenQuickAdd: (tab?: 'task' | 'event' | 'expense' | 'income' | 'item' | 'note') => void;
  onToggleTaskComplete: (task: Task) => Promise<void>;
}

export const MyDayView: React.FC<MyDayViewProps> = ({
  profile,
  data,
  loading,
  onNavigate,
  onOpenQuickAdd,
  onToggleTaskComplete,
}) => {
  const currency = profile.currency || 'INR';
  const timezone = profile.timezone || 'Asia/Kolkata';

  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const todayFormatted = new Intl.DateTimeFormat('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: timezone,
  }).format(now);

  const timeFormatted = new Intl.DateTimeFormat('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: timezone,
  }).format(now);

  const todayKey = new Date().toISOString().slice(0, 10);
  const todaysTasks = data.tasks.filter((t) => {
    if (!t.dueAt) return t.status !== 'completed';
    return t.dueAt.slice(0, 10) <= todayKey;
  });

  const completedTasksCount = data.tasks.filter((t) => t.status === 'completed').length;
  const pendingTasksCount = data.tasks.filter((t) => t.status !== 'completed').length;
  const totalTasksCount = data.tasks.length;
  const taskCompletionPct =
    totalTasksCount > 0 ? Math.round((completedTasksCount / totalTasksCount) * 100) : 0;

  const nowMs = Date.now();
  const upcomingEvents = data.events
    .filter((ev) => new Date(ev.startAt).getTime() >= nowMs - 3600_000)
    .slice(0, 4);

  const monthIncome = data.monthTransactions
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + Number(t.amount || 0), 0);
  const monthExpense = data.monthTransactions
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + Number(t.amount || 0), 0);
  const monthBalance = monthIncome - monthExpense;
  const cashFlowTotal = monthIncome + monthExpense;
  const incomeSharePct =
    cashFlowTotal > 0 ? Math.round((monthIncome / cashFlowTotal) * 100) : 0;
  const expenseRatioPct =
    monthIncome > 0 ? Math.min(100, Math.round((monthExpense / monthIncome) * 100)) : 0;

  const allItems = data.shoppingLists.flatMap((l) => l.items);
  const purchasedItems = allItems.filter((i) => i.isPurchased).length;
  const pendingItemsCount = allItems.length - purchasedItems;
  const shoppingPct =
    allItems.length > 0 ? Math.round((purchasedItems / allItems.length) * 100) : 0;
  const remainingEstimatedCost = allItems
    .filter((i) => !i.isPurchased)
    .reduce((sum, i) => sum + Number(i.quantity || 1) * Number(i.estimatedPrice || 0), 0);

  const recentNotes = data.notes.slice(0, 3);
  const unreadNotifications = data.notifications.filter((n) => !n.isRead).slice(0, 4);

  // Circular SVG ring math for Task Progress KPI
  const ringRadius = 22;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - taskCompletionPct / 100);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-44 rounded-3xl bg-[#DCE8FF] dark:bg-[#141D36]" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="h-36 rounded-2xl bg-[#DCE8FF] dark:bg-[#141D36]" />
          <div className="h-36 rounded-2xl bg-[#D5F5ED] dark:bg-[#112636]" />
          <div className="h-36 rounded-2xl bg-[#FFF0D3] dark:bg-[#241E2B]" />
          <div className="h-36 rounded-2xl bg-[#EDE2FF] dark:bg-[#1C1A3D]" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 h-80 rounded-2xl bg-[#DCE8FF] dark:bg-[#141D36]" />
          <div className="lg:col-span-5 h-80 rounded-2xl bg-[#EDE2FF] dark:bg-[#1C1A3D]" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      {/* Bold Blue-to-Violet Gradient Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-white/15 dn-hero-gradient p-7 sm:p-9 lg:p-10 text-white shadow-[0_22px_52px_-16px_rgba(37,99,235,0.45)] dark:shadow-[0_26px_58px_-18px_rgba(0,0,0,0.85)]">
        {/* Abstract Decorative Shapes & Ambient Glows */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-14 -top-16 h-64 w-64 rounded-full bg-white/15 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-24 -bottom-20 h-56 w-56 rounded-full bg-[#21C9AC]/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-10 bottom-0 h-44 w-44 rounded-full bg-[#F47BAE]/20 blur-3xl"
        />
        <svg
          aria-hidden="true"
          viewBox="0 0 400 200"
          className="pointer-events-none absolute right-0 top-0 h-full w-auto opacity-20"
          fill="none"
        >
          <circle cx="320" cy="60" r="92" stroke="white" strokeWidth="1.5" strokeDasharray="6 6" />
          <circle cx="350" cy="145" r="64" stroke="white" strokeWidth="1" />
          <path d="M180 200 C 240 120, 310 140, 400 40" stroke="white" strokeWidth="1.5" />
        </svg>

        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-7">
          <div className="space-y-3 max-w-2xl">
            <p className="text-[14px] sm:text-[15px] font-medium tracking-wide text-indigo-100 tabular-nums">
              {todayFormatted} · {timeFormatted}
            </p>
            <h1
              className="font-heading text-[28px] sm:text-[34px] lg:text-[38px] font-bold tracking-tight text-white leading-[1.12]"
              style={{ textWrap: 'balance' }}
            >
              {getTimeGreeting(profile.fullName)}
            </h1>
            <p className="text-[15px] sm:text-base text-indigo-100/95 leading-relaxed">
              {pendingTasksCount === 0 && upcomingEvents.length === 0
                ? 'Your schedule is clear and all current tasks are complete. Use Quick Add whenever something new comes up.'
                : `${pendingTasksCount} pending ${pendingTasksCount === 1 ? 'task' : 'tasks'} · ${upcomingEvents.length} upcoming ${upcomingEvents.length === 1 ? 'event' : 'events'} · ${pendingItemsCount} shopping ${pendingItemsCount === 1 ? 'item' : 'items'} remaining`}
            </p>

            {/* Quick Progress Readout Strip */}
            <div className="pt-2 flex flex-wrap items-center gap-x-6 gap-y-2 text-[14px] sm:text-[15px] text-white/95 font-mono font-medium tabular-nums">
              <span>Tasks {taskCompletionPct}% done</span>
              <span>
                Net{' '}
                {monthBalance >= 0
                  ? `+${formatMoney(monthBalance, currency)}`
                  : formatMoney(monthBalance, currency)}
              </span>
              <span>Shopping {shoppingPct}% checked</span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onOpenQuickAdd('task')}
              className="inline-flex items-center justify-center gap-2.5 rounded-2xl bg-white px-7 py-4 text-[15px] sm:text-base font-bold text-[#171A3A] shadow-[0_14px_30px_-8px_rgba(9,14,31,0.45)] hover:bg-[#EEF0FF] active:scale-[0.98] transition-all duration-150 cursor-pointer whitespace-nowrap"
            >
              <Plus className="h-5 w-5 text-[#4F46E5]" />
              <span>Quick Add</span>
            </button>
          </div>
        </div>
      </section>

      {/* 4 Distinctly Colored Gradient KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* 1. Task Progress — Rich Blue Gradient */}
        <button
          type="button"
          onClick={() => onNavigate('tasks')}
          className="group min-h-[176px] h-full text-left rounded-2xl border border-[#4385FF]/35 bg-gradient-to-br from-[#DCE8FF] via-[#CFE0FF] to-[#BFD4FF] dark:from-[#172954] dark:via-[#142042] dark:to-[#111936] p-6 shadow-[0_10px_28px_-12px_rgba(37,99,235,0.28)] hover:shadow-lg hover:-translate-y-0.5 transition-all duration-150 cursor-pointer flex flex-col justify-between gap-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="font-heading text-[17px] font-semibold text-[#1E3A8A] dark:text-[#93C5FD]">
                Task Progress
              </span>
              <p className="mt-2 font-mono text-[30px] sm:text-[32px] font-bold tracking-tight leading-none text-[#0F172A] dark:text-white tabular-nums">
                {taskCompletionPct}%
              </p>
            </div>
            <div className="relative h-15 w-15 shrink-0 flex items-center justify-center">
              <svg className="h-15 w-15 -rotate-90" viewBox="0 0 54 54" aria-hidden="true">
                <defs>
                  <linearGradient id="dnTaskRing" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#2563EB" />
                    <stop offset="100%" stopColor="#7C3AED" />
                  </linearGradient>
                </defs>
                <circle
                  cx="27"
                  cy="27"
                  r={ringRadius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="6"
                  className="text-white/75 dark:text-[#1B2745]"
                />
                <circle
                  cx="27"
                  cy="27"
                  r={ringRadius}
                  fill="none"
                  stroke="url(#dnTaskRing)"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  className="transition-all duration-500"
                />
              </svg>
              <CheckCircle2 className="absolute h-5 w-5 text-[#2563EB] dark:text-[#4385FF]" />
            </div>
          </div>
          <p className="text-[14px] font-medium text-[#1E3A8A]/90 dark:text-slate-300 font-mono tabular-nums">
            {completedTasksCount} completed · {pendingTasksCount} pending
          </p>
        </button>

        {/* 2. Monthly Net — Rich Teal Gradient */}
        <button
          type="button"
          onClick={() => onNavigate('money')}
          className="group min-h-[176px] h-full text-left rounded-2xl border border-[#21C9AC]/45 bg-gradient-to-br from-[#D5F5ED] via-[#C3F0E4] to-[#B0E8D9] dark:from-[#0E363E] dark:via-[#112638] dark:to-[#141D36] p-6 shadow-[0_10px_28px_-12px_rgba(13,148,136,0.28)] hover:shadow-lg hover:-translate-y-0.5 transition-all duration-150 cursor-pointer flex flex-col justify-between gap-3"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-heading text-[17px] font-semibold text-[#0F5147] dark:text-[#21C9AC]">
              Monthly Net
            </span>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0D9488] text-white shadow-xs">
              <IndianRupee className="h-5 w-5" />
            </span>
          </div>
          <div>
            <p
              className={`font-mono text-[28px] sm:text-[31px] font-bold tracking-tight leading-none tabular-nums truncate ${
                monthBalance >= 0
                  ? 'text-[#0A2622] dark:text-white'
                  : 'text-[#BE185D] dark:text-[#F47BAE]'
              }`}
            >
              {formatMoney(monthBalance, currency)}
            </p>
            <div className="mt-3 h-2.5 w-full rounded-full bg-white/75 dark:bg-[#1B2745] overflow-hidden">
              <div
                className="h-full rounded-full dn-finance-gradient transition-all duration-300"
                style={{ width: `${cashFlowTotal > 0 ? incomeSharePct : 0}%` }}
              />
            </div>
          </div>
          <p className="text-[14px] font-mono font-medium tabular-nums text-[#0F5147] dark:text-slate-300 truncate">
            <span className="font-bold text-[#047857] dark:text-[#21C9AC]">
              +{formatMoney(monthIncome, currency)}
            </span>
            {' · '}
            <span className="font-bold text-[#BE185D] dark:text-[#F47BAE]">
              -{formatMoney(monthExpense, currency)}
            </span>
          </p>
        </button>

        {/* 3. Shopping Lists — Rich Amber Gradient */}
        <button
          type="button"
          onClick={() => onNavigate('lists')}
          className="group min-h-[176px] h-full text-left rounded-2xl border border-[#FFBC55]/55 bg-gradient-to-br from-[#FFF0D3] via-[#FFE6BC] to-[#FFD89C] dark:from-[#362619] dark:via-[#261E24] dark:to-[#141D36] p-6 shadow-[0_10px_28px_-12px_rgba(217,119,6,0.28)] hover:shadow-lg hover:-translate-y-0.5 transition-all duration-150 cursor-pointer flex flex-col justify-between gap-3"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-heading text-[17px] font-semibold text-[#7C3A06] dark:text-[#FFBC55]">
              Shopping Lists
            </span>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl dn-lists-gradient text-white shadow-xs">
              <ShoppingCart className="h-5 w-5" />
            </span>
          </div>
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <p className="font-mono text-[30px] sm:text-[32px] font-bold tracking-tight leading-none text-[#2D1D06] dark:text-white tabular-nums">
                {pendingItemsCount} left
              </p>
              <span className="font-mono text-[14px] font-bold text-[#B45309] dark:text-[#FFBC55] tabular-nums">
                {purchasedItems}/{allItems.length}
              </span>
            </div>
            <div className="mt-3">
              <ProgressTrack
                value={shoppingPct}
                barCls="dn-lists-gradient"
                trackCls="bg-white/75 dark:bg-[#1B2745]"
                heightCls="h-2.5"
              />
            </div>
          </div>
          <p className="text-[14px] font-medium text-[#7C3A06]/90 dark:text-slate-300 font-mono tabular-nums truncate">
            Est. remaining {formatMoney(remainingEstimatedCost, currency)}
          </p>
        </button>

        {/* 4. Upcoming Events — Rich Violet Gradient */}
        <button
          type="button"
          onClick={() => onNavigate('calendar')}
          className="group min-h-[176px] h-full text-left rounded-2xl border border-[#9B72FF]/45 bg-gradient-to-br from-[#EDE2FF] via-[#E2D0FF] to-[#D4BEFF] dark:from-[#281C4F] dark:via-[#1E1A42] dark:to-[#141D36] p-6 shadow-[0_10px_28px_-12px_rgba(124,58,237,0.28)] hover:shadow-lg hover:-translate-y-0.5 transition-all duration-150 cursor-pointer flex flex-col justify-between gap-3"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-heading text-[17px] font-semibold text-[#4C1D95] dark:text-[#C4B5FD]">
              Upcoming Events
            </span>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl dn-calendar-gradient text-white shadow-xs">
              <Calendar className="h-5 w-5" />
            </span>
          </div>
          <p className="font-mono text-[30px] sm:text-[32px] font-bold tracking-tight leading-none text-[#1C103A] dark:text-white tabular-nums">
            {upcomingEvents.length} scheduled
          </p>
          <div className="text-[14px] text-[#4C1D95]/95 dark:text-slate-300 min-w-0">
            {upcomingEvents[0] ? (
              <p className="truncate font-medium">
                <span className="font-bold text-[#7C3AED] dark:text-[#F47BAE]">Next:</span>{' '}
                {upcomingEvents[0].title}
              </p>
            ) : (
              <p className="opacity-85">No upcoming appointments</p>
            )}
          </div>
        </button>
      </div>

      {/* Asymmetrical Row 1: Focus Tasks (7 cols) + Upcoming Events & Reminders (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Large Focus Tasks — Blue Tinted Surface */}
        <div className={`lg:col-span-7 ${tintedSurfaceCls.blue} p-6 sm:p-7`}>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#2563EB] text-white shadow-xs">
                <CheckCircle2 className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-heading text-[19px] sm:text-[21px] font-semibold text-[#0F172A] dark:text-white">
                  Focus Tasks
                </h2>
                <p className="text-[14px] text-[#1E3A8A]/80 dark:text-slate-300">
                  Priorities scheduled for today
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('tasks')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/80 dark:bg-[#1B2745] px-3.5 py-2 text-[14px] font-semibold text-[#2563EB] dark:text-[#4385FF] hover:bg-white dark:hover:bg-[#233258] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>Manage all</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          {todaysTasks.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-dashed border-[#4385FF]/35 bg-white/60 dark:bg-[#1B2745]/55 p-8 text-center">
              <p className="font-heading text-[18px] font-semibold text-[#171A3A] dark:text-slate-100">
                No tasks due right now
              </p>
              <p className="mt-1.5 text-[15px] text-slate-700 dark:text-slate-300">
                Add a task to track your priorities for today.
              </p>
              <button
                type="button"
                onClick={() => onOpenQuickAdd('task')}
                className="mt-5 inline-flex items-center gap-2 rounded-xl dn-brand-gradient px-5 py-2.5 text-[15px] font-semibold text-white hover:opacity-95 cursor-pointer shadow-sm"
              >
                <Plus className="h-4 w-4" />
                <span>Add Task</span>
              </button>
            </div>
          ) : (
            <div className="mt-5 space-y-3">
              {todaysTasks.slice(0, 6).map((task) => {
                const done = task.status === 'completed';
                return (
                  <div
                    key={task.id}
                    className="rounded-xl border border-white/65 dark:border-[#4385FF]/18 bg-white/70 dark:bg-[#1B2745]/82 px-4 py-3.5 flex items-center justify-between gap-4 hover:bg-white/95 dark:hover:bg-[#223154] transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => onToggleTaskComplete(task)}
                      className="flex items-center gap-3.5 min-w-0 text-left cursor-pointer group"
                    >
                      {done ? (
                        <CheckCircle2 className="h-5 w-5 text-[#0D9488] dark:text-[#21C9AC] shrink-0" />
                      ) : (
                        <Circle className="h-5 w-5 text-[#3B7BFF] group-hover:text-[#7C3AED] shrink-0 transition-colors" />
                      )}
                      <div className="min-w-0">
                        <p
                          className={`text-[15px] sm:text-base font-semibold truncate ${
                            done
                              ? 'line-through text-slate-400 dark:text-slate-500'
                              : 'text-[#0F172A] dark:text-slate-100'
                          }`}
                        >
                          {task.title}
                        </p>
                        <p className="mt-0.5 text-[13.5px] text-slate-600 dark:text-slate-400">
                          <span className="capitalize">{task.priority} priority</span>
                          {task.dueAt && ` · Due ${formatShortDate(task.dueAt)}`}
                          {task.recurrence !== 'none' && ` · Repeats ${task.recurrence}`}
                        </p>
                      </div>
                    </button>
                    <span
                      className={`text-[13.5px] font-bold shrink-0 whitespace-nowrap ${
                        task.priority === 'high'
                          ? 'text-[#BE185D] dark:text-[#F47BAE]'
                          : task.priority === 'medium'
                            ? 'text-[#C26D08] dark:text-[#FFBC55]'
                            : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {task.status === 'in_progress'
                        ? 'In progress'
                        : done
                          ? 'Completed'
                          : 'Pending'}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Column (5 cols): Upcoming Events (Violet) + Reminders (Amber) */}
        <div className="lg:col-span-5 space-y-6">
          <div className={`${tintedSurfaceCls.violet} p-6 sm:p-7`}>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl dn-calendar-gradient text-white shadow-xs">
                  <Calendar className="h-5 w-5" />
                </span>
                <h2 className="font-heading text-[19px] sm:text-[21px] font-semibold text-[#1C103A] dark:text-white">
                  Upcoming Events
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('calendar')}
                className="text-[14px] font-semibold text-[#7C3AED] dark:text-[#C4B5FD] hover:underline cursor-pointer"
              >
                Calendar
              </button>
            </div>
            {upcomingEvents.length === 0 ? (
              <p className="mt-4 text-[15px] text-[#4C1D95]/85 dark:text-slate-300">
                No upcoming events scheduled.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {upcomingEvents.map((ev) => {
                  const d = new Date(ev.startAt);
                  return (
                    <div
                      key={ev.id}
                      className="rounded-xl border border-white/65 dark:border-[#9B72FF]/20 bg-white/70 dark:bg-[#1B2745]/82 p-3.5 flex items-center gap-3.5"
                    >
                      <div className="h-11 w-11 rounded-xl bg-[#7C3AED]/15 dark:bg-[#9B72FF]/25 flex flex-col items-center justify-center shrink-0 text-[#5B21B6] dark:text-[#DDD6FE]">
                        <span className="text-[11px] font-bold uppercase leading-none">
                          {d.toLocaleDateString('en-IN', { month: 'short' })}
                        </span>
                        <span className="font-mono text-[15px] font-bold leading-tight">
                          {d.getDate()}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <p className="text-[15px] font-semibold text-[#171A3A] dark:text-white truncate">
                          {ev.title}
                        </p>
                        <p className="text-[13.5px] text-slate-600 dark:text-slate-300 font-mono tabular-nums truncate">
                          {formatDateTime(ev.startAt, timezone)}
                          {ev.location ? ` · ${ev.location}` : ''}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className={`${tintedSurfaceCls.amber} p-6 sm:p-7`}>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl dn-lists-gradient text-white shadow-xs">
                  <Bell className="h-5 w-5" />
                </span>
                <h2 className="font-heading text-[19px] sm:text-[21px] font-semibold text-[#2D1D06] dark:text-white">
                  Reminders
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('notifications')}
                className="text-[14px] font-semibold text-[#B45309] dark:text-[#FFBC55] hover:underline cursor-pointer"
              >
                All ({unreadNotifications.length})
              </button>
            </div>
            {unreadNotifications.length === 0 ? (
              <p className="mt-4 text-[15px] text-[#7C3A06]/85 dark:text-slate-300">
                You are caught up on reminders.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {unreadNotifications.map((n) => (
                  <div
                    key={n.id}
                    className="flex items-start gap-3 rounded-xl border border-white/65 dark:border-[#FFBC55]/20 bg-white/70 dark:bg-[#1B2745]/82 p-3.5"
                  >
                    <Bell className="h-4 w-4 text-[#D97706] dark:text-[#FFBC55] mt-1 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[15px] font-semibold text-[#2D1D06] dark:text-slate-100 truncate">
                        {n.title}
                      </p>
                      {n.message && (
                        <p className="mt-0.5 text-[14px] text-slate-700 dark:text-slate-300 truncate">
                          {n.message}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Asymmetrical Row 2: Financial Summary (5 cols Teal) + Shopping (4 cols Amber) + Notes (3 cols Pink) */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-6">
        {/* Monthly Financial Summary — Teal Surface */}
        <div className={`xl:col-span-5 ${tintedSurfaceCls.teal} p-6 sm:p-7 flex flex-col justify-between`}>
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl dn-finance-gradient text-white shadow-xs">
                  <IndianRupee className="h-5 w-5" />
                </span>
                <h2 className="font-heading text-[19px] sm:text-[21px] font-semibold text-[#0A2622] dark:text-white">
                  Monthly Financial Summary
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('money')}
                className="text-[14px] font-semibold text-[#0D9488] dark:text-[#21C9AC] hover:underline cursor-pointer shrink-0"
              >
                Open Money
              </button>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3.5">
              <div className="rounded-xl border border-white/65 dark:border-[#21C9AC]/20 bg-white/70 dark:bg-[#1B2745]/82 p-4">
                <div className="flex items-center gap-1.5 text-[13.5px] font-semibold text-[#0F5147] dark:text-slate-300">
                  <TrendingUp className="h-4 w-4 text-[#0D9488] dark:text-[#21C9AC]" />
                  <span>Income</span>
                </div>
                <p className="mt-1.5 font-mono text-[19px] sm:text-[20px] font-bold text-[#047857] dark:text-[#21C9AC] tabular-nums">
                  {formatMoney(monthIncome, currency)}
                </p>
              </div>
              <div className="rounded-xl border border-white/65 dark:border-[#F47BAE]/20 bg-white/70 dark:bg-[#1B2745]/82 p-4">
                <div className="flex items-center gap-1.5 text-[13.5px] font-semibold text-[#831843] dark:text-slate-300">
                  <TrendingDown className="h-4 w-4 text-[#DB2777] dark:text-[#F47BAE]" />
                  <span>Expenses</span>
                </div>
                <p className="mt-1.5 font-mono text-[19px] sm:text-[20px] font-bold text-[#BE185D] dark:text-[#F47BAE] tabular-nums">
                  {formatMoney(monthExpense, currency)}
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-2">
              <div className="flex items-center justify-between text-[14px]">
                <span className="font-medium text-[#0F5147]/90 dark:text-slate-300">
                  Spending vs Income
                </span>
                <span className="font-mono font-bold text-[#0A2622] dark:text-white tabular-nums">
                  {monthIncome > 0 ? `${expenseRatioPct}% spent` : `${data.monthTransactions.length} entries`}
                </span>
              </div>
              <ProgressTrack
                value={monthIncome > 0 ? expenseRatioPct : monthExpense > 0 ? 100 : 0}
                barCls={monthExpense > monthIncome ? 'bg-[#F47BAE]' : 'dn-finance-gradient'}
                trackCls="bg-white/75 dark:bg-[#1B2745]"
                heightCls="h-2.5"
              />
            </div>
          </div>

          <div className="mt-5 pt-3.5 border-t border-[#0D9488]/18 dark:border-[#21C9AC]/18 flex items-center justify-between text-[14px] sm:text-[15px]">
            <span className="font-semibold text-[#0F5147] dark:text-slate-300">Net this month</span>
            <span className="font-mono text-[17px] font-bold text-[#0A2622] dark:text-white tabular-nums">
              {formatMoney(monthBalance, currency)}
            </span>
          </div>
        </div>

        {/* Shopping Overview — Amber Surface */}
        <div className={`xl:col-span-4 ${tintedSurfaceCls.amber} p-6 sm:p-7`}>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl dn-lists-gradient text-white shadow-xs">
                <ShoppingCart className="h-5 w-5" />
              </span>
              <h2 className="font-heading text-[19px] sm:text-[21px] font-semibold text-[#2D1D06] dark:text-white">
                Shopping Overview
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('lists')}
              className="text-[14px] font-semibold text-[#B45309] dark:text-[#FFBC55] hover:underline cursor-pointer shrink-0"
            >
              Open Lists
            </button>
          </div>

          {data.shoppingLists.length === 0 ? (
            <p className="mt-4 text-[15px] text-[#7C3A06]/85 dark:text-slate-300">
              No shopping lists created yet. Use Quick Add to start a list.
            </p>
          ) : (
            <div className="mt-5 space-y-3">
              {data.shoppingLists.slice(0, 3).map((list) => {
                const total = list.items.length;
                const done = list.items.filter((i) => i.isPurchased).length;
                const pct = total > 0 ? Math.round((done / total) * 100) : 0;
                return (
                  <div
                    key={list.id}
                    className="rounded-xl border border-white/65 dark:border-[#FFBC55]/20 bg-white/70 dark:bg-[#1B2745]/82 p-4 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-[15px]">
                      <span className="font-semibold text-[#2D1D06] dark:text-white truncate">
                        {list.name}
                      </span>
                      <span className="font-mono text-[14px] font-bold text-[#92400E] dark:text-[#FFBC55] tabular-nums shrink-0">
                        {done}/{total}
                      </span>
                    </div>
                    <ProgressTrack
                      value={pct}
                      barCls="dn-lists-gradient"
                      trackCls="bg-[#FFF0D3] dark:bg-[#141D36]"
                      heightCls="h-2.5"
                    />
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Recent Notes — Pink/Rose Surface */}
        <div className={`md:col-span-2 xl:col-span-3 ${tintedSurfaceCls.pink} p-6 sm:p-7`}>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl dn-notes-gradient text-white shadow-xs">
                <FileText className="h-5 w-5" />
              </span>
              <h2 className="font-heading text-[19px] sm:text-[21px] font-semibold text-[#310B1F] dark:text-white">
                Recent Notes
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('notes')}
              className="inline-flex items-center gap-1 text-[14px] font-semibold text-[#BE185D] dark:text-[#F47BAE] hover:underline cursor-pointer shrink-0"
            >
              <span>Notes</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          {recentNotes.length === 0 ? (
            <p className="mt-4 text-[15px] text-[#831843]/85 dark:text-slate-300">
              No notes yet. Use Quick Add to jot down your first note.
            </p>
          ) : (
            <div className="mt-5 space-y-3">
              {recentNotes.map((note) => (
                <button
                  key={note.id}
                  type="button"
                  onClick={() => onNavigate('notes')}
                  className="w-full text-left rounded-xl border border-white/65 dark:border-[#F47BAE]/20 bg-white/70 dark:bg-[#1B2745]/82 p-3.5 hover:bg-white/95 dark:hover:bg-[#242D54] hover:-translate-y-0.5 transition-all duration-150 cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2 text-[13px] text-[#BE185D] dark:text-[#F47BAE] font-bold">
                    <span>{note.folder}</span>
                    <FileText className="h-4 w-4 shrink-0" />
                  </div>
                  <p className="mt-1 text-[15px] font-semibold text-[#310B1F] dark:text-white truncate">
                    {note.title || 'Untitled Note'}
                  </p>
                  <p className="mt-0.5 text-[14px] text-slate-600 dark:text-slate-300 truncate">
                    {note.content || 'Empty note'}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
