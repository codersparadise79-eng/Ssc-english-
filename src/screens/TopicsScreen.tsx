import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Colors, useC, useStyles } from '../theme';
import { ALL_QUESTIONS, GROUPS, TOPICS, Topic, questionsOf } from '../data/topics';
import { QStat, useData } from '../lib/store';
import { Muted, ProgressBar, Section, Tap } from '../components/ui';

export function topicStats(topic: Topic, stats: Record<string, QStat>) {
  const qs = questionsOf(topic.key);
  let attempted = 0;
  let correct = 0;
  let total = 0;
  let mistakes = 0;
  for (const q of qs) {
    const s = stats[q.id];
    if (!s) continue;
    attempted++;
    correct += s.c;
    total += s.c + s.w;
    if (!s.last) mistakes++;
  }
  return { attempted, accuracy: total ? correct / total : null, mistakes, count: qs.length };
}

export const PYQ_COUNT: Record<string, number> = {};
for (const q of ALL_QUESTIONS) if (q.kind === 'pyq') PYQ_COUNT[q.topic] = (PYQ_COUNT[q.topic] ?? 0) + 1;

export default function TopicsScreen({ onTopic, onRules }: { onTopic: (t: Topic) => void; onRules: () => void }) {
  const c = useC();
  const st = useStyles(make);
  const data = useData();
  const stats = useMemo(() => Object.fromEntries(TOPICS.map((t) => [t.key, topicStats(t, data.stats)])), [data.stats]);
  const pyq = Object.values(PYQ_COUNT).reduce((a, b) => a + b, 0);

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
      <Text style={st.title}>Practice</Text>
      <Muted>
        {ALL_QUESTIONS.length.toLocaleString('en-IN')} questions, {pyq.toLocaleString('en-IN')} from SSC exams
      </Muted>
      <Tap onPress={onRules} style={{ marginTop: 14 }}>
        <Text style={st.cardTitle}>Practice by grammar rule</Text>
        <Muted style={{ marginTop: 2 }}>Find the rules you keep missing, such as articles or tenses, and practise only those.</Muted>
      </Tap>
      {GROUPS.map((g) => (
        <View key={g}>
          <Section title={g} />
          {TOPICS.filter((t) => t.group === g).map((t) => {
            const s = stats[t.key];
            const col = s.accuracy === null ? c.primary : s.accuracy >= 0.75 ? c.good : s.accuracy >= 0.5 ? c.warn : c.bad;
            return (
              <Tap key={t.key} onPress={() => onTopic(t)} style={st.topic}>
                <View style={st.head}>
                  <View style={{ flex: 1 }}>
                    <Text style={st.name}>{t.name}</Text>
                    <Muted style={{ fontSize: 13 }}>
                      {s.count} questions{PYQ_COUNT[t.key] ? ` · ${PYQ_COUNT[t.key]} SSC PYQs` : ''}
                    </Muted>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    {s.accuracy !== null ? <Text style={{ color: col, fontWeight: '800', fontSize: 15 }}>{Math.round(s.accuracy * 100)}%</Text> : null}
                    <Muted style={{ fontSize: 13 }}>{s.attempted ? `${s.attempted} done` : 'New'}</Muted>
                  </View>
                </View>
                <ProgressBar value={s.count ? s.attempted / s.count : 0} color={col} />
              </Tap>
            );
          })}
        </View>
      ))}
    </ScrollView>
  );
}

const make = (c: Colors) =>
  StyleSheet.create({
    cardTitle: { fontSize: 16, fontWeight: '700', color: c.text },
    title: { fontSize: 26, fontWeight: '800', color: c.text, marginTop: 8 },
    topic: { marginBottom: 10, paddingVertical: 14 },
    head: { flexDirection: 'row', marginBottom: 10, alignItems: 'flex-start' },
    name: { fontSize: 16, fontWeight: '700', color: c.text },
  });
