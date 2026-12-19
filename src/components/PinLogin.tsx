import React, { useCallback, useEffect, useState } from 'react';
import { Delete, Moon, ShieldCheck, Sun, UserRound } from 'lucide-react';
import { ADMIN_PIN, USER_PIN } from '../lib/storage';
import type { AuthRole } from '../types';
import { BrandLogo } from './BrandLogo';

interface PinLoginProps {
  onLogin: (role: Exclude<AuthRole, 'none'>) => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
}

const PIN_LENGTH = 6;
const CURRENT_YEAR = new Date().getFullYear();
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'back'];

export const PinLogin: React.FC<PinLoginProps> = ({
  onLogin,
  darkMode,
  onToggleDarkMode,
}) => {
  const [pin, setPin] = useState('');
  const [mode, setMode] = useState<'user' | 'admin'>('user');
  const [error, setError] = useState<string | null>(null);
  const [shaking, setShaking] = useState(false);

  const submitPin = useCallback(
    (code: string) => {
      if (code === ADMIN_PIN) {
        setError(null);
        onLogin('admin');
        return;
      }
      if (code === USER_PIN && mode === 'user') {
        setError(null);
        onLogin('user');
        return;
      }
      if (code === USER_PIN && mode === 'admin') {
        setError('Dit is de leerlingpincode. Voer de beheerpincode in.');
      } else {
        setError('Onjuiste pincode. Probeer het opnieuw.');
      }
      setShaking(true);
      window.setTimeout(() => {
        setShaking(false);
        setPin('');
      }, 420);
    },
    [mode, onLogin]
  );

  const handleDigit = useCallback(
    (digit: string) => {
      if (pin.length >= PIN_LENGTH || shaking) return;
      setError(null);
      const next = pin + digit;
      setPin(next);
      if (next.length === PIN_LENGTH) {
        window.setTimeout(() => submitPin(next), 120);
      }
    },
    [pin, shaking, submitPin]
  );

  const handleBackspace = useCallback(() => {
    if (shaking) return;
    setError(null);
    setPin((prev) => prev.slice(0, -1));
  }, [shaking]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        handleBackspace();
      } else if (e.key === 'Escape') {
        setPin('');
        setError(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleDigit, handleBackspace]);

  return (
    <div className="relative min-h-screen flex items-center justify-center overflow-hidden bg-ivory dark:bg-[#091410] p-4 sm:p-6">
      {/* Subtle geometric backdrop */}
      <div className="geo-pattern pointer-events-none absolute inset-0 opacity-70" />
      <div className="pointer-events-none absolute -top-32 -right-32 h-96 w-96 rounded-full bg-emerald-600/15 blur-3xl dark:bg-emerald-500/15" />
      <div className="pointer-events-none absolute -bottom-32 -left-32 h-96 w-96 rounded-full bg-amber-500/15 blur-3xl dark:bg-amber-400/10" />

      {/* Top right controls */}
      <div className="absolute top-4 right-4 z-20 flex items-center gap-2">
        <button
          type="button"
          onClick={() => {
            setMode((prev) => (prev === 'user' ? 'admin' : 'user'));
            setPin('');
            setError(null);
          }}
          title={mode === 'user' ? 'Beheerderlogin openen' : 'Terug naar leerlinglogin'}
          className={`inline-flex h-10 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-all cursor-pointer border ${
            mode === 'admin'
              ? 'bg-amber-500 text-white border-amber-400 shadow-md shadow-amber-500/25'
              : 'bg-white/80 text-stone-600 hover:text-emerald-800 border-stone-200/80 dark:bg-[#142821]/80 dark:text-emerald-100/80 dark:border-[#213e34] dark:hover:text-amber-300'
          } backdrop-blur`}
        >
          {mode === 'admin' ? (
            <>
              <UserRound className="h-3.5 w-3.5" />
              <span>Leerling</span>
            </>
          ) : (
            <>
              <ShieldCheck className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Beheerder</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onToggleDarkMode}
          aria-label="Wissel donkere modus"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-stone-200/80 bg-white/80 text-stone-700 backdrop-blur transition-colors hover:border-emerald-300 hover:text-emerald-800 dark:border-[#213e34] dark:bg-[#142821]/80 dark:text-amber-300 cursor-pointer"
        >
          {darkMode ? <Sun className="h-4.5 w-4.5" /> : <Moon className="h-4.5 w-4.5" />}
        </button>
      </div>

      {/* Main Card */}
      <div className="relative z-10 w-full max-w-md animate-fade-up">
        <div className="overflow-hidden rounded-3xl border border-stone-200/90 bg-white/95 shadow-2xl shadow-emerald-950/10 backdrop-blur dark:border-[#213e34] dark:bg-[#10201a]/95">
          {/* Header Banner */}
          <div className="relative bg-gradient-to-br from-emerald-900 via-emerald-800 to-emerald-950 px-6 pt-8 pb-7 text-center text-white overflow-hidden">
            <div className="geo-pattern pointer-events-none absolute inset-0 opacity-45" />
            <div className="relative z-10 flex flex-col items-center">
              <div className="mb-4">
                <BrandLogo darkSurface />
              </div>
              <p className="arabic-text text-2xl font-bold text-amber-300 drop-shadow-sm">
                {mode === 'admin' ? 'لَوْحَةُ الْإِدَارَةِ' : 'أَهْلًا وَسَهْلًا'}
              </p>
              <h1 className="mt-1 text-xl font-bold tracking-tight">
                {mode === 'admin'
                  ? 'Beheerdersdashboard'
                  : 'Welkom terug!'}
              </h1>
              <p className="mt-1 text-xs text-emerald-100/80 max-w-xs">
                {mode === 'admin'
                  ? 'Voer de beheerpincode in om de voortgang en instellingen te bekijken.'
                  : 'Voer je 6-cijferige pincode in om verder te gaan met Standaard Arabisch.'}
              </p>
            </div>
          </div>

          {/* PIN Dots & Keypad */}
          <div className="px-6 pt-7 pb-8">
            <div
              className={`flex items-center justify-center gap-3.5 mb-2 ${
                shaking ? 'animate-shake' : ''
              }`}
              aria-label={`Ingevoerde cijfers: ${pin.length} van ${PIN_LENGTH}`}
            >
              {Array.from({ length: PIN_LENGTH }).map((_, idx) => {
                const filled = idx < pin.length;
                return (
                  <div
                    key={idx}
                    className={`h-4 w-4 rounded-full transition-all duration-150 ${
                      error
                        ? 'bg-rose-500 scale-110 shadow-sm shadow-rose-500/40'
                        : filled
                        ? mode === 'admin'
                          ? 'bg-amber-500 scale-110 shadow-sm shadow-amber-500/40'
                          : 'bg-emerald-600 scale-110 shadow-sm shadow-emerald-600/40 dark:bg-amber-400'
                        : 'bg-stone-200 dark:bg-[#1e382f] border border-stone-300/80 dark:border-[#2a4c40]'
                    }`}
                  />
                );
              })}
            </div>

            <div className="h-7 flex items-center justify-center mb-3">
              {error ? (
                <p className="text-xs font-semibold text-rose-600 dark:text-rose-400 text-center">
                  {error}
                </p>
              ) : (
                <p className="text-xs text-stone-400 dark:text-emerald-200/50">
                  Gebruik het toetsenbord of tik op de cijfers
                </p>
              )}
            </div>

            <div className="grid grid-cols-3 gap-3 max-w-[290px] mx-auto">
              {KEYS.map((key, idx) => {
                if (key === '') {
                  return <div key={`empty-${idx}`} />;
                }
                if (key === 'back') {
                  return (
                    <button
                      key="back"
                      type="button"
                      onClick={handleBackspace}
                      aria-label="Verwijder laatste cijfer"
                      className="flex h-15 items-center justify-center rounded-2xl bg-stone-100 text-stone-600 transition-all hover:bg-stone-200 active:scale-95 dark:bg-[#162b24] dark:text-emerald-100/80 dark:hover:bg-[#1e3a30] cursor-pointer"
                    >
                      <Delete className="h-5 w-5" />
                    </button>
                  );
                }
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleDigit(key)}
                    className="flex h-15 items-center justify-center rounded-2xl border border-stone-200/90 bg-ivory text-2xl font-bold text-emerald-950 shadow-sm transition-all hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800 active:scale-95 dark:border-[#213e34] dark:bg-[#142821] dark:text-ivory dark:hover:border-amber-400/50 dark:hover:bg-[#1a332b] cursor-pointer"
                  >
                    {key}
                  </button>
                );
              })}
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
