import React, { useRef, useState } from 'react';
import { Alert, Pressable, ScrollView, ScrollViewInstance, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Colors, useC, useStyles } from '../theme';
import { SessionItem } from '../lib/session';
import { recordAnswers, toggleBookmark, toggleFlag, useData } from '../lib/store';
import { Button, Card, Explanation, Header, Muted, OptionButton, OptionState, PassageCard, ProgressBar, QuestionBlock } from '../components/ui';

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
  const c = useC();
  const st = useStyles(make);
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
          <Muted style={{ textAlign: 'center' }}>There are no questions here yet.</Muted>
          <Button label="Go back" onPress={onExit} style={{ marginTop: 16 }} />
        </View>
      </View>
    );
  }

  const correct = picked.filter((p, i) => p !== null && p === items[i].correct).length;
  const answeredCount = picked.filter((p) => p !== null).length;

  if (done) {
    const wrong = items.filter((it, i) => picked[i] !== null && picked[i] !== it.correct);
    return (
      <View style={{ flex: 1 }}>
        <Header title={title} onBack={onExit} />
        <ScrollView contentContainerStyle={{ padding: 16 }}>
          <Card style={{ alignItems: 'center' }}>
            <Text style={st.bigScore}>
              {correct}/{answeredCount}
            </Text>
            <Muted>{answeredCount ? Math.round((correct / answeredCount) * 100) : 0}% correct</Muted>
            {wrong.length ? (
              <Muted style={{ textAlign: 'center', marginTop: 10 }}>
                {wrong.length} wrong {wrong.length === 1 ? 'question comes' : 'questions come'} back in Revision from tomorrow.
              </Muted>
            ) : null}
          </Card>
          <Button label="Done" onPress={onExit} style={{ marginTop: 16 }} />
        </ScrollView>
      </View>
    );
  }

  const item = items[index];
  const q = item.question;
  const choice = picked[index];
  const answered = choice !== null;
  const bookmarked = data.bookmarks.includes(q.id);
  const flagged = data.flags.includes(q.id);

  const choose = (i: number) => {
    if (answered) return;
    const next = picked.slice();
    next[index] = i;
    setPicked(next);
    recordAnswers([{ id: q.id, correct: i === item.correct }]);
    setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 60);
  };

  const go = (to: number) => {
    if (to >= items.length) {
      setDone(true);
      return;
    }
    setIndex(to);
    scroll.current?.scrollTo({ y: 0, animated: false });
  };

  const flag = () => {
    if (flagged) {
      toggleFlag(q.id);
      return;
    }
    Alert.alert('Report this question?', 'It will be hidden from practice and tests. You can see reported questions, or bring them back, in Settings.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Report', onPress: () => toggleFlag(q.id) },
    ]);
  };

  const stateFor = (i: number): OptionState =>
    !answered ? 'idle' : i === item.correct ? 'correct' : i === choice ? 'wrong' : 'dim';

  return (
    <View style={{ flex: 1 }}>
      <Header
        title={title}
        onBack={onExit}
        right={
          <Pressable onPress={() => toggleBookmark(q.id)} hitSlop={10} accessibilityRole="button" accessibilityLabel={bookmarked ? 'Remove bookmark' : 'Bookmark'}>
            <Ionicons name={bookmarked ? 'bookmark' : 'bookmark-outline'} size={23} color={bookmarked ? c.warn : c.muted} />
          </Pressable>
        }
      />
      <View style={st.progressRow}>
        <Muted>
          Question {index + 1} of {items.length}
        </Muted>
        <Muted>
          ✓ {correct} · ✗ {answeredCount - correct}
        </Muted>
      </View>
      <View style={{ paddingHorizontal: 16 }}>
        <ProgressBar value={(index + 1) / items.length} />
      </View>
      <ScrollView ref={scroll} contentContainerStyle={{ padding: 16, paddingBottom: 24 }}>
        {q.g ? <PassageCard id={q.g} /> : null}
        <Card>
          <QuestionBlock item={item} showTopic={showTopic} />
        </Card>
        {item.options.map((o, i) => (
          <OptionButton key={i} label={o} index={i} state={stateFor(i)} onPress={answered ? undefined : () => choose(i)} />
        ))}
        {answered ? (
          <>
            <Explanation item={item} result={choice === item.correct ? 'correct' : 'wrong'} />
            <Pressable onPress={flag} style={st.report} accessibilityRole="button">
              <Text style={st.reportText}>{flagged ? 'Reported. Tap to undo' : 'Something wrong with this question? Report it'}</Text>
            </Pressable>
          </>
        ) : null}
      </ScrollView>
      <View style={st.footer}>
        <Button label="Previous" kind="secondary" disabled={index === 0} onPress={() => go(index - 1)} style={{ flex: 1 }} />
        <Button label={index === items.length - 1 ? 'Finish' : answered ? 'Next' : 'Skip'} onPress={() => go(index + 1)} style={{ flex: 1 }} />
      </View>
    </View>
  );
}

const make = (c: Colors) =>
  StyleSheet.create({
    progressRow: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 12, paddingBottom: 8 },
    footer: { flexDirection: 'row', gap: 10, padding: 12, borderTopWidth: 1, borderTopColor: c.border, backgroundColor: c.card },
    empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
    bigScore: { fontSize: 40, fontWeight: '800', color: c.text },
    report: { paddingVertical: 14, alignItems: 'center' },
    reportText: { fontSize: 13, color: c.muted, textDecorationLine: 'underline' },
  });
