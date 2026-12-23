import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleProp, StyleSheet, Text, TextStyle, View, ViewStyle } from 'react-native';
import * as Speech from 'expo-speech';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Colors, useC, useStyles } from '../theme';
import { PASSAGES, TOPIC_BY_KEY } from '../data/topics';
import { fullName, ruleOf } from '../data/rules';
import { SessionItem } from '../lib/session';
import { useData } from '../lib/store';

export function Header({ title, onBack, right }: { title: string; onBack?: () => void; right?: React.ReactNode }) {
  const c = useC();
  const s = useStyles(make);
  return (
    <View style={s.header}>
      {onBack ? (
        <Pressable onPress={onBack} hitSlop={12} style={s.back} accessibilityRole="button" accessibilityLabel="Back">
          <Ionicons name="chevron-back" size={26} color={c.primary} />
        </Pressable>
      ) : null}
      <Text style={s.headerTitle} numberOfLines={1}>
        {title}
      </Text>
      <View style={s.headerRight}>{right}</View>
    </View>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const s = useStyles(make);
  return <View style={[s.card, style]}>{children}</View>;
}

export function Tap({
  children,
  onPress,
  style,
  label,
}: {
  children: React.ReactNode;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  label?: string;
}) {
  const s = useStyles(make);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [s.card, style, pressed && { opacity: 0.8 }]}
    >
      {children}
    </Pressable>
  );
}

export function Section({ title, right }: { title: string; right?: React.ReactNode }) {
  const s = useStyles(make);
  return (
    <View style={s.sectionRow}>
      <Text style={s.section}>{title}</Text>
      {right}
    </View>
  );
}

export function Muted({ children, style }: { children: React.ReactNode; style?: StyleProp<TextStyle> }) {
  const s = useStyles(make);
  return <Text style={[s.muted, style]}>{children}</Text>;
}

