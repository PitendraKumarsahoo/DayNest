import { and, desc, eq, gte, lte, asc } from 'drizzle-orm';
import { db } from './index.ts';
import {
  budgets,
  events,
  notes,
  notifications,
  profiles,
  savingsGoals,
  shoppingItems,
  shoppingLists,
  tasks,
  transactions,
} from './schema.ts';

function sanitizeDbError(context: string, error: unknown): never {
  console.error(`Database error (${context}):`, error);
  throw new Error('Database operation failed. Please try again later.', { cause: error });
}

export async function ensureProfile(
  uid: string,
  email: string,
  fullName?: string | null,
  avatarUrl?: string | null,
) {
  try {
    const existing = await db.select().from(profiles).where(eq(profiles.uid, uid)).limit(1);
    if (existing.length > 0) {
      return existing[0];
    }
    const inserted = await db
      .insert(profiles)
      .values({
        uid,
        email,
        fullName: fullName || null,
        avatarUrl: avatarUrl || null,
      })
      .onConflictDoUpdate({
        target: profiles.uid,
        set: {
          email,
          updatedAt: new Date(),
        },
      })
      .returning();
    return inserted[0];
  } catch (error) {
    sanitizeDbError('ensureProfile', error);
  }
}

export async function updateProfile(
  uid: string,
  data: {
    fullName?: string | null;
    currency?: string;
    timezone?: string;
    theme?: string;
    notificationsEnabled?: boolean;
    emailReminders?: boolean;
    onboardingCompleted?: boolean;
  },
) {
  try {
    const updated = await db
      .update(profiles)
      .set({
        ...(data.fullName !== undefined ? { fullName: data.fullName } : {}),
        ...(data.currency !== undefined ? { currency: data.currency } : {}),
        ...(data.timezone !== undefined ? { timezone: data.timezone } : {}),
        ...(data.theme !== undefined ? { theme: data.theme } : {}),
        ...(data.notificationsEnabled !== undefined
          ? { notificationsEnabled: data.notificationsEnabled }
          : {}),
        ...(data.emailReminders !== undefined ? { emailReminders: data.emailReminders } : {}),
        ...(data.onboardingCompleted !== undefined
          ? { onboardingCompleted: data.onboardingCompleted }
          : {}),
        updatedAt: new Date(),
      })
      .where(eq(profiles.uid, uid))
      .returning();
    return updated[0] ?? null;
  } catch (error) {
    sanitizeDbError('updateProfile', error);
  }
}

export async function deleteAccountData(uid: string) {
  try {
    const deleted = await db.delete(profiles).where(eq(profiles.uid, uid)).returning();
    return deleted[0] ?? null;
  } catch (error) {
    sanitizeDbError('deleteAccountData', error);
  }
}

export async function exportAccountData(uid: string) {
  try {
    const [
      userProfile,
      userTasks,
      userEvents,
      userTransactions,
      userBudgets,
      userGoals,
      userLists,
      userItems,
      userNotes,
      userNotifications,
    ] = await Promise.all([
      db.select().from(profiles).where(eq(profiles.uid, uid)),
      db.select().from(tasks).where(eq(tasks.userUid, uid)),
      db.select().from(events).where(eq(events.userUid, uid)),
      db.select().from(transactions).where(eq(transactions.userUid, uid)),
      db.select().from(budgets).where(eq(budgets.userUid, uid)),
      db.select().from(savingsGoals).where(eq(savingsGoals.userUid, uid)),
      db.select().from(shoppingLists).where(eq(shoppingLists.userUid, uid)),
      db.select().from(shoppingItems).where(eq(shoppingItems.userUid, uid)),
      db.select().from(notes).where(eq(notes.userUid, uid)),
      db.select().from(notifications).where(eq(notifications.userUid, uid)),
    ]);

    return {
      exportedAt: new Date().toISOString(),
      profile: userProfile[0] ?? null,
      tasks: userTasks,
      events: userEvents,
      transactions: userTransactions,
      budgets: userBudgets,
      savingsGoals: userGoals,
      shoppingLists: userLists,
      shoppingItems: userItems,
      notes: userNotes,
      notifications: userNotifications,
    };
  } catch (error) {
    sanitizeDbError('exportAccountData', error);
  }
}

