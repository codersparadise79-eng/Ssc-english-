import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Colors, useC, useStyles } from '../theme';
import { ALL_QUESTIONS, LEVEL_LABEL, Level, QUESTION_BY_ID, TOPICS, Topic } from '../data/topics';
import { TestRecord, dayKey, streak, useData } from '../lib/store';
import { longestStreak, milestones } from '../lib/progress';
import { Card, Muted, ProgressBar, Section, Stat, Tap } from '../components/ui';
import { topicStats } from './TopicsScreen';

const DAYS = 14;
const WEEKS = 13;
const TREND = 10;

export default function ProgressScreen({ onTopic, onTest }: { onTopic: (t: Topic) => void; onTest: (t: TestRecord) => void }) {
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

  // One column per week, Monday to Sunday, ending with this week
  const weeks = useMemo(() => {
    const now = new Date();
    const back = (now.getDay() + 6) % 7;
    return Array.from({ length: WEEKS }, (_, w) =>
      Array.from({ length: 7 }, (_, d) => {
        const x = new Date(now);
        x.setDate(now.getDate() - back - (WEEKS - 1 - w) * 7 + d);
        return { key: dayKey(x), future: x > now, month: x.getDate() <= 7 && d === 0 ? x.toLocaleDateString('en-IN', { month: 'short' }) : '', q: data.days[dayKey(x)]?.q ?? 0 };
      }),
    );
  }, [data.days]);
  const active = weeks.flat().filter((d) => d.q).length;

  const levels = useMemo(() => {
    const m = [1, 2, 3].map((l) => ({ l: l as Level, c: 0, t: 0 }));
    for (const [id, s] of Object.entries(data.stats)) {
      const q = QUESTION_BY_ID[id];
      if (!q) continue;
      m[q.d - 1].c += s.c;
      m[q.d - 1].t += s.c + s.w;
    }
    return m;
  }, [data.stats]);

  const goals = useMemo(() => milestones(data), [data]);
  const trend = data.tests.slice(0, TREND).reverse().map((t) => ({ ...t, pct: Math.max(0, Math.round((t.score / t.max) * 100)) }));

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
          <Stat n={longestStreak(data.days)} label="Best streak" />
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

      <Section title="Practice calendar" />
      <Card>
        <View style={{ flexDirection: 'row', gap: 4 }} accessible accessibilityLabel={`You practised on ${active} days in the last ${WEEKS} weeks`}>
          {weeks.map((w) => (
            <View key={w[0].key} style={{ flex: 1, gap: 4 }}>
              <Text style={st.month} numberOfLines={1}>
                {w[0].month}
              </Text>
              {w.map((d) => (
                <View
                  key={d.key}
                  style={[
                    st.day,
                    d.future
                      ? { backgroundColor: 'transparent' }
                      : d.q
                        ? { backgroundColor: d.q >= goal ? c.good : c.primary, opacity: d.q >= goal ? 1 : 0.35 + 0.5 * (d.q / goal) }
                        : null,
                  ]}
                />
              ))}
            </View>
          ))}
        </View>
        <Muted style={{ marginTop: 10, fontSize: 13 }}>
          {active === 1 ? '1 day' : `${active} days`} of practice in {WEEKS} weeks. Green: goal reached.
        </Muted>
      </Card>

      {trend.length > 1 ? (
        <>
          <Section title={`Last ${trend.length} test scores`} />
          <Card>
            <View style={st.chart} accessible accessibilityLabel={`Scores in percent, oldest first: ${trend.map((t) => t.pct).join(', ')}`}>
              {trend.map((t) => (
                <View key={t.date} style={st.col}>
                  <Text style={st.barNum}>{t.pct}%</Text>
                  <View style={[st.bar, { height: Math.max(3, t.pct), backgroundColor: t.pct >= 80 ? c.good : t.pct >= 50 ? c.primary : c.warn }]} />
                  <Text style={st.barDay}>{new Date(t.date).getDate()}</Text>
                </View>
              ))}
            </View>
            <Muted style={{ marginTop: 8, fontSize: 13 }}>Score as a percentage of full marks. The number below is the day of the month.</Muted>
          </Card>
        </>
      ) : null}

      <Section title="Next milestones" />
      <Card style={{ gap: 16 }}>
        {goals.map((g) => (
          <View key={g.name}>
            <View style={{ flexDirection: 'row', marginBottom: 7 }}>
              <Text style={st.goalName}>{g.name}</Text>
              <Muted>{g.now >= g.goal ? 'Done' : `${g.now}/${g.goal}`}</Muted>
            </View>
            <ProgressBar value={g.now / g.goal} color={g.now >= g.goal ? c.good : c.primary} />
          </View>
        ))}
      </Card>

      {total ? (
        <>
          <Section title="Accuracy by difficulty" />
          <Card>
            <View style={{ flexDirection: 'row' }}>
              {levels.map((l) => (
                <Stat key={l.l} n={l.t ? `${Math.round((l.c / l.t) * 100)}%` : '–'} label={LEVEL_LABEL[l.l]} color={l.l === 1 ? c.good : l.l === 2 ? c.warn : c.bad} />
              ))}
            </View>
          </Card>
        </>
      ) : null}

      <Section title="Topics, weakest first" />
      {rows.map(({ t, s }) => (
        <Tap key={t.key} onPress={() => onTopic(t)} style={{ marginBottom: 8, paddingVertical: 12 }}>
          <View style={st.row}>
            <Text style={st.name}>{t.name}</Text>
            <Text style={[st.name, st.end]}>{s.accuracy === null ? '–' : `${Math.round(s.accuracy * 100)}%`}</Text>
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
        <Tap key={t.date} onPress={() => onTest(t)} style={{ marginBottom: 8, paddingVertical: 12 }}>
          <View style={st.row}>
            <Text style={st.name}>{t.title ?? 'Mock test'}</Text>
            <Text style={[st.name, st.end, { fontWeight: '800' }]}>
              {t.score} / {t.max}
            </Text>
          </View>
          <Muted style={{ fontSize: 13 }}>
            {new Date(t.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} · ✓ {t.correct} · ✗ {t.wrong} · {t.skipped} skipped ·{' '}
            {Math.max(1, Math.round(t.seconds / 60))} min
          </Muted>
          {t.rev ? <Text style={st.link}>See answers</Text> : null}
        </Tap>
      ))}
    </ScrollView>
  );
}

