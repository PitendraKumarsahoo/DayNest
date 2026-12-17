import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { requireAuth, type AuthRequest } from './src/middleware/auth.ts';
import {
  addShoppingItem,
  clearPurchasedShoppingItems,
  createEvent,
  createNote,
  createSavingsGoal,
  createShoppingList,
  createTask,
  createTransaction,
  deleteAccountData,
  deleteBudget,
  deleteEvent,
  deleteNote,
  deleteNotification,
  deleteSavingsGoal,
  deleteShoppingItem,
  deleteShoppingList,
  deleteTask,
  deleteTransaction,
  ensureProfile,
  exportAccountData,
  getDashboardBootstrap,
  listBudgets,
  listEvents,
  listNotes,
  listNotifications,
  listSavingsGoals,
  listShoppingListsWithItems,
  listTasks,
  listTransactions,
  markAllNotificationsRead,
  markNotificationRead,
  updateEvent,
  updateNote,
  updateProfile,
  updateSavingsGoal,
  updateShoppingItem,
  updateShoppingList,
  updateTask,
  updateTransaction,
  upsertBudget,
} from './src/db/queries.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '2mb' }));

const VALID_PRIORITIES = new Set(['low', 'medium', 'high']);
const VALID_STATUSES = new Set(['pending', 'in_progress', 'completed']);
const VALID_RECURRENCE = new Set(['none', 'daily', 'weekly', 'monthly']);
const VALID_TX_TYPES = new Set(['income', 'expense']);
const VALID_THEMES = new Set(['light', 'dark', 'system']);

function parseOptionalDate(val: unknown): Date | null {
  if (val === null || val === undefined || val === '') return null;
  if (typeof val !== 'string') return null;
  const parsed = new Date(val);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function isValidIsoDate(val: unknown): val is string {
  return typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val);
}

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'DayNest' });
});

// --- PROFILE & ACCOUNT ---
app.get('/api/profile', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    const email = req.user!.email ?? '';
    const profile = await ensureProfile(
      uid,
      email,
      req.user!.name ?? null,
      req.user!.picture ?? null,
    );
    res.json({ profile });
  } catch (error) {
    console.error('GET /api/profile failed:', error);
    res.status(500).json({ error: 'Failed to load profile' });
  }
});

app.patch('/api/profile', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    const email = req.user!.email ?? '';
    await ensureProfile(uid, email, req.user!.name ?? null, req.user!.picture ?? null);

    const {
      fullName,
      currency,
      timezone,
      theme,
      notificationsEnabled,
      emailReminders,
      onboardingCompleted,
    } = req.body ?? {};

    if (theme !== undefined && !VALID_THEMES.has(theme)) {
      res.status(400).json({ error: 'Invalid theme selection' });
      return;
    }
    if (currency !== undefined && (typeof currency !== 'string' || currency.trim().length > 8)) {
      res.status(400).json({ error: 'Invalid currency code' });
      return;
    }

    const profile = await updateProfile(uid, {
      fullName: typeof fullName === 'string' ? fullName.trim() : undefined,
      currency: typeof currency === 'string' ? currency.trim().toUpperCase() : undefined,
      timezone: typeof timezone === 'string' ? timezone.trim() : undefined,
      theme,
      notificationsEnabled:
        typeof notificationsEnabled === 'boolean' ? notificationsEnabled : undefined,
      emailReminders: typeof emailReminders === 'boolean' ? emailReminders : undefined,
      onboardingCompleted:
        typeof onboardingCompleted === 'boolean' ? onboardingCompleted : undefined,
    });

    res.json({ profile });
  } catch (error) {
    console.error('PATCH /api/profile failed:', error);
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

app.get('/api/account/export', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    const data = await exportAccountData(uid);
    res.json(data);
  } catch (error) {
    console.error('GET /api/account/export failed:', error);
    res.status(500).json({ error: 'Failed to export account data' });
  }
});

