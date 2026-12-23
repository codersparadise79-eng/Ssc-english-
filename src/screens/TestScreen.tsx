import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, AppState, BackHandler, Pressable, ScrollView, ScrollViewInstance, StyleSheet, Text, View } from 'react-native';
import { Colors, useC, useStyles } from '../theme';
import { SessionItem } from '../lib/session';
import { LiveTest, saveLive, toggleBookmark, useData } from '../lib/store';
import { Button, Card, Header, Muted, OptionButton, PassageCard, QuestionBlock } from '../components/ui';

export type TestConfig = { title: string; paper?: string; minutes: number; minus: number; plus?: number; items: SessionItem[]; resume?: LiveTest; /** Retake uses the same questions. */ same?: boolean };
export type TestOutcome = { answers: (number | null)[]; seconds: number; times: number[] };

export default function TestScreen({
  config,
  onSubmit,
  onExit,
}: {
  config: TestConfig;
  onSubmit: (o: TestOutcome) => void;
  onExit: () => void;
}) {
  const c = useC();
  const st = useStyles(make);
  const { items, minutes, resume } = config;
  const total = minutes * 60;
  const startedAt = useRef(Date.now() - (resume?.elapsed ?? 0) * 1000);
  const enteredAt = useRef(Date.now());
  const times = useRef<number[]>(resume?.times ?? items.map(() => 0));
  const submitted = useRef(false);
  const scroll = useRef<ScrollViewInstance>(null);

  const [now, setNow] = useState(Date.now());
  const [index, setIndex] = useState(resume?.index ?? 0);
  const [answers, setAnswers] = useState<(number | null)[]>(() => resume?.answers ?? items.map(() => null));
  const [marked, setMarked] = useState<boolean[]>(() => resume?.marked ?? items.map(() => false));
  const [showPalette, setShowPalette] = useState(false);
  const [crossed, setCrossed] = useState<Record<string, boolean>>({});
  const { bookmarks } = useData();

  const elapsed = Math.floor((now - startedAt.current) / 1000);
  const left = Math.max(0, total - elapsed);

  const clock = useCallback(() => {
    const t = Date.now();
    times.current[index] += (t - enteredAt.current) / 1000;
    enteredAt.current = t;
  }, [index]);

  const save = useCallback(() => {
    if (submitted.current) return;
    clock();
    saveLive({
      title: config.title,
      paper: config.paper,
      minutes,
      minus: config.minus,
      plus: config.plus,
      items: items.map((it) => ({ id: it.question.id, order: it.order })),
      answers,
      marked,
      times: times.current.slice(),
      index,
      elapsed: Math.min(total, Math.floor((Date.now() - startedAt.current) / 1000)),
    });
  }, [answers, marked, index, clock, config, items, minutes, total]);

  // Save after every change, and when the app goes to the background
  useEffect(save, [save]);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s !== 'active') save();
    });
    return () => sub.remove();
  }, [save]);

  const submit = useCallback(() => {
    if (submitted.current) return;
    clock();
    submitted.current = true;
    saveLive(null);
    onSubmit({
      answers,
      seconds: Math.min(total, Math.floor((Date.now() - startedAt.current) / 1000)),
      times: times.current.map((t) => Math.round(t)),
    });
  }, [answers, onSubmit, total, clock]);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (left === 0) submit();
  }, [left, submit]);

  const confirmSubmit = () => {
    const blank = answers.filter((a) => a === null).length;
    const m = marked.filter(Boolean).length;
    Alert.alert(
      'Submit test?',
      `${blank ? `${blank} not answered.` : 'All questions answered.'}${m ? ` ${m} marked for review.` : ''}`,
      [
        { text: 'Continue test', style: 'cancel' },
        { text: 'Submit', onPress: submit },
      ],
    );
  };

  const confirmQuit = useCallback(() => {
    Alert.alert('Leave the test?', 'It will be saved, and the timer stops. You can resume it from the Tests tab.', [
      { text: 'Continue test', style: 'cancel' },
      {
        text: 'Save and leave',
        onPress: () => {
          save();
          submitted.current = true;
          onExit();
        },
      },
    ]);
  }, [save, onExit]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      confirmQuit();
      return true;
    });
    return () => sub.remove();
  }, [confirmQuit]);

  const item = items[index];
  const choice = answers[index];
  const mm = String(Math.floor(left / 60)).padStart(2, '0');
  const ss = String(left % 60).padStart(2, '0');
  const low = left < 60;

  const saved = bookmarks.includes(item.question.id);
  const cross = (i: number) => {
    const k = `${index}-${i}`;
    if (choice !== i) setCrossed((x) => ({ ...x, [k]: !x[k] }));
  };
  const pick = (i: number) => {
    if (crossed[`${index}-${i}`]) cross(i); // choosing a crossed-out option brings it back
    setAnswers((a) => a.map((v, k) => (k === index ? (v === i ? null : i) : v)));
  };

  const goto = (i: number) => {
    clock();
    setIndex(i);
    setShowPalette(false);
    scroll.current?.scrollTo({ y: 0, animated: false });
  };

  return (
    <View style={{ flex: 1 }}>
      <Header
        title={config.title}
        onBack={confirmQuit}
        right={
          <View style={[st.timer, low && { backgroundColor: c.badSoft }]}>
            <Text style={[st.timerText, low && { color: c.bad }]}>
              {mm}:{ss}
            </Text>
          </View>
        }
      />
      <View style={st.topRow}>
        <Muted>
          Question {index + 1} of {items.length}
        </Muted>
        <Pressable onPress={() => setShowPalette((v) => !v)} hitSlop={8} accessibilityRole="button">
          <Text style={st.link}>{showPalette ? 'Hide list' : 'All questions'}</Text>
        </Pressable>
      </View>

      {showPalette ? (
        <ScrollView style={{ maxHeight: 280 }} contentContainerStyle={st.palette}>
          {items.map((_, i) => {
            const done = answers[i] !== null;
            return (
              <Pressable
                key={i}
                onPress={() => goto(i)}
                accessibilityRole="button"
                accessibilityLabel={`Question ${i + 1}${done ? ', answered' : ''}${marked[i] ? ', marked for review' : ''}`}
                style={[
                  st.cell,
                  done && { backgroundColor: c.primary, borderColor: c.primary },
                  i === index && { borderColor: c.text, borderWidth: 2 },
                ]}
              >
                <Text style={[st.cellText, done && { color: c.onPrimary }]}>{i + 1}</Text>
                {marked[i] ? <View style={st.dot} /> : null}
              </Pressable>
            );
          })}
          <Muted style={{ width: '100%', fontSize: 12.5 }}>Filled: answered. Yellow dot: marked for review.</Muted>
        </ScrollView>
      ) : null}

      <ScrollView ref={scroll} contentContainerStyle={{ padding: 16, paddingBottom: 24 }}>
        {item.question.g ? <PassageCard id={item.question.g} /> : null}
        <Card>
          <QuestionBlock item={item} showTopic />
        </Card>
        {item.options.map((o, i) => (
          <OptionButton key={i} label={o} index={i} state={choice === i ? 'selected' : 'idle'} crossed={crossed[`${index}-${i}`]} onPress={() => pick(i)} onLongPress={() => cross(i)} />
        ))}
        <View style={st.actions}>
          <Pressable
            onPress={() => setMarked((m) => m.map((v, k) => (k === index ? !v : v)))}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityState={{ selected: marked[index] }}
          >
            <Text style={st.link}>{marked[index] ? 'Unmark' : 'Mark for review'}</Text>
          </Pressable>
          <Pressable onPress={() => toggleBookmark(item.question.id)} hitSlop={8} accessibilityRole="button" accessibilityState={{ selected: saved }}>
            <Text style={[st.link, saved && { color: c.warn }]}>{saved ? 'Bookmarked' : 'Bookmark'}</Text>
          </Pressable>
          <Pressable onPress={confirmSubmit} hitSlop={8} accessibilityRole="button">
            <Text style={[st.link, { color: c.bad }]}>Submit test</Text>
          </Pressable>
        </View>
        <Muted style={{ fontSize: 12.5, textAlign: 'center', marginTop: 14 }}>Tap a selected option again to clear it. Hold an option to cross it out.</Muted>
      </ScrollView>

      <View style={st.footer}>
        <Button label="Previous" kind="secondary" disabled={index === 0} onPress={() => goto(index - 1)} style={{ flex: 1 }} />
        {index === items.length - 1 ? (
          <Button label="Submit" kind="danger" onPress={confirmSubmit} style={{ flex: 1 }} />
        ) : (
          <Button label="Next" onPress={() => goto(index + 1)} style={{ flex: 1 }} />
        )}
      </View>
    </View>
  );
}

const make = (c: Colors) =>
  StyleSheet.create({
    timer: { backgroundColor: c.primarySoft, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 },
    timerText: { fontSize: 16, fontWeight: '800', color: c.primary, fontVariant: ['tabular-nums'] },
    topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingTop: 12 },
    link: { color: c.primary, fontSize: 14, fontWeight: '700' },
    palette: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 4 },
    cell: { width: 44, height: 44, borderRadius: 8, borderWidth: 1, borderColor: c.border, backgroundColor: c.card, alignItems: 'center', justifyContent: 'center' },
    cellText: { fontSize: 14, fontWeight: '700', color: c.text },
    dot: { position: 'absolute', top: 4, right: 4, width: 9, height: 9, borderRadius: 5, backgroundColor: c.accent, borderWidth: 1, borderColor: c.card },
    actions: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 20 },
    footer: { flexDirection: 'row', gap: 10, padding: 12, borderTopWidth: 1, borderTopColor: c.border, backgroundColor: c.card },
  });
