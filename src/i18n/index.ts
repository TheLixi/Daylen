import { useCallback } from 'react';
import { useStore } from '@/store/useStore';
import { tr, type TranslationKey } from './tr';
import { en } from './en';
import type { Language } from '@/data/types';

const dictionaries: Record<Language, Record<TranslationKey, string>> = { tr, en };

export type TFunction = (key: TranslationKey, vars?: Record<string, string | number>) => string;

export function translate(lang: Language, key: TranslationKey, vars?: Record<string, string | number>): string {
  let s = dictionaries[lang][key] ?? tr[key] ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
  return s;
}

export function useLang(): Language {
  return useStore((s) => s.settings.language);
}

export function useLocale(): string {
  return useLang() === 'tr' ? 'tr-TR' : 'en-US';
}

export function useT(): TFunction {
  const lang = useLang();
  return useCallback((key, vars) => translate(lang, key, vars), [lang]);
}

export type { TranslationKey };