app.delete('/api/account', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    await deleteAccountData(uid);
    res.json({ deleted: true });
  } catch (error) {
    console.error('DELETE /api/account failed:', error);
    res.status(500).json({ error: 'Failed to delete account data' });
  }
});

// --- DASHBOARD ---
app.get('/api/dashboard', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    await ensureProfile(
      uid,
      req.user!.email ?? '',
      req.user!.name ?? null,
      req.user!.picture ?? null,
    );
    const data = await getDashboardBootstrap(uid);
    res.json(data);
  } catch (error) {
    console.error('GET /api/dashboard failed:', error);
    res.status(500).json({ error: 'Failed to load dashboard' });
  }
});

// --- TASKS ---
app.get('/api/tasks', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    await ensureProfile(uid, req.user!.email ?? '');
    const items = await listTasks(uid);
    res.json({ tasks: items });
  } catch (error) {
    console.error('GET /api/tasks failed:', error);
    res.status(500).json({ error: 'Failed to fetch tasks' });
  }
});

app.post('/api/tasks', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    await ensureProfile(uid, req.user!.email ?? '');
    const { title, description, priority, status, dueAt, recurrence } = req.body ?? {};
    if (typeof title !== 'string' || !title.trim()) {
      res.status(400).json({ error: 'Task title is required' });
      return;
    }
    const safePriority = VALID_PRIORITIES.has(priority) ? priority : 'medium';
    const safeStatus = VALID_STATUSES.has(status) ? status : 'pending';
    const safeRecurrence = VALID_RECURRENCE.has(recurrence) ? recurrence : 'none';
    const task = await createTask(uid, {
      title: title.trim(),
      description: typeof description === 'string' ? description.trim() || null : null,
      priority: safePriority,
      status: safeStatus,
      dueAt: parseOptionalDate(dueAt),
      recurrence: safeRecurrence,
    });
    res.status(201).json({ task });
  } catch (error) {
    console.error('POST /api/tasks failed:', error);
    res.status(500).json({ error: 'Failed to create task' });
  }
});

app.patch('/api/tasks/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    const id = req.params['id'];
    const { title, description, priority, status, dueAt, recurrence } = req.body ?? {};
    if (title !== undefined && (typeof title !== 'string' || !title.trim())) {
      res.status(400).json({ error: 'Task title cannot be empty' });
      return;
    }
    if (priority !== undefined && !VALID_PRIORITIES.has(priority)) {
      res.status(400).json({ error: 'Invalid priority' });
      return;
    }
    if (status !== undefined && !VALID_STATUSES.has(status)) {
      res.status(400).json({ error: 'Invalid status' });
      return;
    }
    if (recurrence !== undefined && !VALID_RECURRENCE.has(recurrence)) {
      res.status(400).json({ error: 'Invalid recurrence' });
      return;
    }
    const task = await updateTask(uid, id, {
      title: title !== undefined ? title.trim() : undefined,
      description:
        description !== undefined
          ? typeof description === 'string'
            ? description.trim() || null
            : null
          : undefined,
      priority,
      status,
      dueAt: dueAt !== undefined ? parseOptionalDate(dueAt) : undefined,
      recurrence,
    });
    if (!task) {
      res.status(404).json({ error: 'Task not found' });
      return;
    }
    res.json({ task });
  } catch (error) {
    console.error('PATCH /api/tasks/:id failed:', error);
    res.status(500).json({ error: 'Failed to update task' });
  }
});

app.delete('/api/tasks/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    const deleted = await deleteTask(uid, req.params['id']);
    if (!deleted) {
      res.status(404).json({ error: 'Task not found' });
      return;
    }
    res.json({ deleted: true });
  } catch (error) {
    console.error('DELETE /api/tasks/:id failed:', error);
    res.status(500).json({ error: 'Failed to delete task' });
  }
});

