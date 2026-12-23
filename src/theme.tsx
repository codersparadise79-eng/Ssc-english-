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
  primary: '#3451C7',
  onPrimary: '#FFFFFF',
  primarySoft: '#E7ECFB',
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
  primary: '#8EA4FF',
  onPrimary: '#0F1530',
  primarySoft: '#26315A',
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
/** English in SSC CGL Tier 2, Paper I, Section II: 135 marks. */
export const TIER2 = { questions: 45, minutes: 40, plus: 3, minus: 1 };
