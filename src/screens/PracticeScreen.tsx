import React, { useRef, useState } from 'react';
import { Pressable, ScrollView, ScrollViewInstance, StyleSheet, Text, View } from 'react-native';
import { C } from '../theme';
import { SessionItem } from '../lib/session';
import { recordAnswer, toggleBookmark, useData } from '../lib/store';
import { Button, Card, Explanation, Header, OptionButton, OptionState, ProgressBar, QuestionBlock } from '../components/ui';

export default function PracticeScreen({
  title,
  items,
  showTopic,
  onExit,
}: {
  title: string;
  items: SessionItem[];
  showTopic?: boolean;
  onExit: () => void;
}) {
  const data = useData();
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<(number | null)[]>(() => items.map(() => null));
  const [done, setDone] = useState(false);
  const scroll = useRef<ScrollViewInstance>(null);

  if (items.length === 0) {
    return (
      <View style={{ flex: 1 }}>
        <Header title={title} onBack={onExit} />
        <View style={st.empty}>
          <Text style={st.emptyText}>Nothing here yet.</Text>
          <Button label="Back" onPress={onExit} style={{ marginTop: 16 }} />
        </View>
      </View>
    );
  }

  const correctCount = picked.filter((p, i) => p !== null && p === items[i].correct).length;
  const answeredCount = picked.filter((p) => p !== null).length;

  if (done) {
    const pct = answeredCount ? Math.round((correctCount / answeredCount) * 100) : 0;
    return (
      <View style={{ flex: 1 }}>
        <Header title={title} onBack={onExit} />
        <ScrollView contentContainerStyle={{ padding: 16 }}>
          <Card style={{ alignItems: 'center' }}>
            <Text style={st.bigScore}>
              {correctCount}/{answeredCount}
            </Text>
            <Text style={st.muted}>{pct}% correct</Text>
          </Card>
          <Button label="Done" onPress={onExit} style={{ marginTop: 16 }} />
        </ScrollView>
      </View>
    );
  }

  const item = items[index];
  const choice = picked[index];
  const answered = choice !== null;
  const bookmarked = data.bookmarks.includes(item.question.id);

  const choose = (i: number) => {
    if (answered) return;
    const next = picked.slice();
    next[index] = i;
    setPicked(next);
    recordAnswer(item.question.id, i === item.correct);
    setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 50);
  };

  const go = (to: number) => {
    if (to >= items.length) {
      setDone(true);
      return;
    }
    setIndex(to);
    scroll.current?.scrollTo({ y: 0, animated: false });
  };

  const stateFor = (i: number): OptionState => {
    if (!answered) return 'idle';
    if (i === item.correct) return 'correct';
    if (i === choice) return 'wrong';
    return 'dim';
  };

  return (
    <View style={{ flex: 1 }}>
      <Header
        title={title}
        onBack={onExit}
        right={
          <Pressable onPress={() => toggleBookmark(item.question.id)} hitSlop={10} accessibilityLabel="Bookmark">
            <Text style={{ fontSize: 24, color: bookmarked ? C.warn : C.muted }}>{bookmarked ? '★' : '☆'}</Text>
          </Pressable>
        }
      />
      <View style={st.progressRow}>
        <Text style={st.muted}>
          Question {index + 1} of {items.length}
        </Text>
        <Text style={st.muted}>
          ✓ {correctCount} · ✗ {answeredCount - correctCount}
        </Text>
      </View>
      <View style={{ paddingHorizontal: 16 }}>
        <ProgressBar value={(index + 1) / items.length} />
      </View>
      <ScrollView ref={scroll} contentContainerStyle={{ padding: 16, paddingBottom: 24 }}>
        <Card>
          <QuestionBlock item={item} showTopic={showTopic} />
        </Card>
        {item.options.map((o, i) => (
          <OptionButton key={i} label={o} index={i} state={stateFor(i)} onPress={answered ? undefined : () => choose(i)} />
        ))}
        {answered ? <Explanation text={item.question.e} correct={choice === item.correct} /> : null}
      </ScrollView>
      <View style={st.footer}>
        <Button label="Previous" kind="secondary" disabled={index === 0} onPress={() => go(index - 1)} style={{ flex: 1 }} />
        <Button
          label={index === items.length - 1 ? 'Finish' : answered ? 'Next' : 'Skip'}
          onPress={() => go(index + 1)}
          style={{ flex: 1 }}
        />
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  progressRow: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 12, paddingBottom: 8 },
  muted: { color: C.muted, fontSize: 14 },
  footer: { flexDirection: 'row', gap: 10, padding: 12, borderTopWidth: 1, borderTopColor: C.border, backgroundColor: C.card },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  emptyText: { fontSize: 16, color: C.muted },
  bigScore: { fontSize: 40, fontWeight: '800', color: C.text },
});