// --- EVENTS ---
app.get('/api/events', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    await ensureProfile(uid, req.user!.email ?? '');
    const items = await listEvents(uid);
    res.json({ events: items });
  } catch (error) {
    console.error('GET /api/events failed:', error);
    res.status(500).json({ error: 'Failed to fetch events' });
  }
});

app.post('/api/events', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    await ensureProfile(uid, req.user!.email ?? '');
    const { title, description, startAt, endAt, location, reminderAt } = req.body ?? {};
    if (typeof title !== 'string' || !title.trim()) {
      res.status(400).json({ error: 'Event title is required' });
      return;
    }
    const parsedStart = parseOptionalDate(startAt);
    if (!parsedStart) {
      res.status(400).json({ error: 'Valid event start date/time is required' });
      return;
    }
    const event = await createEvent(uid, {
      title: title.trim(),
      description: typeof description === 'string' ? description.trim() || null : null,
      startAt: parsedStart,
      endAt: parseOptionalDate(endAt),
      location: typeof location === 'string' ? location.trim() || null : null,
      reminderAt: parseOptionalDate(reminderAt),
    });
    res.status(201).json({ event });
  } catch (error) {
    console.error('POST /api/events failed:', error);
    res.status(500).json({ error: 'Failed to create event' });
  }
});

app.patch('/api/events/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    const { title, description, startAt, endAt, location, reminderAt } = req.body ?? {};
    if (title !== undefined && (typeof title !== 'string' || !title.trim())) {
      res.status(400).json({ error: 'Event title cannot be empty' });
      return;
    }
    const parsedStart = startAt !== undefined ? parseOptionalDate(startAt) : undefined;
    if (startAt !== undefined && !parsedStart) {
      res.status(400).json({ error: 'Invalid start date/time' });
      return;
    }
    const event = await updateEvent(uid, req.params['id'], {
      title: title !== undefined ? title.trim() : undefined,
      description:
        description !== undefined
          ? typeof description === 'string'
            ? description.trim() || null
            : null
          : undefined,
      startAt: parsedStart ?? undefined,
      endAt: endAt !== undefined ? parseOptionalDate(endAt) : undefined,
      location:
        location !== undefined
          ? typeof location === 'string'
            ? location.trim() || null
            : null
          : undefined,
      reminderAt: reminderAt !== undefined ? parseOptionalDate(reminderAt) : undefined,
    });
    if (!event) {
      res.status(404).json({ error: 'Event not found' });
      return;
    }
    res.json({ event });
  } catch (error) {
    console.error('PATCH /api/events/:id failed:', error);
    res.status(500).json({ error: 'Failed to update event' });
  }
});

app.delete('/api/events/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    const deleted = await deleteEvent(uid, req.params['id']);
    if (!deleted) {
      res.status(404).json({ error: 'Event not found' });
      return;
    }
    res.json({ deleted: true });
  } catch (error) {
    console.error('DELETE /api/events/:id failed:', error);
    res.status(500).json({ error: 'Failed to delete event' });
  }
});

// --- MONEY: TRANSACTIONS, BUDGETS, SAVINGS GOALS ---
app.get('/api/money', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    await ensureProfile(uid, req.user!.email ?? '');
    const [txs, bgs, goals] = await Promise.all([
      listTransactions(uid),
      listBudgets(uid),
      listSavingsGoals(uid),
    ]);
    res.json({ transactions: txs, budgets: bgs, savingsGoals: goals });
  } catch (error) {
    console.error('GET /api/money failed:', error);
    res.status(500).json({ error: 'Failed to fetch money records' });
  }
});