const make = (c: Colors) =>
  StyleSheet.create({
    title: { fontSize: 26, fontWeight: '800', color: c.text, marginTop: 8 },
    row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
    name: { fontSize: 15, color: c.text, fontWeight: '700', flex: 1 },
    end: { flexGrow: 0, flexShrink: 0, flexBasis: 'auto', marginLeft: 10 },
    chart: { flexDirection: 'row', height: 140, alignItems: 'flex-end' },
    col: { flex: 1, alignItems: 'center', justifyContent: 'flex-end' },
    bar: { width: '62%', borderTopLeftRadius: 4, borderTopRightRadius: 4 },
    barNum: { fontSize: 10, color: c.muted, marginBottom: 2 },
    barDay: { fontSize: 11, color: c.muted, height: 20, paddingTop: 4 },
    day: { aspectRatio: 1, borderRadius: 3, backgroundColor: c.sunk },
    month: { fontSize: 10, color: c.muted, height: 14, width: 30 },
    goalName: { flex: 1, fontSize: 14.5, fontWeight: '600', color: c.text },
    link: { fontSize: 13.5, fontWeight: '700', color: c.primary, marginTop: 6 },
    goalLine: { position: 'absolute', left: 0, right: 0, borderTopWidth: 1, borderStyle: 'dashed', borderColor: c.muted },
  });