// --- TASKS ---
export async function listTasks(uid: string) {
  try {
    return await db
      .select()
      .from(tasks)
      .where(eq(tasks.userUid, uid))
      .orderBy(asc(tasks.dueAt), desc(tasks.createdAt));
  } catch (error) {
    sanitizeDbError('listTasks', error);
  }
}

export async function createTask(
  uid: string,
  data: {
    title: string;
    description?: string | null;
    priority: string;
    status: string;
    dueAt?: Date | null;
    recurrence: string;
  },
) {
  try {
    const inserted = await db
      .insert(tasks)
      .values({
        userUid: uid,
        title: data.title,
        description: data.description ?? null,
        priority: data.priority,
        status: data.status,
        dueAt: data.dueAt ?? null,
        completedAt: data.status === 'completed' ? new Date() : null,
        recurrence: data.recurrence,
      })
      .returning();

    const created = inserted[0];
    if (created.dueAt && created.status !== 'completed') {
      await db.insert(notifications).values({
        userUid: uid,
        title: `Task reminder: ${created.title}`,
        message: `Scheduled for ${created.dueAt.toLocaleString('en-IN')}`,
        type: 'task',
        relatedId: created.id,
        scheduledAt: created.dueAt,
      });
    }
    return created;
  } catch (error) {
    sanitizeDbError('createTask', error);
  }
}

function getNextRecurrenceDate(base: Date, recurrence: string): Date | null {
  const next = new Date(base.getTime());
  if (recurrence === 'daily') {
    next.setDate(next.getDate() + 1);
    return next;
  }
  if (recurrence === 'weekly') {
    next.setDate(next.getDate() + 7);
    return next;
  }
  if (recurrence === 'monthly') {
    next.setMonth(next.getMonth() + 1);
    return next;
  }
  return null;
}

export async function updateTask(
  uid: string,
  id: string,
  data: {
    title?: string;
    description?: string | null;
    priority?: string;
    status?: string;
    dueAt?: Date | null;
    recurrence?: string;
  },
) {
  try {
    const existingRows = await db
      .select()
      .from(tasks)
      .where(and(eq(tasks.id, id), eq(tasks.userUid, uid)))
      .limit(1);
    const existing = existingRows[0];
    if (!existing) return null;

    const nextStatus = data.status ?? existing.status;
    const transitioningToCompleted =
      existing.status !== 'completed' && nextStatus === 'completed';

    const updatedRows = await db
      .update(tasks)
      .set({
        ...(data.title !== undefined ? { title: data.title } : {}),
        ...(data.description !== undefined ? { description: data.description } : {}),
        ...(data.priority !== undefined ? { priority: data.priority } : {}),
        ...(data.status !== undefined ? { status: data.status } : {}),
        ...(data.dueAt !== undefined ? { dueAt: data.dueAt } : {}),
        ...(data.recurrence !== undefined ? { recurrence: data.recurrence } : {}),
        completedAt:
          nextStatus === 'completed'
            ? existing.completedAt ?? new Date()
            : null,
        updatedAt: new Date(),
      })
      .where(and(eq(tasks.id, id), eq(tasks.userUid, uid)))
      .returning();

    const updated = updatedRows[0] ?? null;

    // Spawn next recurring task if transitioning to completed
    if (updated && transitioningToCompleted && updated.recurrence !== 'none') {
      const baseDate = updated.dueAt ?? new Date();
      const nextDueAt = getNextRecurrenceDate(baseDate, updated.recurrence);
      if (nextDueAt) {
        await db.insert(tasks).values({
          userUid: uid,
          title: updated.title,
          description: updated.description,
          priority: updated.priority,
          status: 'pending',
          dueAt: nextDueAt,
          recurrence: updated.recurrence,
        });
      }
    }

    return updated;
  } catch (error) {
    sanitizeDbError('updateTask', error);
  }
}

export async function deleteTask(uid: string, id: string) {
  try {
    const deleted = await db
      .delete(tasks)
      .where(and(eq(tasks.id, id), eq(tasks.userUid, uid)))
      .returning();
    return deleted[0] ?? null;
  } catch (error) {
    sanitizeDbError('deleteTask', error);
  }
}

// --- EVENTS ---
export async function listEvents(uid: string) {
  try {
    return await db
      .select()
      .from(events)
      .where(eq(events.userUid, uid))
      .orderBy(asc(events.startAt));
  } catch (error) {
    sanitizeDbError('listEvents', error);
  }
}

