import React from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { C } from '../theme';
import { ALL_QUESTIONS, TOPICS } from '../data/topics';
import { resetAll, useData } from '../lib/store';
import { Button, Card, Header, ProgressBar } from '../components/ui';
import { topicStats } from './HomeScreen';

export default function ProgressScreen({ onBack }: { onBack: () => void }) {
  const data = useData();
  const all = Object.values(data.stats);
  const totalC = all.reduce((n, s) => n + s.c, 0);
  const totalW = all.reduce((n, s) => n + s.w, 0);
  const acc = totalC + totalW ? totalC / (totalC + totalW) : null;

  const rows = TOPICS.map((t) => ({ t, s: topicStats(t, data.stats) })).sort((a, b) => {
    const x = a.s.accuracy ?? 2;
    const y = b.s.accuracy ?? 2;
    return x - y;
  });

  const confirmReset = () =>
    Alert.alert('Reset all progress?', 'This clears your answers, bookmarks and test history. It cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Reset', style: 'destructive', onPress: resetAll },
    ]);

  return (
    <View style={{ flex: 1 }}>
      <Header title="Progress" onBack={onBack} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        <Card>
          <View style={{ flexDirection: 'row' }}>
            <Stat n={`${all.length}/${ALL_QUESTIONS.length}`} label="Attempted" />
            <Stat n={acc === null ? '–' : `${Math.round(acc * 100)}%`} label="Accuracy" />
            <Stat n={String(data.tests.length)} label="Tests" />
          </View>
        </Card>

        <Text style={st.section}>Topics (weakest first)</Text>
        {rows.map(({ t, s }) => (
          <Card key={t.key} style={{ marginTop: 10, paddingVertical: 12 }}>
            <View style={st.row}>
              <Text style={st.name}>{t.name}</Text>
              <Text style={st.meta}>{s.accuracy === null ? 'Not started' : `${Math.round(s.accuracy * 100)}%`}</Text>
            </View>
            <ProgressBar
              value={s.accuracy ?? 0}
              color={s.accuracy === null ? C.border : s.accuracy >= 0.75 ? C.good : s.accuracy >= 0.5 ? C.warn : C.bad}
            />
            <Text style={[st.meta, { marginTop: 6 }]}>
              {s.attempted}/{s.count} attempted · {s.mistakes} to revise
            </Text>
          </Card>
        ))}

        <Text style={st.section}>Recent tests</Text>
        {data.tests.length === 0 ? <Text style={st.meta}>No mock tests yet.</Text> : null}
        {data.tests.slice(0, 10).map((t) => (
          <Card key={t.date} style={{ marginTop: 8, paddingVertical: 12 }}>
            <View style={st.row}>
              <Text style={st.name}>
                {new Date(t.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}{' '}
                {new Date(t.date).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
              </Text>
              <Text style={[st.name, { fontWeight: '800', flex: 0 }]}>
                {t.score} / {t.max}
              </Text>
            </View>
            <Text style={st.meta}>
              ✓ {t.correct} · ✗ {t.wrong} · skipped {t.skipped} · {Math.round(t.seconds / 60)} min
            </Text>
          </Card>
        ))}

        <Button label="Reset all progress" kind="secondary" onPress={confirmReset} style={{ marginTop: 28 }} />
      </ScrollView>
    </View>
  );
}

function Stat({ n, label }: { n: string; label: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <Text style={{ fontSize: 20, fontWeight: '800', color: C.text }}>{n}</Text>
      <Text style={{ fontSize: 12, color: C.muted }}>{label}</Text>
    </View>
  );
}

const st = StyleSheet.create({
  section: { fontSize: 16, fontWeight: '800', color: C.text, marginTop: 22, marginBottom: 2 },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  name: { fontSize: 15, color: C.text, fontWeight: '600', flex: 1 },
  meta: { fontSize: 13, color: C.muted },
});