app.post('/api/transactions', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    await ensureProfile(uid, req.user!.email ?? '');
    const { type, title, amount, category, transactionDate, notes } = req.body ?? {};
    if (!VALID_TX_TYPES.has(type)) {
      res.status(400).json({ error: 'Type must be income or expense' });
      return;
    }
    if (typeof title !== 'string' || !title.trim()) {
      res.status(400).json({ error: 'Transaction title is required' });
      return;
    }
    const numAmount = Number(amount);
    if (!Number.isFinite(numAmount) || numAmount <= 0) {
      res.status(400).json({ error: 'Amount must be greater than zero' });
      return;
    }
    if (!isValidIsoDate(transactionDate)) {
      res.status(400).json({ error: 'Valid YYYY-MM-DD transaction date is required' });
      return;
    }
    const tx = await createTransaction(uid, {
      type,
      title: title.trim(),
      amount: numAmount.toFixed(2),
      category: typeof category === 'string' && category.trim() ? category.trim() : 'General',
      transactionDate,
      notes: typeof notes === 'string' ? notes.trim() || null : null,
    });
    res.status(201).json({ transaction: tx });
  } catch (error) {
    console.error('POST /api/transactions failed:', error);
    res.status(500).json({ error: 'Failed to create transaction' });
  }
});

app.patch('/api/transactions/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    const { type, title, amount, category, transactionDate, notes } = req.body ?? {};
    if (type !== undefined && !VALID_TX_TYPES.has(type)) {
      res.status(400).json({ error: 'Invalid transaction type' });
      return;
    }
    if (title !== undefined && (typeof title !== 'string' || !title.trim())) {
      res.status(400).json({ error: 'Title cannot be empty' });
      return;
    }
    let formattedAmount: string | undefined;
    if (amount !== undefined) {
      const numAmount = Number(amount);
      if (!Number.isFinite(numAmount) || numAmount <= 0) {
        res.status(400).json({ error: 'Amount must be greater than zero' });
        return;
      }
      formattedAmount = numAmount.toFixed(2);
    }
    if (transactionDate !== undefined && !isValidIsoDate(transactionDate)) {
      res.status(400).json({ error: 'Invalid date format' });
      return;
    }
    const tx = await updateTransaction(uid, req.params['id'], {
      type,
      title: title !== undefined ? title.trim() : undefined,
      amount: formattedAmount,
      category: category !== undefined && typeof category === 'string' ? category.trim() : undefined,
      transactionDate,
      notes:
        notes !== undefined
          ? typeof notes === 'string'
            ? notes.trim() || null
            : null
          : undefined,
    });
    if (!tx) {
      res.status(404).json({ error: 'Transaction not found' });
      return;
    }
    res.json({ transaction: tx });
  } catch (error) {
    console.error('PATCH /api/transactions/:id failed:', error);
    res.status(500).json({ error: 'Failed to update transaction' });
  }
});

app.delete('/api/transactions/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    const deleted = await deleteTransaction(uid, req.params['id']);
    if (!deleted) {
      res.status(404).json({ error: 'Transaction not found' });
      return;
    }
    res.json({ deleted: true });
  } catch (error) {
    console.error('DELETE /api/transactions/:id failed:', error);
    res.status(500).json({ error: 'Failed to delete transaction' });
  }
});

app.post('/api/budgets', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    await ensureProfile(uid, req.user!.email ?? '');
    const { category, amount, month } = req.body ?? {};
    if (typeof category !== 'string' || !category.trim()) {
      res.status(400).json({ error: 'Category is required' });
      return;
    }
    const numAmount = Number(amount);
    if (!Number.isFinite(numAmount) || numAmount <= 0) {
      res.status(400).json({ error: 'Budget limit must be greater than zero' });
      return;
    }
    if (!isValidIsoDate(month)) {
      res.status(400).json({ error: 'Valid YYYY-MM-DD month date is required' });
      return;
    }
    const budget = await upsertBudget(uid, {
      category: category.trim(),
      amount: numAmount.toFixed(2),
      month,
    });
    res.status(201).json({ budget });
  } catch (error) {
    console.error('POST /api/budgets failed:', error);
    res.status(500).json({ error: 'Failed to save budget' });
  }
});