export async function createEvent(
  uid: string,
  data: {
    title: string;
    description?: string | null;
    startAt: Date;
    endAt?: Date | null;
    location?: string | null;
    reminderAt?: Date | null;
  },
) {
  try {
    const inserted = await db
      .insert(events)
      .values({
        userUid: uid,
        title: data.title,
        description: data.description ?? null,
        startAt: data.startAt,
        endAt: data.endAt ?? null,
        location: data.location ?? null,
        reminderAt: data.reminderAt ?? null,
      })
      .returning();

    const created = inserted[0];
    await db.insert(notifications).values({
      userUid: uid,
      title: `Upcoming event: ${created.title}`,
      message: created.location
        ? `${created.startAt.toLocaleString('en-IN')} · ${created.location}`
        : created.startAt.toLocaleString('en-IN'),
      type: 'event',
      relatedId: created.id,
      scheduledAt: created.reminderAt ?? created.startAt,
    });
    return created;
  } catch (error) {
    sanitizeDbError('createEvent', error);
  }
}

export async function updateEvent(
  uid: string,
  id: string,
  data: {
    title?: string;
    description?: string | null;
    startAt?: Date;
    endAt?: Date | null;
    location?: string | null;
    reminderAt?: Date | null;
  },
) {
  try {
    const updated = await db
      .update(events)
      .set({
        ...(data.title !== undefined ? { title: data.title } : {}),
        ...(data.description !== undefined ? { description: data.description } : {}),
        ...(data.startAt !== undefined ? { startAt: data.startAt } : {}),
        ...(data.endAt !== undefined ? { endAt: data.endAt } : {}),
        ...(data.location !== undefined ? { location: data.location } : {}),
        ...(data.reminderAt !== undefined ? { reminderAt: data.reminderAt } : {}),
      })
      .where(and(eq(events.id, id), eq(events.userUid, uid)))
      .returning();
    return updated[0] ?? null;
  } catch (error) {
    sanitizeDbError('updateEvent', error);
  }
}

export async function deleteEvent(uid: string, id: string) {
  try {
    const deleted = await db
      .delete(events)
      .where(and(eq(events.id, id), eq(events.userUid, uid)))
      .returning();
    return deleted[0] ?? null;
  } catch (error) {
    sanitizeDbError('deleteEvent', error);
  }
}

// --- TRANSACTIONS ---
export async function listTransactions(uid: string) {
  try {
    return await db
      .select()
      .from(transactions)
      .where(eq(transactions.userUid, uid))
      .orderBy(desc(transactions.transactionDate), desc(transactions.createdAt));
  } catch (error) {
    sanitizeDbError('listTransactions', error);
  }
}

export async function createTransaction(
  uid: string,
  data: {
    type: string;
    title: string;
    amount: string;
    category: string;
    transactionDate: string;
    notes?: string | null;
  },
) {
  try {
    const inserted = await db
      .insert(transactions)
      .values({
        userUid: uid,
        type: data.type,
        title: data.title,
        amount: data.amount,
        category: data.category,
        transactionDate: data.transactionDate,
        notes: data.notes ?? null,
      })
      .returning();
    return inserted[0];
  } catch (error) {
    sanitizeDbError('createTransaction', error);
  }
}

export async function updateTransaction(
  uid: string,
  id: string,
  data: {
    type?: string;
    title?: string;
    amount?: string;
    category?: string;
    transactionDate?: string;
    notes?: string | null;
  },
) {
  try {
    const updated = await db
      .update(transactions)
      .set({
        ...(data.type !== undefined ? { type: data.type } : {}),
        ...(data.title !== undefined ? { title: data.title } : {}),
        ...(data.amount !== undefined ? { amount: data.amount } : {}),
        ...(data.category !== undefined ? { category: data.category } : {}),
        ...(data.transactionDate !== undefined
          ? { transactionDate: data.transactionDate }
          : {}),
        ...(data.notes !== undefined ? { notes: data.notes } : {}),
      })
      .where(and(eq(transactions.id, id), eq(transactions.userUid, uid)))
      .returning();
    return updated[0] ?? null;
  } catch (error) {
    sanitizeDbError('updateTransaction', error);
  }
}

