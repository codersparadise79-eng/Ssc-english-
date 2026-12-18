import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { C } from '../theme';
import { Topic } from '../data/topics';
import { useData } from '../lib/store';
import { Button, Card, Header } from '../components/ui';
import { topicStats } from './HomeScreen';

export type PracticeFilter = 'all' | 'new' | 'mistakes' | 'quick';

export default function TopicScreen({
  topic,
  onBack,
  onStart,
}: {
  topic: Topic;
  onBack: () => void;
  onStart: (filter: PracticeFilter) => void;
}) {
  const data = useData();
  const ts = topicStats(topic, data.stats);
  const unattempted = ts.count - ts.attempted;

  return (
    <View style={{ flex: 1 }}>
      <Header title={topic.name} onBack={onBack} />
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <Card>
          <Text style={st.label}>How it's asked</Text>
          <Text style={st.body}>{topic.instruction}</Text>
          <View style={st.stats}>
            <Stat n={ts.count} label="Questions" />
            <Stat n={ts.attempted} label="Attempted" />
            <Stat n={ts.accuracy === null ? '–' : `${Math.round(ts.accuracy * 100)}%`} label="Accuracy" />
          </View>
        </Card>

        <Button label={`Practise all (${ts.count})`} onPress={() => onStart('all')} style={st.btn} />
        <Button label="Quick 10" kind="secondary" onPress={() => onStart('quick')} style={st.btn} />
        <Button
          label={`Only new (${unattempted})`}
          kind="secondary"
          disabled={unattempted === 0}
          onPress={() => onStart('new')}
          style={st.btn}
        />
        <Button
          label={`Only my mistakes (${ts.mistakes})`}
          kind="secondary"
          disabled={ts.mistakes === 0}
          onPress={() => onStart('mistakes')}
          style={st.btn}
        />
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
  stats: { flexDirection: 'row', marginTop: 16, paddingTop: 14, borderTopWidth: 1, borderTopColor: C.border },
  btn: { marginTop: 12 },
});