app.delete('/api/budgets/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    const deleted = await deleteBudget(uid, req.params['id']);
    if (!deleted) {
      res.status(404).json({ error: 'Budget not found' });
      return;
    }
    res.json({ deleted: true });
  } catch (error) {
    console.error('DELETE /api/budgets/:id failed:', error);
    res.status(500).json({ error: 'Failed to delete budget' });
  }
});

app.post('/api/savings-goals', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    await ensureProfile(uid, req.user!.email ?? '');
    const { title, targetAmount, savedAmount, targetDate } = req.body ?? {};
    if (typeof title !== 'string' || !title.trim()) {
      res.status(400).json({ error: 'Goal title is required' });
      return;
    }
    const target = Number(targetAmount);
    const saved = Number(savedAmount ?? 0);
    if (!Number.isFinite(target) || target <= 0) {
      res.status(400).json({ error: 'Target amount must be greater than zero' });
      return;
    }
    if (!Number.isFinite(saved) || saved < 0) {
      res.status(400).json({ error: 'Saved amount cannot be negative' });
      return;
    }
    const goal = await createSavingsGoal(uid, {
      title: title.trim(),
      targetAmount: target.toFixed(2),
      savedAmount: saved.toFixed(2),
      targetDate: isValidIsoDate(targetDate) ? targetDate : null,
    });
    res.status(201).json({ goal });
  } catch (error) {
    console.error('POST /api/savings-goals failed:', error);
    res.status(500).json({ error: 'Failed to create savings goal' });
  }
});

app.patch('/api/savings-goals/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    const { title, targetAmount, savedAmount, targetDate } = req.body ?? {};
    const goal = await updateSavingsGoal(uid, req.params['id'], {
      title: typeof title === 'string' && title.trim() ? title.trim() : undefined,
      targetAmount:
        targetAmount !== undefined && Number(targetAmount) > 0
          ? Number(targetAmount).toFixed(2)
          : undefined,
      savedAmount:
        savedAmount !== undefined && Number(savedAmount) >= 0
          ? Number(savedAmount).toFixed(2)
          : undefined,
      targetDate:
        targetDate !== undefined
          ? isValidIsoDate(targetDate)
            ? targetDate
            : null
          : undefined,
    });
    if (!goal) {
      res.status(404).json({ error: 'Savings goal not found' });
      return;
    }
    res.json({ goal });
  } catch (error) {
    console.error('PATCH /api/savings-goals/:id failed:', error);
    res.status(500).json({ error: 'Failed to update savings goal' });
  }
});

app.delete('/api/savings-goals/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    const deleted = await deleteSavingsGoal(uid, req.params['id']);
    if (!deleted) {
      res.status(404).json({ error: 'Savings goal not found' });
      return;
    }
    res.json({ deleted: true });
  } catch (error) {
    console.error('DELETE /api/savings-goals/:id failed:', error);
    res.status(500).json({ error: 'Failed to delete savings goal' });
  }
});

// --- SHOPPING LISTS & ITEMS ---
app.get('/api/shopping-lists', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    await ensureProfile(uid, req.user!.email ?? '');
    const lists = await listShoppingListsWithItems(uid);
    res.json({ lists });
  } catch (error) {
    console.error('GET /api/shopping-lists failed:', error);
    res.status(500).json({ error: 'Failed to fetch shopping lists' });
  }
});

app.post('/api/shopping-lists', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    await ensureProfile(uid, req.user!.email ?? '');
    const { name } = req.body ?? {};
    if (typeof name !== 'string' || !name.trim()) {
      res.status(400).json({ error: 'List name is required' });
      return;
    }
    const list = await createShoppingList(uid, name.trim());
    res.status(201).json({ list });
  } catch (error) {
    console.error('POST /api/shopping-lists failed:', error);
    res.status(500).json({ error: 'Failed to create shopping list' });
  }
});