export async function deleteTransaction(uid: string, id: string) {
  try {
    const deleted = await db
      .delete(transactions)
      .where(and(eq(transactions.id, id), eq(transactions.userUid, uid)))
      .returning();
    return deleted[0] ?? null;
  } catch (error) {
    sanitizeDbError('deleteTransaction', error);
  }
}

// --- BUDGETS ---
export async function listBudgets(uid: string) {
  try {
    return await db
      .select()
      .from(budgets)
      .where(eq(budgets.userUid, uid))
      .orderBy(desc(budgets.month), asc(budgets.category));
  } catch (error) {
    sanitizeDbError('listBudgets', error);
  }
}

export async function upsertBudget(
  uid: string,
  data: { category: string; amount: string; month: string },
) {
  try {
    const inserted = await db
      .insert(budgets)
      .values({
        userUid: uid,
        category: data.category,
        amount: data.amount,
        month: data.month,
      })
      .onConflictDoUpdate({
        target: [budgets.userUid, budgets.category, budgets.month],
        set: { amount: data.amount },
      })
      .returning();
    return inserted[0];
  } catch (error) {
    sanitizeDbError('upsertBudget', error);
  }
}

export async function deleteBudget(uid: string, id: string) {
  try {
    const deleted = await db
      .delete(budgets)
      .where(and(eq(budgets.id, id), eq(budgets.userUid, uid)))
      .returning();
    return deleted[0] ?? null;
  } catch (error) {
    sanitizeDbError('deleteBudget', error);
  }
}

// --- SAVINGS GOALS ---
export async function listSavingsGoals(uid: string) {
  try {
    return await db
      .select()
      .from(savingsGoals)
      .where(eq(savingsGoals.userUid, uid))
      .orderBy(desc(savingsGoals.createdAt));
  } catch (error) {
    sanitizeDbError('listSavingsGoals', error);
  }
}

export async function createSavingsGoal(
  uid: string,
  data: {
    title: string;
    targetAmount: string;
    savedAmount: string;
    targetDate?: string | null;
  },
) {
  try {
    const inserted = await db
      .insert(savingsGoals)
      .values({
        userUid: uid,
        title: data.title,
        targetAmount: data.targetAmount,
        savedAmount: data.savedAmount,
        targetDate: data.targetDate ?? null,
      })
      .returning();
    return inserted[0];
  } catch (error) {
    sanitizeDbError('createSavingsGoal', error);
  }
}

export async function updateSavingsGoal(
  uid: string,
  id: string,
  data: {
    title?: string;
    targetAmount?: string;
    savedAmount?: string;
    targetDate?: string | null;
  },
) {
  try {
    const updated = await db
      .update(savingsGoals)
      .set({
        ...(data.title !== undefined ? { title: data.title } : {}),
        ...(data.targetAmount !== undefined ? { targetAmount: data.targetAmount } : {}),
        ...(data.savedAmount !== undefined ? { savedAmount: data.savedAmount } : {}),
        ...(data.targetDate !== undefined ? { targetDate: data.targetDate } : {}),
      })
      .where(and(eq(savingsGoals.id, id), eq(savingsGoals.userUid, uid)))
      .returning();
    return updated[0] ?? null;
  } catch (error) {
    sanitizeDbError('updateSavingsGoal', error);
  }
}

export async function deleteSavingsGoal(uid: string, id: string) {
  try {
    const deleted = await db
      .delete(savingsGoals)
      .where(and(eq(savingsGoals.id, id), eq(savingsGoals.userUid, uid)))
      .returning();
    return deleted[0] ?? null;
  } catch (error) {
    sanitizeDbError('deleteSavingsGoal', error);
  }
}

// --- SHOPPING LISTS & ITEMS ---
export async function listShoppingListsWithItems(uid: string) {
  try {
    const [lists, items] = await Promise.all([
      db
        .select()
        .from(shoppingLists)
        .where(eq(shoppingLists.userUid, uid))
        .orderBy(desc(shoppingLists.createdAt)),
      db
        .select()
        .from(shoppingItems)
        .where(eq(shoppingItems.userUid, uid))
        .orderBy(asc(shoppingItems.isPurchased), desc(shoppingItems.createdAt)),
    ]);

    return lists.map((list) => ({
      ...list,
      items: items.filter((item) => item.listId === list.id),
    }));
  } catch (error) {
    sanitizeDbError('listShoppingListsWithItems', error);
  }
}

