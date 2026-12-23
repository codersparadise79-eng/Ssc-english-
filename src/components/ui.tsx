import React, { useState } from 'react';
import { Image, Modal, Pressable, ScrollView, StyleProp, StyleSheet, Text, TextStyle, View, ViewStyle, useWindowDimensions } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Colors, useC, useStyles } from '../theme';
import { TOPIC_BY_KEY } from '../data/topics';
import { FIGS } from '../data/figs';
import { patternOf } from '../data/patterns';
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

export const useFont = () => useData().settings.font;

/** A picture of a question or an option, on white paper so that it can be read in dark mode too. */
export function Fig({ name, width, height, label, dim }: { name: string; width: number; height: number; label?: string; dim?: boolean }) {
  const fig = FIGS[name];
  if (!fig) return null;
  const [src, w, h] = fig;
  // Small pictures are enlarged up to 1.6 times; larger than that they look blurred
  const k = Math.min(width / w, height / h, 1.6);
  return <Image source={src()} style={{ width: w * k, height: h * k, opacity: dim ? 0.45 : 1 }} resizeMode="contain" accessibilityLabel={label} />;
}

/** The figure of a question. A tap shows it on the whole screen. */
export function QuestionFigure({ name }: { name: string }) {
  const s = useStyles(make);
  const { width, height } = useWindowDimensions();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Pressable onPress={() => setOpen(true)} style={s.paper} accessibilityRole="imagebutton" accessibilityLabel="Figure of the question. Tap to enlarge">
        <Fig name={name} width={width - 92} height={260} />
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable onPress={() => setOpen(false)} style={s.zoom} accessibilityRole="button" accessibilityLabel="Close the figure">
          <View style={[s.paper, { marginTop: 0, padding: 12 }]}>
            <Big name={name} width={width - 40} height={height * 0.8} />
          </View>
          <Text style={s.zoomText}>Tap anywhere to close</Text>
        </Pressable>
      </Modal>
    </>
  );
}

function Big({ name, width, height }: { name: string; width: number; height: number }) {
  const fig = FIGS[name];
  if (!fig) return null;
  const [src, w, h] = fig;
  // A wide strip of figures is turned on its side, so it fills the screen
  const turn = w / h > 2.2;
  const k = turn ? Math.min(height / w, width / h, 3) : Math.min(width / w, height / h, 3);
  return (
    <View style={{ width: (turn ? h : w) * k, height: (turn ? w : h) * k, alignItems: 'center', justifyContent: 'center' }}>
      <Image source={src()} style={{ width: w * k, height: h * k, transform: turn ? [{ rotate: '90deg' }] : [] }} resizeMode="contain" />
    </View>
  );
}