app.patch('/api/shopping-lists/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    const { name } = req.body ?? {};
    if (typeof name !== 'string' || !name.trim()) {
      res.status(400).json({ error: 'List name is required' });
      return;
    }
    const list = await updateShoppingList(uid, req.params['id'], name.trim());
    if (!list) {
      res.status(404).json({ error: 'Shopping list not found' });
      return;
    }
    res.json({ list });
  } catch (error) {
    console.error('PATCH /api/shopping-lists/:id failed:', error);
    res.status(500).json({ error: 'Failed to update shopping list' });
  }
});

app.delete('/api/shopping-lists/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    const deleted = await deleteShoppingList(uid, req.params['id']);
    if (!deleted) {
      res.status(404).json({ error: 'Shopping list not found' });
      return;
    }
    res.json({ deleted: true });
  } catch (error) {
    console.error('DELETE /api/shopping-lists/:id failed:', error);
    res.status(500).json({ error: 'Failed to delete shopping list' });
  }
});

app.post('/api/shopping-lists/:id/items', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    const { name, quantity, estimatedPrice } = req.body ?? {};
    if (typeof name !== 'string' || !name.trim()) {
      res.status(400).json({ error: 'Item name is required' });
      return;
    }
    const qty = Number(quantity ?? 1);
    const price = Number(estimatedPrice ?? 0);
    if (!Number.isFinite(qty) || qty <= 0) {
      res.status(400).json({ error: 'Quantity must be positive' });
      return;
    }
    if (!Number.isFinite(price) || price < 0) {
      res.status(400).json({ error: 'Estimated price cannot be negative' });
      return;
    }
    const item = await addShoppingItem(uid, req.params['id'], {
      name: name.trim(),
      quantity: qty.toFixed(2),
      estimatedPrice: price.toFixed(2),
    });
    if (!item) {
      res.status(404).json({ error: 'Shopping list not found' });
      return;
    }
    res.status(201).json({ item });
  } catch (error) {
    console.error('POST /api/shopping-lists/:id/items failed:', error);
    res.status(500).json({ error: 'Failed to add shopping item' });
  }
});

app.post(
  '/api/shopping-lists/:id/clear-purchased',
  requireAuth,
  async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const cleared = await clearPurchasedShoppingItems(uid, req.params['id']);
      res.json({ clearedCount: cleared.length });
    } catch (error) {
      console.error('POST /api/shopping-lists/:id/clear-purchased failed:', error);
      res.status(500).json({ error: 'Failed to clear purchased items' });
    }
  },
);

app.patch('/api/shopping-items/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    const { name, quantity, estimatedPrice, isPurchased } = req.body ?? {};
    const item = await updateShoppingItem(uid, req.params['id'], {
      name: typeof name === 'string' && name.trim() ? name.trim() : undefined,
      quantity:
        quantity !== undefined && Number(quantity) > 0
          ? Number(quantity).toFixed(2)
          : undefined,
      estimatedPrice:
        estimatedPrice !== undefined && Number(estimatedPrice) >= 0
          ? Number(estimatedPrice).toFixed(2)
          : undefined,
      isPurchased: typeof isPurchased === 'boolean' ? isPurchased : undefined,
    });
    if (!item) {
      res.status(404).json({ error: 'Shopping item not found' });
      return;
    }
    res.json({ item });
  } catch (error) {
    console.error('PATCH /api/shopping-items/:id failed:', error);
    res.status(500).json({ error: 'Failed to update shopping item' });
  }
});

app.delete('/api/shopping-items/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    const deleted = await deleteShoppingItem(uid, req.params['id']);
    if (!deleted) {
      res.status(404).json({ error: 'Shopping item not found' });
      return;
    }
    res.json({ deleted: true });
  } catch (error) {
    console.error('DELETE /api/shopping-items/:id failed:', error);
    res.status(500).json({ error: 'Failed to delete shopping item' });
  }
});

