import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Pressable, ScrollView, ScrollViewInstance, StyleSheet, Text, View } from 'react-native';
import { C, MOCK } from '../theme';
import { SessionItem } from '../lib/session';
import { Button, Card, Header, OptionButton, QuestionBlock } from '../components/ui';

export default function TestScreen({
  items,
  onSubmit,
  onQuit,
}: {
  items: SessionItem[];
  onSubmit: (answers: (number | null)[], seconds: number) => void;
  onQuit: () => void;
}) {
  const total = MOCK.minutes * 60;
  const startedAt = useRef(Date.now());
  const [now, setNow] = useState(Date.now());
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>(() => items.map(() => null));
  const [showPalette, setShowPalette] = useState(false);
  const submitted = useRef(false);
  const scroll = useRef<ScrollViewInstance>(null);

  const elapsed = Math.floor((now - startedAt.current) / 1000);
  const left = Math.max(0, total - elapsed);

  const submit = useCallback(() => {
    if (submitted.current) return;
    submitted.current = true;
    onSubmit(answers, Math.min(total, Math.floor((Date.now() - startedAt.current) / 1000)));
  }, [answers, onSubmit, total]);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (left === 0) submit();
  }, [left, submit]);

  const confirmSubmit = () => {
    const unanswered = answers.filter((a) => a === null).length;
    Alert.alert(
      'Submit test?',
      unanswered ? `${unanswered} question(s) not answered.` : 'All questions answered.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Submit', onPress: submit },
      ],
    );
  };

  const confirmQuit = () => {
    Alert.alert('Quit test?', 'Your answers in this test will not be saved.', [
      { text: 'Continue test', style: 'cancel' },
      { text: 'Quit', style: 'destructive', onPress: onQuit },
    ]);
  };

  const item = items[index];
  const choice = answers[index];
  const mm = String(Math.floor(left / 60)).padStart(2, '0');
  const ss = String(left % 60).padStart(2, '0');

  const pick = (i: number) => {
    const next = answers.slice();
    next[index] = next[index] === i ? null : i; // tap again to clear
    setAnswers(next);
  };

  const goto = (i: number) => {
    setIndex(i);
    setShowPalette(false);
    scroll.current?.scrollTo({ y: 0, animated: false });
  };

  return (
    <View style={{ flex: 1 }}>
      <Header
        title="Mock Test"
        onBack={confirmQuit}
        right={
          <View style={[st.timer, left < 60 && { backgroundColor: C.badSoft }]}>
            <Text style={[st.timerText, left < 60 && { color: C.bad }]}>
              {mm}:{ss}
            </Text>
          </View>
        }
      />
      <View style={st.topRow}>
        <Text style={st.muted}>
          Q {index + 1} / {items.length}
        </Text>
        <Pressable onPress={() => setShowPalette((v) => !v)} hitSlop={8}>
          <Text style={st.link}>{showPalette ? 'Hide' : 'All questions'}</Text>
        </Pressable>
      </View>

      {showPalette ? (
        <View style={st.palette}>
          {items.map((_, i) => {
            const done = answers[i] !== null;
            return (
              <Pressable
                key={i}
                onPress={() => goto(i)}
                style={[
                  st.cell,
                  done && { backgroundColor: C.primary, borderColor: C.primary },
                  i === index && { borderColor: C.text, borderWidth: 2 },
                ]}
              >
                <Text style={[st.cellText, done && { color: '#fff' }]}>{i + 1}</Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      <ScrollView ref={scroll} contentContainerStyle={{ padding: 16, paddingBottom: 24 }}>
        <Card>
          <QuestionBlock item={item} showTopic />
        </Card>
        {item.options.map((o, i) => (
          <OptionButton key={i} label={o} index={i} state={choice === i ? 'selected' : 'idle'} onPress={() => pick(i)} />
        ))}
        <Text style={st.hint}>Tap a selected option again to clear it.</Text>
      </ScrollView>

      <View style={st.footer}>
        <Button label="Prev" kind="secondary" disabled={index === 0} onPress={() => goto(index - 1)} style={{ flex: 1 }} />
        {index === items.length - 1 ? (
          <Button label="Submit" kind="danger" onPress={confirmSubmit} style={{ flex: 1 }} />
        ) : (
          <Button label="Next" onPress={() => goto(index + 1)} style={{ flex: 1 }} />
        )}
      </View>
      {index !== items.length - 1 ? (
        <Pressable onPress={confirmSubmit} style={st.submitLink}>
          <Text style={[st.link, { color: C.bad }]}>Submit test now</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const st = StyleSheet.create({
  timer: { backgroundColor: C.primarySoft, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 },
  timerText: { fontSize: 16, fontWeight: '800', color: C.primary, fontVariant: ['tabular-nums'] },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 12 },
  muted: { color: C.muted, fontSize: 14 },
  link: { color: C.primary, fontSize: 14, fontWeight: '700' },
  palette: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 16, paddingTop: 12 },
  cell: {
    width: 40,
    height: 40,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellText: { fontSize: 14, fontWeight: '700', color: C.text },
  hint: { color: C.muted, fontSize: 12, marginTop: 12, textAlign: 'center' },
  footer: { flexDirection: 'row', gap: 10, padding: 12, borderTopWidth: 1, borderTopColor: C.border, backgroundColor: C.card },
  submitLink: { alignItems: 'center', paddingBottom: 12, backgroundColor: C.card },
});
