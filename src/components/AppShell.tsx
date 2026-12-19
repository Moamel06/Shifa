import React, { useState } from 'react';
import {
  Flame,
  Home,
  LogOut,
  Moon,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Sun,
  Trophy,
  X,
} from 'lucide-react';
import { ADMIN_PIN } from '../lib/storage';
import { getRankForXp } from '../lib/gamification';
import type { AppView, AuthRole, PersistedUserState } from '../types';
import { BrandLogo } from './BrandLogo';

interface AppShellProps {
  role: Exclude<AuthRole, 'none'>;
  view: AppView;
  onNavigate: (view: AppView) => void;
  state: PersistedUserState;
  unresolvedMistakesCount: number;
  onToggleDarkMode: () => void;
  onChangeSpeechRate: (rate: number) => void;
  onLogout: () => void;
  onElevateToAdmin: () => void;
  children: React.ReactNode;
}

const CURRENT_YEAR = new Date().getFullYear();

export const AppShell: React.FC<AppShellProps> = ({
  role,
  view,
  onNavigate,
  state,
  unresolvedMistakesCount,
  onToggleDarkMode,
  onChangeSpeechRate,
  onLogout,
  onElevateToAdmin,
  children,
}) => {
  const [showAdminPinModal, setShowAdminPinModal] = useState(false);
  const [adminPinInput, setAdminPinInput] = useState('');
  const [adminPinError, setAdminPinError] = useState<string | null>(null);

  const rank = getRankForXp(state.xp);
  const isSlow = state.speechRate <= 0.78;

  const navItems: {
    id: AppView;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }[] = [
    { id: 'dashboard', label: 'Lessen', icon: <Home className="h-5 w-5" /> },
    {
      id: 'mistakes',
      label: 'Fouten',
      icon: <RotateCcw className="h-5 w-5" />,
      badge: unresolvedMistakesCount > 0 ? unresolvedMistakesCount : undefined,
    },
    { id: 'profile', label: 'Voortgang', icon: <Trophy className="h-5 w-5" /> },
  ];

  const handleOpenAdmin = () => {
    if (role === 'admin') {
      onNavigate('admin');
      return;
    }
    setAdminPinInput('');
    setAdminPinError(null);
    setShowAdminPinModal(true);
  };

  const handleVerifyAdminPin = (e: React.FormEvent) => {
    e.preventDefault();
    if (adminPinInput.trim() === ADMIN_PIN) {
      setShowAdminPinModal(false);
      onElevateToAdmin();
    } else {
      setAdminPinError('Onjuiste beheerpincode.');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-ivory dark:bg-[#091410]">
      {/* Top Header */}
      <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-white/85 backdrop-blur-md dark:border-[#1e382f] dark:bg-[#0d1c17]/90">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={() => onNavigate(role === 'admin' && view === 'admin' ? 'dashboard' : 'dashboard')}
            className="cursor-pointer text-left"
          >
            <BrandLogo />
          </button>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1 rounded-full bg-stone-100/90 p-1 dark:bg-[#142821]">
            {navItems.map((item) => {
              const active =
                view === item.id ||
                (item.id === 'dashboard' && (view === 'level' || view === 'quiz'));
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`relative inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-all cursor-pointer ${
                    active
                      ? 'bg-emerald-700 text-white shadow-sm shadow-emerald-900/20 dark:bg-emerald-600'
                      : 'text-stone-600 hover:text-emerald-800 dark:text-emerald-100/75 dark:hover:text-amber-300'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                  {item.badge !== undefined && (
                    <span
                      className={`inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-bold ${
                        active
                          ? 'bg-amber-400 text-emerald-950'
                          : 'bg-rose-500 text-white'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right stats & quick controls */}
          <div className="flex items-center gap-2">
            {/* Streak pill */}
            <div
              title={`Huidige reeks: ${state.streak} ${state.streak === 1 ? 'dag' : 'dagen'}`}
              className="hidden sm:inline-flex items-center gap-1 rounded-full border border-amber-200/80 bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700 dark:border-amber-800/60 dark:bg-amber-950/50 dark:text-amber-300"
            >
              <Flame className="h-3.5 w-3.5 text-amber-500 fill-amber-500" />
              <span>{state.streak}</span>
            </div>

            {/* XP pill */}
            <div
              title={`Rang: ${rank.current.name}`}
              className="hidden sm:inline-flex items-center gap-1 rounded-full border border-emerald-200/80 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300"
            >
              <Sparkles className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>{state.xp} XP</span>
            </div>

            {/* Audio Speed Toggle */}
            <button
              type="button"
              onClick={() => onChangeSpeechRate(isSlow ? 0.92 : 0.72)}
              title="Wissel spraaksnelheid (Normaal / Langzaam)"
              className={`hidden sm:inline-flex h-9 items-center rounded-full border px-2.5 text-[11px] font-bold transition-colors cursor-pointer ${
                isSlow
                  ? 'border-amber-300 bg-amber-100 text-amber-800 dark:border-amber-700 dark:bg-amber-950/70 dark:text-amber-300'
                  : 'border-stone-200 bg-stone-50 text-stone-600 hover:border-emerald-300 dark:border-[#213e34] dark:bg-[#142821] dark:text-emerald-100/80'
              }`}
            >
              {isSlow ? '0.7× Langzaam' : '1.0× Normaal'}
            </button>

            {/* Admin button */}
            <button
              type="button"
              onClick={handleOpenAdmin}
              title="Beheerdersdashboard"
              aria-label="Beheerdersdashboard"
              className={`inline-flex h-9 w-9 items-center justify-center rounded-full border transition-all cursor-pointer ${
                view === 'admin'
                  ? 'border-amber-400 bg-amber-500 text-white shadow-sm'
                  : 'border-stone-200 bg-white text-stone-600 hover:border-amber-300 hover:text-amber-700 dark:border-[#213e34] dark:bg-[#142821] dark:text-emerald-100/75 dark:hover:text-amber-300'
              }`}
            >
              <ShieldCheck className="h-4.5 w-4.5" />
            </button>

            {/* Dark mode toggle */}
            <button
              type="button"
              onClick={onToggleDarkMode}
              title="Wissel thema"
              aria-label="Wissel donkere modus"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-stone-200 bg-white text-stone-600 transition-colors hover:border-emerald-300 hover:text-emerald-800 dark:border-[#213e34] dark:bg-[#142821] dark:text-amber-300 cursor-pointer"
            >
              {state.darkMode ? <Sun className="h-4.5 w-4.5" /> : <Moon className="h-4.5 w-4.5" />}
            </button>

            {/* Logout */}
            <button
              type="button"
              onClick={onLogout}
              title="Uitloggen"
              aria-label="Uitloggen"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-stone-200 bg-white text-stone-600 transition-colors hover:border-rose-300 hover:text-rose-600 dark:border-[#213e34] dark:bg-[#142821] dark:text-emerald-100/75 dark:hover:text-rose-400 cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-5 pb-6 sm:px-6 md:pb-8">
        {children}
      </main>

      {/* Footer */}
      <footer className="mt-auto border-t border-stone-200/70 bg-white/50 px-4 pt-4 pb-24 text-center text-xs text-stone-500 dark:border-[#1c332b] dark:bg-[#0b1713]/60 dark:text-emerald-200/55 md:pb-5">
        <p className="font-medium">
          © {CURRENT_YEAR} Shifa Arabisch ·{' '}
          <span className="font-semibold text-emerald-800 dark:text-amber-300/90">
            Designed and Programmed by Moamel
          </span>
        </p>
      </footer>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed right-0 bottom-0 left-0 z-30 border-t border-stone-200/90 bg-white/95 backdrop-blur-md md:hidden dark:border-[#1e382f] dark:bg-[#0d1c17]/95">
        <div className="grid grid-cols-4 px-2 py-1.5">
          {navItems.map((item) => {
            const active =
              view === item.id ||
              (item.id === 'dashboard' && (view === 'level' || view === 'quiz'));
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-2 text-[11px] font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'text-emerald-700 dark:text-amber-300'
                    : 'text-stone-500 dark:text-emerald-200/60'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
                {item.badge !== undefined && (
                  <span className="absolute top-1 right-4 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
          <button
            type="button"
            onClick={handleOpenAdmin}
            className={`relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-2 text-[11px] font-semibold transition-colors cursor-pointer ${
              view === 'admin'
                ? 'text-amber-600 dark:text-amber-300'
                : 'text-stone-500 dark:text-emerald-200/60'
            }`}
          >
            <ShieldCheck className="h-5 w-5" />
            <span>Admin</span>
          </button>
        </div>
      </nav>

      {/* Protected Admin PIN Modal */}
      {showAdminPinModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-3xl border border-stone-200 bg-white p-6 shadow-2xl dark:border-[#213e34] dark:bg-[#10201a] animate-fade-up">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-emerald-950 dark:text-ivory">
                    Beheerderstoegang
                  </h2>
                  <p className="text-xs text-stone-500 dark:text-emerald-200/65">
                    Voer de beheerpincode in
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAdminPinModal(false)}
                className="rounded-lg p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-[#1a332b] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleVerifyAdminPin} className="mt-5 space-y-3">
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                autoFocus
                value={adminPinInput}
                onChange={(e) => {
                  setAdminPinInput(e.target.value.replace(/\D/g, ''));
                  setAdminPinError(null);
                }}
                placeholder="••••••"
                className="w-full rounded-2xl border border-stone-300 bg-ivory px-4 py-3 text-center text-2xl font-bold tracking-[0.4em] text-emerald-950 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 dark:border-[#2a4c40] dark:bg-[#142821] dark:text-ivory"
              />
              {adminPinError && (
                <p className="text-center text-xs font-semibold text-rose-600 dark:text-rose-400">
                  {adminPinError}
                </p>
              )}
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowAdminPinModal(false)}
                  className="flex-1 rounded-xl border border-stone-200 px-4 py-2.5 text-sm font-semibold text-stone-600 hover:bg-stone-50 dark:border-[#213e34] dark:text-emerald-100/80 dark:hover:bg-[#1a332b] cursor-pointer"
                >
                  Annuleren
                </button>
                <button
                  type="submit"
                  className="flex-1 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-amber-600 cursor-pointer"
                >
                  Openen
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