export async function createShoppingList(uid: string, name: string) {
  try {
    const inserted = await db
      .insert(shoppingLists)
      .values({ userUid: uid, name })
      .returning();
    return { ...inserted[0], items: [] };
  } catch (error) {
    sanitizeDbError('createShoppingList', error);
  }
}

export async function updateShoppingList(uid: string, id: string, name: string) {
  try {
    const updated = await db
      .update(shoppingLists)
      .set({ name })
      .where(and(eq(shoppingLists.id, id), eq(shoppingLists.userUid, uid)))
      .returning();
    return updated[0] ?? null;
  } catch (error) {
    sanitizeDbError('updateShoppingList', error);
  }
}

export async function deleteShoppingList(uid: string, id: string) {
  try {
    const deleted = await db
      .delete(shoppingLists)
      .where(and(eq(shoppingLists.id, id), eq(shoppingLists.userUid, uid)))
      .returning();
    return deleted[0] ?? null;
  } catch (error) {
    sanitizeDbError('deleteShoppingList', error);
  }
}

export async function addShoppingItem(
  uid: string,
  listId: string,
  data: { name: string; quantity: string; estimatedPrice: string },
) {
  try {
    // Verify parent list ownership
    const parentList = await db
      .select()
      .from(shoppingLists)
      .where(and(eq(shoppingLists.id, listId), eq(shoppingLists.userUid, uid)))
      .limit(1);
    if (parentList.length === 0) {
      return null;
    }

    const inserted = await db
      .insert(shoppingItems)
      .values({
        listId,
        userUid: uid,
        name: data.name,
        quantity: data.quantity,
        estimatedPrice: data.estimatedPrice,
        isPurchased: false,
      })
      .returning();
    return inserted[0];
  } catch (error) {
    sanitizeDbError('addShoppingItem', error);
  }
}

export async function updateShoppingItem(
  uid: string,
  id: string,
  data: {
    name?: string;
    quantity?: string;
    estimatedPrice?: string;
    isPurchased?: boolean;
  },
) {
  try {
    const updated = await db
      .update(shoppingItems)
      .set({
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.quantity !== undefined ? { quantity: data.quantity } : {}),
        ...(data.estimatedPrice !== undefined
          ? { estimatedPrice: data.estimatedPrice }
          : {}),
        ...(data.isPurchased !== undefined ? { isPurchased: data.isPurchased } : {}),
      })
      .where(and(eq(shoppingItems.id, id), eq(shoppingItems.userUid, uid)))
      .returning();
    return updated[0] ?? null;
  } catch (error) {
    sanitizeDbError('updateShoppingItem', error);
  }
}

export async function deleteShoppingItem(uid: string, id: string) {
  try {
    const deleted = await db
      .delete(shoppingItems)
      .where(and(eq(shoppingItems.id, id), eq(shoppingItems.userUid, uid)))
      .returning();
    return deleted[0] ?? null;
  } catch (error) {
    sanitizeDbError('deleteShoppingItem', error);
  }
}

export async function clearPurchasedShoppingItems(uid: string, listId: string) {
  try {
    const deleted = await db
      .delete(shoppingItems)
      .where(
        and(
          eq(shoppingItems.listId, listId),
          eq(shoppingItems.userUid, uid),
          eq(shoppingItems.isPurchased, true),
        ),
      )
      .returning();
    return deleted;
  } catch (error) {
    sanitizeDbError('clearPurchasedShoppingItems', error);
  }
}

// --- NOTES ---
export async function listNotes(uid: string) {
  try {
    return await db
      .select()
      .from(notes)
      .where(eq(notes.userUid, uid))
      .orderBy(desc(notes.isPinned), desc(notes.updatedAt));
  } catch (error) {
    sanitizeDbError('listNotes', error);
  }
}

export async function createNote(
  uid: string,
  data: { title: string; content: string; folder: string; isPinned: boolean },
) {
  try {
    const inserted = await db
      .insert(notes)
      .values({
        userUid: uid,
        title: data.title,
        content: data.content,
        folder: data.folder,
        isPinned: data.isPinned,
      })
      .returning();
    return inserted[0];
  } catch (error) {
    sanitizeDbError('createNote', error);
  }
}

