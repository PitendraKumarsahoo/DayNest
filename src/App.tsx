import React, { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import { auth, authFetch, logOut } from './lib/firebase';
import { PublicWebsite } from './components/PublicWebsite';
import { AuthScreen, OnboardingScreen } from './components/AuthViews';
import { AppShell } from './components/AppShell';
import { DayNestLogo } from './components/DayNestLogo';
import { QuickAddModal, type QuickAddTab } from './components/QuickAddModal';
import { OfflineIndicator } from './components/PWAComponents';
import { ToastContainer, type ToastItem } from './components/Toast';
import { MyDayView } from './modules/MyDayView';
import { TasksView } from './modules/TasksView';
import { CalendarView } from './modules/CalendarView';
import { MoneyView } from './modules/MoneyView';
import { SmartListsView } from './modules/SmartListsView';
import { NotesView } from './modules/NotesView';
import {
  HelpSupportView,
  NotificationsView,
  SettingsView,
} from './modules/UtilityViews';
import type {
  AppSection,
  AuthView,
  Budget,
  CalendarEvent,
  DashboardBootstrap,
  Note,
  NotificationRecord,
  Profile,
  PublicPage,
  SavingsGoal,
  ShoppingList,
  Task,
  ThemePreference,
  Transaction,
} from './types';

const EMPTY_BOOTSTRAP: DashboardBootstrap = {
  tasks: [],
  events: [],
  monthTransactions: [],
  shoppingLists: [],
  notes: [],
  notifications: [],
};

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [fbUser, setFbUser] = useState<FirebaseUser | null>(null);
  const [publicPage, setPublicPage] = useState<PublicPage>('landing');
  const [authModalView, setAuthModalView] = useState<AuthView | null>(null);

  const [profile, setProfile] = useState<Profile | null>(null);
  const [activeSection, setActiveSection] = useState<AppSection>('my-day');
  const [loadingData, setLoadingData] = useState(false);
  const [loadError, setLoadError] = useState('');

  // Module datasets
  const [tasks, setTasks] = useState<Task[]>([]);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [savingsGoals, setSavingsGoals] = useState<SavingsGoal[]>([]);
  const [shoppingLists, setShoppingLists] = useState<ShoppingList[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [bootstrap, setBootstrap] = useState<DashboardBootstrap>(EMPTY_BOOTSTRAP);

  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [quickAddTab, setQuickAddTab] = useState<QuickAddTab>('task');
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  // Theme preference state
  const [localTheme, setLocalTheme] = useState<ThemePreference>(() => {
    const saved = localStorage.getItem('daynest_theme');
    if (saved === 'light' || saved === 'dark' || saved === 'system') return saved;
    return 'system';
  });

  const activeTheme = profile?.theme ?? localTheme;
  const [systemDark, setSystemDark] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : false,
  );

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const listener = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener('change', listener);
    return () => mq.removeEventListener('change', listener);
  }, []);

  const isDark = activeTheme === 'dark' || (activeTheme === 'system' && systemDark);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

  const addToast = useCallback((type: 'success' | 'error', message: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const loadAllWorkspaceData = useCallback(async () => {
    setLoadingData(true);
    setLoadError('');
    try {
      const [profileRes, dashRes, moneyRes] = await Promise.all([
        authFetch('/api/profile'),
        authFetch('/api/dashboard'),
        authFetch('/api/money'),
      ]);

      if (!profileRes.ok || !dashRes.ok || !moneyRes.ok) {
        throw new Error('Unable to load your DayNest workspace.');
      }

      const profileData = await profileRes.json();
      const dashData: DashboardBootstrap = await dashRes.json();
      const moneyData = await moneyRes.json();

      setProfile(profileData.profile);
      setBootstrap(dashData);
      setTasks(dashData.tasks);
      setEvents(dashData.events);
      setShoppingLists(dashData.shoppingLists);
      setNotes(dashData.notes);
      setNotifications(dashData.notifications);
      setTransactions(moneyData.transactions);
      setBudgets(moneyData.budgets);
      setSavingsGoals(moneyData.savingsGoals);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : 'Unable to connect to DayNest database.',
      );
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFbUser(user);
      setAuthReady(true);
      if (user) {
        setAuthModalView(null);
        loadAllWorkspaceData();
      } else {
        setProfile(null);
        setBootstrap(EMPTY_BOOTSTRAP);
        setTasks([]);
        setEvents([]);
        setTransactions([]);
        setBudgets([]);
        setSavingsGoals([]);
        setShoppingLists([]);
        setNotes([]);
        setNotifications([]);
      }
    });
    return () => unsub();
  }, [loadAllWorkspaceData]);

  const handleUpdateProfile = async (updates: Partial<Profile>) => {
    const res = await authFetch('/api/profile', {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to save profile');
    }
    const data = await res.json();
    setProfile(data.profile);
    if (updates.theme) {
      setLocalTheme(updates.theme);
      localStorage.setItem('daynest_theme', updates.theme);
    }
  };

  const handleToggleTheme = async () => {
    const next: ThemePreference = isDark ? 'light' : 'dark';
    setLocalTheme(next);
    localStorage.setItem('daynest_theme', next);
    if (fbUser && profile) {
      try {
        await handleUpdateProfile({ theme: next });
      } catch {
        // Keep local toggle responsive even if offline
      }
    }
  };

  const handleToggleTaskComplete = async (task: Task) => {
    try {
      const nextStatus = task.status === 'completed' ? 'pending' : 'completed';
      const res = await authFetch(`/api/tasks/${task.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) throw new Error('Failed to update task');
      await loadAllWorkspaceData();
      addToast('success', nextStatus === 'completed' ? 'Task completed.' : 'Task reopened.');
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Unable to update task.');
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#EEF0FF] dark:bg-[#080D1D] dn-ambient-light dn-ambient-dark">
        <div className="text-center space-y-3">
          <div className="flex justify-center">
            <DayNestLogo />
          </div>
          <p className="text-xs font-medium text-slate-600 dark:text-slate-400">Loading workspace...</p>
        </div>
      </div>
    );
  }

  // Signed-out experience
  if (!fbUser) {
    return (
      <>
        {authModalView ? (
          <AuthScreen
            view={authModalView}
            onChangeView={setAuthModalView}
            onBackHome={() => setAuthModalView(null)}
          />
        ) : (
          <PublicWebsite
            page={publicPage}
            onNavigate={(p) => {
              setPublicPage(p);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenAuth={(view) => setAuthModalView(view)}
            isDark={isDark}
            onToggleTheme={handleToggleTheme}
          />
        )}
        <OfflineIndicator />
        <ToastContainer
          toasts={toasts}
          onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))}
        />
      </>
    );
  }

  // Onboarding gate for brand-new users
  if (profile && !profile.onboardingCompleted) {
    return (
      <>
        <OnboardingScreen
          profile={profile}
          onComplete={async (updates) => {
            await handleUpdateProfile(updates);
            addToast('success', 'Workspace ready.');
          }}
        />
        <OfflineIndicator />
        <ToastContainer
          toasts={toasts}
          onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))}
        />
      </>
    );
  }

  const safeProfile: Profile = profile ?? {
    id: 0,
    uid: fbUser.uid,
    email: fbUser.email ?? '',
    fullName: fbUser.displayName ?? null,
    avatarUrl: fbUser.photoURL ?? null,
    currency: 'INR',
    timezone: 'Asia/Kolkata',
    theme: localTheme,
    notificationsEnabled: true,
    emailReminders: true,
    onboardingCompleted: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <>
      <AppShell
        profile={safeProfile}
        activeSection={activeSection}
        unreadNotifications={unreadCount}
        isDark={isDark}
        onSelectSection={setActiveSection}
        onOpenQuickAdd={() => {
          setQuickAddTab('task');
          setQuickAddOpen(true);
        }}
        onToggleTheme={handleToggleTheme}
        onLogout={async () => {
          await logOut();
        }}
      >
        {loadError && (
          <div className="mb-6 rounded-2xl border border-[#F47BAE]/45 bg-[#FFE2F0] dark:bg-[#281734] p-4 flex items-center justify-between gap-4 text-sm text-[#9D174D] dark:text-[#F9A8D4]">
            <span>{loadError}</span>
            <button
              type="button"
              onClick={loadAllWorkspaceData}
              className="rounded-xl bg-[#DB2777] px-3.5 py-1.5 text-xs font-semibold text-white hover:opacity-95 transition-opacity cursor-pointer shrink-0"
            >
              Retry
            </button>
          </div>
        )}

        {activeSection === 'my-day' && (
          <MyDayView
            profile={safeProfile}
            data={bootstrap}
            loading={loadingData && tasks.length === 0 && !profile}
            onNavigate={setActiveSection}
            onOpenQuickAdd={(tab = 'task') => {
              setQuickAddTab(tab);
              setQuickAddOpen(true);
            }}
            onToggleTaskComplete={handleToggleTaskComplete}
          />
        )}

        {activeSection === 'tasks' && (
          <TasksView
            tasks={tasks}
            timezone={safeProfile.timezone}
            onRefresh={loadAllWorkspaceData}
            onToast={addToast}
          />
        )}

        {activeSection === 'calendar' && (
          <CalendarView
            events={events}
            tasks={tasks}
            timezone={safeProfile.timezone}
            onRefresh={loadAllWorkspaceData}
            onToast={addToast}
          />
        )}

        {activeSection === 'money' && (
          <MoneyView
            transactions={transactions}
            budgets={budgets}
            savingsGoals={savingsGoals}
            currency={safeProfile.currency}
            onRefresh={loadAllWorkspaceData}
            onToast={addToast}
          />
        )}

        {activeSection === 'lists' && (
          <SmartListsView
            lists={shoppingLists}
            currency={safeProfile.currency}
            onRefresh={loadAllWorkspaceData}
            onToast={addToast}
          />
        )}

        {activeSection === 'notes' && (
          <NotesView
            notes={notes}
            timezone={safeProfile.timezone}
            onRefresh={loadAllWorkspaceData}
            onToast={addToast}
          />
        )}

        {activeSection === 'notifications' && (
          <NotificationsView
            notifications={notifications}
            timezone={safeProfile.timezone}
            onRefresh={loadAllWorkspaceData}
            onToast={addToast}
          />
        )}

        {activeSection === 'settings' && (
          <SettingsView
            profile={safeProfile}
            onUpdateProfile={handleUpdateProfile}
            onToast={addToast}
          />
        )}

        {activeSection === 'help' && <HelpSupportView />}
      </AppShell>

      <QuickAddModal
        open={quickAddOpen}
        initialTab={quickAddTab}
        currency={safeProfile.currency}
        shoppingLists={shoppingLists}
        onClose={() => setQuickAddOpen(false)}
        onSuccess={loadAllWorkspaceData}
        onToast={addToast}
      />

      <OfflineIndicator />
      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))}
      />
    </>
  );
}