// --- NOTES ---
app.get('/api/notes', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    await ensureProfile(uid, req.user!.email ?? '');
    const items = await listNotes(uid);
    res.json({ notes: items });
  } catch (error) {
    console.error('GET /api/notes failed:', error);
    res.status(500).json({ error: 'Failed to fetch notes' });
  }
});

app.post('/api/notes', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    await ensureProfile(uid, req.user!.email ?? '');
    const { title, content, folder, isPinned } = req.body ?? {};
    const note = await createNote(uid, {
      title: typeof title === 'string' && title.trim() ? title.trim() : 'Untitled Note',
      content: typeof content === 'string' ? content : '',
      folder: typeof folder === 'string' && folder.trim() ? folder.trim() : 'Personal',
      isPinned: Boolean(isPinned),
    });
    res.status(201).json({ note });
  } catch (error) {
    console.error('POST /api/notes failed:', error);
    res.status(500).json({ error: 'Failed to create note' });
  }
});

app.patch('/api/notes/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    const { title, content, folder, isPinned } = req.body ?? {};
    const note = await updateNote(uid, req.params['id'], {
      title: typeof title === 'string' ? title.trim() || 'Untitled Note' : undefined,
      content: typeof content === 'string' ? content : undefined,
      folder: typeof folder === 'string' && folder.trim() ? folder.trim() : undefined,
      isPinned: typeof isPinned === 'boolean' ? isPinned : undefined,
    });
    if (!note) {
      res.status(404).json({ error: 'Note not found' });
      return;
    }
    res.json({ note });
  } catch (error) {
    console.error('PATCH /api/notes/:id failed:', error);
    res.status(500).json({ error: 'Failed to update note' });
  }
});

app.delete('/api/notes/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    const deleted = await deleteNote(uid, req.params['id']);
    if (!deleted) {
      res.status(404).json({ error: 'Note not found' });
      return;
    }
    res.json({ deleted: true });
  } catch (error) {
    console.error('DELETE /api/notes/:id failed:', error);
    res.status(500).json({ error: 'Failed to delete note' });
  }
});

// --- NOTIFICATIONS ---
app.get('/api/notifications', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    await ensureProfile(uid, req.user!.email ?? '');
    const items = await listNotifications(uid);
    res.json({ notifications: items });
  } catch (error) {
    console.error('GET /api/notifications failed:', error);
    res.status(500).json({ error: 'Failed to fetch notifications' });
  }
});

app.post('/api/notifications/mark-all-read', requireAuth, async (req: AuthRequest, res) => {
  try {
    await markAllNotificationsRead(req.user!.uid);
    res.json({ updated: true });
  } catch (error) {
    console.error('POST /api/notifications/mark-all-read failed:', error);
    res.status(500).json({ error: 'Failed to update notifications' });
  }
});

app.patch('/api/notifications/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const isRead = typeof req.body?.isRead === 'boolean' ? req.body.isRead : true;
    const item = await markNotificationRead(req.user!.uid, req.params['id'], isRead);
    if (!item) {
      res.status(404).json({ error: 'Notification not found' });
      return;
    }
    res.json({ notification: item });
  } catch (error) {
    console.error('PATCH /api/notifications/:id failed:', error);
    res.status(500).json({ error: 'Failed to update notification' });
  }
});

app.delete('/api/notifications/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const deleted = await deleteNotification(req.user!.uid, req.params['id']);
    if (!deleted) {
      res.status(404).json({ error: 'Notification not found' });
      return;
    }
    res.json({ deleted: true });
  } catch (error) {
    console.error('DELETE /api/notifications/:id failed:', error);
    res.status(500).json({ error: 'Failed to delete notification' });
  }
});

async function startServer() {
  const PORT = Number(process.env['PORT'] || 3000);

  if (process.env['NODE_ENV'] !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`DayNest server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
