import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Colors, MOCK, TIER2, useStyles } from '../theme';
import { TIER2_TITLE } from '../lib/plan';
import { ALL_QUESTIONS, LEVEL_LABEL, Level, PAPERS, Paper, SOURCE_LABEL, SourceFilter, TOPICS, TopicKey, GROUPS } from '../data/topics';
import { AppData, useData } from '../lib/store';
import { Button, Card, Chip, Header, Muted, Section, Tap } from '../components/ui';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const paperName = (p: Paper) => `CGL 2026 · ${Number(p.date.slice(8))} ${MONTHS[Number(p.date.slice(5, 7)) - 1]} · Shift ${p.shift}`;

type From = 'all' | 'new' | 'mistakes' | 'bookmarks';
const FROM: Record<From, string> = { all: 'All questions', new: 'Not attempted', mistakes: 'My mistakes', bookmarks: 'Bookmarks' };

type CustomFilter = { topics: TopicKey[]; level: Level; source: SourceFilter; from: From };
export type CustomTest = CustomFilter & { count: number; minutes: number; plus: number; minus: number };

const MARKS = [
  { name: 'Tier 1: +2 / −0.5', plus: 2, minus: 0.5 },
  { name: 'Tier 2: +3 / −1', plus: 3, minus: 1 },
  { name: 'No negative marking', plus: 2, minus: 0 },
];

export function customPool(f: CustomFilter, data: AppData) {
  const topics = new Set(f.topics);
  const flags = new Set(data.flags);
  const marks = new Set(data.bookmarks);
  return ALL_QUESTIONS.filter((q) => {
    if (!topics.has(q.topic) || flags.has(q.id) || (f.level && q.d !== f.level) || (f.source !== 'all' && q.kind !== f.source)) return false;
    const s = data.stats[q.id];
    return f.from === 'all' || (f.from === 'new' ? !s : f.from === 'mistakes' ? !!s && !s.last : marks.has(q.id));
  });
}

