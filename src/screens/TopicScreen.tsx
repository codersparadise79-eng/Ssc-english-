import React, { useMemo, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Level, LEVEL_LABEL, Question, SOURCES, SOURCE_LABEL, SourceFilter, Topic, applyFilters, questionsOf } from '../data/topics';
import { PATTERNS, Pattern, questionsOfPattern } from '../data/patterns';
import { NOTE_BY_KEY, Note } from '../data/notes';
import { useC } from '../theme';
import { useData } from '../lib/store';
import { paceMinutes } from '../lib/session';
import { Button, Card, Chip, Header, Muted, Section, Stat, Tap } from '../components/ui';

export type PracticeFilter = 'all' | 'new' | 'mistakes' | 'quick';

export default function TopicScreen({
  topic,
  onBack,
  onStart,
  onTest,
  onNote,
  onPattern,
}: {
  topic: Topic;
  onBack: () => void;
  onStart: (filter: PracticeFilter, level: Level, source: SourceFilter) => void;
  onTest: (qs: Question[], count: number) => void;
  onNote: (n: Note) => void;
  onPattern: (p: Pattern) => void;
}) {
  const col = useC();
  const data = useData();
  const [level, setLevel] = useState<Level>(0);
  const [source, setSource] = useState<SourceFilter>('all');

  const all = useMemo(() => questionsOf(topic.key).filter((q) => !data.flags.includes(q.id)), [topic.key, data.flags]);
  const pool = useMemo(() => applyFilters(all, level, source), [all, level, source]);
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

  const sources = SOURCES.filter(
    (s) => s === 'all' || applyFilters(all, 0, s).length > 0,
  );
  const note = NOTE_BY_KEY[topic.key];
  const patterns = PATTERNS.filter((p) => p.note === topic.key);

  return (
    <View style={{ flex: 1 }}>
      <Header title={topic.name} onBack={onBack} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
        <Card>
          <View style={{ flexDirection: 'row' }}>
            <Stat n={pool.length} label="Questions" />
            <Stat n={attempted} label="Attempted" />
            <Stat n={t ? `${Math.round((c / t) * 100)}%` : '–'} label="Accuracy" />
          </View>
        </Card>

        {note ? (
          <Tap onPress={() => onNote(note)} style={{ marginTop: 12 }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: col.primary }}>Shortcuts for this topic</Text>
            <Muted style={{ marginTop: 2 }}>{note.rules.length} short methods with examples</Muted>
          </Tap>
        ) : null}

        <Section title="Difficulty" />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {([0, 1, 2, 3] as Level[]).map((l) => (
            <Chip key={l} label={LEVEL_LABEL[l]} count={applyFilters(all, l, source).length} on={level === l} onPress={() => setLevel(l)} />
          ))}
        </View>

        <Section title="Exam" />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {sources.map((s) => (
            <Chip key={s} label={SOURCE_LABEL[s]} count={applyFilters(all, level, s).length} on={source === s} onPress={() => setSource(s)} />
          ))}
        </View>

        <Button
          label={`Only new (${pool.length - attempted})`}
          disabled={pool.length - attempted === 0}
          onPress={() => onStart('new', level, source)}
          style={{ marginTop: 24 }}
        />
        <Button
          label="Quick 10"
          kind="secondary"
          disabled={pool.length === 0}
          onPress={() => onStart('quick', level, source)}
          style={{ marginTop: 12 }}
        />
        <Button
          label={`Only my mistakes (${mistakes})`}
          kind="secondary"
          disabled={mistakes === 0}
          onPress={() => onStart('mistakes', level, source)}
          style={{ marginTop: 12 }}
        />
        <Button
          label={`Practise all (${pool.length})`}
          kind="secondary"
          disabled={pool.length === 0}
          onPress={() => onStart('all', level, source)}
          style={{ marginTop: 12 }}
        />
        <Button
          label={`Timed test: ${Math.min(25, pool.length)} questions, ${paceMinutes(Math.min(25, pool.length))} min`}
          kind="secondary"
          disabled={pool.length === 0}
          onPress={() => onTest(pool, 25)}
          style={{ marginTop: 12 }}
        />
        {patterns.length ? (
          <>
            <Section title="By pattern" />
            {patterns.map((p) => (
              <Tap key={p.key} onPress={() => onPattern(p)} style={{ marginBottom: 8, paddingVertical: 12 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}>
                  <Text style={{ fontSize: 15.5, fontWeight: '700', color: col.text, flexShrink: 1 }}>{p.name}</Text>
                  <Muted>{questionsOfPattern(p.key).length}</Muted>
                </View>
                <Muted style={{ fontSize: 13 }}>{p.desc}</Muted>
              </Tap>
            ))}
          </>
        ) : null}
      </ScrollView>
    </View>
  );
}