export function Button({
  label,
  onPress,
  kind = 'primary',
  disabled,
  style,
}: {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const c = useC();
  const s = useStyles(make);
  const bg = kind === 'primary' ? c.primary : kind === 'danger' ? c.bad : c.card;
  const fg = kind === 'secondary' ? c.primary : c.onPrimary;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => [
        s.button,
        { backgroundColor: bg, opacity: disabled ? 0.4 : pressed ? 0.85 : 1 },
        kind === 'secondary' && { borderWidth: 1, borderColor: c.primary },
        style,
      ]}
    >
      <Text style={[s.buttonText, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

export function ProgressBar({ value, color }: { value: number; color?: string }) {
  const c = useC();
  const s = useStyles(make);
  return (
    <View style={s.barTrack}>
      <View style={[s.barFill, { width: `${Math.max(0, Math.min(1, value)) * 100}%`, backgroundColor: color ?? c.primary }]} />
    </View>
  );
}

export function Chip({
  label,
  on,
  onPress,
  count,
}: {
  label: string;
  on: boolean;
  onPress: () => void;
  count?: number;
}) {
  const c = useC();
  const s = useStyles(make);
  return (
    <Pressable onPress={onPress} style={[s.chip, on && s.chipOn]} hitSlop={4} accessibilityRole="button" accessibilityState={{ selected: on }}>
      <Text style={[s.chipText, on && { color: c.onPrimary }]}>
        {label}
        {count !== undefined ? ` ${count}` : ''}
      </Text>
    </Pressable>
  );
}

export function Stat({ n, label, color }: { n: number | string; label: string; color?: string }) {
  const c = useC();
  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <Text style={{ fontSize: 20, fontWeight: '800', color: color ?? c.text }}>{n}</Text>
      <Text style={{ fontSize: 12, color: c.muted }}>{label}</Text>
    </View>
  );
}

export function speak(text: string) {
  Speech.stop();
  Speech.speak(text, { language: 'en-IN', rate: 0.9 });
}

export function SpeakButton({ text }: { text: string }) {
  const c = useC();
  return (
    <Pressable onPress={() => speak(text)} hitSlop={10} accessibilityRole="button" accessibilityLabel={`Say ${text}`} style={{ paddingHorizontal: 6 }}>
      <Ionicons name="volume-medium-outline" size={23} color={c.primary} />
    </Pressable>
  );
}

export const useFont = () => useData().settings.font;

/** Renders text, showing any [bracketed] part highlighted and underlined. */
export function RichText({ text, size = 18, weight = '500' }: { text: string; size?: number; weight?: '400' | '500' }) {
  const c = useC();
  const f = useFont();
  const parts = text.split(/(\[[^\]]+\])/g).filter(Boolean);
  return (
    <Text style={{ fontSize: size * f, lineHeight: size * f * 1.5, color: c.text, fontWeight: weight }} selectable>
      {parts.map((p, i) =>
        p.startsWith('[') && p.endsWith(']') ? (
          <Text key={i} style={{ fontWeight: '700', color: c.primary, textDecorationLine: 'underline' }}>
            {p.slice(1, -1)}
          </Text>
        ) : (
          <Text key={i}>{p}</Text>
        ),
      )}
    </Text>
  );
}

/** The passage of a comprehension or cloze question, in its own scrolling box so the question stays in view. */
export function PassageCard({ id, startOpen = true, tall }: { id: string; startOpen?: boolean; tall?: boolean }) {
  const s = useStyles(make);
  const p = PASSAGES[id];
  const [open, setOpen] = useState(startOpen);
  useEffect(() => setOpen(startOpen), [id, startOpen]);
  if (!p) return null;
  return (
    <View style={s.passage}>
      <Pressable onPress={() => setOpen((v) => !v)} style={s.passageHead} accessibilityRole="button">
        <Text style={s.passageTitle}>
          {p.t === 'cloze' ? 'Cloze passage' : 'Passage'}
          {p.ty ? ` · ${p.ty}` : ''}
        </Text>
        <Text style={s.passageToggle}>{open ? 'Hide' : 'Show'}</Text>
      </Pressable>
      {open ? (
        <ScrollView style={{ maxHeight: tall ? 360 : 260 }} nestedScrollEnabled persistentScrollbar contentContainerStyle={{ padding: 14, paddingTop: 0 }}>
          <RichText text={p.text} size={15.5} weight="400" />
        </ScrollView>
      ) : null}
    </View>
  );
}

export function Badges({ item }: { item: SessionItem }) {
  const c = useC();
  const s = useStyles(make);
  const q = item.question;
  const [label, fg, bg] = q.d === 3 ? ['Hard', c.bad, c.badSoft] : q.d === 2 ? ['Medium', c.warn, c.warnSoft] : ['Easy', c.good, c.goodSoft];
  const isPyq = q.kind === 'pyq' || q.kind === 'oth';
  const src = isPyq ? `PYQ · ${q.src}` : q.kind === 'set' ? q.src ?? 'Practice set' : 'Practice question';
  return (
    <View style={s.badges}>
      <View style={[s.badge, { backgroundColor: bg }]}>
        <Text style={[s.badgeText, { color: fg }]}>{label}</Text>
      </View>
      <View style={[s.badge, { backgroundColor: isPyq ? c.primarySoft : c.sunk, flexShrink: 1 }]}>
        <Text style={[s.badgeText, { color: isPyq ? c.primary : c.muted }]} numberOfLines={2}>
          {src}
        </Text>
      </View>
    </View>
  );
}

const SAYABLE = new Set(['synonyms', 'antonyms']);

export function QuestionBlock({ item, showTopic }: { item: SessionItem; showTopic?: boolean }) {
  const s = useStyles(make);
  const q = item.question;
  const topic = TOPIC_BY_KEY[q.topic];
  const instruction = q.i !== undefined ? q.i : topic.instruction;
  const single = SAYABLE.has(q.topic) && /^[A-Za-z' -]{3,30}$/.test(q.q);
  return (
    <View>
      {showTopic ? <Text style={s.topicTag}>{topic.name}</Text> : null}
      <Badges item={item} />
      {instruction ? <Text style={s.instruction}>{instruction}</Text> : null}
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ flexShrink: 1 }}>
          <RichText text={q.q} size={single ? 22 : 18} />
        </View>
        {single ? <SpeakButton text={q.q} /> : null}
      </View>
    </View>
  );
}

export type OptionState = 'idle' | 'selected' | 'correct' | 'wrong' | 'dim';

export function OptionButton({
  label,
  index,
  state,
  onPress,
  onLongPress,
  crossed,
}: {
  label: string;
  index: number;
  state: OptionState;
  onPress?: () => void;
  onLongPress?: () => void;
  /** Ruled out by the user during a test. */
  crossed?: boolean;
}) {
  const c = useC();
  const s = useStyles(make);
  const f = useFont();
  const p = {
    idle: { bg: c.card, border: c.border, fg: c.text, mark: 'transparent' },
    selected: { bg: c.primarySoft, border: c.primary, fg: c.text, mark: c.primary },
    correct: { bg: c.goodSoft, border: c.good, fg: c.text, mark: c.good },
    wrong: { bg: c.badSoft, border: c.bad, fg: c.text, mark: c.bad },
    dim: { bg: c.card, border: c.border, fg: c.muted, mark: 'transparent' },
  }[state];
  const filled = p.mark !== 'transparent';
  const letter = String.fromCharCode(65 + index);
  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      disabled={!onPress}
      accessibilityRole="button"
      accessibilityLabel={`Option ${letter}: ${label}${crossed ? ', crossed out' : ''}${state === 'correct' ? ', correct answer' : state === 'wrong' ? ', your answer, wrong' : ''}`}
      accessibilityState={{ selected: state === 'selected' }}
      style={({ pressed }) => [s.option, { backgroundColor: p.bg, borderColor: p.border, opacity: pressed ? 0.85 : 1 }]}
    >
      <View style={[s.optionMark, { borderColor: p.border, backgroundColor: p.mark }]}>
        <Text style={[s.optionMarkText, { color: filled ? c.onPrimary : c.muted }]}>{letter}</Text>
      </View>
      <Text style={{ flex: 1, fontSize: 16 * f, lineHeight: 22 * f, color: crossed ? c.muted : p.fg, textDecorationLine: crossed ? 'line-through' : 'none' }}>{label}</Text>
      {state === 'correct' || state === 'wrong' ? (
        <Ionicons name={state === 'correct' ? 'checkmark-circle' : 'close-circle'} size={22} color={p.border} style={{ marginLeft: 8 }} />
      ) : null}
    </Pressable>
  );
}

