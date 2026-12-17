import React, { useState } from 'react';
import {
  ArrowRight,
  Calendar,
  Check,
  CheckSquare,
  FileText,
  IndianRupee,
  Menu,
  Moon,
  ShieldCheck,
  ShoppingCart,
  Smartphone,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import type { AuthView, PublicPage } from '../types';
import { DayNestLogo } from './DayNestLogo';
import { PWAInstallButton } from './PWAComponents';
import {
  inputBaseCls,
  labelBaseCls,
  secondaryBtnCls,
  surfaceCardCls,
} from './ui/Primitives';

interface PublicWebsiteProps {
  page: PublicPage;
  onNavigate: (page: PublicPage) => void;
  onOpenAuth: (view: AuthView) => void;
  isDark: boolean;
  onToggleTheme: () => void;
}

const CORE_MODULES = [
  {
    index: '01',
    title: 'My Day',
    summary:
      'Start every morning with today’s task progress, upcoming calendar appointments, monthly cash flow totals, active shopping progress, and recent notes in one calm overview.',
    icon: CheckSquare,
    accent: 'text-[#1D4ED8] dark:text-[#7EB0FF]',
    iconBg: 'bg-[#2563EB]/15 dark:bg-[#4385FF]/22',
    cardBg:
      'bg-gradient-to-br from-[#DCE8FF] via-[#E4ECFF] to-[#EEF0FF] dark:from-[#141D36] dark:via-[#162246] dark:to-[#1B2745]',
    borderCls: 'border-[#4385FF]/30 dark:border-[#4385FF]/28 hover:border-[#2563EB]/60 dark:hover:border-[#4385FF]/55',
  },
  {
    index: '02',
    title: 'Tasks & Calendar',
    summary:
      'Organize daily work and household errands with priorities, statuses, due dates, recurring schedules, and synchronized month, week, and day calendar views.',
    icon: Calendar,
    accent: 'text-[#6D28D9] dark:text-[#C4B5FD]',
    iconBg: 'bg-[#7C3AED]/15 dark:bg-[#9B72FF]/22',
    cardBg:
      'bg-gradient-to-br from-[#EDE2FF] via-[#F2EAFF] to-[#E8EEFF] dark:from-[#1C1A3D] dark:via-[#1A1D40] dark:to-[#141D36]',
    borderCls: 'border-[#9B72FF]/35 dark:border-[#9B72FF]/28 hover:border-[#7C3AED]/60 dark:hover:border-[#9B72FF]/55',
  },
  {
    index: '03',
    title: 'My Money',
    summary:
      'Record income and expenses in Indian Rupees or your preferred currency, set monthly category budgets, track savings goals, and review clear monthly charts.',
    icon: IndianRupee,
    accent: 'text-[#0F766E] dark:text-[#2DD4BF]',
    iconBg: 'bg-[#0D9488]/16 dark:bg-[#21C9AC]/22',
    cardBg:
      'bg-gradient-to-br from-[#D5F5ED] via-[#DEF7F1] to-[#E8EEFF] dark:from-[#102937] dark:via-[#13233A] dark:to-[#141D36]',
    borderCls: 'border-[#21C9AC]/40 dark:border-[#21C9AC]/28 hover:border-[#0D9488]/60 dark:hover:border-[#21C9AC]/55',
  },
  {
    index: '04',
    title: 'Smart Lists',
    summary:
      'Maintain separate grocery, pharmacy, and household checklists with quantities, estimated unit costs, purchase toggles, and one-click cleanup.',
    icon: ShoppingCart,
    accent: 'text-[#B45309] dark:text-[#FFBC55]',
    iconBg: 'bg-[#D97706]/16 dark:bg-[#FFBC55]/22',
    cardBg:
      'bg-gradient-to-br from-[#FFF0D3] via-[#FFF4DF] to-[#FFE9C7] dark:from-[#261E24] dark:via-[#1E1C2E] dark:to-[#141D36]',
    borderCls: 'border-[#FFBC55]/48 dark:border-[#FFBC55]/28 hover:border-[#D97706]/65 dark:hover:border-[#FFBC55]/55',
  },
  {
    index: '05',
    title: 'My Notes',
    summary:
      'Capture personal notes, recipes, meeting summaries, and home records inside organized folders with pinning, instant search, and reliable autosave.',
    icon: FileText,
    accent: 'text-[#BE185D] dark:text-[#F47BAE]',
    iconBg: 'bg-[#DB2777]/15 dark:bg-[#F47BAE]/22',
    cardBg:
      'bg-gradient-to-br from-[#FFE2F0] via-[#FFEBF4] to-[#EDE2FF] dark:from-[#281734] dark:via-[#20183A] dark:to-[#141D36]',
    borderCls: 'border-[#F47BAE]/40 dark:border-[#F47BAE]/28 hover:border-[#DB2777]/60 dark:hover:border-[#F47BAE]/55',
  },
];

const UPCOMING_ROADMAP = [
  {
    phase: 'Phase 2',
    name: 'My Habits',
    purpose: 'Daily routines and consistency tracking',
    accent: 'text-[#1D4ED8] dark:text-[#7EB0FF]',
    surface: 'from-[#DCE8FF] to-[#E8EEFF] border-[#4385FF]/30 dark:from-[#141D36] dark:to-[#1B2745] dark:border-[#4385FF]/25',
  },
  {
    phase: 'Phase 2',
    name: 'My Bills',
    purpose: 'Utility payment and renewal reminders',
    accent: 'text-[#0F766E] dark:text-[#21C9AC]',
    surface: 'from-[#D5F5ED] to-[#E8EEFF] border-[#21C9AC]/35 dark:from-[#102937] dark:to-[#141D36] dark:border-[#21C9AC]/25',
  },
  {
    phase: 'Phase 3',
    name: 'My Vault',
    purpose: 'Structured personal document archive',
    accent: 'text-[#6D28D9] dark:text-[#C4B5FD]',
    surface: 'from-[#EDE2FF] to-[#E8EEFF] border-[#9B72FF]/35 dark:from-[#1C1A3D] dark:to-[#141D36] dark:border-[#9B72FF]/25',
  },
  {
    phase: 'Phase 3',
    name: 'Family Space',
    purpose: 'Shared household lists, budgets, and calendars',
    accent: 'text-[#B45309] dark:text-[#FFBC55]',
    surface: 'from-[#FFF0D3] to-[#FFE9C7] border-[#FFBC55]/45 dark:from-[#261E24] dark:to-[#141D36] dark:border-[#FFBC55]/25',
  },
  {
    phase: 'Phase 3',
    name: 'My Insights',
    purpose: 'Cross-module annual personal summaries',
    accent: 'text-[#BE185D] dark:text-[#F47BAE]',
    surface: 'from-[#FFE2F0] to-[#EDE2FF] border-[#F47BAE]/38 dark:from-[#281734] dark:to-[#141D36] dark:border-[#F47BAE]/25',
  },
];

export const PublicWebsite: React.FC<PublicWebsiteProps> = ({
  page,
  onNavigate,
  onOpenAuth,
  isDark,
  onToggleTheme,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [contactForm, setContactForm] = useState({ name: '', email: '', message: '' });
  const [contactSent, setContactSent] = useState(false);
  const [contactError, setContactError] = useState('');

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactForm.name.trim() || !contactForm.email.includes('@') || !contactForm.message.trim()) {
      setContactError('Please enter your name, a valid email address, and your message.');
      return;
    }
    setContactError('');
    setContactSent(true);
    setContactForm({ name: '', email: '', message: '' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#EEF0FF] text-[#0F172A] dark:bg-[#080D1D] dark:text-slate-100 dn-ambient-light dn-ambient-dark">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-40 border-b border-indigo-200/75 dark:border-[#4385FF]/16 bg-[#E8EEFF]/88 dark:bg-[#0B1023]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 py-3.5">
          <button
            type="button"
            onClick={() => {
              onNavigate('landing');
              setMobileMenuOpen(false);
            }}
            className="whitespace-nowrap shrink-0 cursor-pointer"
            aria-label="DayNest Home"
          >
            <DayNestLogo />
          </button>

          <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-[#1E2548]/80 dark:text-slate-300">
            {(['features', 'pricing', 'about', 'contact'] as PublicPage[]).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => onNavigate(item)}
                className={`capitalize transition-colors whitespace-nowrap shrink-0 cursor-pointer hover:text-[#171A3A] dark:hover:text-white ${
                  page === item
                    ? 'text-[#2563EB] dark:text-[#7EB0FF] underline underline-offset-8 decoration-2 decoration-[#7C3AED]'
                    : ''
                }`}
              >
                {item}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="dn-brand-gradient rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-[0_8px_22px_-6px_rgba(67,133,255,0.55)] hover:opacity-95 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden rounded-xl p-2 text-[#171A3A] dark:text-slate-300 hover:bg-[#DCE8FF] dark:hover:bg-[#1B2745] cursor-pointer"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-indigo-200/80 dark:border-[#4385FF]/16 bg-[#E8EEFF]/98 dark:bg-[#141D36]/98 backdrop-blur-xl px-4 py-4 space-y-1.5">
            {(['landing', 'features', 'pricing', 'about', 'contact'] as PublicPage[]).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => {
                  onNavigate(item);
                  setMobileMenuOpen(false);
                }}
                className={`block w-full text-left rounded-xl px-3.5 py-2.5 text-sm font-semibold capitalize transition-colors cursor-pointer ${
                  page === item
                    ? 'dn-brand-gradient text-white'
                    : 'text-[#171A3A] dark:text-slate-200 hover:bg-[#DCE8FF] dark:hover:bg-[#1B2745]'
                }`}
              >
                {item === 'landing' ? 'Home' : item}
              </button>
            ))}
          </div>
        )}
      </header>

      <main className="flex-1 dn-page-enter" key={page}>
        {page === 'landing' && (
          <>
            {/* Hero Section */}
            <section className="mx-auto max-w-6xl px-4 sm:px-6 pt-12 pb-16 lg:pt-20 lg:pb-24">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
                <div className="lg:col-span-6 flex flex-col justify-center">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#2563EB] dark:text-[#7EB0FF]">
                    Personal &amp; Family Life Management · Free Launch
                  </p>
                  <h1
                    className="font-heading mt-4 font-bold tracking-tight text-[#171A3A] dark:text-white leading-[1.08]"
                    style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)', textWrap: 'balance' }}
                  >
                    Your Life. Your Tasks. Your Money. One Place.
                  </h1>
                  <p className="mt-5 text-base sm:text-lg text-slate-700 dark:text-slate-300 leading-relaxed max-w-xl">
                    DayNest brings your daily schedule, household finances in INR, grocery
                    checklists, and personal notes into a single structured workspace—with zero
                    distractions and full control over your records.
                  </p>

                  <div className="mt-8 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onOpenAuth('signup')}
                      className="dn-brand-gradient inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold text-white shadow-[0_10px_24px_-6px_rgba(124,58,237,0.55)] hover:opacity-95 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <span>Create Free Account</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('features')}
                      className={`${secondaryBtnCls} px-5 py-3`}
                    >
                      Explore Modules
                    </button>
                    <PWAInstallButton />
                  </div>

                  <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-semibold text-[#1E2548]/70 dark:text-slate-400">
                    <span>INR Default Currency</span>
                    <span aria-hidden="true">·</span>
                    <span>Installable Android, iOS &amp; Desktop PWA</span>
                    <span aria-hidden="true">·</span>
                    <span>Private User Records</span>
                  </div>
                </div>

                <div className="lg:col-span-6">
                  <div className="relative h-full min-h-[300px] overflow-hidden rounded-2xl border border-[#4385FF]/28 dark:border-[#4385FF]/28 bg-[#DCE8FF] dark:bg-[#141D36] shadow-[0_18px_42px_-16px_rgba(23,26,58,0.28)] dark:shadow-[0_22px_48px_-16px_rgba(0,0,0,0.75)]">
                    <img
                      src="/src/assets/images/daynest_hero_desk_1797517057882.jpg"
                      alt="Calm morning workspace desk representing DayNest personal organization"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </div>
                </div>
              </div>

              {/* Full-width 4-column Foundation Summary Strip */}
              <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 border-t border-indigo-200/80 dark:border-[#4385FF]/16 pt-8">
                <div className="rounded-2xl border border-[#4385FF]/30 dark:border-[#4385FF]/28 bg-gradient-to-br from-[#DCE8FF] to-[#E8EEFF] dark:from-[#141D36] dark:to-[#1B2745] p-5 shadow-[0_8px_22px_-12px_rgba(37,99,235,0.22)] transition-transform duration-200 hover:-translate-y-0.5">
                  <p className="font-mono text-2xl font-bold text-[#1D4ED8] dark:text-[#7EB0FF] tabular-nums">
                    5 Core
                  </p>
                  <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">
                    Complete daily modules built for everyday reliability
                  </p>
                </div>
                <div className="rounded-2xl border border-[#21C9AC]/38 dark:border-[#21C9AC]/28 bg-gradient-to-br from-[#D5F5ED] to-[#E8EEFF] dark:from-[#102937] dark:to-[#141D36] p-5 shadow-[0_8px_22px_-12px_rgba(13,148,136,0.22)] transition-transform duration-200 hover:-translate-y-0.5">
                  <p className="font-mono text-2xl font-bold text-[#0F766E] dark:text-[#21C9AC] tabular-nums">
                    ₹0 / mo
                  </p>
                  <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">
                    Free launch access with no locked essential tools
                  </p>
                </div>
                <div className="rounded-2xl border border-[#9B72FF]/35 dark:border-[#9B72FF]/28 bg-gradient-to-br from-[#EDE2FF] to-[#E8EEFF] dark:from-[#1C1A3D] dark:to-[#141D36] p-5 shadow-[0_8px_22px_-12px_rgba(124,58,237,0.22)] transition-transform duration-200 hover:-translate-y-0.5">
                  <p className="font-mono text-2xl font-bold text-[#6D28D9] dark:text-[#C4B5FD] tabular-nums">
                    10 Tables
                  </p>
                  <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">
                    PostgreSQL persistence isolated per signed-in account
                  </p>
                </div>
                <div className="rounded-2xl border border-[#FFBC55]/45 dark:border-[#FFBC55]/28 bg-gradient-to-br from-[#FFF0D3] to-[#FFE9C7] dark:from-[#261E24] dark:to-[#141D36] p-5 shadow-[0_8px_22px_-12px_rgba(217,119,6,0.22)] transition-transform duration-200 hover:-translate-y-0.5">
                  <p className="font-mono text-2xl font-bold text-[#B45309] dark:text-[#FFBC55] tabular-nums">
                    Offline Shell
                  </p>
                  <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">
                    Installable PWA with clear online &amp; cached state
                  </p>
                </div>
              </div>
            </section>

            {/* 5 Core Modules Bento Section */}
            <section className="border-t border-indigo-200/75 dark:border-[#4385FF]/15 bg-[#E8EEFF]/85 dark:bg-[#0B1023]/85 backdrop-blur-sm py-16 lg:py-24">
              <div className="mx-auto max-w-6xl px-4 sm:px-6">
                <div className="max-w-2xl">
                  <h2
                    className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[#171A3A] dark:text-white"
                    style={{ textWrap: 'balance' }}
                  >
                    Five polished modules built around real daily routines
                  </h2>
                  <p className="mt-3 text-base text-slate-700 dark:text-slate-300">
                    Every summary card, chart, and progress indicator computes directly from your
                    saved records—never placeholder numbers.
                  </p>
                </div>

                <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {CORE_MODULES.map((mod) => {
                    const Icon = mod.icon;
                    return (
                      <div
                        key={mod.index}
                        className={`rounded-2xl border ${mod.cardBg} ${mod.borderCls} p-6 flex flex-col justify-between shadow-[0_10px_28px_-14px_rgba(23,26,58,0.16)] dark:shadow-[0_16px_36px_-18px_rgba(0,0,0,0.7)] transition-all duration-200 hover:-translate-y-0.5`}
                      >
                        <div>
                          <div className="flex items-center justify-between">
                            <span className={`font-mono text-xs font-bold ${mod.accent}`}>
                              {mod.index}
                            </span>
                            <div
                              className={`h-10 w-10 rounded-xl ${mod.iconBg} flex items-center justify-center`}
                            >
                              <Icon className={`h-5 w-5 ${mod.accent}`} />
                            </div>
                          </div>
                          <h3 className="font-heading mt-4 text-lg font-bold text-[#171A3A] dark:text-white">
                            {mod.title}
                          </h3>
                          <p className="mt-2 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                            {mod.summary}
                          </p>
                        </div>
                      </div>
                    );
                  })}

                  <div className="relative overflow-hidden rounded-2xl border border-[#4385FF]/30 bg-gradient-to-br from-[#171A3A] via-[#242B64] to-[#3B2676] p-6 text-white flex flex-col justify-between shadow-[0_18px_40px_-14px_rgba(23,26,58,0.6)]">
                    <div
                      className="pointer-events-none absolute -top-12 -right-12 h-36 w-36 rounded-full bg-[#9B72FF]/30 blur-2xl"
                      aria-hidden="true"
                    />
                    <div className="relative">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-[#C4B5FD]">
                          Quick Add Anywhere
                        </span>
                        <div className="h-10 w-10 rounded-xl bg-white/12 border border-white/15 flex items-center justify-center">
                          <Sparkles className="h-5 w-5 text-[#21C9AC]" />
                        </div>
                      </div>
                      <h3 className="font-heading mt-4 text-lg font-bold text-white">
                        Log tasks, expenses, events, items, or notes in seconds
                      </h3>
                      <p className="mt-2 text-sm text-indigo-100/85 leading-relaxed">
                        One global Quick Add control lets you record an expense or add a grocery item
                        without leaving your current screen.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenAuth('signup')}
                      className="relative mt-6 inline-flex items-center gap-2 text-sm font-semibold text-[#5EEAD4] hover:text-white cursor-pointer whitespace-nowrap"
                    >
                      <span>Open DayNest workspace</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            </section>

            {/* Editorial Visual Pair: Household & Shopping */}
            <section className="mx-auto max-w-6xl px-4 sm:px-6 py-16 lg:py-24">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
                <div className="rounded-2xl border border-[#9B72FF]/35 dark:border-[#9B72FF]/28 bg-gradient-to-br from-[#EDE2FF] via-[#F2EAFF] to-[#E8EEFF] dark:from-[#1C1A3D] dark:to-[#141D36] shadow-[0_12px_32px_-16px_rgba(124,58,237,0.22)] overflow-hidden flex flex-col">
                  <div className="aspect-4/3 w-full overflow-hidden bg-[#DCE8FF] dark:bg-[#1B2745]">
                    <img
                      src="/src/assets/images/daynest_family_planning_1797517058959.jpg"
                      alt="Indian couple reviewing monthly budget and calendar schedules"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="p-6 flex-1">
                    <h3 className="font-heading text-lg font-bold text-[#171A3A] dark:text-white">
                      Built for Indian households, adaptable globally
                    </h3>
                    <p className="mt-2 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                      Defaults to Indian Rupee (₹) and Asia/Kolkata timezone while letting you switch
                      currencies and timezones anytime in Settings.
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl border border-[#21C9AC]/38 dark:border-[#21C9AC]/28 bg-gradient-to-br from-[#D5F5ED] via-[#DEF7F1] to-[#E8EEFF] dark:from-[#102937] dark:to-[#141D36] shadow-[0_12px_32px_-16px_rgba(13,148,136,0.22)] overflow-hidden flex flex-col">
                  <div className="aspect-4/3 w-full overflow-hidden bg-[#D5F5ED] dark:bg-[#1B2745]">
                    <img
                      src="/src/assets/images/daynest_market_lists_1797517059265.jpg"
                      alt="Fresh produce and mobile shopping checklist on stone countertop"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="p-6 flex-1">
                    <h3 className="font-heading text-lg font-bold text-[#171A3A] dark:text-white">
                      Smart grocery lists with real cost visibility
                    </h3>
                    <p className="mt-2 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                      Track item quantities, estimated prices, and purchased progress in real time
                      before you reach the checkout counter.
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* Future Roadmap Section (Explicitly marked upcoming) */}
            <section className="border-t border-indigo-200/75 dark:border-[#4385FF]/15 bg-[#E8EEFF]/85 dark:bg-[#0B1023]/85 backdrop-blur-sm py-16">
              <div className="mx-auto max-w-6xl px-4 sm:px-6">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                  <div>
                    <h2 className="font-heading text-2xl font-bold tracking-tight text-[#171A3A] dark:text-white">
                      Upcoming Expansion Roadmap
                    </h2>
                    <p className="mt-2 text-sm text-slate-700 dark:text-slate-300 max-w-xl">
                      DayNest focuses first on five rock-solid daily modules. These planned modules
                      will follow in Phase 2 and Phase 3.
                    </p>
                  </div>
                </div>
                <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                  {UPCOMING_ROADMAP.map((item) => (
                    <div
                      key={item.name}
                      className={`rounded-2xl border bg-gradient-to-br ${item.surface} p-4 shadow-xs`}
                    >
                      <p className={`text-xs font-bold ${item.accent}`}>
                        {item.phase} · Planned
                      </p>
                      <p className="font-heading mt-2 text-sm font-bold text-[#171A3A] dark:text-white">
                        {item.name}
                      </p>
                      <p className="mt-1 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                        {item.purpose}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </>
        )}

        {page === 'features' && (
          <section className="mx-auto max-w-5xl px-4 sm:px-6 py-16">
            <h1 className="font-heading text-3xl sm:text-4xl font-bold tracking-tight text-[#171A3A] dark:text-white">
              Everything included in DayNest
            </h1>
            <p className="mt-3 text-base text-slate-700 dark:text-slate-300 max-w-2xl">
              Five integrated modules backed by PostgreSQL persistence, installable PWA support,
              and colorful light/dark workspaces.
            </p>
            <div className="mt-10 space-y-4">
              {CORE_MODULES.map((m) => {
                const Icon = m.icon;
                return (
                  <div
                    key={m.index}
                    className={`rounded-2xl border ${m.cardBg} ${m.borderCls} p-6 sm:p-7 flex flex-col sm:flex-row sm:items-start gap-4 sm:gap-8 shadow-[0_8px_22px_-12px_rgba(23,26,58,0.12)]`}
                  >
                    <div className="flex items-center gap-3 sm:w-56 shrink-0">
                      <div
                        className={`h-10 w-10 rounded-xl ${m.iconBg} flex items-center justify-center shrink-0`}
                      >
                        <Icon className={`h-5 w-5 ${m.accent}`} />
                      </div>
                      <div className={`font-mono text-sm font-bold ${m.accent}`}>
                        {m.index}. {m.title}
                      </div>
                    </div>
                    <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                      {m.summary}
                    </p>
                  </div>
                );
              })}
              <div className="rounded-2xl border border-[#21C9AC]/38 dark:border-[#21C9AC]/28 bg-gradient-to-br from-[#D5F5ED] via-[#DEF7F1] to-[#E8EEFF] dark:from-[#102937] dark:to-[#141D36] p-6 sm:p-7 flex flex-col sm:flex-row sm:items-start gap-4 sm:gap-8 shadow-[0_8px_22px_-12px_rgba(13,148,136,0.18)]">
                <div className="flex items-center gap-3 sm:w-56 shrink-0">
                  <div className="h-10 w-10 rounded-xl bg-[#0D9488]/16 dark:bg-[#21C9AC]/22 flex items-center justify-center shrink-0">
                    <Smartphone className="h-5 w-5 text-[#0F766E] dark:text-[#21C9AC]" />
                  </div>
                  <div className="font-mono text-sm font-bold text-[#0F766E] dark:text-[#21C9AC]">
                    06. PWA &amp; Offline
                  </div>
                </div>
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  Install DayNest directly onto Android, iOS, or desktop. Static shells stay cached
                  for instant launch, and offline indicators clearly distinguish cached views from
                  live database sync.
                </p>
              </div>
            </div>
          </section>
        )}

        {page === 'pricing' && (
          <section className="mx-auto max-w-5xl px-4 sm:px-6 py-16">
            <h1 className="font-heading text-3xl sm:text-4xl font-bold tracking-tight text-[#171A3A] dark:text-white">
              Simple, honest pricing
            </h1>
            <p className="mt-3 text-base text-slate-700 dark:text-slate-300 max-w-2xl">
              DayNest launches completely free for individuals. Optional Plus and Family plans are
              planned for future expansion modules.
            </p>
            <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="rounded-2xl border-2 border-[#2563EB] dark:border-[#4385FF] bg-gradient-to-br from-[#DCE8FF] via-[#E4ECFF] to-[#EEF0FF] dark:from-[#141D36] dark:via-[#162246] dark:to-[#1B2745] p-6 flex flex-col justify-between shadow-[0_14px_34px_-12px_rgba(37,99,235,0.3)]">
                <div>
                  <p className="text-xs font-bold text-[#1D4ED8] dark:text-[#7EB0FF]">
                    Available Now
                  </p>
                  <h2 className="font-heading mt-2 text-xl font-bold text-[#171A3A] dark:text-white">
                    Personal Free
                  </h2>
                  <p className="mt-3 font-mono text-3xl font-bold text-[#171A3A] dark:text-white tabular-nums">
                    ₹0 <span className="text-sm font-normal text-slate-600 dark:text-slate-400">/ month</span>
                  </p>
                  <ul className="mt-6 space-y-2.5 text-sm text-slate-700 dark:text-slate-300">
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-[#0D9488] dark:text-[#21C9AC]" />
                      <span>All 5 core modules unlimited</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-[#0D9488] dark:text-[#21C9AC]" />
                      <span>PostgreSQL cloud sync &amp; export</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-[#0D9488] dark:text-[#21C9AC]" />
                      <span>Installable PWA on all devices</span>
                    </li>
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenAuth('signup')}
                  className="dn-brand-gradient mt-8 w-full rounded-xl py-2.5 text-sm font-semibold text-white shadow-sm hover:opacity-95 active:scale-[0.98] transition-all cursor-pointer"
                >
                  Start Free
                </button>
              </div>

              <div className="rounded-2xl border border-[#9B72FF]/35 dark:border-[#9B72FF]/28 bg-gradient-to-br from-[#EDE2FF] via-[#F2EAFF] to-[#E8EEFF] dark:from-[#1C1A3D] dark:to-[#141D36] p-6 flex flex-col justify-between shadow-[0_10px_28px_-14px_rgba(124,58,237,0.2)]">
                <div>
                  <p className="text-xs font-bold text-[#6D28D9] dark:text-[#C4B5FD]">
                    Future Plan (Phase 2)
                  </p>
                  <h2 className="font-heading mt-2 text-xl font-bold text-[#171A3A] dark:text-white">
                    DayNest Plus
                  </h2>
                  <p className="mt-3 font-mono text-2xl font-bold text-[#171A3A] dark:text-white">
                    Coming later
                  </p>
                  <p className="mt-4 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    Planned for upcoming Habits, Bills &amp; Renewal reminders, and annual Insights
                    exports.
                  </p>
                </div>
                <span className="mt-8 inline-block text-center rounded-xl border border-[#9B72FF]/30 bg-white/60 dark:bg-[#1B2745] py-2.5 text-xs font-semibold text-[#6D28D9] dark:text-slate-300">
                  No payment required today
                </span>
              </div>

              <div className="rounded-2xl border border-[#21C9AC]/38 dark:border-[#21C9AC]/28 bg-gradient-to-br from-[#D5F5ED] via-[#DEF7F1] to-[#E8EEFF] dark:from-[#102937] dark:to-[#141D36] p-6 flex flex-col justify-between shadow-[0_10px_28px_-14px_rgba(13,148,136,0.2)]">
                <div>
                  <p className="text-xs font-bold text-[#0F766E] dark:text-[#21C9AC]">
                    Future Plan (Phase 3)
                  </p>
                  <h2 className="font-heading mt-2 text-xl font-bold text-[#171A3A] dark:text-white">
                    DayNest Family
                  </h2>
                  <p className="mt-3 font-mono text-2xl font-bold text-[#171A3A] dark:text-white">
                    Coming later
                  </p>
                  <p className="mt-4 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    Planned for shared Family Space household calendars, grocery lists, and Vault
                    document storage.
                  </p>
                </div>
                <span className="mt-8 inline-block text-center rounded-xl border border-[#21C9AC]/35 bg-white/60 dark:bg-[#1B2745] py-2.5 text-xs font-semibold text-[#0F766E] dark:text-slate-300">
                  No payment required today
                </span>
              </div>
            </div>
          </section>
        )}

        {page === 'about' && (
          <section className="mx-auto max-w-4xl px-4 sm:px-6 py-16">
            <h1 className="font-heading text-3xl sm:text-4xl font-bold tracking-tight text-[#171A3A] dark:text-white">
              About DayNest
            </h1>
            <div className="mt-8 rounded-2xl border border-[#4385FF]/28 dark:border-[#4385FF]/25 bg-gradient-to-br from-[#DCE8FF] via-[#E8EEFF] to-[#EDE2FF] dark:from-[#141D36] dark:to-[#1B2745] p-6 sm:p-8 space-y-5 text-base text-slate-700 dark:text-slate-300 leading-relaxed shadow-[0_12px_32px_-16px_rgba(23,26,58,0.16)]">
              <p>
                Most people juggle four or five disconnected apps every day: a to-do list, a
                calendar, an expense spreadsheet, a grocery note on their phone, and scattered text
                documents.
              </p>
              <p>
                DayNest unifies those everyday responsibilities in one calm, reliable personal
                software system. Designed initially for individuals and families in India with
                native INR formatting and Asia/Kolkata scheduling, DayNest works smoothly across any
                currency or timezone.
              </p>
              <p>
                We deliberately avoid bloated gimmicks or fabricated analytics. Every number on
                your dashboard is calculated strictly from your own database records.
              </p>
            </div>
          </section>
        )}

        {page === 'contact' && (
          <section className="mx-auto max-w-2xl px-4 sm:px-6 py-16">
            <h1 className="font-heading text-3xl font-bold tracking-tight text-[#171A3A] dark:text-white">
              Contact Support
            </h1>
            <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">
              Questions about DayNest or feedback on the five core modules? Send us a message.
            </p>
            <form
              onSubmit={handleContactSubmit}
              className={`mt-8 space-y-5 ${surfaceCardCls} p-6 sm:p-8`}
            >
              {contactSent && (
                <div className="rounded-xl border border-[#21C9AC]/45 bg-[#D5F5ED] dark:bg-[#102937] p-4 text-sm text-[#0F766E] dark:text-[#5EEAD4]">
                  Thank you for reaching out. Your note has been recorded for the DayNest team.
                </div>
              )}
              {contactError && (
                <div className="rounded-xl border border-[#F47BAE]/45 bg-[#FFE2F0] dark:bg-[#281734] p-4 text-sm text-[#9D174D] dark:text-[#F9A8D4]">
                  {contactError}
                </div>
              )}
              <div>
                <label className={labelBaseCls}>Full Name</label>
                <input
                  type="text"
                  value={contactForm.name}
                  onChange={(e) => setContactForm((s) => ({ ...s, name: e.target.value }))}
                  placeholder="Aarav Sharma"
                  className={inputBaseCls}
                />
              </div>
              <div>
                <label className={labelBaseCls}>Email Address</label>
                <input
                  type="email"
                  value={contactForm.email}
                  onChange={(e) => setContactForm((s) => ({ ...s, email: e.target.value }))}
                  placeholder="you@example.com"
                  className={inputBaseCls}
                />
              </div>
              <div>
                <label className={labelBaseCls}>Message</label>
                <textarea
                  rows={4}
                  value={contactForm.message}
                  onChange={(e) => setContactForm((s) => ({ ...s, message: e.target.value }))}
                  placeholder="Tell us how we can help..."
                  className={inputBaseCls}
                />
              </div>
              <button
                type="submit"
                className="dn-brand-gradient rounded-xl px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:opacity-95 active:scale-[0.98] transition-all cursor-pointer"
              >
                Send Message
              </button>
            </form>
          </section>
        )}

        {page === 'privacy' && (
          <section className="mx-auto max-w-3xl px-4 sm:px-6 py-16 space-y-5">
            <div className="flex items-center gap-2 text-[#2563EB] dark:text-[#7EB0FF]">
              <ShieldCheck className="h-5 w-5" />
              <span className="text-xs font-bold">Privacy Policy</span>
            </div>
            <h1 className="font-heading text-3xl font-bold text-[#171A3A] dark:text-white">
              DayNest Privacy Policy
            </h1>
            <div className={`${surfaceCardCls} p-6 sm:p-8 space-y-4`}>
              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                Your personal records—tasks, calendar events, income and expense transactions, budgets,
                savings goals, shopping lists, and notes—belong exclusively to your authenticated
                account. Every database query verifies your signed-in identity token before reading or
                updating records.
              </p>
              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                DayNest does not sell personal data, inject third-party advertising trackers, or share
                your financial history with external models. You may export a full JSON backup or
                permanently delete your account records anytime inside Settings.
              </p>
            </div>
          </section>
        )}

        {page === 'terms' && (
          <section className="mx-auto max-w-3xl px-4 sm:px-6 py-16 space-y-5">
            <h1 className="font-heading text-3xl font-bold text-[#171A3A] dark:text-white">
              Terms of Service
            </h1>
            <div className={`${surfaceCardCls} p-6 sm:p-8 space-y-4`}>
              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                DayNest is provided as a personal productivity and financial tracking tool. While we
                calculate all summaries accurately from your entered records, DayNest does not provide
                regulated tax, investment, or legal advice.
              </p>
              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                By using DayNest, you agree to keep your login credentials secure and maintain
                accurate backups via our built-in JSON export tool when needed.
              </p>
            </div>
          </section>
        )}
      </main>

      <footer className="border-t border-indigo-900/40 bg-[#171A3A] dark:bg-[#0B1023] text-indigo-100">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <DayNestLogo compact onDarkSurface />
            <p className="mt-2 text-xs text-indigo-200/75">
              Your Life. Your Tasks. Your Money. One Place.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-xs text-indigo-200/80">
            <button
              type="button"
              onClick={() => onNavigate('features')}
              className="hover:text-white cursor-pointer"
            >
              Features
            </button>
            <button
              type="button"
              onClick={() => onNavigate('pricing')}
              className="hover:text-white cursor-pointer"
            >
              Pricing
            </button>
            <button
              type="button"
              onClick={() => onNavigate('privacy')}
              className="hover:text-white cursor-pointer"
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => onNavigate('terms')}
              className="hover:text-white cursor-pointer"
            >
              Terms of Service
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/18 cursor-pointer"
            >
              {isDark ? (
                <Sun className="h-3.5 w-3.5 text-[#FFBC55]" />
              ) : (
                <Moon className="h-3.5 w-3.5 text-[#C4B5FD]" />
              )}
              <span>{isDark ? 'Light' : 'Dark'}</span>
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
