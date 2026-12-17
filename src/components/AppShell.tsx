import React, { useState } from 'react';
import {
  Bell,
  Calendar,
  CheckSquare,
  FileText,
  HelpCircle,
  IndianRupee,
  LayoutDashboard,
  LogOut,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Settings,
  ShoppingCart,
  Sun,
} from 'lucide-react';
import { MODULE_ACCENTS } from '../lib/moduleTheme';
import type { AppSection, Profile } from '../types';
import { DayNestLogo } from './DayNestLogo';
import { PWAInstallButton } from './PWAComponents';

interface AppShellProps {
  profile: Profile;
  activeSection: AppSection;
  unreadNotifications: number;
  isDark: boolean;
  onSelectSection: (section: AppSection) => void;
  onOpenQuickAdd: () => void;
  onToggleTheme: () => void;
  onLogout: () => void;
  children: React.ReactNode;
}

const PRIMARY_NAV: {
  id: AppSection;
  label: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'my-day', label: 'My Day', icon: LayoutDashboard },
  { id: 'tasks', label: 'Tasks', icon: CheckSquare },
  { id: 'calendar', label: 'Calendar', icon: Calendar },
  { id: 'money', label: 'My Money', icon: IndianRupee },
  { id: 'lists', label: 'Smart Lists', icon: ShoppingCart },
  { id: 'notes', label: 'My Notes', icon: FileText },
];

const SECONDARY_NAV: {
  id: AppSection;
  label: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'settings', label: 'Settings', icon: Settings },
  { id: 'help', label: 'Help & Support', icon: HelpCircle },
];

const MOBILE_TABS: AppSection[] = ['my-day', 'tasks', 'money', 'lists', 'notes'];

