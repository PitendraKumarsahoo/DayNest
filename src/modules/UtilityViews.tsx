import React, { useState } from 'react';
import {
  Bell,
  Check,
  FileJson,
  FileSpreadsheet,
  HelpCircle,
  Settings,
  Shield,
  Trash2,
} from 'lucide-react';
import {
  type AccountExportPayload,
  buildWorkspaceCsv,
  triggerFileDownload,
} from '../lib/export';
import { authFetch, logOut } from '../lib/firebase';
import {
  SUPPORTED_CURRENCIES,
  SUPPORTED_TIMEZONES,
  formatDateTime,
} from '../lib/format';
import { MODULE_ACCENTS } from '../lib/moduleTheme';
import type {
  NotificationRecord,
  Profile,
  ThemePreference,
} from '../types';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { PWAInstallButton } from '../components/PWAComponents';
import {
  EmptyStateCard,
  PageHeaderCard,
  inputBaseCls,
  labelBaseCls,
  secondaryBtnCls,
  tintedSurfaceCls,
} from '../components/ui/Primitives';

export const NotificationsView: React.FC<{
  notifications: NotificationRecord[];
  timezone: string;
  onRefresh: () => Promise<void>;
  onToast: (type: 'success' | 'error', message: string) => void;
}> = ({ notifications, timezone, onRefresh, onToast }) => {
  const accent = MODULE_ACCENTS.notifications;
  const [browserPermission, setBrowserPermission] = useState<string>(() =>
    typeof window !== 'undefined' && 'Notification' in window
      ? window.Notification.permission
      : 'unsupported',
  );

  const requestBrowserPermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      onToast('error', 'Browser notifications are not supported on this device.');
      return;
    }
    const result = await window.Notification.requestPermission();
    setBrowserPermission(result);
    if (result === 'granted') {
      new window.Notification('DayNest Notifications Enabled', {
        body: 'You will receive reminders for upcoming tasks and events while DayNest is active.',
      });
      onToast('success', 'Browser notification permission granted.');
    }
  };

  const handleMarkRead = async (id: string, isRead: boolean) => {
    try {
      const res = await authFetch(`/api/notifications/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isRead }),
      });
      if (!res.ok) throw new Error('Failed to update notification');
      await onRefresh();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Unable to update notification.');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      const res = await authFetch('/api/notifications/mark-all-read', { method: 'POST' });
      if (!res.ok) throw new Error('Failed to mark all read');
      await onRefresh();
      onToast('success', 'All notifications marked as read.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Unable to update notifications.');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await authFetch(`/api/notifications/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete notification');
      await onRefresh();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Unable to delete notification.');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeaderCard
        icon={<Bell className="h-5 w-5" />}
        headerGradientCls={accent.headerGradient}
        title="Notifications"
        subtitle="In-app reminders for scheduled tasks, calendar events, and updates."
        actions={
          <>
            {browserPermission === 'default' && (
              <button
                type="button"
                onClick={requestBrowserPermission}
                className="rounded-xl border border-white/30 bg-white/18 px-4 py-2.5 text-[14px] sm:text-[15px] font-semibold text-white hover:bg-white/28 cursor-pointer"
              >
                Enable Browser Alerts
              </button>
            )}
            {browserPermission === 'unsupported' && (
              <span className="text-[14px] text-white/85">
                Browser push unsupported here; in-app alerts active
              </span>
            )}
            {notifications.some((n) => !n.isRead) && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="rounded-xl bg-white px-5 py-2.5 text-[15px] font-semibold text-[#171A3A] shadow-lg hover:bg-[#DCE8FF] cursor-pointer"
              >
                Mark All Read
              </button>
            )}
          </>
        }
      />

      {notifications.length === 0 ? (
        <EmptyStateCard
          surfaceCls={tintedSurfaceCls.blue}
          icon={<Bell className="h-6 w-6" />}
          iconContainerCls="dn-brand-gradient text-white"
          title="No notifications yet"
          description="Reminders appear automatically when you add tasks with due dates or calendar events."
        />
      ) : (
        <div className={`${tintedSurfaceCls.blue} p-5 space-y-3`}>
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`rounded-xl border p-4 sm:p-5 flex items-start justify-between gap-4 transition-colors ${
                !n.isRead
                  ? 'border-[#4385FF]/35 bg-white/85 dark:bg-[#1B2745]'
                  : 'border-white/55 dark:border-white/10 bg-white/60 dark:bg-[#141D36]/80'
              }`}
            >
              <div className="min-w-0">
                <p
                  className={`text-[15px] sm:text-base ${
                    !n.isRead
                      ? 'font-semibold text-[#171A3A] dark:text-white'
                      : 'font-medium text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {n.title}
                </p>
                {n.message && (
                  <p className="mt-1 text-[14px] text-slate-600 dark:text-slate-300 leading-relaxed">
                    {n.message}
                  </p>
                )}
                <p className="mt-1.5 text-[13px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                  {n.type} · {formatDateTime(n.scheduledAt ?? n.createdAt, timezone)}
                </p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => handleMarkRead(n.id, !n.isRead)}
                  className="rounded-lg p-2 text-slate-500 hover:bg-[#DCE8FF] dark:hover:bg-[#141D36] cursor-pointer"
                  aria-label={n.isRead ? 'Mark unread' : 'Mark read'}
                >
                  <Check className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(n.id)}
                  className="rounded-lg p-2 text-slate-500 hover:text-[#BE185D] cursor-pointer"
                  aria-label="Delete notification"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const SettingsView: React.FC<{
  profile: Profile;
  onUpdateProfile: (updates: Partial<Profile>) => Promise<void>;
  onToast: (type: 'success' | 'error', message: string) => void;
}> = ({ profile, onUpdateProfile, onToast }) => {
  const accent = MODULE_ACCENTS.settings;
  const [fullName, setFullName] = useState(profile.fullName ?? '');
  const [currency, setCurrency] = useState(profile.currency || 'INR');
  const [timezone, setTimezone] = useState(profile.timezone || 'Asia/Kolkata');
  const [theme, setTheme] = useState<ThemePreference>(profile.theme || 'system');
  const [notificationsEnabled, setNotificationsEnabled] = useState(
    profile.notificationsEnabled,
  );
  const [emailReminders, setEmailReminders] = useState(profile.emailReminders);
  const [saving, setSaving] = useState(false);
  const [exportingFormat, setExportingFormat] = useState<'json' | 'csv' | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);

  const initials = (profile.fullName || profile.email || 'D')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onUpdateProfile({
        fullName: fullName.trim() || null,
        currency,
        timezone,
        theme,
        notificationsEnabled,
        emailReminders,
      });
      onToast('success', 'Settings saved.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Unable to save settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleExport = async (format: 'json' | 'csv') => {
    setExportingFormat(format);
    try {
      const res = await authFetch('/api/account/export');
      if (!res.ok) throw new Error('Export failed');
      const payload = (await res.json()) as AccountExportPayload;
      const dateStamp = new Date().toISOString().slice(0, 10);

      if (format === 'json') {
        triggerFileDownload(
          JSON.stringify(payload, null, 2),
          `daynest-backup-${dateStamp}.json`,
          'application/json',
        );
        onToast('success', 'JSON backup exported.');
      } else {
        const csvContent = buildWorkspaceCsv(payload);
        triggerFileDownload(
          csvContent,
          `daynest-workspace-${dateStamp}.csv`,
          'text/csv;charset=utf-8',
        );
        onToast('success', 'CSV workspace export downloaded.');
      }
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Unable to export backup.');
    } finally {
      setExportingFormat(null);
    }
  };

  const handleDeleteAccount = async () => {
    setDeletingAccount(true);
    try {
      const res = await authFetch('/api/account', { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete account data');
      await logOut();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Account deletion failed.');
      setDeletingAccount(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeaderCard
        icon={<Settings className="h-5 w-5" />}
        headerGradientCls={accent.headerGradient}
        title="Profile & Settings"
        subtitle="Manage your account profile, currency, timezone, appearance, and backups."
      />

      <form
        onSubmit={handleSave}
        className={`${tintedSurfaceCls.violet} p-6 sm:p-7 space-y-6`}
      >
        <div className="flex items-center gap-4 pb-5 border-b border-[#9B72FF]/20">
          <span className="flex h-13 w-13 items-center justify-center rounded-xl dn-brand-gradient text-[16px] font-bold text-white shrink-0 shadow-sm">
            {initials}
          </span>
          <div>
            <p className="text-[17px] font-semibold text-[#1C103A] dark:text-white">
              {profile.fullName || profile.email}
            </p>
            <p className="mt-0.5 text-[14px] text-[#4C1D95]/80 dark:text-slate-300">{profile.email}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className={labelBaseCls}>Full Name</label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className={inputBaseCls}
            />
          </div>

          <div>
            <label className={labelBaseCls}>Default Currency</label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className={inputBaseCls}
            >
              {SUPPORTED_CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className={labelBaseCls}>Timezone</label>
            <select
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className={inputBaseCls}
            >
              {SUPPORTED_TIMEZONES.map((tz) => (
                <option key={tz} value={tz}>
                  {tz}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className={labelBaseCls}>Theme</label>
          <div className="mt-1.5 grid grid-cols-3 gap-2.5">
            {(['light', 'dark', 'system'] as ThemePreference[]).map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => setTheme(opt)}
                className={`rounded-xl border py-2.5 text-[14px] font-semibold capitalize cursor-pointer transition-all ${
                  theme === opt
                    ? 'dn-brand-gradient border-transparent text-white shadow-sm'
                    : 'border-indigo-200/90 dark:border-[#4385FF]/25 bg-white/75 dark:bg-[#1B2745] text-[#171A3A] dark:text-slate-200'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3.5 pt-2 border-t border-[#9B72FF]/20">
          <label className="flex items-center justify-between gap-4 text-[15px] text-[#1C103A] dark:text-slate-200 cursor-pointer">
            <span>Enable in-app task &amp; event reminders</span>
            <input
              type="checkbox"
              checked={notificationsEnabled}
              onChange={(e) => setNotificationsEnabled(e.target.checked)}
              className="h-4.5 w-4.5 accent-[#6558F5]"
            />
          </label>
          <label className="flex items-center justify-between gap-4 text-[15px] text-[#1C103A] dark:text-slate-200 cursor-pointer">
            <span>Include reminder digests in profile preferences</span>
            <input
              type="checkbox"
              checked={emailReminders}
              onChange={(e) => setEmailReminders(e.target.checked)}
              className="h-4.5 w-4.5 accent-[#6558F5]"
            />
          </label>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className={`rounded-xl px-5 py-3 text-[15px] font-semibold cursor-pointer disabled:opacity-60 ${accent.buttonCls}`}
          >
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </form>

      {/* Install & Data Management */}
      <div className={`${tintedSurfaceCls.blue} p-6 sm:p-7 space-y-5`}>
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h2 className="font-heading text-[19px] sm:text-[21px] font-semibold text-[#0F172A] dark:text-white">
              Install &amp; Data Backup
            </h2>
            <p className="mt-1 text-[14px] text-slate-600 dark:text-slate-300">
              Export all your DayNest workspace records as JSON or CSV, or install the app on this device.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <PWAInstallButton />
            <button
              type="button"
              disabled={exportingFormat !== null}
              onClick={() => handleExport('json')}
              className={`${secondaryBtnCls} disabled:opacity-60`}
            >
              <FileJson className="h-4 w-4 text-[#2563EB] dark:text-[#4385FF]" />
              <span>{exportingFormat === 'json' ? 'Exporting JSON...' : 'Export JSON'}</span>
            </button>
            <button
              type="button"
              disabled={exportingFormat !== null}
              onClick={() => handleExport('csv')}
              className={`${secondaryBtnCls} disabled:opacity-60`}
            >
              <FileSpreadsheet className="h-4 w-4 text-[#0D9488] dark:text-[#21C9AC]" />
              <span>{exportingFormat === 'csv' ? 'Exporting CSV...' : 'Export CSV'}</span>
            </button>
          </div>
        </div>

        <div className="pt-5 border-t border-[#4385FF]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-[16px] font-semibold text-[#BE185D] dark:text-[#F47BAE]">
              Delete Account &amp; Data
            </p>
            <p className="mt-1 text-[14px] text-slate-600 dark:text-slate-300">
              Permanently deletes your profile, tasks, events, transactions, lists, and notes.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setDeleteDialogOpen(true)}
            className="rounded-xl border border-[#F47BAE]/45 bg-[#FFE2F0] dark:bg-[#281734] px-4.5 py-2.5 text-[14px] sm:text-[15px] font-semibold text-[#BE185D] dark:text-[#F47BAE] hover:opacity-90 cursor-pointer whitespace-nowrap shrink-0"
          >
            Delete All Data
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={deleteDialogOpen}
        title="Delete DayNest account data"
        message="This permanently removes every task, event, transaction, budget, shopping list, and note stored for your account. Export a backup first if you need a copy."
        confirmLabel="Delete Permanently"
        loading={deletingAccount}
        onConfirm={handleDeleteAccount}
        onCancel={() => setDeleteDialogOpen(false)}
      />
    </div>
  );
};

export const HelpSupportView: React.FC = () => {
  const accent = MODULE_ACCENTS.help;
  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeaderCard
        icon={<HelpCircle className="h-5 w-5" />}
        headerGradientCls={accent.headerGradient}
        title="Help & Support"
        subtitle="Quick reference for using DayNest’s five core modules and offline PWA mode."
      />

      <div className="grid grid-cols-1 gap-4">
        <div className={`${tintedSurfaceCls.blue} p-6 sm:p-7 space-y-2.5`}>
          <div className="flex items-center gap-2.5 font-heading text-[18px] font-semibold text-[#0F172A] dark:text-white">
            <HelpCircle className="h-5 w-5 text-[#2563EB] dark:text-[#4385FF]" />
            <span>Using Quick Add</span>
          </div>
          <p className="text-[15px] text-slate-700 dark:text-slate-300 leading-relaxed">
            Click Quick Add from the sidebar or dashboard at any time to immediately create a task,
            calendar event, expense, income entry, shopping item, or note without leaving your
            current view.
          </p>
        </div>

        <div className={`${tintedSurfaceCls.teal} p-6 sm:p-7 space-y-2.5`}>
          <div className="flex items-center gap-2.5 font-heading text-[18px] font-semibold text-[#0A2622] dark:text-white">
            <Shield className="h-5 w-5 text-[#0D9488] dark:text-[#21C9AC]" />
            <span>Offline Mode &amp; Sync</span>
          </div>
          <p className="text-[15px] text-slate-700 dark:text-slate-300 leading-relaxed">
            When your connection drops, DayNest displays an offline banner and keeps your cached
            workspace visible. Note drafts are preserved locally until your connection returns.
          </p>
        </div>

        <div className={`${tintedSurfaceCls.violet} p-6 sm:p-7 space-y-2.5`}>
          <p className="font-heading text-[18px] font-semibold text-[#1C103A] dark:text-white">
            Upcoming Expansion Roadmap
          </p>
          <p className="text-[15px] text-slate-700 dark:text-slate-300 leading-relaxed">
            Phase 2 will introduce My Habits and My Bills, followed in Phase 3 by My Vault, Family
            Space shared households, and My Insights.
          </p>
        </div>
      </div>
    </div>
  );
};
