export interface AccountExportPayload {
  exportedAt: string;
  profile: {
    id: number;
    uid: string;
    email: string;
    fullName: string | null;
    currency: string;
    timezone: string;
    theme: string;
    notificationsEnabled: boolean;
    emailReminders: boolean;
    createdAt: string;
    updatedAt: string;
  } | null;
  tasks: Array<{
    id: string;
    title: string;
    description: string | null;
    priority: string;
    status: string;
    dueAt: string | null;
    completedAt: string | null;
    recurrence: string;
    createdAt: string;
    updatedAt: string;
  }>;
  events: Array<{
    id: string;
    title: string;
    description: string | null;
    startAt: string;
    endAt: string | null;
    location: string | null;
    reminderAt: string | null;
    createdAt: string;
  }>;
  transactions: Array<{
    id: string;
    type: string;
    title: string;
    amount: string;
    category: string;
    transactionDate: string;
    notes: string | null;
    createdAt: string;
  }>;
  budgets: Array<{
    id: string;
    category: string;
    amount: string;
    month: string;
    createdAt: string;
  }>;
  savingsGoals: Array<{
    id: string;
    title: string;
    targetAmount: string;
    savedAmount: string;
    targetDate: string | null;
    createdAt: string;
  }>;
  shoppingLists: Array<{
    id: string;
    name: string;
    createdAt: string;
  }>;
  shoppingItems: Array<{
    id: string;
    listId: string;
    name: string;
    quantity: string;
    estimatedPrice: string;
    isPurchased: boolean;
    createdAt: string;
  }>;
  notes: Array<{
    id: string;
    title: string;
    content: string;
    folder: string;
    isPinned: boolean;
    createdAt: string;
    updatedAt: string;
  }>;
  notifications: Array<{
    id: string;
    title: string;
    message: string | null;
    type: string;
    isRead: boolean;
    scheduledAt: string | null;
    createdAt: string;
  }>;
}

function escapeCsvCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  let str = String(value);

  // Guard against spreadsheet formula injection for non-numeric text values
  const trimmed = str.trimStart();
  const isNumeric = /^-?\d+(\.\d+)?$/.test(str.trim());
  if (!isNumeric && /^[=+@\t\r-]/.test(trimmed)) {
    str = `'${str}`;
  }

  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildWorkspaceCsv(payload: AccountExportPayload): string {
  const headers = [
    'Module',
    'ID',
    'Title / Name',
    'Category / Folder',
    'Status / Type',
    'Priority / Recurrence',
    'Amount',
    'Quantity',
    'Date / Start',
    'Target / End Date',
    'Location',
    'Details / Notes',
    'Created At',
    'Updated At',
  ];

  const rows: unknown[][] = [];

  if (payload.profile) {
    const p = payload.profile;
    rows.push([
      'Profile',
      p.uid,
      p.fullName || p.email,
      p.currency,
      p.theme,
      p.timezone,
      '',
      '',
      payload.exportedAt,
      '',
      '',
      `Email: ${p.email} | In-app reminders: ${p.notificationsEnabled ? 'on' : 'off'} | Digest preference: ${p.emailReminders ? 'on' : 'off'}`,
      p.createdAt,
      p.updatedAt,
    ]);
  }

  for (const t of payload.tasks ?? []) {
    rows.push([
      'Task',
      t.id,
      t.title,
      '',
      t.status,
      t.recurrence !== 'none' ? `${t.priority} (${t.recurrence})` : t.priority,
      '',
      '',
      t.dueAt ?? '',
      t.completedAt ?? '',
      '',
      t.description ?? '',
      t.createdAt,
      t.updatedAt,
    ]);
  }

  for (const ev of payload.events ?? []) {
    const notesParts: string[] = [];
    if (ev.description) notesParts.push(ev.description);
    if (ev.reminderAt) notesParts.push(`Reminder: ${ev.reminderAt}`);
    rows.push([
      'Calendar Event',
      ev.id,
      ev.title,
      '',
      'event',
      '',
      '',
      '',
      ev.startAt,
      ev.endAt ?? '',
      ev.location ?? '',
      notesParts.join(' | '),
      ev.createdAt,
      '',
    ]);
  }

  for (const tx of payload.transactions ?? []) {
    rows.push([
      'Transaction',
      tx.id,
      tx.title,
      tx.category,
      tx.type,
      '',
      tx.amount,
      '',
      tx.transactionDate,
      '',
      '',
      tx.notes ?? '',
      tx.createdAt,
      '',
    ]);
  }

  for (const b of payload.budgets ?? []) {
    rows.push([
      'Budget',
      b.id,
      `${b.category} Budget`,
      b.category,
      'monthly_budget',
      '',
      b.amount,
      '',
      b.month,
      '',
      '',
      '',
      b.createdAt,
      '',
    ]);
  }

  for (const g of payload.savingsGoals ?? []) {
    rows.push([
      'Savings Goal',
      g.id,
      g.title,
      '',
      'savings_goal',
      '',
      g.targetAmount,
      '',
      '',
      g.targetDate ?? '',
      '',
      `Saved so far: ${g.savedAmount} / Target: ${g.targetAmount}`,
      g.createdAt,
      '',
    ]);
  }

  const listNameById = new Map<string, string>();
  const itemCountByList = new Map<string, number>();
  for (const item of payload.shoppingItems ?? []) {
    itemCountByList.set(item.listId, (itemCountByList.get(item.listId) ?? 0) + 1);
  }
  for (const list of payload.shoppingLists ?? []) {
    listNameById.set(list.id, list.name);
    rows.push([
      'Shopping List',
      list.id,
      list.name,
      '',
      'list',
      '',
      '',
      itemCountByList.get(list.id) ?? 0,
      '',
      '',
      '',
      '',
      list.createdAt,
      '',
    ]);
  }

  for (const item of payload.shoppingItems ?? []) {
    rows.push([
      'Shopping Item',
      item.id,
      item.name,
      listNameById.get(item.listId) ?? item.listId,
      item.isPurchased ? 'purchased' : 'pending',
      '',
      item.estimatedPrice,
      item.quantity,
      '',
      '',
      '',
      '',
      item.createdAt,
      '',
    ]);
  }

  for (const n of payload.notes ?? []) {
    rows.push([
      'Note',
      n.id,
      n.title,
      n.folder,
      n.isPinned ? 'pinned' : 'note',
      '',
      '',
      '',
      '',
      '',
      '',
      n.content,
      n.createdAt,
      n.updatedAt,
    ]);
  }

  for (const notif of payload.notifications ?? []) {
    rows.push([
      'Notification',
      notif.id,
      notif.title,
      notif.type,
      notif.isRead ? 'read' : 'unread',
      '',
      '',
      '',
      notif.scheduledAt ?? '',
      '',
      '',
      notif.message ?? '',
      notif.createdAt,
      '',
    ]);
  }

  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ];

  // Include UTF-8 BOM for clean Excel compatibility with currency symbols and Unicode text
  return `\uFEFF${lines.join('\r\n')}`;
}

export function triggerFileDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