export function Explanation({ item, result }: { item: SessionItem; result: 'correct' | 'wrong' | 'skipped' }) {
  const c = useC();
  const s = useStyles(make);
  const f = useFont();
  const [fg, bg, title] =
    result === 'correct'
      ? [c.good, c.goodSoft, 'Correct']
      : result === 'wrong'
        ? [c.bad, c.badSoft, 'Incorrect']
        : [c.warn, c.warnSoft, 'Not answered'];
  const rule = ruleOf(item.question.id);
  return (
    <View style={[s.explain, { backgroundColor: bg, borderColor: fg }]}>
      <Text style={[s.explainTitle, { color: fg }]}>
        {title} · Answer {String.fromCharCode(65 + item.correct)}
      </Text>
      <Text style={{ fontSize: 15 * f, lineHeight: 23 * f, color: c.text }} selectable>
        {item.question.e || `The correct answer is "${item.options[item.correct]}".`}
      </Text>
      {rule ? <Text style={s.rule}>Grammar rule: {fullName(rule)}</Text> : null}
    </View>
  );
}

const make = (c: Colors) =>
  StyleSheet.create({
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 16,
      paddingVertical: 10,
      backgroundColor: c.card,
      borderBottomWidth: 1,
      borderBottomColor: c.border,
      minHeight: 54,
    },
    back: { marginRight: 6, marginLeft: -6 },
    headerTitle: { flex: 1, fontSize: 18, fontWeight: '700', color: c.text },
    headerRight: { marginLeft: 8, flexDirection: 'row', alignItems: 'center', gap: 14 },
    card: { backgroundColor: c.card, borderRadius: 14, padding: 16, borderWidth: 1, borderColor: c.border },
    sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 24, marginBottom: 10 },
    section: { fontSize: 16, fontWeight: '800', color: c.text },
    muted: { fontSize: 14, color: c.muted, lineHeight: 20 },
    button: { borderRadius: 12, paddingVertical: 14, paddingHorizontal: 18, alignItems: 'center' },
    buttonText: { fontSize: 16, fontWeight: '700' },
    barTrack: { height: 6, borderRadius: 3, backgroundColor: c.border, overflow: 'hidden' },
    barFill: { height: 6, borderRadius: 3 },
    chip: { paddingVertical: 8, paddingHorizontal: 13, borderRadius: 18, borderWidth: 1, borderColor: c.border, backgroundColor: c.card },
    chipOn: { backgroundColor: c.primary, borderColor: c.primary },
    chipText: { fontSize: 13, fontWeight: '700', color: c.text },
    topicTag: { fontSize: 13, fontWeight: '700', color: c.primary, marginBottom: 6 },
    instruction: { fontSize: 13.5, color: c.muted, marginBottom: 10, lineHeight: 19 },
    badges: { flexDirection: 'row', gap: 6, marginBottom: 10, flexWrap: 'wrap' },
    badge: { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
    badgeText: { fontSize: 11.5, fontWeight: '700' },
    option: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderRadius: 12, padding: 12, marginTop: 10 },
    optionMark: { width: 28, height: 28, borderRadius: 14, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
    optionMarkText: { fontSize: 13, fontWeight: '700' },
    explain: { marginTop: 16, borderRadius: 12, borderWidth: 1, padding: 14 },
    explainTitle: { fontWeight: '800', marginBottom: 6, fontSize: 15 },
    rule: { marginTop: 10, fontSize: 13.5, fontWeight: '700', color: c.muted },
    passage: { backgroundColor: c.card, borderRadius: 14, borderWidth: 1, borderColor: c.border, marginBottom: 12, overflow: 'hidden' },
    passageHead: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 14, paddingVertical: 12 },
    passageTitle: { fontSize: 14, fontWeight: '800', color: c.text },
    passageToggle: { fontSize: 14, fontWeight: '700', color: c.primary },
  });
