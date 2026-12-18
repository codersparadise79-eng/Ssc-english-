import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { C, MOCK } from '../theme';
import { SessionItem } from '../lib/session';
import { TOPIC_BY_KEY } from '../data/topics';
import { Button, Card, Explanation, Header, OptionButton, OptionState, QuestionBlock } from '../components/ui';

export function scoreTest(items: SessionItem[], answers: (number | null)[]) {
  let correct = 0;
  let wrong = 0;
  answers.forEach((a, i) => {
    if (a === null) return;
    if (a === items[i].correct) correct++;
    else wrong++;
  });
  const skipped = items.length - correct - wrong;
  const score = correct * MOCK.plus - wrong * MOCK.minus;
  return { correct, wrong, skipped, score, max: items.length * MOCK.plus };
}

type Filter = 'all' | 'wrong' | 'skipped';

export default function ResultScreen({
  items,
  answers,
  seconds,
  onHome,
  onRetry,
}: {
  items: SessionItem[];
  answers: (number | null)[];
  seconds: number;
  onHome: () => void;
  onRetry: () => void;
}) {
  const r = scoreTest(items, answers);
  const [filter, setFilter] = useState<Filter>('wrong');

  const byTopic = useMemo(() => {
    const m = new Map<string, { c: number; t: number }>();
    items.forEach((it, i) => {
      const k = it.question.topic;
      const v = m.get(k) ?? { c: 0, t: 0 };
      v.t++;
      if (answers[i] === it.correct) v.c++;
      m.set(k, v);
    });
    return [...m.entries()].sort((a, b) => a[1].c / a[1].t - b[1].c / b[1].t);
  }, [items, answers]);

  const shown = items
    .map((it, i) => ({ it, i, a: answers[i] }))
    .filter(({ it, a }) => (filter === 'all' ? true : filter === 'skipped' ? a === null : a !== null && a !== it.correct));

  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;

  return (
    <View style={{ flex: 1 }}>
      <Header title="Test Result" onBack={onHome} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
        <Card style={{ alignItems: 'center' }}>
          <Text style={st.score}>
            {r.score % 1 === 0 ? r.score : r.score.toFixed(1)}
            <Text style={st.max}> / {r.max}</Text>
          </Text>
          <Text style={st.muted}>
            Time taken {mins}m {secs}s
          </Text>
          <View style={st.stats}>
            <Stat n={r.correct} label="Correct" color={C.good} />
            <Stat n={r.wrong} label="Wrong" color={C.bad} />
            <Stat n={r.skipped} label="Skipped" color={C.muted} />
          </View>
          <Text style={[st.muted, { marginTop: 10 }]}>
            Negative marking cost you {(r.wrong * MOCK.minus).toFixed(1)} marks
          </Text>
        </Card>

        <Text style={st.section}>By topic (weakest first)</Text>
        <Card>
          {byTopic.map(([k, v]) => (
            <View key={k} style={st.topicRow}>
              <Text style={st.topicName}>{TOPIC_BY_KEY[k as keyof typeof TOPIC_BY_KEY].name}</Text>
              <Text style={[st.topicScore, { color: v.c === v.t ? C.good : v.c === 0 ? C.bad : C.text }]}>
                {v.c}/{v.t}
              </Text>
            </View>
          ))}
        </Card>

        <View style={st.actions}>
          <Button label="New test" onPress={onRetry} style={{ flex: 1 }} />
          <Button label="Home" kind="secondary" onPress={onHome} style={{ flex: 1 }} />
        </View>

        <Text style={st.section}>Review answers</Text>
        <View style={st.tabs}>
          {(['wrong', 'skipped', 'all'] as Filter[]).map((f) => (
            <Pressable key={f} onPress={() => setFilter(f)} style={[st.tab, filter === f && st.tabOn]}>
              <Text style={[st.tabText, filter === f && { color: '#fff' }]}>
                {f === 'wrong' ? `Wrong (${r.wrong})` : f === 'skipped' ? `Skipped (${r.skipped})` : 'All'}
              </Text>
            </Pressable>
          ))}
        </View>

        {shown.length === 0 ? <Text style={[st.muted, { textAlign: 'center', marginTop: 16 }]}>Nothing to show.</Text> : null}
        {shown.map(({ it, i, a }) => (
          <Card key={it.question.id} style={{ marginTop: 14 }}>
            <Text style={st.qNum}>Question {i + 1}</Text>
            <QuestionBlock item={it} showTopic />
            {it.options.map((o, oi) => {
              const state: OptionState = oi === it.correct ? 'correct' : oi === a ? 'wrong' : 'dim';
              return <OptionButton key={oi} label={o} index={oi} state={state} />;
            })}
            {a === null ? <Text style={[st.muted, { marginTop: 10 }]}>Not answered</Text> : null}
            <Explanation text={it.question.e} correct={a === it.correct} />
          </Card>
        ))}
      </ScrollView>
    </View>
  );
}

function Stat({ n, label, color }: { n: number; label: string; color: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <Text style={{ fontSize: 22, fontWeight: '800', color }}>{n}</Text>
      <Text style={{ fontSize: 12, color: C.muted }}>{label}</Text>
    </View>
  );
}

const st = StyleSheet.create({
  score: { fontSize: 44, fontWeight: '800', color: C.text },
  max: { fontSize: 22, color: C.muted, fontWeight: '600' },
  muted: { color: C.muted, fontSize: 14 },
  stats: { flexDirection: 'row', marginTop: 16, alignSelf: 'stretch' },
  section: { fontSize: 16, fontWeight: '800', color: C.text, marginTop: 22, marginBottom: 10 },
  topicRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 },
  topicName: { fontSize: 15, color: C.text, flex: 1 },
  topicScore: { fontSize: 15, fontWeight: '700' },
  actions: { flexDirection: 'row', gap: 10, marginTop: 16 },
  tabs: { flexDirection: 'row', gap: 8 },
  tab: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 20, borderWidth: 1, borderColor: C.border, backgroundColor: C.card },
  tabOn: { backgroundColor: C.primary, borderColor: C.primary },
  tabText: { fontSize: 13, fontWeight: '700', color: C.text },
  qNum: { fontSize: 12, color: C.muted, marginBottom: 6 },
});
