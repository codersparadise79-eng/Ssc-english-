import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, ScrollViewInstance, StyleSheet, Text, View } from 'react-native';
import { Colors, useStyles } from '../theme';
import { SessionItem } from '../lib/session';
import { recordAnswers, useData } from '../lib/store';
import { BookmarkButton, LabelRow, QuestionTools } from '../components/tools';
import { Button, Card, Explanation, Header, Muted, OptionButton, OptionState, PassageCard, ProgressBar, QuestionBlock } from '../components/ui';

export default function PracticeScreen({
  title,
  items,
  showTopic,
  onExit,
  onRetry,
}: {
  title: string;
  items: SessionItem[];
  showTopic?: boolean;
  onExit: () => void;
  /** Starts again with the questions answered wrong in this session. */
  onRetry: (wrong: SessionItem[]) => void;
}) {
  const st = useStyles(make);
  const data = useData();
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<(number | null)[]>(() => items.map(() => null));
  const [done, setDone] = useState(false);
  const scroll = useRef<ScrollViewInstance>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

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
          {wrong.length ? <Button label={`Try the ${wrong.length} wrong again`} onPress={() => onRetry(wrong)} style={{ marginTop: 16 }} /> : null}
          <Button label="Done" kind={wrong.length ? 'secondary' : 'primary'} onPress={onExit} style={{ marginTop: 12 }} />
        </ScrollView>
      </View>
    );
  }

  const item = items[index];
  const q = item.question;
  const choice = picked[index];
  const answered = choice !== null;

  const choose = (i: number) => {
    if (answered) return;
    const next = picked.slice();
    next[index] = i;
    setPicked(next);
    const right = i === item.correct;
    recordAnswers([{ id: q.id, correct: right }]);
    if (right && data.settings.autoNext) timer.current = setTimeout(() => go(index + 1), 1200);
    else timer.current = setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 60);
  };

  const go = (to: number) => {
    clearTimeout(timer.current);
    if (to >= items.length) {
      setDone(true);
      return;
    }
    setIndex(to);
    scroll.current?.scrollTo({ y: 0, animated: false });
  };

  const stateFor = (i: number): OptionState =>
    !answered ? 'idle' : i === item.correct ? 'correct' : i === choice ? 'wrong' : 'dim';

  return (
    <View style={{ flex: 1 }}>
      <Header
        title={title}
        onBack={onExit}
        right={<BookmarkButton id={q.id} />}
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
          <LabelRow id={q.id} />
        </Card>
        {item.options.map((o, i) => (
          <OptionButton key={i} label={o} index={i} state={stateFor(i)} onPress={answered ? undefined : () => choose(i)} />
        ))}
        {answered ? (
          <>
            <Explanation item={item} result={choice === item.correct ? 'correct' : 'wrong'} />
            <QuestionTools item={item} />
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
  });
