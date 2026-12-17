import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Edit3,
  IndianRupee,
  PiggyBank,
  Plus,
  Search,
  Trash2,
  TrendingDown,
  TrendingUp,
  Wallet,
  X,
} from 'lucide-react';
import { authFetch } from '../lib/firebase';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  formatMoney,
  formatShortDate,
  toLocalDateInput,
} from '../lib/format';
import { MODULE_ACCENTS } from '../lib/moduleTheme';
import type { Budget, SavingsGoal, Transaction } from '../types';
import { ConfirmDialog } from '../components/ConfirmDialog';
import {
  PageHeaderCard,
  ProgressTrack,
  compactInputCls,
  inputBaseCls,
  labelBaseCls,
  secondaryBtnCls,
  surfaceCardCls,
  tintedSurfaceCls,
} from '../components/ui/Primitives';

interface MoneyViewProps {
  transactions: Transaction[];
  budgets: Budget[];
  savingsGoals: SavingsGoal[];
  currency: string;
  onRefresh: () => Promise<void>;
  onToast: (type: 'success' | 'error', message: string) => void;
}

const CHART_COLORS = [
  '#F47BAE',
  '#21C9AC',
  '#9B72FF',
  '#FFBC55',
  '#4385FF',
  '#10B981',
  '#EC4899',
];

