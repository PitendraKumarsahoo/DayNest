import React, { useState } from 'react';
import {
  Calendar,
  CheckSquare,
  FileText,
  IndianRupee,
  ShoppingCart,
  X,
} from 'lucide-react';
import { authFetch } from '../lib/firebase';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  toLocalDateInput,
  toLocalDateTimeInput,
} from '../lib/format';
import type { ShoppingList, TaskPriority, TaskRecurrence } from '../types';
import { compactInputCls, inputBaseCls, labelBaseCls, secondaryBtnCls } from './ui/Primitives';

export type QuickAddTab = 'task' | 'event' | 'expense' | 'income' | 'item' | 'note';

interface QuickAddModalProps {
  open: boolean;
  initialTab: QuickAddTab;
  currency: string;
  shoppingLists: ShoppingList[];
  onClose: () => void;
  onSuccess: () => Promise<void>;
  onToast: (type: 'success' | 'error', message: string) => void;
}

export const QuickAddModal: React.FC<QuickAddModalProps> = ({
  open,
  initialTab,
  currency,
  shoppingLists,
  onClose,
  onSuccess,
  onToast,
}) => {
  const [tab, setTab] = useState<QuickAddTab>(initialTab);
  const [submitting, setSubmitting] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [recurrence, setRecurrence] = useState<TaskRecurrence>('none');
  const [dateTime, setDateTime] = useState(() => toLocalDateTimeInput());
  const [location, setLocation] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Groceries');
  const [txDate, setTxDate] = useState(() => toLocalDateInput());
  const [listId, setListId] = useState(shoppingLists[0]?.id ?? '');
  const [quantity, setQuantity] = useState('1');
  const [folder, setFolder] = useState('Personal');

  React.useEffect(() => {
    if (open) {
      setTab(initialTab);
      setTitle('');
      setDescription('');
      setAmount('');
      setLocation('');
      setDateTime(toLocalDateTimeInput());
      setTxDate(toLocalDateInput());
      setListId(shoppingLists[0]?.id ?? '');
      setCategory(initialTab === 'income' ? 'Salary' : 'Groceries');
    }
  }, [open, initialTab, shoppingLists]);

  if (!open) return null;

  const tabs: {
    id: QuickAddTab;
    label: string;
    icon: React.FC<{ className?: string }>;
    activeCls: string;
  }[] = [
    {
      id: 'task',
      label: 'Task',
      icon: CheckSquare,
      activeCls: 'bg-[#DCE8FF] dark:bg-[#1B2745] text-[#2563EB] dark:text-[#4385FF] shadow-xs',
    },
    {
      id: 'event',
      label: 'Event',
      icon: Calendar,
      activeCls: 'bg-[#EDE2FF] dark:bg-[#1B2745] text-[#7C3AED] dark:text-[#9B72FF] shadow-xs',
    },
    {
      id: 'expense',
      label: 'Expense',
      icon: IndianRupee,
      activeCls: 'bg-[#FFE2F0] dark:bg-[#1B2745] text-[#BE185D] dark:text-[#F47BAE] shadow-xs',
    },
    {
      id: 'income',
      label: 'Income',
      icon: IndianRupee,
      activeCls: 'bg-[#D5F5ED] dark:bg-[#1B2745] text-[#0D9488] dark:text-[#21C9AC] shadow-xs',
    },
    {
      id: 'item',
      label: 'List Item',
      icon: ShoppingCart,
      activeCls: 'bg-[#FFF0D3] dark:bg-[#1B2745] text-[#C26D08] dark:text-[#FFBC55] shadow-xs',
    },
    {
      id: 'note',
      label: 'Note',
      icon: FileText,
      activeCls: 'bg-[#FFE2F0] dark:bg-[#1B2745] text-[#BE185D] dark:text-[#F47BAE] shadow-xs',
    },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      onToast('error', 'Please enter a title.');
      return;
    }
    setSubmitting(true);
    try {
      if (tab === 'task') {
        const res = await authFetch('/api/tasks', {
          method: 'POST',
          body: JSON.stringify({
            title: title.trim(),
            description: description.trim() || null,
            priority,
            status: 'pending',
            dueAt: dateTime ? new Date(dateTime).toISOString() : null,
            recurrence,
          }),
        });
        if (!res.ok) throw new Error('Failed to create task');
      } else if (tab === 'event') {
        const res = await authFetch('/api/events', {
          method: 'POST',
          body: JSON.stringify({
            title: title.trim(),
            description: description.trim() || null,
            startAt: new Date(dateTime || Date.now()).toISOString(),
            location: location.trim() || null,
          }),
        });
        if (!res.ok) throw new Error('Failed to create event');
      } else if (tab === 'expense' || tab === 'income') {
        const num = Number(amount);
        if (!Number.isFinite(num) || num <= 0) {
          throw new Error('Amount must be greater than zero.');
        }
        const res = await authFetch('/api/transactions', {
          method: 'POST',
          body: JSON.stringify({
            type: tab,
            title: title.trim(),
            amount: num,
            category,
            transactionDate: txDate,
            notes: description.trim() || null,
          }),
        });
        if (!res.ok) throw new Error('Failed to record transaction');
      } else if (tab === 'item') {
        let targetListId = listId;
        if (!targetListId) {
          const listRes = await authFetch('/api/shopping-lists', {
            method: 'POST',
            body: JSON.stringify({ name: 'Groceries' }),
          });
          if (!listRes.ok) throw new Error('Failed to create default shopping list');
          const listData = await listRes.json();
          targetListId = listData.list.id;
        }
        const res = await authFetch(`/api/shopping-lists/${targetListId}/items`, {
          method: 'POST',
          body: JSON.stringify({
            name: title.trim(),
            quantity: Number(quantity || 1),
            estimatedPrice: Number(amount || 0),
          }),
        });
        if (!res.ok) throw new Error('Failed to add shopping item');
      } else if (tab === 'note') {
        const res = await authFetch('/api/notes', {
          method: 'POST',
          body: JSON.stringify({
            title: title.trim(),
            content: description,
            folder,
            isPinned: false,
          }),
        });
        if (!res.ok) throw new Error('Failed to save note');
      }

      await onSuccess();
      onToast('success', 'Saved to DayNest.');
      onClose();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Unable to save entry.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#080D1D]/75 p-4 backdrop-blur-sm">
      <div className="dn-modal-enter w-full max-w-lg rounded-2xl border border-indigo-200/80 dark:border-[#4385FF]/25 bg-[#EEF0FF] dark:bg-[#141D36] p-6 sm:p-7 shadow-2xl">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-heading text-[20px] font-semibold text-[#171A3A] dark:text-white">
              Quick Add
            </h2>
            <p className="mt-0.5 text-[14px] text-slate-600 dark:text-slate-400">
              Capture an entry directly to your DayNest workspace
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-500 hover:bg-[#DCE8FF] dark:hover:bg-[#1B2745] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-3 sm:grid-cols-6 gap-1.5 rounded-xl bg-[#E8EEFF] dark:bg-[#0B1023] p-1 border border-indigo-200/60 dark:border-white/10">
          {tabs.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setTab(t.id);
                  if (t.id === 'income') setCategory('Salary');
                  if (t.id === 'expense') setCategory('Groceries');
                }}
                className={`flex flex-col items-center justify-center gap-1 rounded-lg py-2.5 px-1.5 text-[13px] font-semibold transition-all cursor-pointer ${
                  tab === t.id
                    ? t.activeCls
                    : 'text-slate-600 dark:text-slate-400 hover:text-[#171A3A] dark:hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="truncate">{t.label}</span>
              </button>
            );
          })}
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className={labelBaseCls}>
              {tab === 'item' ? 'Item Name' : 'Title'}
            </label>
            <input
              type="text"
              required
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                tab === 'task'
                  ? 'Renew broadband plan'
                  : tab === 'event'
                    ? 'Dentist appointment'
                    : tab === 'expense'
                      ? 'Metro card recharge'
                      : tab === 'income'
                        ? 'Consulting invoice'
                        : tab === 'item'
                          ? 'Fresh Milk 1L'
                          : 'Weekend checklist'
              }
              className={inputBaseCls}
            />
          </div>

          {tab === 'task' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className={labelBaseCls}>Priority</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as TaskPriority)}
                  className={compactInputCls}
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
              <div>
                <label className={labelBaseCls}>Due</label>
                <input
                  type="datetime-local"
                  value={dateTime}
                  onChange={(e) => setDateTime(e.target.value)}
                  className={compactInputCls}
                />
              </div>
              <div>
                <label className={labelBaseCls}>Repeat</label>
                <select
                  value={recurrence}
                  onChange={(e) => setRecurrence(e.target.value as TaskRecurrence)}
                  className={compactInputCls}
                >
                  <option value="none">None</option>
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                </select>
              </div>
            </div>
          )}

          {tab === 'event' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={labelBaseCls}>Start Date &amp; Time</label>
                <input
                  type="datetime-local"
                  required
                  value={dateTime}
                  onChange={(e) => setDateTime(e.target.value)}
                  className={compactInputCls}
                />
              </div>
              <div>
                <label className={labelBaseCls}>Location</label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Optional"
                  className={compactInputCls}
                />
              </div>
            </div>
          )}

          {(tab === 'expense' || tab === 'income') && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className={labelBaseCls}>Amount ({currency})</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="500"
                  className={`${compactInputCls} font-mono`}
                />
              </div>
              <div>
                <label className={labelBaseCls}>Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className={compactInputCls}
                >
                  {(tab === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES).map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelBaseCls}>Date</label>
                <input
                  type="date"
                  required
                  value={txDate}
                  onChange={(e) => setTxDate(e.target.value)}
                  className={compactInputCls}
                />
              </div>
            </div>
          )}

          {tab === 'item' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className={labelBaseCls}>List</label>
                <select
                  value={listId}
                  onChange={(e) => setListId(e.target.value)}
                  className={compactInputCls}
                >
                  {shoppingLists.length === 0 ? (
                    <option value="">Groceries (new)</option>
                  ) : (
                    shoppingLists.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.name}
                      </option>
                    ))
                  )}
                </select>
              </div>
              <div>
                <label className={labelBaseCls}>Qty</label>
                <input
                  type="number"
                  step="0.1"
                  min="0.1"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className={`${compactInputCls} font-mono`}
                />
              </div>
              <div>
                <label className={labelBaseCls}>Est. Price ({currency})</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0"
                  className={`${compactInputCls} font-mono`}
                />
              </div>
            </div>
          )}

          {tab === 'note' && (
            <div>
              <label className={labelBaseCls}>Folder</label>
              <select
                value={folder}
                onChange={(e) => setFolder(e.target.value)}
                className={compactInputCls}
              >
                {['Personal', 'Work', 'Household', 'Finance', 'Ideas'].map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>
          )}

          {tab !== 'item' && (
            <div>
              <label className={labelBaseCls}>
                {tab === 'note' ? 'Content' : 'Notes (optional)'}
              </label>
              <textarea
                rows={tab === 'note' ? 4 : 2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={tab === 'note' ? 'Write your note...' : 'Optional details...'}
                className={inputBaseCls}
              />
            </div>
          )}

          <div className="pt-2 flex justify-end gap-3">
            <button type="button" onClick={onClose} className={secondaryBtnCls}>
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl dn-brand-gradient hover:opacity-95 active:scale-[0.98] px-5 py-2.5 text-[15px] font-semibold text-white shadow-md shadow-[#4385FF]/25 transition-all cursor-pointer disabled:opacity-60"
            >
              {submitting ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