export default function TestsScreen({
  onPaper,
  onMock,
  onCustom,
  onTier2,
  onResume,
  onDiscard,
}: {
  onPaper: (p: Paper) => void;
  onMock: (level: Level) => void;
  onCustom: () => void;
  onTier2: () => void;
  onResume: () => void;
  onDiscard: () => void;
}) {
  const st = useStyles(make);
  const data = useData();
  const [level, setLevel] = useState<Level>(0);

  const best = useMemo(() => {
    const m: Record<string, number> = {};
    for (const t of data.tests) if (t.paper) m[t.paper] = Math.max(m[t.paper] ?? -99, t.score);
    return m;
  }, [data.tests]);

  const tier2 = data.tests.filter((t) => t.title === TIER2_TITLE).reduce<number | null>((b, t) => (b === null || t.score > b ? t.score : b), null);

  const dates = useMemo(() => {
    const m = new Map<string, Paper[]>();
    for (const p of PAPERS) {
      const l = m.get(p.date);
      if (l) l.push(p);
      else m.set(p.date, [p]);
    }
    return [...m.entries()];
  }, []);

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
      <Text style={st.title}>Tests</Text>

      {data.live ? (
        <Card style={{ marginTop: 14 }}>
          <Text style={st.cardTitle}>Unfinished test</Text>
          <Muted style={{ marginTop: 2 }}>
            {data.live.title} · {data.live.answers.filter((a) => a !== null).length} of {data.live.items.length} answered
          </Muted>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
            <Button label="Resume" onPress={onResume} style={{ flex: 1 }} />
            <Button label="Discard" kind="secondary" onPress={onDiscard} style={{ flex: 1 }} />
          </View>
        </Card>
      ) : null}

      <Section title="Mixed mock test" />
      <Card>
        <Muted>
          {MOCK.questions} questions from every topic, with one passage or cloze test. {MOCK.minutes} minutes, +{MOCK.plus} / −{MOCK.minus}.
        </Muted>
        <View style={st.chips}>
          {([0, 1, 2, 3] as Level[]).map((l) => (
            <Chip key={l} label={l === 0 ? 'Mixed' : LEVEL_LABEL[l]} on={level === l} onPress={() => setLevel(l)} />
          ))}
        </View>
        <Button label="Start mock test" onPress={() => onMock(level)} style={{ marginTop: 14 }} />
      </Card>

      <Section title="Tier 2 English" />
      <Card>
        <Muted>
          {TIER2.questions} medium and hard questions in {TIER2.minutes} minutes, +{TIER2.plus} / −{TIER2.minus}, with two passages and one cloze test.
          {tier2 !== null ? ` Your best: ${tier2} of ${TIER2.questions * TIER2.plus}.` : ''}
        </Muted>
        <Button label="Start Tier 2 test" kind="secondary" onPress={onTier2} style={{ marginTop: 14 }} />
      </Card>

      <Section title="Build your own test" />
      <Tap onPress={onCustom}>
        <Text style={st.cardTitle}>Custom test</Text>
        <Muted style={{ marginTop: 2 }}>From all questions, your mistakes or your bookmarks. You choose the topics, level, time and marks.</Muted>
      </Tap>

      <Section title="SSC CGL 2026 papers" right={<Muted>{Object.keys(best).length}/{PAPERS.length} done</Muted>} />
      <Muted style={{ marginBottom: 6 }}>The complete English section of each Tier 1 shift, 25 questions each.</Muted>
      {dates.map(([date, papers]) => (
        <View key={date} style={st.day}>
          <View style={{ width: 62 }}>
            <Text style={st.dayNum}>{Number(date.slice(8))}</Text>
            <Muted>{MONTHS[Number(date.slice(5, 7)) - 1]}</Muted>
          </View>
          <View style={{ flex: 1, flexDirection: 'row', gap: 8 }}>
            {papers.map((p) => {
              const b = best[p.key];
              return (
                <Pressable
                  key={p.key}
                  onPress={() => onPaper(p)}
                  accessibilityRole="button"
                  accessibilityLabel={`${paperName(p)}${b !== undefined ? `, best score ${b} out of 50` : ''}`}
                  style={({ pressed }) => [st.shift, b !== undefined && st.shiftDone, pressed && { opacity: 0.8 }]}
                >
                  <Text style={st.shiftName}>Shift {p.shift}</Text>
                  <Text style={[st.shiftScore, b !== undefined && st.shiftScoreDone]}>{b !== undefined ? `${b}/50` : 'Start'}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

export function CustomTestScreen({ onBack, onStart }: { onBack: () => void; onStart: (t: CustomTest) => void }) {
  const st = useStyles(make);
  const data = useData();
  const [topics, setTopics] = useState<TopicKey[]>(TOPICS.map((t) => t.key));
  const [from, setFrom] = useState<From>('all');
  const [level, setLevel] = useState<Level>(0);
  const [source, setSource] = useState<SourceFilter>('all');
  const [count, setCount] = useState(25);
  const [minutes, setMinutes] = useState(15);
  const [marks, setMarks] = useState(MARKS[0]);

  const available = useMemo(
    () => customPool({ topics, level, source, from }, data).length,
    [topics, level, source, from, data],
  );
  const toggle = (k: TopicKey) => setTopics((t) => (t.includes(k) ? t.filter((x) => x !== k) : [...t, k]));

  return (
    <View style={{ flex: 1 }}>
      <Header title="Custom test" onBack={onBack} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 0, paddingBottom: 24 }}>
        <Section title="Questions from" />
        <View style={st.wrap}>
          {(Object.keys(FROM) as From[]).map((f) => (
            <Chip key={f} label={FROM[f]} on={from === f} onPress={() => setFrom(f)} />
          ))}
        </View>
        {GROUPS.map((g) => {
          const keys = TOPICS.filter((t) => t.group === g).map((t) => t.key);
          const allOn = keys.every((k) => topics.includes(k));
          return (
            <View key={g}>
              <Section
                title={g}
                right={
                  <Pressable
                    hitSlop={8}
                    accessibilityRole="button"
                    onPress={() => setTopics((t) => (allOn ? t.filter((k) => !keys.includes(k)) : [...new Set([...t, ...keys])]))}
                  >
                    <Text style={st.link}>{allOn ? 'Clear' : 'Select all'}</Text>
                  </Pressable>
                }
              />
              <View style={st.wrap}>
                {TOPICS.filter((t) => t.group === g).map((t) => (
                  <Chip key={t.key} label={t.name} on={topics.includes(t.key)} onPress={() => toggle(t.key)} />
                ))}
              </View>
            </View>
          );
        })}
        <Section title="Difficulty" />
        <View style={st.wrap}>
          {([0, 1, 2, 3] as Level[]).map((l) => (
            <Chip key={l} label={LEVEL_LABEL[l]} on={level === l} onPress={() => setLevel(l)} />
          ))}
        </View>
        <Section title="Source" />
        <View style={st.wrap}>
          {(['all', 'pyq', 'oth', 'set', 'own'] as SourceFilter[]).map((s) => (
            <Chip key={s} label={SOURCE_LABEL[s]} on={source === s} onPress={() => setSource(s)} />
          ))}
        </View>
        <Section title="Number of questions" />
        <View style={st.wrap}>
          {[10, 25, 45, 50, 100].map((n) => (
            <Chip key={n} label={String(n)} on={count === n} onPress={() => setCount(n)} />
          ))}
        </View>
        <Section title="Time" />
        <View style={st.wrap}>
          {[5, 10, 15, 20, 30, 60].map((n) => (
            <Chip key={n} label={`${n} min`} on={minutes === n} onPress={() => setMinutes(n)} />
          ))}
        </View>
        <Section title="Marks" />
        <View style={st.wrap}>
          {MARKS.map((m) => (
            <Chip key={m.name} label={m.name} on={marks === m} onPress={() => setMarks(m)} />
          ))}
        </View>
      </ScrollView>
      <View style={st.footer}>
        <Button
          label={available === 0 ? 'No questions match' : `Start: ${Math.min(count, available)} questions`}
          disabled={available === 0}
          onPress={() => onStart({ topics, level, source, from, count, minutes, plus: marks.plus, minus: marks.minus })}
        />
      </View>
    </View>
  );
}

const make = (c: Colors) =>
  StyleSheet.create({
    title: { fontSize: 26, fontWeight: '800', color: c.text, marginTop: 8 },
    cardTitle: { fontSize: 16, fontWeight: '700', color: c.text },
    chips: { flexDirection: 'row', gap: 8, marginTop: 12, flexWrap: 'wrap' },
    wrap: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
    day: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
    dayNum: { fontSize: 20, fontWeight: '800', color: c.text },
    shift: { flex: 1, borderWidth: 1, borderColor: c.border, backgroundColor: c.card, borderRadius: 12, paddingVertical: 10, alignItems: 'center' },
    shiftDone: { backgroundColor: c.goodSoft, borderColor: c.good },
    shiftName: { fontSize: 12.5, color: c.muted },
    shiftScore: { fontSize: 15, fontWeight: '800', color: c.primary, marginTop: 2 },
    shiftScoreDone: { color: c.good },
    link: { fontSize: 14, fontWeight: '700', color: c.primary },
    footer: { padding: 12, borderTopWidth: 1, borderTopColor: c.border, backgroundColor: c.card },
  });