const ChartTooltip: React.FC<{
  active?: boolean;
  payload?: { name?: string; value?: number; color?: string }[];
  label?: string;
  currency: string;
}> = ({ active, payload, label, currency }) => {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded-xl border border-indigo-200/90 dark:border-[#4385FF]/25 bg-[#EEF0FF]/95 dark:bg-[#141D36]/95 px-4 py-3 shadow-xl backdrop-blur-md text-[13.5px]">
      {label && (
        <p className="font-heading font-semibold text-[#171A3A] dark:text-white mb-1.5">
          {label}
        </p>
      )}
      <div className="space-y-1">
        {payload.map((entry, i) => (
          <div key={i} className="flex items-center justify-between gap-5">
            <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
              <span
                className="h-2 w-2 rounded-full shrink-0"
                style={{ backgroundColor: entry.color || '#21C9AC' }}
              />
              {entry.name}
            </span>
            <span className="font-mono font-bold text-[#171A3A] dark:text-white tabular-nums">
              {formatMoney(Number(entry.value ?? 0), currency)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export const MoneyView: React.FC<MoneyViewProps> = ({
  transactions,
  budgets,
  savingsGoals,
  currency,
  onRefresh,
  onToast,
}) => {
  const accent = MODULE_ACCENTS.money;
  const currentMonthKey = new Date().toISOString().slice(0, 7);
  const [selectedMonth, setSelectedMonth] = useState(currentMonthKey);
  const [chartType, setChartType] = useState<'area' | 'bar' | 'line'>('area');
  const [typeFilter, setTypeFilter] = useState<'all' | 'income' | 'expense'>('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [search, setSearch] = useState('');

  const [txModalOpen, setTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [budgetModalOpen, setBudgetModalOpen] = useState(false);
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<{
    kind: 'transaction' | 'budget' | 'goal';
    id: string;
    label: string;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [txForm, setTxForm] = useState({
    type: 'expense' as 'income' | 'expense',
    title: '',
    amount: '',
    category: 'Groceries',
    transactionDate: toLocalDateInput(),
    notes: '',
  });

  const [budgetForm, setBudgetForm] = useState({
    category: 'Groceries',
    amount: '',
  });

  const [goalForm, setGoalForm] = useState({
    title: '',
    targetAmount: '',
    savedAmount: '0',
    targetDate: '',
  });

  const monthTransactions = useMemo(
    () => transactions.filter((t) => t.transactionDate.startsWith(selectedMonth)),
    [transactions, selectedMonth],
  );

  const monthIncome = useMemo(
    () =>
      monthTransactions
        .filter((t) => t.type === 'income')
        .reduce((sum, t) => sum + Number(t.amount || 0), 0),
    [monthTransactions],
  );

  const monthExpense = useMemo(
    () =>
      monthTransactions
        .filter((t) => t.type === 'expense')
        .reduce((sum, t) => sum + Number(t.amount || 0), 0),
    [monthTransactions],
  );

  const filteredTransactions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return monthTransactions.filter((t) => {
      if (typeFilter !== 'all' && t.type !== typeFilter) return false;
      if (categoryFilter !== 'all' && t.category !== categoryFilter) return false;
      if (
        q &&
        !t.title.toLowerCase().includes(q) &&
        !t.category.toLowerCase().includes(q) &&
        !(t.notes ?? '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [monthTransactions, typeFilter, categoryFilter, search]);

  const monthBudgets = useMemo(
    () => budgets.filter((b) => b.month.startsWith(selectedMonth)),
    [budgets, selectedMonth],
  );

  const expenseByCategory = useMemo(() => {
    const map = new Map<string, number>();
    monthTransactions
      .filter((t) => t.type === 'expense')
      .forEach((t) => {
        map.set(t.category, (map.get(t.category) ?? 0) + Number(t.amount || 0));
      });
    return Array.from(map.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [monthTransactions]);

  const sixMonthSeries = useMemo(() => {
    const months: {
      key: string;
      label: string;
      income: number;
      expense: number;
      net: number;
    }[] = [];
    const base = new Date(`${selectedMonth}-01T00:00:00`);
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(base.getFullYear(), base.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
      const inSum = transactions
        .filter((t) => t.transactionDate.startsWith(key) && t.type === 'income')
        .reduce((s, t) => s + Number(t.amount || 0), 0);
      const outSum = transactions
        .filter((t) => t.transactionDate.startsWith(key) && t.type === 'expense')
        .reduce((s, t) => s + Number(t.amount || 0), 0);
      months.push({ key, label, income: inSum, expense: outSum, net: inSum - outSum });
    }
    return months;
  }, [transactions, selectedMonth]);

  const openTxModal = (type: 'income' | 'expense', existing?: Transaction) => {
    if (existing) {
      setEditingTx(existing);
      setTxForm({
        type: existing.type,
        title: existing.title,
        amount: existing.amount,
        category: existing.category,
        transactionDate: existing.transactionDate,
        notes: existing.notes ?? '',
      });
    } else {
      setEditingTx(null);
      setTxForm({
        type,
        title: '',
        amount: '',
        category: type === 'income' ? 'Salary' : 'Groceries',
        transactionDate: toLocalDateInput(),
        notes: '',
      });
    }
    setTxModalOpen(true);
  };

  const handleSaveTx = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(txForm.amount);
    if (!txForm.title.trim() || !Number.isFinite(num) || num <= 0) {
      onToast('error', 'Enter a valid title and amount greater than zero.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await authFetch(
        editingTx ? `/api/transactions/${editingTx.id}` : '/api/transactions',
        {
          method: editingTx ? 'PATCH' : 'POST',
          body: JSON.stringify({
            type: txForm.type,
            title: txForm.title.trim(),
            amount: num,
            category: txForm.category,
            transactionDate: txForm.transactionDate,
            notes: txForm.notes.trim() || null,
          }),
        },
      );
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to save transaction');
      }
      await onRefresh();
      setTxModalOpen(false);
      onToast('success', editingTx ? 'Transaction updated.' : 'Transaction recorded.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Unable to save transaction.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(budgetForm.amount);
    if (!Number.isFinite(num) || num <= 0) {
      onToast('error', 'Budget amount must be greater than zero.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await authFetch('/api/budgets', {
        method: 'POST',
        body: JSON.stringify({
          category: budgetForm.category,
          amount: num,
          month: `${selectedMonth}-01`,
        }),
      });
      if (!res.ok) throw new Error('Failed to save budget');
      await onRefresh();
      setBudgetModalOpen(false);
      onToast('success', `Monthly budget saved for ${budgetForm.category}.`);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Unable to save budget.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = Number(goalForm.targetAmount);
    const saved = Number(goalForm.savedAmount || 0);
    if (!goalForm.title.trim() || !Number.isFinite(target) || target <= 0) {
      onToast('error', 'Goal title and valid target amount are required.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await authFetch(
        editingGoal ? `/api/savings-goals/${editingGoal.id}` : '/api/savings-goals',
        {
          method: editingGoal ? 'PATCH' : 'POST',
          body: JSON.stringify({
            title: goalForm.title.trim(),
            targetAmount: target,
            savedAmount: saved,
            targetDate: goalForm.targetDate || null,
          }),
        },
      );
      if (!res.ok) throw new Error('Failed to save savings goal');
      await onRefresh();
      setGoalModalOpen(false);
      onToast('success', editingGoal ? 'Savings goal updated.' : 'Savings goal created.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Unable to save goal.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteConfirm) return;
    setSubmitting(true);
    try {
      const url =
        deleteConfirm.kind === 'transaction'
          ? `/api/transactions/${deleteConfirm.id}`
          : deleteConfirm.kind === 'budget'
            ? `/api/budgets/${deleteConfirm.id}`
            : `/api/savings-goals/${deleteConfirm.id}`;
      const res = await authFetch(url, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete record');
      await onRefresh();
      setDeleteConfirm(null);
      onToast('success', 'Record deleted.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Unable to delete record.');
    } finally {
      setSubmitting(false);
    }
  };

  const allCategories = Array.from(new Set([...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES]));
  const netBalance = monthIncome - monthExpense;
  const savingsRatePct =
    monthIncome > 0 ? Math.round(((monthIncome - monthExpense) / monthIncome) * 100) : 0;

  return (
    <div className="space-y-6">
      <PageHeaderCard
        icon={<IndianRupee className="h-5 w-5" />}
        headerGradientCls={accent.headerGradient}
        title="My Money"
        subtitle={`Track income, expenses, monthly category budgets, and savings goals in ${currency}.`}
        actions={
          <>
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              aria-label="Select month"
              className="rounded-xl border border-white/25 bg-white/15 px-3.5 py-2.5 text-[14px] font-semibold text-white backdrop-blur-sm focus:outline-none [color-scheme:dark]"
            />
            <button
              type="button"
              onClick={() => openTxModal('income')}
              className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/18 px-4 py-2.5 text-[15px] font-semibold text-white hover:bg-white/28 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              <span>Add Income</span>
            </button>
            <button
              type="button"
              onClick={() => openTxModal('expense')}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4.5 py-2.5 text-[15px] font-semibold text-[#0F5147] shadow-lg hover:bg-[#D5F5ED] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
            >
              <Plus className="h-4 w-4 text-[#0D9488]" />
              <span>Add Expense</span>
            </button>
          </>
        }
      />

      {/* Colorful Summary KPI Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className={`${tintedSurfaceCls.teal} p-6 flex flex-col justify-between`}>
          <div className="flex items-center justify-between">
            <span className="text-[17px] font-semibold text-[#0F5147] dark:text-[#21C9AC]">
              Monthly Income
            </span>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0D9488] text-white shadow-xs">
              <TrendingUp className="h-5 w-5" />
            </span>
          </div>
          <p className="mt-4 font-mono text-[28px] sm:text-[31px] font-bold leading-none text-[#047857] dark:text-[#21C9AC] tabular-nums">
            {formatMoney(monthIncome, currency)}
          </p>
        </div>

        <div className={`${tintedSurfaceCls.pink} p-6 flex flex-col justify-between`}>
          <div className="flex items-center justify-between">
            <span className="text-[17px] font-semibold text-[#831843] dark:text-[#F47BAE]">
              Monthly Expenses
            </span>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#DB2777] text-white shadow-xs">
              <TrendingDown className="h-5 w-5" />
            </span>
          </div>
          <p className="mt-4 font-mono text-[28px] sm:text-[31px] font-bold leading-none text-[#BE185D] dark:text-[#F47BAE] tabular-nums">
            {formatMoney(monthExpense, currency)}
          </p>
        </div>

        <div className={`${tintedSurfaceCls.blue} p-6 flex flex-col justify-between`}>
          <div className="flex items-center justify-between">
            <span className="text-[17px] font-semibold text-[#1E3A8A] dark:text-[#4385FF]">
              Net Balance
            </span>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2563EB] text-white shadow-xs">
              <Wallet className="h-5 w-5" />
            </span>
          </div>
          <div className="mt-4 flex items-baseline justify-between gap-2">
            <p
              className={`font-mono text-[28px] sm:text-[31px] font-bold leading-none tabular-nums ${
                netBalance >= 0
                  ? 'text-[#0F172A] dark:text-white'
                  : 'text-[#BE185D] dark:text-[#F47BAE]'
              }`}
            >
              {formatMoney(netBalance, currency)}
            </p>
            {monthIncome > 0 && (
              <span className="font-mono text-[14px] font-bold text-[#047857] dark:text-[#21C9AC] tabular-nums">
                {savingsRatePct}% saved
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Advanced Recharts Visualizations */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className={`lg:col-span-2 ${tintedSurfaceCls.teal} p-6 sm:p-7`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-heading text-[19px] sm:text-[21px] font-semibold text-[#0A2622] dark:text-white">
                6-Month Cash Flow
              </h2>
              <p className="mt-1 text-[14px] text-[#0F5147]/80 dark:text-slate-300">
                Aqua Teal income · Rose expenses · Electric Blue net balance
              </p>
            </div>
            <div className="flex items-center gap-1 rounded-xl bg-white/65 dark:bg-[#0B1023] p-1 border border-[#21C9AC]/25">
              {(['area', 'bar', 'line'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setChartType(mode)}
                  className={`rounded-lg px-3 py-1.5 text-[14px] font-semibold capitalize transition-all cursor-pointer whitespace-nowrap ${
                    chartType === mode
                      ? 'dn-finance-gradient text-white shadow-xs'
                      : 'text-[#0F5147] dark:text-slate-300 hover:bg-white/60 dark:hover:bg-[#1B2745]'
                  }`}
                >
                  {mode === 'area' ? 'Area' : mode === 'bar' ? 'Bars' : 'Net Line'}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5 h-68 w-full rounded-xl bg-white/50 dark:bg-[#141D36]/75 p-3">
            <ResponsiveContainer width="100%" height="100%">
              {chartType === 'area' ? (
                <AreaChart data={sixMonthSeries}>
                  <defs>
                    <linearGradient id="dnIncomeArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#21C9AC" stopOpacity={0.42} />
                      <stop offset="95%" stopColor="#21C9AC" stopOpacity={0.03} />
                    </linearGradient>
                    <linearGradient id="dnExpenseArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#F47BAE" stopOpacity={0.36} />
                      <stop offset="95%" stopColor="#F47BAE" stopOpacity={0.03} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#64748B" strokeOpacity={0.18} />
                  <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <Tooltip content={<ChartTooltip currency={currency} />} />
                  <Area
                    type="monotone"
                    dataKey="income"
                    name="Income"
                    stroke="#0D9488"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#dnIncomeArea)"
                  />
                  <Area
                    type="monotone"
                    dataKey="expense"
                    name="Expense"
                    stroke="#EC4899"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#dnExpenseArea)"
                  />
                </AreaChart>
              ) : chartType === 'bar' ? (
                <BarChart data={sixMonthSeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#64748B" strokeOpacity={0.18} />
                  <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <Tooltip content={<ChartTooltip currency={currency} />} />
                  <Bar dataKey="income" name="Income" fill="#21C9AC" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="expense" name="Expense" fill="#F47BAE" radius={[6, 6, 0, 0]} />
                </BarChart>
              ) : (
                <LineChart data={sixMonthSeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#64748B" strokeOpacity={0.18} />
                  <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 12, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <Tooltip content={<ChartTooltip currency={currency} />} />
                  <Line
                    type="monotone"
                    dataKey="net"
                    name="Net Cash Flow"
                    stroke="#4385FF"
                    strokeWidth={2.75}
                    dot={{ r: 4, fill: '#4385FF', strokeWidth: 2, stroke: '#FFFFFF' }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>

        {/* Expense Breakdown Donut — Violet Tinted */}
        <div className={`${tintedSurfaceCls.violet} p-6 sm:p-7 flex flex-col justify-between`}>
          <div>
            <h2 className="font-heading text-[19px] sm:text-[21px] font-semibold text-[#1C103A] dark:text-white">
              Category Spending
            </h2>
            <p className="mt-1 text-[14px] text-[#4C1D95]/80 dark:text-slate-300">
              {selectedMonth} expense distribution
            </p>
          </div>

          {expenseByCategory.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-[14px] text-[#4C1D95]/75 dark:text-slate-300">
              No expenses recorded in this month.
            </div>
          ) : (
            <>
              <div className="relative mt-2 h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={expenseByCategory}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={78}
                      paddingAngle={3}
                    >
                      {expenseByCategory.map((entry, idx) => (
                        <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip content={<ChartTooltip currency={currency} />} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-[12px] font-semibold text-slate-500 dark:text-slate-400">
                    Total Spent
                  </span>
                  <span className="font-mono text-[14px] font-bold text-[#1C103A] dark:text-white tabular-nums">
                    {formatMoney(monthExpense, currency)}
                  </span>
                </div>
              </div>
              <div className="mt-3 space-y-2.5">
                {expenseByCategory.slice(0, 4).map((cat, idx) => {
                  const share =
                    monthExpense > 0 ? Math.round((cat.value / monthExpense) * 100) : 0;
                  return (
                    <div key={cat.name} className="flex items-center justify-between text-[14px] gap-2">
                      <span className="flex items-center gap-2 text-[#1C103A] dark:text-slate-200 truncate font-medium">
                        <span
                          className="h-2.5 w-2.5 rounded-xs shrink-0"
                          style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                        />
                        <span className="truncate">{cat.name}</span>
                      </span>
                      <span className="font-mono font-bold text-[#1C103A] dark:text-white tabular-nums shrink-0">
                        {share}% · {formatMoney(cat.value, currency)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Budgets & Savings Goals */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className={`${tintedSurfaceCls.teal} p-6 sm:p-7`}>
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-[19px] sm:text-[21px] font-semibold text-[#0A2622] dark:text-white">
              Monthly Budgets
            </h2>
            <button
              type="button"
              onClick={() => {
                setBudgetForm({ category: 'Groceries', amount: '' });
                setBudgetModalOpen(true);
              }}
              className="text-[14px] font-semibold text-[#0D9488] dark:text-[#21C9AC] hover:underline cursor-pointer"
            >
              + Set Budget
            </button>
          </div>
          {monthBudgets.length === 0 ? (
            <p className="mt-4 text-[14px] sm:text-[15px] text-[#0F5147]/80 dark:text-slate-300">
              No budgets set for {selectedMonth}. Set a category limit to monitor spending.
            </p>
          ) : (
            <div className="mt-4 space-y-4">
              {monthBudgets.map((b) => {
                const limit = Number(b.amount || 0);
                const spent = monthTransactions
                  .filter((t) => t.type === 'expense' && t.category === b.category)
                  .reduce((s, t) => s + Number(t.amount || 0), 0);
                const pct = limit > 0 ? Math.min(100, Math.round((spent / limit) * 100)) : 0;
                const over = spent > limit;
                return (
                  <div
                    key={b.id}
                    className="rounded-xl border border-white/60 dark:border-[#21C9AC]/18 bg-white/65 dark:bg-[#1B2745]/80 p-4 space-y-2.5"
                  >
                    <div className="flex items-center justify-between text-[15px]">
                      <span className="font-semibold text-[#0A2622] dark:text-slate-100">
                        {b.category}
                      </span>
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono text-[14px] tabular-nums text-[#0F5147] dark:text-slate-300 font-semibold">
                          {formatMoney(spent, currency)} / {formatMoney(limit, currency)}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setDeleteConfirm({
                              kind: 'budget',
                              id: b.id,
                              label: `${b.category} budget`,
                            })
                          }
                          className="text-slate-400 hover:text-[#BE185D] cursor-pointer"
                          aria-label="Delete budget"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                    <ProgressTrack
                      value={pct}
                      heightCls="h-2.5"
                      trackCls="bg-white/80 dark:bg-[#141D36]"
                      barCls={
                        over
                          ? 'bg-[#F47BAE]'
                          : pct >= 80
                            ? 'bg-[#FFBC55]'
                            : 'dn-finance-gradient'
                      }
                    />
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className={`${tintedSurfaceCls.blue} p-6 sm:p-7`}>
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-[19px] sm:text-[21px] font-semibold text-[#0F172A] dark:text-white">
              Savings Goals
            </h2>
            <button
              type="button"
              onClick={() => {
                setEditingGoal(null);
                setGoalForm({ title: '', targetAmount: '', savedAmount: '0', targetDate: '' });
                setGoalModalOpen(true);
              }}
              className="text-[14px] font-semibold text-[#2563EB] dark:text-[#4385FF] hover:underline cursor-pointer"
            >
              + New Goal
            </button>
          </div>
          {savingsGoals.length === 0 ? (
            <p className="mt-4 text-[14px] sm:text-[15px] text-[#1E3A8A]/80 dark:text-slate-300">
              Create a savings goal for an emergency fund, travel, or home purchase.
            </p>
          ) : (
            <div className="mt-4 space-y-4">
              {savingsGoals.map((g) => {
                const target = Number(g.targetAmount || 0);
                const saved = Number(g.savedAmount || 0);
                const pct = target > 0 ? Math.min(100, Math.round((saved / target) * 100)) : 0;
                return (
                  <div
                    key={g.id}
                    className="rounded-xl border border-white/65 dark:border-[#4385FF]/20 bg-white/70 dark:bg-[#1B2745]/85 p-4 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#2563EB] text-white shrink-0">
                          <PiggyBank className="h-4 w-4" />
                        </span>
                        <span className="text-[16px] font-semibold text-[#0F172A] dark:text-white truncate">
                          {g.title}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingGoal(g);
                            setGoalForm({
                              title: g.title,
                              targetAmount: g.targetAmount,
                              savedAmount: g.savedAmount,
                              targetDate: g.targetDate ?? '',
                            });
                            setGoalModalOpen(true);
                          }}
                          className="p-1.5 text-slate-500 hover:text-[#171A3A] dark:hover:text-white cursor-pointer"
                          aria-label="Edit goal"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setDeleteConfirm({
                              kind: 'goal',
                              id: g.id,
                              label: g.title,
                            })
                          }
                          className="p-1.5 text-slate-500 hover:text-[#BE185D] cursor-pointer"
                          aria-label="Delete goal"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-[14px] text-slate-600 dark:text-slate-300 font-mono tabular-nums font-semibold">
                      <span>
                        {formatMoney(saved, currency)} of {formatMoney(target, currency)}
                      </span>
                      <span>{pct}%</span>
                    </div>
                    <ProgressTrack
                      value={pct}
                      barCls="dn-finance-gradient"
                      trackCls="bg-[#DCE8FF] dark:bg-[#141D36]"
                      heightCls="h-2.5"
                    />
                    {g.targetDate && (
                      <p className="text-[13px] text-slate-600 dark:text-slate-400">
                        Target date: {formatShortDate(g.targetDate)}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Transaction History */}
      <div className={`${surfaceCardCls} p-6 sm:p-7 space-y-4`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <h2 className="font-heading text-[19px] sm:text-[21px] font-semibold text-[#171A3A] dark:text-white">
            Transaction History ({filteredTransactions.length})
          </h2>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#0D9488] dark:text-[#21C9AC]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search transactions..."
                className="rounded-xl border border-indigo-200 dark:border-[#4385FF]/25 bg-[#F7F8FF] dark:bg-[#1B2745] pl-10 pr-3.5 py-2 text-[14px] text-[#0F172A] dark:text-white focus:border-[#21C9AC] focus:outline-none"
              />
            </div>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as 'all' | 'income' | 'expense')}
              className="rounded-xl border border-indigo-200 dark:border-[#4385FF]/25 bg-[#F7F8FF] dark:bg-[#1B2745] px-3 py-2 text-[14px] font-semibold text-[#171A3A] dark:text-slate-200"
            >
              <option value="all">All Types</option>
              <option value="income">Income</option>
              <option value="expense">Expense</option>
            </select>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-xl border border-indigo-200 dark:border-[#4385FF]/25 bg-[#F7F8FF] dark:bg-[#1B2745] px-3 py-2 text-[14px] font-semibold text-[#171A3A] dark:text-slate-200"
            >
              <option value="all">All Categories</option>
              {allCategories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        {filteredTransactions.length === 0 ? (
          <p className="py-8 text-center text-[14px] text-slate-600 dark:text-slate-300">
            No transactions found for this filter.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-indigo-200/70 dark:border-white/10 bg-white/75 dark:bg-[#1B2745]/55">
            <table className="w-full text-left text-[15px]">
              <thead>
                <tr className="border-b border-indigo-200/70 dark:border-white/10 text-[13.5px] font-semibold text-[#171A3A] dark:text-slate-300 bg-[#DCE8FF]/60 dark:bg-[#1B2745]">
                  <th className="py-3.5 px-4">Title</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Date</th>
                  <th className="py-3.5 px-4 text-right">Amount</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-indigo-100/75 dark:divide-white/8">
                {filteredTransactions.map((tx) => (
                  <tr
                    key={tx.id}
                    className="hover:bg-[#DCE8FF]/40 dark:hover:bg-[#233158]/60 transition-colors"
                  >
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-[#0F172A] dark:text-white">{tx.title}</p>
                      {tx.notes && (
                        <p className="mt-0.5 text-[13.5px] text-slate-600 dark:text-slate-400 truncate max-w-xs">
                          {tx.notes}
                        </p>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-[14px] font-medium text-slate-700 dark:text-slate-300">
                      {tx.category}
                    </td>
                    <td className="py-3.5 px-4 text-[14px] font-mono text-slate-600 dark:text-slate-400 tabular-nums">
                      {formatShortDate(tx.transactionDate)}
                    </td>
                    <td
                      className={`py-3.5 px-4 text-right font-mono text-[15px] font-bold tabular-nums ${
                        tx.type === 'income'
                          ? 'text-[#047857] dark:text-[#21C9AC]'
                          : 'text-[#BE185D] dark:text-[#F47BAE]'
                      }`}
                    >
                      {tx.type === 'income' ? '+' : '-'}
                      {formatMoney(tx.amount, currency)}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openTxModal(tx.type, tx)}
                          className="rounded-lg p-1.5 text-slate-500 hover:text-[#171A3A] dark:hover:text-white cursor-pointer"
                          aria-label="Edit transaction"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setDeleteConfirm({
                              kind: 'transaction',
                              id: tx.id,
                              label: tx.title,
                            })
                          }
                          className="rounded-lg p-1.5 text-slate-500 hover:text-[#BE185D] cursor-pointer"
                          aria-label="Delete transaction"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Transaction Modal */}
      {txModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#080D1D]/75 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleSaveTx}
            className="dn-modal-enter w-full max-w-md rounded-2xl border border-[#21C9AC]/35 bg-[#EEF0FF] dark:bg-[#141D36] p-6 sm:p-7 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-[19px] sm:text-[20px] font-semibold text-[#171A3A] dark:text-white">
                {editingTx
                  ? 'Edit Transaction'
                  : txForm.type === 'income'
                    ? 'Add Income'
                    : 'Add Expense'}
              </h2>
              <button
                type="button"
                onClick={() => setTxModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-[#DCE8FF] dark:hover:bg-[#1B2745]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {(['expense', 'income'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() =>
                    setTxForm((s) => ({
                      ...s,
                      type: t,
                      category: t === 'income' ? 'Salary' : 'Groceries',
                    }))
                  }
                  className={`rounded-xl border py-2.5 text-[14px] font-semibold capitalize cursor-pointer transition-colors ${
                    txForm.type === t
                      ? t === 'income'
                        ? 'border-[#21C9AC] bg-[#D5F5ED] dark:bg-[#112636] text-[#047857] dark:text-[#21C9AC]'
                        : 'border-[#F47BAE] bg-[#FFE2F0] dark:bg-[#281734] text-[#BE185D] dark:text-[#F47BAE]'
                      : 'border-indigo-200 dark:border-white/15 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            <div>
              <label className={labelBaseCls}>Title</label>
              <input
                type="text"
                required
                value={txForm.title}
                onChange={(e) => setTxForm((s) => ({ ...s, title: e.target.value }))}
                placeholder={txForm.type === 'income' ? 'Monthly Salary' : 'Weekly Vegetables'}
                className={inputBaseCls}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className={labelBaseCls}>Amount ({currency})</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={txForm.amount}
                  onChange={(e) => setTxForm((s) => ({ ...s, amount: e.target.value }))}
                  placeholder="1250"
                  className={`${inputBaseCls} font-mono`}
                />
              </div>
              <div>
                <label className={labelBaseCls}>Date</label>
                <input
                  type="date"
                  required
                  value={txForm.transactionDate}
                  onChange={(e) => setTxForm((s) => ({ ...s, transactionDate: e.target.value }))}
                  className={inputBaseCls}
                />
              </div>
            </div>

            <div>
              <label className={labelBaseCls}>Category</label>
              <select
                value={txForm.category}
                onChange={(e) => setTxForm((s) => ({ ...s, category: e.target.value }))}
                className={inputBaseCls}
              >
                {(txForm.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelBaseCls}>Notes (optional)</label>
              <input
                type="text"
                value={txForm.notes}
                onChange={(e) => setTxForm((s) => ({ ...s, notes: e.target.value }))}
                placeholder="UPI / card / receipt reference"
                className={inputBaseCls}
              />
            </div>

            <div className="pt-2 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setTxModalOpen(false)}
                className={secondaryBtnCls}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl dn-finance-gradient px-5 py-2.5 text-[15px] font-semibold text-white hover:opacity-95 cursor-pointer disabled:opacity-60"
              >
                {submitting ? 'Saving...' : 'Save Transaction'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Budget Modal */}
      {budgetModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#080D1D]/75 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleSaveBudget}
            className="dn-modal-enter w-full max-w-sm rounded-2xl border border-[#21C9AC]/35 bg-[#EEF0FF] dark:bg-[#141D36] p-6 sm:p-7 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-[19px] font-semibold text-[#171A3A] dark:text-white">
                Set Monthly Budget ({selectedMonth})
              </h2>
              <button
                type="button"
                onClick={() => setBudgetModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-[#DCE8FF] dark:hover:bg-[#1B2745]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div>
              <label className={labelBaseCls}>Category</label>
              <select
                value={budgetForm.category}
                onChange={(e) => setBudgetForm((s) => ({ ...s, category: e.target.value }))}
                className={inputBaseCls}
              >
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelBaseCls}>Monthly Limit ({currency})</label>
              <input
                type="number"
                min="1"
                step="0.01"
                required
                value={budgetForm.amount}
                onChange={(e) => setBudgetForm((s) => ({ ...s, amount: e.target.value }))}
                placeholder="10000"
                className={`${inputBaseCls} font-mono`}
              />
            </div>
            <div className="pt-2 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setBudgetModalOpen(false)}
                className={secondaryBtnCls}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl dn-finance-gradient px-5 py-2.5 text-[15px] font-semibold text-white hover:opacity-95 cursor-pointer"
              >
                Save Budget
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Savings Goal Modal */}
      {goalModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#080D1D]/75 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleSaveGoal}
            className="dn-modal-enter w-full max-w-md rounded-2xl border border-[#4385FF]/35 bg-[#EEF0FF] dark:bg-[#141D36] p-6 sm:p-7 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-[19px] sm:text-[20px] font-semibold text-[#171A3A] dark:text-white">
                {editingGoal ? 'Update Savings Goal' : 'New Savings Goal'}
              </h2>
              <button
                type="button"
                onClick={() => setGoalModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-[#DCE8FF] dark:hover:bg-[#1B2745]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div>
              <label className={labelBaseCls}>Goal Name</label>
              <input
                type="text"
                required
                value={goalForm.title}
                onChange={(e) => setGoalForm((s) => ({ ...s, title: e.target.value }))}
                placeholder="Emergency Reserve"
                className={inputBaseCls}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className={labelBaseCls}>Target ({currency})</label>
                <input
                  type="number"
                  min="1"
                  step="0.01"
                  required
                  value={goalForm.targetAmount}
                  onChange={(e) => setGoalForm((s) => ({ ...s, targetAmount: e.target.value }))}
                  placeholder="100000"
                  className={`${inputBaseCls} font-mono`}
                />
              </div>
              <div>
                <label className={labelBaseCls}>Saved So Far ({currency})</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={goalForm.savedAmount}
                  onChange={(e) => setGoalForm((s) => ({ ...s, savedAmount: e.target.value }))}
                  className={`${inputBaseCls} font-mono`}
                />
              </div>
            </div>
            <div>
              <label className={labelBaseCls}>Target Date (optional)</label>
              <input
                type="date"
                value={goalForm.targetDate}
                onChange={(e) => setGoalForm((s) => ({ ...s, targetDate: e.target.value }))}
                className={inputBaseCls}
              />
            </div>
            <div className="pt-2 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setGoalModalOpen(false)}
                className={secondaryBtnCls}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl dn-finance-gradient px-5 py-2.5 text-[15px] font-semibold text-white hover:opacity-95 cursor-pointer"
              >
                Save Goal
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteConfirm)}
        title="Delete record"
        message={`Permanently delete "${deleteConfirm?.label ?? ''}"?`}
        loading={submitting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteConfirm(null)}
      />
    </div>
  );
};
