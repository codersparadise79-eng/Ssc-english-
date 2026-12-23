import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Colors, useC, useStyles } from '../theme';
import { ALL_QUESTIONS, TOPICS, Topic } from '../data/topics';
import { dayKey, streak, useData } from '../lib/store';
import { Card, Muted, ProgressBar, Section, Stat, Tap } from '../components/ui';
import { topicStats } from './TopicsScreen';

const DAYS = 14;

export default function ProgressScreen({ onTopic }: { onTopic: (t: Topic) => void }) {
  const c = useC();
  const st = useStyles(make);
  const data = useData();
  const all = Object.values(data.stats);
  const right = all.reduce((n, s) => n + s.c, 0);
  const total = all.reduce((n, s) => n + s.c + s.w, 0);

  const days = useMemo(() => {
    const out: { key: string; label: string; q: number }[] = [];
    for (let i = DAYS - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const k = dayKey(d);
      out.push({ key: k, label: String(d.getDate()), q: data.days[k]?.q ?? 0 });
    }
    return out;
  }, [data.days]);
  const goal = data.settings.goal;
  const top = Math.max(goal, ...days.map((d) => d.q));

  const rows = useMemo(
    () =>
      TOPICS.map((t) => ({ t, s: topicStats(t, data.stats) })).sort(
        (a, b) => (a.s.accuracy ?? 2) - (b.s.accuracy ?? 2),
      ),
    [data.stats],
  );

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
      <Text style={st.title}>Progress</Text>
      <Card style={{ marginTop: 14 }}>
        <View style={{ flexDirection: 'row' }}>
          <Stat n={all.length} label={`of ${ALL_QUESTIONS.length} done`} />
          <Stat n={total ? `${Math.round((right / total) * 100)}%` : '–'} label="Accuracy" />
          <Stat n={streak(data.days)} label="Day streak" />
        </View>
      </Card>

      <Section title="Questions per day" />
      <Card>
        <View style={st.chart} accessible accessibilityLabel={`Questions answered in the last ${DAYS} days: ${days.map((d) => d.q).join(', ')}`}>
          <View style={[st.goalLine, { bottom: 20 + (goal / top) * 100 }]} />
          {days.map((d) => (
            <View key={d.key} style={st.col}>
              <Text style={st.barNum}>{d.q || ''}</Text>
              <View style={[st.bar, { height: d.q ? Math.max(3, (d.q / top) * 100) : 0, backgroundColor: d.q >= goal ? c.good : c.primary }]} />
              <Text style={st.barDay}>{d.label}</Text>
            </View>
          ))}
        </View>
        <Muted style={{ marginTop: 8, fontSize: 13 }}>Dashed line: your goal of {goal}. Green: goal reached.</Muted>
      </Card>

      <Section title="Topics, weakest first" />
      {rows.map(({ t, s }) => (
        <Tap key={t.key} onPress={() => onTopic(t)} style={{ marginBottom: 8, paddingVertical: 12 }}>
          <View style={st.row}>
            <Text style={st.name}>{t.name}</Text>
            <Text style={[st.name, { flex: 0 }]}>{s.accuracy === null ? '–' : `${Math.round(s.accuracy * 100)}%`}</Text>
          </View>
          <ProgressBar
            value={s.accuracy ?? 0}
            color={s.accuracy === null ? c.border : s.accuracy >= 0.75 ? c.good : s.accuracy >= 0.5 ? c.warn : c.bad}
          />
          <Muted style={{ marginTop: 6, fontSize: 13 }}>
            {s.accuracy === null ? `${s.count} questions, not started` : `${s.attempted} of ${s.count} done, ${s.mistakes} to fix`}
          </Muted>
        </Tap>
      ))}

      <Section title="Test history" />
      {data.tests.length === 0 ? <Muted>Your test scores will appear here.</Muted> : null}
      {data.tests.slice(0, 30).map((t) => (
        <Card key={t.date} style={{ marginBottom: 8, paddingVertical: 12 }}>
          <View style={st.row}>
            <Text style={st.name}>{t.title ?? 'Mock test'}</Text>
            <Text style={[st.name, { flex: 0, fontWeight: '800' }]}>
              {t.score} / {t.max}
            </Text>
          </View>
          <Muted style={{ fontSize: 13 }}>
            {new Date(t.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} · ✓ {t.correct} · ✗ {t.wrong} · {t.skipped} skipped ·{' '}
            {Math.max(1, Math.round(t.seconds / 60))} min
          </Muted>
        </Card>
      ))}
    </ScrollView>
  );
}

const make = (c: Colors) =>
  StyleSheet.create({
    title: { fontSize: 26, fontWeight: '800', color: c.text, marginTop: 8 },
    row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
    name: { fontSize: 15, color: c.text, fontWeight: '700', flex: 1 },
    chart: { flexDirection: 'row', height: 140, alignItems: 'flex-end' },
    col: { flex: 1, alignItems: 'center', justifyContent: 'flex-end' },
    bar: { width: '62%', borderTopLeftRadius: 4, borderTopRightRadius: 4 },
    barNum: { fontSize: 10, color: c.muted, marginBottom: 2 },
    barDay: { fontSize: 11, color: c.muted, height: 20, paddingTop: 4 },
    goalLine: { position: 'absolute', left: 0, right: 0, borderTopWidth: 1, borderStyle: 'dashed', borderColor: c.muted },
  });
