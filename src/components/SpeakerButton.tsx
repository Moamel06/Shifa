import React from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { speakArabic, useTTSState } from '../lib/tts';

interface SpeakerButtonProps {
  text: string;
  id: string;
  rate?: number;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'emerald' | 'gold' | 'subtle' | 'hero';
  label?: string;
  className?: string;
  title?: string;
}

export const SpeakerButton: React.FC<SpeakerButtonProps> = ({
  text,
  id,
  rate = 0.9,
  size = 'md',
  variant = 'emerald',
  label,
  className = '',
  title = 'Luister naar de uitspraak',
}) => {
  const { speakingId, supported } = useTTSState();
  const isSpeaking = speakingId === id;

  const sizeClasses = {
    sm: label ? 'h-9 px-3 text-xs gap-1.5' : 'h-9 w-9',
    md: label ? 'h-11 px-4 text-sm gap-2' : 'h-11 w-11',
    lg: label ? 'h-14 px-6 text-base gap-2.5' : 'h-14 w-14',
  }[size];

  const iconSizes = {
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
    lg: 'w-6 h-6',
  }[size];

  const variantClasses = {
    emerald: isSpeaking
      ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/30 ring-2 ring-emerald-400/50'
      : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white dark:bg-emerald-950/80 dark:text-emerald-300 dark:hover:bg-emerald-600 dark:hover:text-white border border-emerald-200/80 dark:border-emerald-800/80',
    gold: isSpeaking
      ? 'bg-amber-500 text-white shadow-md shadow-amber-500/30 ring-2 ring-amber-300/60'
      : 'bg-amber-50 text-amber-700 hover:bg-amber-500 hover:text-white dark:bg-amber-950/60 dark:text-amber-300 dark:hover:bg-amber-500 dark:hover:text-white border border-amber-200/80 dark:border-amber-800/70',
    subtle: isSpeaking
      ? 'bg-emerald-600 text-white ring-2 ring-emerald-400/40'
      : 'bg-stone-100 text-stone-700 hover:bg-emerald-600 hover:text-white dark:bg-[#1a332b] dark:text-stone-200 dark:hover:bg-emerald-600 dark:hover:text-white',
    hero: isSpeaking
      ? 'bg-amber-400 text-emerald-950 shadow-lg shadow-amber-400/35 ring-4 ring-amber-300/40'
      : 'bg-emerald-700 hover:bg-emerald-600 text-white shadow-lg shadow-emerald-900/25 dark:bg-emerald-600 dark:hover:bg-emerald-500',
  }[variant];

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    e.preventDefault();
    speakArabic(text, { id, rate });
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      title={supported ? title : 'Spraakweergave niet beschikbaar'}
      aria-label={label ? `${label}: ${text}` : title}
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold transition-all duration-200 active:scale-95 cursor-pointer ${sizeClasses} ${variantClasses} ${isSpeaking ? 'animate-speak' : ''} ${className}`}
    >
      {supported ? (
        <Volume2 className={iconSizes} />
      ) : (
        <VolumeX className={iconSizes} />
      )}
      {label && <span>{isSpeaking ? 'Speelt af...' : label}</span>}
    </button>
  );
};
