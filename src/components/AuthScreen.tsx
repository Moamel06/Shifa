import React, { useState } from 'react';
import {
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Moon,
  ShieldCheck,
  Sun,
  UserRound,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { BrandLogo } from './BrandLogo';

interface AuthScreenProps {
  darkMode: boolean;
  onToggleDarkMode: () => void;
}

const CURRENT_YEAR = new Date().getFullYear();

function translateAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('invalid login credentials')) {
    return 'Onjuist e-mailadres of wachtwoord.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Bevestig eerst je e-mailadres via de link in je inbox (kijk ook in spam).';
  }
  if (lower.includes('user already registered')) {
    return 'Er bestaat al een account met dit e-mailadres. Probeer in te loggen.';
  }
  if (lower.includes('password should be at least')) {
    return 'Wachtwoord moet minimaal 6 tekens lang zijn.';
  }
  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return 'Te veel pogingen achter elkaar. Wacht heel even en probeer het opnieuw.';
  }
  return message;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  darkMode,
  onToggleDarkMode,
}) => {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError('Vul je e-mailadres en wachtwoord in.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'login') {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });
        if (signInError) {
          setError(translateAuthError(signInError.message));
        }
      } else {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: trimmedEmail,
          password,
          options: {
            data: {
              display_name: displayName.trim() || trimmedEmail.split('@')[0],
            },
          },
        });
        if (signUpError) {
          setError(translateAuthError(signUpError.message));
        } else if (!data.session) {
          setInfo(
            'Account aangemaakt! Controleer je e-mailinbox (en spammap) om je account te bevestigen en log daarna in.'
          );
          setMode('login');
        }
      }
    } catch {
      setError('Kan geen verbinding maken met de server. Controleer je internet.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center overflow-hidden bg-ivory dark:bg-[#091410] p-4 sm:p-6">
      <div className="geo-pattern pointer-events-none absolute inset-0 opacity-75" />
      <div className="animate-float-slow pointer-events-none absolute -top-32 -right-32 h-96 w-96 rounded-full bg-emerald-500/18 blur-3xl dark:bg-emerald-500/16" />
      <div className="animate-float-slow pointer-events-none absolute -bottom-32 -left-32 h-96 w-96 rounded-full bg-amber-400/18 blur-3xl dark:bg-amber-400/12" style={{ animationDelay: '-4s' }} />

      {/* Dark mode toggle */}
      <div className="absolute top-4 right-4 z-20">
        <button
          type="button"
          onClick={onToggleDarkMode}
          aria-label="Wissel donkere modus"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-stone-200/80 bg-white/80 text-stone-700 backdrop-blur transition-colors hover:border-emerald-300 hover:text-emerald-800 dark:border-[#213e34] dark:bg-[#142821]/80 dark:text-amber-300 cursor-pointer"
        >
          {darkMode ? <Sun className="h-4.5 w-4.5" /> : <Moon className="h-4.5 w-4.5" />}
        </button>
      </div>

      <div className="relative z-10 w-full max-w-md animate-fade-up">
        <div className="surface-card overflow-hidden rounded-[28px] border border-stone-200/80 shadow-2xl shadow-emerald-950/12 dark:border-[#213e34]">
          {/* Header */}
          <div className="relative bg-gradient-to-br from-emerald-900 via-emerald-800 to-emerald-950 px-6 pt-8 pb-7 text-center text-white overflow-hidden">
            <div className="geo-pattern pointer-events-none absolute inset-0 opacity-45" />
            <div className="relative z-10 flex flex-col items-center">
              <div className="mb-4">
                <BrandLogo darkSurface />
              </div>
              <p className="arabic-text text-2xl font-bold text-amber-300 drop-shadow-sm">
                {mode === 'login' ? 'أَهْلًا وَسَهْلًا' : 'مَرْحَبًا بِكَ'}
              </p>
              <h1 className="mt-1 text-xl font-bold tracking-tight">
                {mode === 'login' ? 'Beveiligd inloggen' : 'Account aanmaken'}
              </h1>
              <p className="mt-1 text-xs text-emerald-100/80 max-w-xs">
                {mode === 'login'
                  ? 'Je voortgang synchroniseert automatisch en veilig tussen gsm en pc.'
                  : 'Maak een account aan om je Arabische voortgang veilig op te slaan.'}
              </p>
            </div>
          </div>

          <div className="px-6 pt-6 pb-7">
            {/* Mode Switch */}
            <div className="mb-5 grid grid-cols-2 rounded-2xl bg-stone-100 p-1 dark:bg-[#162b24]">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                  setInfo(null);
                }}
                className={`rounded-xl py-2 text-sm font-bold transition-all cursor-pointer ${
                  mode === 'login'
                    ? 'bg-white text-emerald-900 shadow-xs dark:bg-emerald-700 dark:text-white'
                    : 'text-stone-600 dark:text-emerald-200/70'
                }`}
              >
                Inloggen
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setError(null);
                  setInfo(null);
                }}
                className={`rounded-xl py-2 text-sm font-bold transition-all cursor-pointer ${
                  mode === 'signup'
                    ? 'bg-white text-emerald-900 shadow-xs dark:bg-emerald-700 dark:text-white'
                    : 'text-stone-600 dark:text-emerald-200/70'
                }`}
              >
                Registreren
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              {mode === 'signup' && (
                <div>
                  <label className="mb-1 block text-xs font-bold text-stone-600 dark:text-emerald-100/80">
                    Naam
                  </label>
                  <div className="relative">
                    <UserRound className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-stone-400" />
                    <input
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Bijv. Moamel"
                      autoComplete="name"
                      className="w-full rounded-xl border border-stone-200 bg-ivory py-2.5 pr-4 pl-10 text-sm font-medium text-emerald-950 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 dark:border-[#244136] dark:bg-[#142821] dark:text-ivory"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-bold text-stone-600 dark:text-emerald-100/80">
                  E-mailadres
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-stone-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="naam@voorbeeld.nl"
                    autoComplete="email"
                    className="w-full rounded-xl border border-stone-200 bg-ivory py-2.5 pr-4 pl-10 text-sm font-medium text-emerald-950 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 dark:border-[#244136] dark:bg-[#142821] dark:text-ivory"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-stone-600 dark:text-emerald-100/80">
                  Wachtwoord
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-stone-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    className="w-full rounded-xl border border-stone-200 bg-ivory py-2.5 pr-11 pl-10 text-sm font-medium text-emerald-950 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 dark:border-[#244136] dark:bg-[#142821] dark:text-ivory"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? 'Verberg wachtwoord' : 'Toon wachtwoord'}
                    className="absolute top-1/2 right-3 -translate-y-1/2 text-stone-400 hover:text-emerald-700 dark:hover:text-amber-300 cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
                  {error}
                </div>
              )}

              {info && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-200">
                  {info}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-extrabold text-white shadow-md shadow-emerald-900/20 transition-all hover:bg-emerald-600 active:scale-[0.99] disabled:opacity-60 cursor-pointer"
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>
                  {mode === 'login' ? 'Inloggen' : 'Account aanmaken'}
                </span>
              </button>
            </form>

            <div className="mt-5 flex items-center justify-center gap-1.5 text-[11px] font-medium text-emerald-800/80 dark:text-emerald-300/80">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Beveiligd met Supabase Auth & Row Level Security</span>
            </div>
          </div>
        </div>

        <p className="mt-5 text-center text-[11px] font-medium text-stone-500/90 dark:text-emerald-200/50">
          Strikt Modern Standaard Arabisch (الفُصْحَى) · Geen dialecten · Met audio
        </p>
        <p className="mt-1.5 text-center text-[11px] font-medium text-stone-500/80 dark:text-emerald-200/45">
          © {CURRENT_YEAR} Shifa Arabisch ·{' '}
          <span className="font-semibold text-emerald-800/90 dark:text-amber-300/80">
            Designed and Programmed by Moamel
          </span>
        </p>
      </div>
    </div>
  );
};
