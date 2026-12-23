import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Colors, MOCK, useC, useStyles } from '../theme';
import { SessionItem } from '../lib/session';
import { TOPIC_BY_KEY, TopicKey } from '../data/topics';
import { Pattern, patternOf } from '../data/patterns';
import { removeBookmarks, useData } from '../lib/store';
import { LabelRow, QuestionTools } from '../components/tools';
import { Button, Card, Chip, Explanation, Header, Muted, Options, QuestionBlock, Section, Stat } from '../components/ui';

export function scoreTest(items: SessionItem[], answers: (number | null)[], minus: number, plus: number = MOCK.plus) {
  let correct = 0;
  let wrong = 0;
  answers.forEach((a, i) => {
    if (a === null) return;
    if (a === items[i].correct) correct++;
    else wrong++;
  });
  return {
    correct,
    wrong,
    skipped: items.length - correct - wrong,
    score: correct * plus - wrong * minus,
    max: items.length * plus,
  };
}

type Filter = 'wrong' | 'skipped' | 'slow' | 'all';
const time = (s: number) => (s >= 60 ? `${Math.floor(s / 60)}m ${s % 60}s` : `${s}s`);
const num = (n: number) => String(Math.round(n * 100) / 100);

export default function ResultScreen({
  title,
  items,
  answers,
  seconds,
  times,
  minus,
  plus,
  onHome,
  onRetry,
  retryLabel,
  fromBookmarks,
  onPattern,
}: {
  title: string;
  items: SessionItem[];
  answers: (number | null)[];
  seconds: number;
  times: number[];
  minus: number;
  plus?: number;
  onHome: () => void;
  onRetry: () => void;
  retryLabel: string;
  /** A test made from bookmarks: offers to remove the ones answered correctly. */
  fromBookmarks?: boolean;
  onPattern: (p: Pattern) => void;
}) {
  const c = useC();
  const st = useStyles(make);
  const { bookmarks } = useData();
  const r = scoreTest(items, answers, minus, plus);
  const learnt = !fromBookmarks ? [] : items.filter((it, i) => answers[i] === it.correct && bookmarks.includes(it.question.id)).map((it) => it.question.id);
  const [filter, setFilter] = useState<Filter>(r.wrong ? 'wrong' : r.skipped ? 'skipped' : 'all');

  const byTopic = useMemo(() => {
    const m = new Map<TopicKey, { c: number; t: number; s: number }>();
    items.forEach((it, i) => {
      const v = m.get(it.question.topic) ?? { c: 0, t: 0, s: 0 };
      v.t++;
      v.s += times[i] ?? 0;
      if (answers[i] === it.correct) v.c++;
      m.set(it.question.topic, v);
    });
    return [...m.entries()].sort((a, b) => a[1].c / a[1].t - b[1].c / b[1].t);
  }, [items, answers, times]);

  const missed = useMemo(() => {
    const m = new Map<Pattern, number>();
    items.forEach((it, i) => {
      const p = answers[i] !== null && answers[i] !== it.correct ? patternOf(it.question.id) : undefined;
      if (p) m.set(p, (m.get(p) ?? 0) + 1);
    });
    return [...m.entries()].map(([pattern, n]) => ({ pattern, n })).sort((a, b) => b.n - a.n);
  }, [items, answers]);

  const all = items.map((it, i) => ({ it, i, a: answers[i], s: times[i] ?? 0 }));
  const lists: Record<Filter, typeof all> = {
    wrong: all.filter((x) => x.a !== null && x.a !== x.it.correct),
    skipped: all.filter((x) => x.a === null),
    slow: all.filter((x) => x.s >= 60).sort((x, y) => y.s - x.s),
    all,
  };

  return (
    <View style={{ flex: 1 }}>
      <Header title="Result" onBack={onHome} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
        <Card style={{ alignItems: 'center' }}>
          <Muted>{title}</Muted>
          <Text style={st.score}>
            {num(r.score)}
            <Text style={st.max}> / {r.max}</Text>
          </Text>
          <View style={{ flexDirection: 'row', marginTop: 14, alignSelf: 'stretch' }}>
            <Stat n={r.correct} label="Correct" color={c.good} />
            <Stat n={r.wrong} label="Wrong" color={c.bad} />
            <Stat n={r.skipped} label="Skipped" color={c.muted} />
          </View>
          <Muted style={{ marginTop: 12, textAlign: 'center' }}>
            {time(seconds)} in total, about {time(Math.round(seconds / Math.max(1, items.length)))} a question.
            {r.wrong && minus ? ` Negative marking cost ${num(r.wrong * minus)} marks.` : ''}
          </Muted>
        </Card>

        <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
          <Button label={retryLabel} onPress={onRetry} style={{ flex: 1 }} />
          <Button label="Done" kind="secondary" onPress={onHome} style={{ flex: 1 }} />
        </View>

        {learnt.length ? (
          <Card style={{ marginTop: 14 }}>
            <Muted>
              You answered {learnt.length} bookmarked {learnt.length === 1 ? 'question' : 'questions'} correctly.
            </Muted>
            <Button label={learnt.length === 1 ? 'Remove its bookmark' : 'Remove those bookmarks'} kind="secondary" onPress={() => removeBookmarks(learnt)} style={{ marginTop: 10 }} />
          </Card>
        ) : null}

        <Section title="By topic, weakest first" />
        <Card>
          {byTopic.map(([k, v]) => (
            <View key={k} style={st.topicRow}>
              <Text style={st.topicName}>{TOPIC_BY_KEY[k].name}</Text>
              <Muted style={{ marginRight: 14 }}>{time(Math.round(v.s / v.t))} each</Muted>
              <Text style={[st.topicScore, { color: v.c === v.t ? c.good : v.c === 0 ? c.bad : c.text }]}>
                {v.c}/{v.t}
              </Text>
            </View>
          ))}
        </Card>

        {missed.length ? (
          <>
            <Section title="Patterns you missed" />
            <Card style={{ paddingVertical: 8 }}>
              {missed.map(({ pattern, n }) => (
                <Pressable key={pattern.key} onPress={() => onPattern(pattern)} style={({ pressed }) => [st.topicRow, { minHeight: 44 }, pressed && { opacity: 0.6 }]} accessibilityRole="button">
                  <Text style={[st.topicName, { color: c.primary, fontWeight: '700' }]}>{pattern.name}</Text>
                  <Muted>{n === 1 ? '1 wrong' : `${n} wrong`}</Muted>
                </Pressable>
              ))}
            </Card>
          </>
        ) : null}

        <Section title="Review answers" />
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          <Chip label="Wrong" count={lists.wrong.length} on={filter === 'wrong'} onPress={() => setFilter('wrong')} />
          <Chip label="Skipped" count={lists.skipped.length} on={filter === 'skipped'} onPress={() => setFilter('skipped')} />
          <Chip label="Over 1 min" count={lists.slow.length} on={filter === 'slow'} onPress={() => setFilter('slow')} />
          <Chip label="All" count={all.length} on={filter === 'all'} onPress={() => setFilter('all')} />
        </View>
        {lists[filter].length === 0 ? <Muted style={{ textAlign: 'center', marginTop: 20 }}>Nothing here.</Muted> : null}
        {lists[filter].map(({ it, i, a, s }) => (
          <Card key={it.question.id} style={{ marginTop: 14 }}>
            <Muted style={{ marginBottom: 8 }}>
              Question {i + 1} · {time(s)}
            </Muted>
            <QuestionBlock item={it} showTopic />
            <Options item={it} state={(oi) => (oi === it.correct ? 'correct' : oi === a ? 'wrong' : 'dim')} />
            <Explanation item={it} result={a === null ? 'skipped' : a === it.correct ? 'correct' : 'wrong'} />
            <LabelRow id={it.question.id} />
            <QuestionTools item={it} />
          </Card>
        ))}
      </ScrollView>
    </View>
  );
}

const make = (c: Colors) =>
  StyleSheet.create({
    score: { fontSize: 44, fontWeight: '800', color: c.text, marginTop: 4 },
    max: { fontSize: 22, color: c.muted, fontWeight: '600' },
    topicRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 7 },
    topicName: { fontSize: 15, color: c.text, flex: 1 },
    topicScore: { fontSize: 15, fontWeight: '700', minWidth: 34, textAlign: 'right' },
  });
