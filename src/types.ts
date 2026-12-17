export type PublicPage =
  | 'landing'
  | 'features'
  | 'pricing'
  | 'about'
  | 'contact'
  | 'privacy'
  | 'terms';

export type AuthView = 'login' | 'signup' | 'forgot' | 'verify';

export type AppSection =
  | 'my-day'
  | 'tasks'
  | 'calendar'
  | 'money'
  | 'lists'
  | 'notes'
  | 'notifications'
  | 'settings'
  | 'help';

export type TaskPriority = 'low' | 'medium' | 'high';
export type TaskStatus = 'pending' | 'in_progress' | 'completed';
export type TaskRecurrence = 'none' | 'daily' | 'weekly' | 'monthly';
export type ThemePreference = 'light' | 'dark' | 'system';

export interface Profile {
  id: number;
  uid: string;
  email: string;
  fullName: string | null;
  avatarUrl: string | null;
  currency: string;
  timezone: string;
  theme: ThemePreference;
  notificationsEnabled: boolean;
  emailReminders: boolean;
  onboardingCompleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Task {
  id: string;
  userUid: string;
  title: string;
  description: string | null;
  priority: TaskPriority;
  status: TaskStatus;
  dueAt: string | null;
  completedAt: string | null;
  recurrence: TaskRecurrence;
  createdAt: string;
  updatedAt: string;
}

export interface CalendarEvent {
  id: string;
  userUid: string;
  title: string;
  description: string | null;
  startAt: string;
  endAt: string | null;
  location: string | null;
  reminderAt: string | null;
  createdAt: string;
}

export interface Transaction {
  id: string;
  userUid: string;
  type: 'income' | 'expense';
  title: string;
  amount: string;
  category: string;
  transactionDate: string;
  notes: string | null;
  createdAt: string;
}

export interface Budget {
  id: string;
  userUid: string;
  category: string;
  amount: string;
  month: string;
  createdAt: string;
}

export interface SavingsGoal {
  id: string;
  userUid: string;
  title: string;
  targetAmount: string;
  savedAmount: string;
  targetDate: string | null;
  createdAt: string;
}

export interface ShoppingItem {
  id: string;
  listId: string;
  userUid: string;
  name: string;
  quantity: string;
  estimatedPrice: string;
  isPurchased: boolean;
  createdAt: string;
}

export interface ShoppingList {
  id: string;
  userUid: string;
  name: string;
  createdAt: string;
  items: ShoppingItem[];
}

export interface Note {
  id: string;
  userUid: string;
  title: string;
  content: string;
  folder: string;
  isPinned: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationRecord {
  id: string;
  userUid: string;
  title: string;
  message: string | null;
  type: string;
  relatedId: string | null;
  isRead: boolean;
  scheduledAt: string | null;
  createdAt: string;
}

export interface DashboardBootstrap {
  tasks: Task[];
  events: CalendarEvent[];
  monthTransactions: Transaction[];
  shoppingLists: ShoppingList[];
  notes: Note[];
  notifications: NotificationRecord[];
}
