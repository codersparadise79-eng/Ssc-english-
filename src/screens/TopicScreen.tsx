import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { C } from '../theme';
import { Level, LEVEL_LABEL, SOURCE_LABEL, SourceFilter, Topic, applyFilters, questionsOf } from '../data/topics';
import { useData } from '../lib/store';
import { Button, Card, Chip, Header } from '../components/ui';

export type PracticeFilter = 'all' | 'new' | 'mistakes' | 'quick';

export default function TopicScreen({
  topic,
  onBack,
  onStart,
}: {
  topic: Topic;
  onBack: () => void;
  onStart: (filter: PracticeFilter, level: Level, source: SourceFilter) => void;
}) {
  const data = useData();
  const [level, setLevel] = useState<Level>(0);
  const [source, setSource] = useState<SourceFilter>('all');

  const all = questionsOf(topic.key);
  const pool = applyFilters(all, level, source);
  const attempted = pool.filter((q) => data.stats[q.id]).length;
  const mistakes = pool.filter((q) => data.stats[q.id] && !data.stats[q.id].last).length;
  let c = 0;
  let t = 0;
  for (const q of pool) {
    const s = data.stats[q.id];
    if (s) {
      c += s.c;
      t += s.c + s.w;
    }
  }
  const accuracy = t ? Math.round((c / t) * 100) : null;

  const levelCount = (l: Level) => applyFilters(all, l, source).length;
  const sourceCount = (s: SourceFilter) => applyFilters(all, level, s).length;
  const sources: SourceFilter[] = ['all', 'pyq', 'set', 'own'];

  return (
    <View style={{ flex: 1 }}>
      <Header title={topic.name} onBack={onBack} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
        <Card>
          <Text style={st.label}>How it's asked</Text>
          <Text style={st.body}>{topic.instruction}</Text>
        </Card>

        <Text style={st.section}>Difficulty</Text>
        <View style={st.chips}>
          {([0, 1, 2, 3] as Level[]).map((l) => (
            <Chip key={l} label={LEVEL_LABEL[l]} count={levelCount(l)} on={level === l} onPress={() => setLevel(l)} />
          ))}
        </View>

        <Text style={st.section}>Source</Text>
        <View style={st.chips}>
          {sources
            .filter((s) => s === 'all' || applyFilters(all, 0, s).length > 0)
            .map((s) => (
              <Chip key={s} label={SOURCE_LABEL[s]} count={sourceCount(s)} on={source === s} onPress={() => setSource(s)} />
            ))}
        </View>

        <Card style={{ marginTop: 16 }}>
          <View style={st.stats}>
            <Stat n={pool.length} label="Questions" />
            <Stat n={attempted} label="Attempted" />
            <Stat n={accuracy === null ? '–' : `${accuracy}%`} label="Accuracy" />
          </View>
        </Card>

        <Button
          label={`Practise all (${pool.length})`}
          disabled={pool.length === 0}
          onPress={() => onStart('all', level, source)}
          style={st.btn}
        />
        <Button label="Quick 10" kind="secondary" disabled={pool.length === 0} onPress={() => onStart('quick', level, source)} style={st.btn} />
        <Button
          label={`Only new (${pool.length - attempted})`}
          kind="secondary"
          disabled={pool.length - attempted === 0}
          onPress={() => onStart('new', level, source)}
          style={st.btn}
        />
        <Button
          label={`Only my mistakes (${mistakes})`}
          kind="secondary"
          disabled={mistakes === 0}
          onPress={() => onStart('mistakes', level, source)}
          style={st.btn}
        />
        <Text style={st.note}>
          SSC PYQs are tagged with the exam and date they appeared in. "2025 sets" come from the CGL/CHSL 2025 topic-wise
          compilations. Every answer has been checked and explained.
        </Text>
      </ScrollView>
    </View>
  );
}

function Stat({ n, label }: { n: number | string; label: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <Text style={{ fontSize: 20, fontWeight: '800', color: C.text }}>{n}</Text>
      <Text style={{ fontSize: 12, color: C.muted }}>{label}</Text>
    </View>
  );
}

const st = StyleSheet.create({
  label: { fontSize: 12, fontWeight: '700', color: C.primary, textTransform: 'uppercase', letterSpacing: 0.5 },
  body: { fontSize: 15, color: C.text, marginTop: 6, lineHeight: 22 },
  section: { fontSize: 14, fontWeight: '800', color: C.text, marginTop: 18, marginBottom: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  stats: { flexDirection: 'row' },
  btn: { marginTop: 12 },
  note: { fontSize: 12, color: C.muted, marginTop: 18, lineHeight: 18 },
});