/** The table of a question. Long rows can be moved sideways. */
export function Table({ rows }: { rows: string[][] }) {
  const s = useStyles(make);
  const f = useFont();
  // Every column is as wide as its longest entry
  const widths = rows[0].map((_, j) => Math.max(38, (Math.max(...rows.map((r) => r[j].length)) * 9.5 + 14) * f));
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 14 }}>
      <View style={s.table}>
        {rows.map((r, i) => (
          <View key={i} style={{ flexDirection: 'row' }}>
            {r.map((c, j) => (
              <View key={j} style={[s.cell, { width: widths[j] }, c === '?' && s.cellAsk]}>
                <Text style={[s.cellText, { fontSize: 16 * f }]}>{c}</Text>
              </View>
            ))}
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

export function QText({ text, size = 17 }: { text: string; size?: number }) {
  const c = useC();
  const f = useFont();
  // The instruction, and the data below it, are shown as separate paragraphs
  return (
    <View style={{ gap: 7 }}>
      {text.split('\n').map((p, i) => (
        <Text key={i} style={{ fontSize: size * f, lineHeight: size * f * 1.45, color: c.text, fontWeight: '500' }} selectable>
          {p}
        </Text>
      ))}
    </View>
  );
}

export function Badges({ item }: { item: SessionItem }) {
  const c = useC();
  const s = useStyles(make);
  const q = item.question;
  const [label, fg, bg] = q.d === 3 ? ['Hard', c.bad, c.badSoft] : q.d === 2 ? ['Medium', c.warn, c.warnSoft] : ['Easy', c.good, c.goodSoft];
  const isPyq = q.kind === 'pyq';
  const src = isPyq ? `PYQ · ${q.src}` : q.kind === 'set' ? 'Exam question, date not given' : 'Practice question';
  return (
    <View style={s.badges}>
      <View style={[s.badge, { backgroundColor: bg }]}>
        <Text style={[s.badgeText, { color: fg }]}>{label}</Text>
      </View>
      <View style={[s.badge, { backgroundColor: isPyq ? c.primarySoft : c.sunk, flexShrink: 1 }]}>
        <Text style={[s.badgeText, { color: isPyq ? c.primary : c.muted }]} numberOfLines={3}>
          {src}
        </Text>
      </View>
    </View>
  );
}

export function QuestionBlock({ item, showTopic }: { item: SessionItem; showTopic?: boolean }) {
  const s = useStyles(make);
  const q = item.question;
  return (
    <View>
      {showTopic ? <Text style={s.topicTag}>{TOPIC_BY_KEY[q.topic].name}</Text> : null}
      <Badges item={item} />
      <QText text={q.q} />
      {q.tb ? <Table rows={q.tb} /> : null}
      {q.f ? <QuestionFigure name={q.f} /> : null}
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

/** One option shown as a figure. */
function FigureOption({ fig, index, state, onPress, onLongPress, crossed }: { fig: string; index: number; state: OptionState; onPress?: () => void; onLongPress?: () => void; crossed?: boolean }) {
  const c = useC();
  const s = useStyles(make);
  const { width } = useWindowDimensions();
  const col = { idle: c.border, selected: c.primary, correct: c.good, wrong: c.bad, dim: c.border }[state];
  const on = state === 'selected' || state === 'correct' || state === 'wrong';
  const letter = String.fromCharCode(65 + index);
  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      disabled={!onPress}
      accessibilityRole="button"
      accessibilityLabel={`Figure ${letter}${crossed ? ', crossed out' : ''}${state === 'correct' ? ', correct answer' : state === 'wrong' ? ', your answer, wrong' : ''}`}
      accessibilityState={{ selected: state === 'selected' }}
      style={({ pressed }) => [s.figOption, { borderColor: col, opacity: pressed ? 0.85 : 1 }, on && { borderWidth: 2.5, padding: 5 }]}
    >
      <View style={s.figHead}>
        <View style={[s.optionMark, { marginRight: 0, width: 26, height: 26, borderColor: on ? col : '#C3CAD6', backgroundColor: on ? col : 'transparent' }]}>
          <Text style={[s.optionMarkText, { color: on ? c.onPrimary : '#5A6575' }]}>{letter}</Text>
        </View>
        {state === 'correct' || state === 'wrong' ? <Ionicons name={state === 'correct' ? 'checkmark-circle' : 'close-circle'} size={22} color={col} /> : null}
      </View>
      <View style={s.figBody}>
        <Fig name={fig} width={(width - 32 - 10) / 2 - 28} height={118} dim={crossed || state === 'dim'} />
      </View>
      {crossed ? <View style={s.cross} /> : null}
    </Pressable>
  );
}

/** All options of a question, as a list of texts or as a grid of figures. */
export function Options({
  item,
  state,
  onPress,
  onLongPress,
  crossed,
}: {
  item: SessionItem;
  state: (i: number) => OptionState;
  onPress?: (i: number) => void;
  onLongPress?: (i: number) => void;
  crossed?: (i: number) => boolean;
}) {
  const s = useStyles(make);
  const props = (i: number) => ({
    index: i,
    state: state(i),
    onPress: onPress ? () => onPress(i) : undefined,
    onLongPress: onLongPress ? () => onLongPress(i) : undefined,
    crossed: crossed?.(i),
  });
  if (item.figs)
    return (
      <View style={s.figGrid}>
        {item.figs.map((f, i) => (
          <FigureOption key={i} fig={f} {...props(i)} />
        ))}
      </View>
    );
  return (
    <>
      {item.options.map((o, i) => (
        <OptionButton key={i} label={o} {...props(i)} />
      ))}
    </>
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
  const pattern = patternOf(item.question.id);
  return (
    <View style={[s.explain, { backgroundColor: bg, borderColor: fg }]}>
      <Text style={[s.explainTitle, { color: fg }]}>
        {title} · Answer {String.fromCharCode(65 + item.correct)}
      </Text>
      <Text style={{ fontSize: 15 * f, lineHeight: 23 * f, color: c.text }} selectable>
        {item.question.e}
      </Text>
      {pattern ? <Text style={s.rule}>Pattern: {pattern.name}</Text> : null}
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
    badges: { flexDirection: 'row', gap: 6, marginBottom: 10, flexWrap: 'wrap' },
    badge: { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
    badgeText: { fontSize: 11.5, fontWeight: '700' },
    option: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderRadius: 12, padding: 12, marginTop: 10 },
    optionMark: { width: 28, height: 28, borderRadius: 14, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
    optionMarkText: { fontSize: 13, fontWeight: '700' },
    explain: { marginTop: 16, borderRadius: 12, borderWidth: 1, padding: 14 },
    explainTitle: { fontWeight: '800', marginBottom: 6, fontSize: 15 },
    rule: { marginTop: 10, fontSize: 13.5, fontWeight: '700', color: c.muted },
    paper: { backgroundColor: '#FFFFFF', borderRadius: 10, borderWidth: 1, borderColor: c.dark ? '#FFFFFF' : c.border, padding: 10, marginTop: 14, alignItems: 'center', justifyContent: 'center' },
    zoom: { flex: 1, backgroundColor: 'rgba(0,0,0,0.85)', alignItems: 'center', justifyContent: 'center' },
    zoomText: { color: '#FFFFFF', marginTop: 14, fontSize: 14 },
    table: { borderTopWidth: 1, borderLeftWidth: 1, borderColor: c.muted },
    cell: { borderRightWidth: 1, borderBottomWidth: 1, borderColor: c.muted, paddingVertical: 8, alignItems: 'center', justifyContent: 'center' },
    cellAsk: { backgroundColor: c.primarySoft },
    cellText: { color: c.text, fontWeight: '600' },
    figGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 12 },
    figOption: { flexBasis: '47%', flexGrow: 1, backgroundColor: '#FFFFFF', borderWidth: 1.5, borderRadius: 12, padding: 6 },
    figHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', height: 28 },
    figBody: { minHeight: 90, alignItems: 'center', justifyContent: 'center', paddingBottom: 6 },
    cross: { position: 'absolute', left: 12, right: 12, top: '50%', height: 2, backgroundColor: '#5A6575' },
  });