export async function updateNote(
  uid: string,
  id: string,
  data: {
    title?: string;
    content?: string;
    folder?: string;
    isPinned?: boolean;
  },
) {
  try {
    const updated = await db
      .update(notes)
      .set({
        ...(data.title !== undefined ? { title: data.title } : {}),
        ...(data.content !== undefined ? { content: data.content } : {}),
        ...(data.folder !== undefined ? { folder: data.folder } : {}),
        ...(data.isPinned !== undefined ? { isPinned: data.isPinned } : {}),
        updatedAt: new Date(),
      })
      .where(and(eq(notes.id, id), eq(notes.userUid, uid)))
      .returning();
    return updated[0] ?? null;
  } catch (error) {
    sanitizeDbError('updateNote', error);
  }
}

export async function deleteNote(uid: string, id: string) {
  try {
    const deleted = await db
      .delete(notes)
      .where(and(eq(notes.id, id), eq(notes.userUid, uid)))
      .returning();
    return deleted[0] ?? null;
  } catch (error) {
    sanitizeDbError('deleteNote', error);
  }
}

// --- NOTIFICATIONS ---
export async function listNotifications(uid: string) {
  try {
    return await db
      .select()
      .from(notifications)
      .where(eq(notifications.userUid, uid))
      .orderBy(asc(notifications.isRead), desc(notifications.createdAt));
  } catch (error) {
    sanitizeDbError('listNotifications', error);
  }
}

export async function markNotificationRead(uid: string, id: string, isRead = true) {
  try {
    const updated = await db
      .update(notifications)
      .set({ isRead })
      .where(and(eq(notifications.id, id), eq(notifications.userUid, uid)))
      .returning();
    return updated[0] ?? null;
  } catch (error) {
    sanitizeDbError('markNotificationRead', error);
  }
}

export async function markAllNotificationsRead(uid: string) {
  try {
    await db
      .update(notifications)
      .set({ isRead: true })
      .where(eq(notifications.userUid, uid));
  } catch (error) {
    sanitizeDbError('markAllNotificationsRead', error);
  }
}

export async function deleteNotification(uid: string, id: string) {
  try {
    const deleted = await db
      .delete(notifications)
      .where(and(eq(notifications.id, id), eq(notifications.userUid, uid)))
      .returning();
    return deleted[0] ?? null;
  } catch (error) {
    sanitizeDbError('deleteNotification', error);
  }
}

// --- DASHBOARD SUMMARY ---
export async function getDashboardBootstrap(uid: string) {
  try {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
      .toISOString()
      .slice(0, 10);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0)
      .toISOString()
      .slice(0, 10);

    const [
      userTasks,
      userEvents,
      monthTransactions,
      userLists,
      userItems,
      userNotes,
      userNotifications,
    ] = await Promise.all([
      db
        .select()
        .from(tasks)
        .where(eq(tasks.userUid, uid))
        .orderBy(asc(tasks.dueAt), desc(tasks.createdAt)),
      db
        .select()
        .from(events)
        .where(eq(events.userUid, uid))
        .orderBy(asc(events.startAt)),
      db
        .select()
        .from(transactions)
        .where(
          and(
            eq(transactions.userUid, uid),
            gte(transactions.transactionDate, startOfMonth),
            lte(transactions.transactionDate, endOfMonth),
          ),
        ),
      db.select().from(shoppingLists).where(eq(shoppingLists.userUid, uid)),
      db.select().from(shoppingItems).where(eq(shoppingItems.userUid, uid)),
      db
        .select()
        .from(notes)
        .where(eq(notes.userUid, uid))
        .orderBy(desc(notes.isPinned), desc(notes.updatedAt)),
      db
        .select()
        .from(notifications)
        .where(eq(notifications.userUid, uid))
        .orderBy(asc(notifications.isRead), desc(notifications.createdAt)),
    ]);

    return {
      tasks: userTasks,
      events: userEvents,
      monthTransactions,
      shoppingLists: userLists.map((list) => ({
        ...list,
        items: userItems.filter((item) => item.listId === list.id),
      })),
      notes: userNotes,
      notifications: userNotifications,
    };
  } catch (error) {
    sanitizeDbError('getDashboardBootstrap', error);
  }
}
