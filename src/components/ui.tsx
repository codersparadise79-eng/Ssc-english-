import React from 'react';
import { Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { C } from '../theme';
import { TOPIC_BY_KEY } from '../data/topics';
import { SessionItem } from '../lib/session';

export function Header({
  title,
  onBack,
  right,
}: {
  title: string;
  onBack?: () => void;
  right?: React.ReactNode;
}) {
  return (
    <View style={s.header}>
      {onBack ? (
        <Pressable onPress={onBack} hitSlop={12} style={s.back} accessibilityLabel="Back">
          <Text style={s.backText}>‹</Text>
        </Pressable>
      ) : null}
      <Text style={s.headerTitle} numberOfLines={1}>
        {title}
      </Text>
      <View style={s.headerRight}>{right}</View>
    </View>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <View style={[s.card, style]}>{children}</View>;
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
  style?: ViewStyle;
}) {
  const bg = kind === 'primary' ? C.primary : kind === 'danger' ? C.bad : C.card;
  const fg = kind === 'secondary' ? C.primary : '#fff';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        s.button,
        { backgroundColor: bg, opacity: disabled ? 0.4 : pressed ? 0.85 : 1 },
        kind === 'secondary' && { borderWidth: 1, borderColor: C.primary },
        style,
      ]}
    >
      <Text style={[s.buttonText, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

export function ProgressBar({ value, color = C.primary }: { value: number; color?: string }) {
  return (
    <View style={s.barTrack}>
      <View style={[s.barFill, { width: `${Math.max(0, Math.min(1, value)) * 100}%`, backgroundColor: color }]} />
    </View>
  );
}

/** Renders text, showing any [bracketed] part as highlighted and underlined. */
export function RichQuestion({ text }: { text: string }) {
  const parts = text.split(/(\[[^\]]+\])/g).filter(Boolean);
  return (
    <Text style={s.qText}>
      {parts.map((p, i) =>
        p.startsWith('[') && p.endsWith(']') ? (
          <Text key={i} style={s.highlight}>
            {p.slice(1, -1)}
          </Text>
        ) : (
          <Text key={i}>{p}</Text>
        ),
      )}
    </Text>
  );
}

export function QuestionBlock({ item, showTopic }: { item: SessionItem; showTopic?: boolean }) {
  const topic = TOPIC_BY_KEY[item.question.topic];
  return (
    <View>
      {showTopic ? <Text style={s.topicTag}>{topic.name}</Text> : null}
      <Text style={s.instruction}>{topic.instruction}</Text>
      <RichQuestion text={item.question.q} />
    </View>
  );
}

export type OptionState = 'idle' | 'selected' | 'correct' | 'wrong' | 'dim';

export function OptionButton({
  label,
  index,
  state,
  onPress,
}: {
  label: string;
  index: number;
  state: OptionState;
  onPress?: () => void;
}) {
  const palette = {
    idle: { bg: C.card, border: C.border, fg: C.text },
    selected: { bg: C.primarySoft, border: C.primary, fg: C.text },
    correct: { bg: C.goodSoft, border: C.good, fg: C.text },
    wrong: { bg: C.badSoft, border: C.bad, fg: C.text },
    dim: { bg: C.card, border: C.border, fg: C.muted },
  }[state];
  const mark = state === 'correct' ? '✓' : state === 'wrong' ? '✗' : String.fromCharCode(97 + index);
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [
        s.option,
        { backgroundColor: palette.bg, borderColor: palette.border, opacity: pressed ? 0.85 : 1 },
      ]}
    >
      <View
        style={[
          s.optionMark,
          {
            borderColor: palette.border,
            backgroundColor: state === 'correct' ? C.good : state === 'wrong' ? C.bad : state === 'selected' ? C.primary : 'transparent',
          },
        ]}
      >
        <Text
          style={[
            s.optionMarkText,
            { color: state === 'correct' || state === 'wrong' || state === 'selected' ? '#fff' : C.muted },
          ]}
        >
          {mark}
        </Text>
      </View>
      <Text style={[s.optionText, { color: palette.fg }]}>{label}</Text>
    </Pressable>
  );
}

export function Explanation({ text, correct }: { text: string; correct: boolean }) {
  return (
    <View style={[s.explain, { backgroundColor: correct ? C.goodSoft : C.badSoft, borderColor: correct ? C.good : C.bad }]}>
      <Text style={[s.explainTitle, { color: correct ? C.good : C.bad }]}>{correct ? 'Correct' : 'Incorrect'}</Text>
      <Text style={s.explainText}>{text}</Text>
    </View>
  );
}

export const s = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: C.card,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
    minHeight: 56,
  },
  back: { marginRight: 8, paddingHorizontal: 4 },
  backText: { fontSize: 32, lineHeight: 34, color: C.primary, fontWeight: '300' },
  headerTitle: { flex: 1, fontSize: 18, fontWeight: '700', color: C.text },
  headerRight: { marginLeft: 8 },
  card: {
    backgroundColor: C.card,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: C.border,
  },
  button: { borderRadius: 12, paddingVertical: 14, paddingHorizontal: 18, alignItems: 'center' },
  buttonText: { fontSize: 16, fontWeight: '700' },
  barTrack: { height: 6, borderRadius: 3, backgroundColor: C.border, overflow: 'hidden' },
  barFill: { height: 6, borderRadius: 3 },
  topicTag: { fontSize: 12, fontWeight: '700', color: C.primary, textTransform: 'uppercase', marginBottom: 6, letterSpacing: 0.5 },
  instruction: { fontSize: 13, color: C.muted, marginBottom: 10, lineHeight: 18 },
  qText: { fontSize: 18, lineHeight: 27, color: C.text, fontWeight: '500' },
  highlight: { fontWeight: '700', color: C.primary, textDecorationLine: 'underline' },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: 12,
    padding: 12,
    marginTop: 10,
  },
  optionMark: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  optionMarkText: { fontSize: 13, fontWeight: '700' },
  optionText: { flex: 1, fontSize: 16, lineHeight: 22 },
  explain: { marginTop: 16, borderRadius: 12, borderWidth: 1, padding: 14 },
  explainTitle: { fontWeight: '800', marginBottom: 4, fontSize: 15 },
  explainText: { fontSize: 15, lineHeight: 22, color: C.text },
});