export const AppShell: React.FC<AppShellProps> = ({
  profile,
  activeSection,
  unreadNotifications,
  isDark,
  onSelectSection,
  onOpenQuickAdd,
  onToggleTheme,
  onLogout,
  children,
}) => {
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('daynest_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('daynest_sidebar_collapsed', String(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const currentNavItem =
    [...PRIMARY_NAV, ...SECONDARY_NAV].find((n) => n.id === activeSection) ?? PRIMARY_NAV[0];
  const CurrentIcon = currentNavItem.icon;
  const activeTheme = MODULE_ACCENTS[activeSection];

  const initials = (profile.fullName || profile.email || 'D')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <div className="min-h-screen flex bg-[#EEF0FF] dark:bg-[#080D1D] dn-ambient-light dn-ambient-dark text-[#0F172A] dark:text-slate-100 overflow-x-clip">
      {/* Branded Deep Indigo Desktop Sidebar (Always dark luxury contrast) */}
      <aside
        className={`hidden lg:flex shrink-0 flex-col justify-between border-r border-white/10 bg-[#171A3A] dark:bg-[#0B1023] text-white sticky top-0 h-screen z-40 transition-[width] duration-200 ease-out shadow-[8px_0_32px_-12px_rgba(11,16,35,0.45)] ${
          collapsed ? 'w-[88px] p-3 overflow-visible' : 'w-72 p-4 overflow-hidden'
        }`}
      >
        <div
          className={`space-y-5 ${
            collapsed ? 'overflow-visible' : 'overflow-y-auto overflow-x-hidden pr-0.5'
          }`}
        >
          <div
            className={`flex items-center pt-1 ${
              collapsed ? 'justify-center' : 'justify-between px-1.5'
            }`}
          >
            {!collapsed && <DayNestLogo onDarkSurface />}
            <button
              type="button"
              onClick={toggleCollapsed}
              className="group relative rounded-xl p-2 text-indigo-200/80 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? (
                <PanelLeftOpen className="h-5 w-5" />
              ) : (
                <PanelLeftClose className="h-5 w-5" />
              )}
              {collapsed && (
                <span className="pointer-events-none absolute left-full top-1/2 -translate-y-1/2 ml-3 z-50 whitespace-nowrap rounded-xl border border-white/15 bg-[#171A3A] px-3 py-1.5 text-[13px] font-medium text-white shadow-xl opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-150">
                  Expand sidebar
                </span>
              )}
            </button>
          </div>

          {collapsed && (
            <div className="flex justify-center">
              <DayNestLogo compact showWordmark={false} onDarkSurface />
            </div>
          )}

          {/* Brand Gradient Quick Add CTA */}
          <button
            type="button"
            onClick={onOpenQuickAdd}
            aria-label="Quick Add"
            className={`group relative w-full flex items-center justify-center gap-2.5 rounded-xl dn-brand-gradient hover:opacity-95 active:scale-[0.98] text-[15px] font-semibold text-white shadow-[0_10px_24px_-8px_rgba(67,133,255,0.65)] transition-all duration-150 cursor-pointer ${
              collapsed ? 'py-3 px-2' : 'py-3 px-4'
            }`}
          >
            <Plus className="h-5 w-5 shrink-0" />
            {!collapsed && <span className="whitespace-nowrap">Quick Add</span>}
            {collapsed && (
              <span className="pointer-events-none absolute left-full top-1/2 -translate-y-1/2 ml-3 z-50 whitespace-nowrap rounded-xl border border-white/15 bg-[#171A3A] px-3 py-1.5 text-[13px] font-semibold text-white shadow-xl opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-150">
                Quick Add
              </span>
            )}
          </button>

          {/* Primary Modules */}
          <nav className="space-y-2" aria-label="Main modules">
            {PRIMARY_NAV.map((item) => {
              const Icon = item.icon;
              const active = activeSection === item.id;
              const accent = MODULE_ACCENTS[item.id];
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectSection(item.id)}
                  aria-label={item.label}
                  className={`group relative w-full flex items-center rounded-xl text-[16px] font-medium transition-all duration-150 cursor-pointer whitespace-nowrap ${
                    collapsed ? 'justify-center p-2.5' : 'gap-3.5 px-3.5 py-2.5'
                  } ${
                    active
                      ? `${accent.activeNavBg} text-white font-semibold border border-white/15 shadow-sm`
                      : 'text-indigo-100/85 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {active && !collapsed && (
                    <span
                      aria-hidden="true"
                      className={`absolute left-1 top-1/2 -translate-y-1/2 h-6 w-1 rounded-full ${accent.activeIndicator}`}
                    />
                  )}
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-transform duration-150 group-hover:scale-105 ${accent.sidebarIconBg}`}
                  >
                    <Icon className={`h-5 w-5 ${accent.sidebarIconText}`} />
                  </span>
                  {!collapsed && <span className="truncate">{item.label}</span>}
                  {collapsed && (
                    <span className="pointer-events-none absolute left-full top-1/2 -translate-y-1/2 ml-3 z-50 whitespace-nowrap rounded-xl border border-white/15 bg-[#171A3A] px-3 py-1.5 text-[14px] font-semibold text-white shadow-xl opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-150">
                      {item.label}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Utility Nav */}
          <div className="pt-3 border-t border-white/12 space-y-1.5">
            {SECONDARY_NAV.map((item) => {
              const Icon = item.icon;
              const active = activeSection === item.id;
              const accent = MODULE_ACCENTS[item.id];
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectSection(item.id)}
                  aria-label={item.label}
                  className={`group relative w-full flex items-center rounded-xl text-[15px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    collapsed ? 'justify-center p-2.5' : 'justify-between px-3.5 py-2.5'
                  } ${
                    active
                      ? `${accent.activeNavBg} text-white font-semibold border border-white/15`
                      : 'text-indigo-200/85 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <span className="flex items-center gap-3.5 min-w-0">
                    <Icon className={`h-5 w-5 shrink-0 ${accent.sidebarIconText}`} />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </span>
                  {!collapsed && item.id === 'notifications' && unreadNotifications > 0 && (
                    <span className="rounded-lg bg-[#4385FF]/35 px-2 py-0.5 font-mono text-[13px] font-bold text-[#BFDBFE] tabular-nums">
                      {unreadNotifications}
                    </span>
                  )}
                  {collapsed && (
                    <span className="pointer-events-none absolute left-full top-1/2 -translate-y-1/2 ml-3 z-50 whitespace-nowrap rounded-xl border border-white/15 bg-[#171A3A] px-3 py-1.5 text-[14px] font-semibold text-white shadow-xl opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-150">
                      {item.label}
                      {item.id === 'notifications' && unreadNotifications > 0
                        ? ` (${unreadNotifications})`
                        : ''}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {!collapsed && (
            <div className="rounded-xl border border-white/12 bg-white/7 p-3.5">
              <p className="text-[13px] font-semibold text-[#C4B5FD]">
                Upcoming Phases
              </p>
              <p className="mt-1 text-[13px] text-indigo-200/80 leading-relaxed">
                My Habits · My Bills · My Vault · Family Space · My Insights
              </p>
            </div>
          )}
        </div>

        {/* Bottom Profile & Theme Section */}
        <div className="pt-3 border-t border-white/12 space-y-2.5">
          {!collapsed && <PWAInstallButton />}
          <div
            className={`rounded-xl border border-white/14 bg-white/8 p-3 flex items-center ${
              collapsed ? 'flex-col gap-2.5' : 'justify-between gap-2.5'
            }`}
          >
            <button
              type="button"
              onClick={() => onSelectSection('settings')}
              aria-label={profile.fullName || profile.email}
              className="group relative flex items-center gap-3 min-w-0 text-left cursor-pointer"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl dn-brand-gradient text-[14px] font-bold text-white shadow-sm">
                {initials}
              </span>
              {!collapsed && (
                <span className="min-w-0">
                  <span className="block text-[15px] font-semibold text-white truncate">
                    {profile.fullName || 'Account'}
                  </span>
                  <span className="block text-[13px] text-indigo-200/80 truncate">
                    {profile.email}
                  </span>
                </span>
              )}
              {collapsed && (
                <span className="pointer-events-none absolute left-full top-1/2 -translate-y-1/2 ml-4 z-50 whitespace-nowrap rounded-xl border border-white/15 bg-[#171A3A] px-3 py-1.5 text-[13px] font-semibold text-white shadow-xl opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-150">
                  {profile.fullName || profile.email}
                </span>
              )}
            </button>

            <div className={`flex items-center ${collapsed ? 'flex-col gap-1.5' : 'gap-1 shrink-0'}`}>
              <button
                type="button"
                onClick={onToggleTheme}
                className="group relative rounded-lg p-2 text-indigo-200/90 hover:bg-white/14 hover:text-white transition-colors cursor-pointer"
                aria-label="Toggle color mode"
              >
                {isDark ? (
                  <Sun className="h-[18px] w-[18px] text-[#FFBC55]" />
                ) : (
                  <Moon className="h-[18px] w-[18px] text-[#C4B5FD]" />
                )}
                {collapsed && (
                  <span className="pointer-events-none absolute left-full top-1/2 -translate-y-1/2 ml-4 z-50 whitespace-nowrap rounded-xl border border-white/15 bg-[#171A3A] px-3 py-1.5 text-[13px] font-medium text-white shadow-xl opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-150">
                    {isDark ? 'Light mode' : 'Dark mode'}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={onLogout}
                className="group relative rounded-lg p-2 text-indigo-200/90 hover:bg-white/14 hover:text-[#F47BAE] transition-colors cursor-pointer"
                aria-label="Sign out"
              >
                <LogOut className="h-[18px] w-[18px]" />
                {collapsed && (
                  <span className="pointer-events-none absolute left-full top-1/2 -translate-y-1/2 ml-4 z-50 whitespace-nowrap rounded-xl border border-white/15 bg-[#171A3A] px-3 py-1.5 text-[13px] font-medium text-white shadow-xl opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-150">
                    Sign out
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 pb-24 lg:pb-12">
        {/* Colored Glass Top Bar */}
        <header className="sticky top-0 z-30 border-b border-indigo-200/75 dark:border-[#4385FF]/15 bg-[#E8EEFF]/88 dark:bg-[#0B1023]/90 backdrop-blur-xl">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 py-3.5">
            <div className="flex items-center gap-3 min-w-0">
              <div className="lg:hidden">
                <DayNestLogo compact />
              </div>
              <div className="hidden lg:flex items-center gap-3 min-w-0">
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-xl ${activeTheme.iconBg}`}
                >
                  <CurrentIcon className={`h-5 w-5 ${activeTheme.iconText}`} />
                </span>
                <span className="font-heading text-[18px] font-semibold text-[#171A3A] dark:text-white truncate">
                  {currentNavItem.label}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div className="lg:hidden">
                <PWAInstallButton compact />
              </div>
              <button
                type="button"
                onClick={onOpenQuickAdd}
                className="lg:hidden inline-flex items-center gap-1.5 rounded-xl dn-brand-gradient px-3.5 py-2 text-[14px] font-semibold text-white shadow-sm active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
              >
                <Plus className="h-4 w-4" />
                <span>Add</span>
              </button>
              <button
                type="button"
                onClick={onToggleTheme}
                className="rounded-xl border border-indigo-200/80 dark:border-[#4385FF]/22 bg-white/70 dark:bg-[#141D36] p-2.5 text-[#171A3A] dark:text-slate-200 hover:bg-[#DCE8FF] dark:hover:bg-[#1B2745] transition-colors cursor-pointer"
                aria-label="Toggle color mode"
                title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              >
                {isDark ? (
                  <Sun className="h-5 w-5 text-[#FFBC55]" />
                ) : (
                  <Moon className="h-5 w-5 text-[#6558F5]" />
                )}
              </button>
              <button
                type="button"
                onClick={() => onSelectSection('notifications')}
                className="relative rounded-xl border border-indigo-200/80 dark:border-[#4385FF]/22 bg-white/70 dark:bg-[#141D36] p-2.5 text-[#171A3A] dark:text-slate-200 hover:bg-[#DCE8FF] dark:hover:bg-[#1B2745] transition-colors cursor-pointer"
                aria-label="Notifications"
              >
                <Bell className="h-5 w-5 text-[#3B7BFF] dark:text-[#4385FF]" />
                {unreadNotifications > 0 && (
                  <span className="absolute -top-1 -right-1 rounded-full bg-[#F47BAE] px-1.5 py-0.2 font-mono text-[11px] font-bold text-white tabular-nums">
                    {unreadNotifications}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => onSelectSection('calendar')}
                className="lg:hidden rounded-xl border border-indigo-200/80 dark:border-[#4385FF]/22 bg-white/70 dark:bg-[#141D36] p-2.5 text-[#7C3AED] dark:text-[#9B72FF] hover:bg-[#EDE2FF] dark:hover:bg-[#1B2745] cursor-pointer"
                aria-label="Calendar"
              >
                <Calendar className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => onSelectSection('settings')}
                className="lg:hidden rounded-xl border border-indigo-200/80 dark:border-[#4385FF]/22 bg-white/70 dark:bg-[#141D36] p-2.5 text-[#171A3A] dark:text-slate-200 hover:bg-[#DCE8FF] dark:hover:bg-[#1B2745] cursor-pointer"
                aria-label="Settings"
              >
                <Settings className="h-5 w-5" />
              </button>
            </div>
          </div>
        </header>

        <main key={activeSection} className="dn-page-enter mx-auto w-full max-w-6xl px-4 sm:px-6 py-6 sm:py-8">
          {children}
        </main>
      </div>

      {/* Deep Indigo Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-white/12 bg-[#171A3A]/96 dark:bg-[#0B1023]/96 backdrop-blur-xl text-white"
      >
        <div className="grid grid-cols-5">
          {MOBILE_TABS.map((id) => {
            const item = PRIMARY_NAV.find((n) => n.id === id)!;
            const Icon = item.icon;
            const active = activeSection === id;
            const accent = MODULE_ACCENTS[id];
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectSection(id)}
                className={`relative min-h-[60px] flex flex-col items-center justify-center gap-1 py-2 text-[12px] font-medium transition-colors cursor-pointer ${
                  active ? 'text-white font-semibold' : 'text-indigo-200/75'
                }`}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className={`absolute top-0 left-1/2 -translate-x-1/2 h-0.5 w-8 rounded-full ${accent.accentBar}`}
                  />
                )}
                <span
                  className={`flex h-7 w-9 items-center justify-center rounded-lg ${
                    active ? accent.sidebarIconBg : ''
                  }`}
                >
                  <Icon className={`h-5 w-5 ${active ? accent.sidebarIconText : ''}`} />
                </span>
                <span className="truncate">
                  {item.label.replace('My ', '').replace('Smart ', '')}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
