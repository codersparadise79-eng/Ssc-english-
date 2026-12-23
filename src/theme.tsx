import React, { createContext, useContext, useMemo } from 'react';
import { useColorScheme } from 'react-native';

const light = {
  dark: false,
  bg: '#F4F6FB',
  card: '#FFFFFF',
  sunk: '#EBEFF7',
  text: '#1B1F2A',
  muted: '#5A6575',
  border: '#DDE2EC',
  primary: '#6A3FB5',
  onPrimary: '#FFFFFF',
  primarySoft: '#EFE8FA',
  good: '#1E8E3E',
  goodSoft: '#E3F4E8',
  bad: '#C62828',
  badSoft: '#FBE7E7',
  warn: '#9A5B00',
  warnSoft: '#FFF2DC',
  accent: '#FFBE3C',
};

export type Colors = typeof light;

const dark: Colors = {
  dark: true,
  bg: '#0F131C',
  card: '#1A202D',
  sunk: '#232B3B',
  text: '#E9EDF5',
  muted: '#A0ABBD',
  border: '#2E374A',
  primary: '#BFA2FF',
  onPrimary: '#1D1033',
  primarySoft: '#372A57',
  good: '#6BD08A',
  goodSoft: '#1B3526',
  bad: '#FF8A85',
  badSoft: '#42211F',
  warn: '#F3BC62',
  warnSoft: '#3D2F16',
  accent: '#FFBE3C',
};

export type ThemeMode = 'system' | 'light' | 'dark';

const Ctx = createContext<Colors>(light);

export function ThemeProvider({ mode, children }: { mode: ThemeMode; children: React.ReactNode }) {
  const system = useColorScheme();
  const useDark = mode === 'dark' || (mode === 'system' && system === 'dark');
  return <Ctx.Provider value={useDark ? dark : light}>{children}</Ctx.Provider>;
}

export const useC = () => useContext(Ctx);

/** Builds a stylesheet from the current colours. Pass a function defined outside the component. */
export function useStyles<T>(make: (c: Colors) => T): T {
  const c = useC();
  return useMemo(() => make(c), [c, make]);
}

export const MOCK = { questions: 25, minutes: 15, plus: 2, minus: 0.5 };
/** Reasoning in SSC CGL Tier 2, Paper I, Section I: 90 marks. */
export const TIER2 = { questions: 30, minutes: 30, plus: 3, minus: 1 };
/** SSC CPO Paper I: one mark for each question. */
export const CPO = { plus: 1, minus: 0.25 };
