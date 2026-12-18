import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { C, MOCK } from '../theme';
import { ALL_QUESTIONS, LEVEL_LABEL, Level, TOPICS, Topic } from '../data/topics';
import { useData } from '../lib/store';
import { Card, Chip, ProgressBar } from '../components/ui';

export function topicStats(topic: Topic, stats: Record<string, { c: number; w: number; last: boolean }>) {
  let attempted = 0;
  let correct = 0;
  let total = 0;
  let mistakes = 0;
  for (const q of topic.questions) {
    const st = stats[q.id];
    if (st) {
      attempted++;
      correct += st.c;
      total += st.c + st.w;
      if (!st.last) mistakes++;
    }
  }
  return { attempted, accuracy: total ? correct / total : null, mistakes, count: topic.questions.length };
}

const PYQ_COUNT: Record<string, number> = {};
for (const q of ALL_QUESTIONS) if (q.kind === 'pyq') PYQ_COUNT[q.topic] = (PYQ_COUNT[q.topic] ?? 0) + 1;

export default function HomeScreen({
  onTopic,
  onMock,
  onMistakes,
  onBookmarks,
  onProgress,
}: {
  onTopic: (t: Topic) => void;
  onMock: (level: Level) => void;
  onMistakes: () => void;
  onBookmarks: () => void;
  onProgress: () => void;
}) {
  const data = useData();
  const [mockLevel, setMockLevel] = useState<Level>(0);
  const attempted = Object.keys(data.stats).length;
  const mistakes = Object.values(data.stats).filter((s) => !s.last).length;
  const pyqTotal = ALL_QUESTIONS.filter((q) => q.kind === 'pyq').length;

  const renderTopic = (t: Topic) => {
    const ts = topicStats(t, data.stats);
    const pyq = PYQ_COUNT[t.key];
    return (
      <Pressable key={t.key} onPress={() => onTopic(t)} style={({ pressed }) => [pressed && { opacity: 0.85 }]}>
        <Card style={st.topic}>
          <View style={st.topicHead}>
            <View style={{ flex: 1 }}>
              <Text style={st.topicName}>{t.name}</Text>
              <Text style={st.topicSub}>
                {ts.count} questions{pyq ? ` · ${pyq} PYQs` : ''}
              </Text>
            </View>
            <Text style={st.topicMeta}>
              {ts.attempted}/{ts.count}
              {ts.accuracy !== null ? ` · ${Math.round(ts.accuracy * 100)}%` : ''}
            </Text>
          </View>
          <ProgressBar
            value={ts.attempted / ts.count}
            color={ts.accuracy === null ? C.primary : ts.accuracy >= 0.75 ? C.good : ts.accuracy >= 0.5 ? C.warn : C.bad}
          />
        </Card>
      </Pressable>
    );
  };

  return (
    <ScrollView contentContainerStyle={st.wrap}>
      <Text style={st.title}>SSC English</Text>
      <Text style={st.sub}>
        {ALL_QUESTIONS.length} questions · {pyqTotal} SSC PYQs · {attempted} attempted
      </Text>

      <View style={st.mock}>
        <Pressable onPress={() => onMock(mockLevel)} style={({ pressed }) => [pressed && { opacity: 0.9 }]}>
          <Text style={st.mockTitle}>Start Mock Test</Text>
          <Text style={st.mockSub}>
            {MOCK.questions} questions · {MOCK.minutes} min · +{MOCK.plus} / −{MOCK.minus}
          </Text>
        </Pressable>
        <View style={st.mockChips}>
          {([0, 1, 2, 3] as Level[]).map((l) => (
            <Chip key={l} label={l === 0 ? 'Mixed' : LEVEL_LABEL[l]} on={mockLevel === l} onPress={() => setMockLevel(l)} inverse />
          ))}
        </View>
      </View>

      <View style={st.row}>
        <Pressable onPress={onMistakes} style={({ pressed }) => [st.tile, pressed && { opacity: 0.85 }]}>
          <Text style={[st.tileNum, { color: C.bad }]}>{mistakes}</Text>
          <Text style={st.tileLabel}>Mistakes</Text>
        </Pressable>
        <Pressable onPress={onBookmarks} style={({ pressed }) => [st.tile, pressed && { opacity: 0.85 }]}>
          <Text style={[st.tileNum, { color: C.warn }]}>{data.bookmarks.length}</Text>
          <Text style={st.tileLabel}>Bookmarks</Text>
        </Pressable>
        <Pressable onPress={onProgress} style={({ pressed }) => [st.tile, pressed && { opacity: 0.85 }]}>
          <Text style={[st.tileNum, { color: C.primary }]}>{data.tests.length}</Text>
          <Text style={st.tileLabel}>Progress</Text>
        </Pressable>
      </View>

      <Text style={st.section}>Grammar</Text>
      {TOPICS.filter((t) => t.group === 'Grammar').map(renderTopic)}
      <Text style={st.section}>Vocabulary</Text>
      {TOPICS.filter((t) => t.group === 'Vocabulary').map(renderTopic)}
    </ScrollView>
  );
}

const st = StyleSheet.create({
  wrap: { padding: 16, paddingBottom: 40 },
  title: { fontSize: 26, fontWeight: '800', color: C.text, marginTop: 8 },
  sub: { fontSize: 14, color: C.muted, marginTop: 2, marginBottom: 16 },
  mock: { backgroundColor: C.primary, borderRadius: 16, padding: 18 },
  mockTitle: { color: '#fff', fontSize: 20, fontWeight: '800' },
  mockSub: { color: '#DCE3FF', fontSize: 14, marginTop: 4 },
  mockChips: { flexDirection: 'row', gap: 8, marginTop: 14, flexWrap: 'wrap' },
  row: { flexDirection: 'row', gap: 10, marginTop: 12 },
  tile: {
    flex: 1,
    backgroundColor: C.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.border,
    paddingVertical: 14,
    alignItems: 'center',
  },
  tileNum: { fontSize: 22, fontWeight: '800' },
  tileLabel: { fontSize: 13, color: C.muted, marginTop: 2 },
  section: { fontSize: 16, fontWeight: '800', color: C.text, marginTop: 22, marginBottom: 4 },
  topic: { marginTop: 10, paddingVertical: 14 },
  topicHead: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10, alignItems: 'flex-start' },
  topicName: { fontSize: 16, fontWeight: '600', color: C.text },
  topicSub: { fontSize: 12, color: C.muted, marginTop: 2 },
  topicMeta: { fontSize: 13, color: C.muted },
});
